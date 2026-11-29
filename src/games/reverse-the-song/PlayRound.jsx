import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Lightbulb, RotateCcw, Send, Volume2, VolumeX, Play, LoaderCircle, Square } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { checkAnswer } from './normalize.js';
import { MAX_ATTEMPTS, MAX_HINTS, HINT_PENALTY } from './scoring.js';
import { playBuffer, prepareReversedClip, stopPlayback, ensureContext, setVolume } from './audio.js';

export function buildHint(song, level) {
  if (level === 1) {
    if (song.clue) return song.clue;
    const bits = [];
    if (song.genre) bits.push(`النوع: ${song.genre}`);
    if (song.year) bits.push(`السنة: ${song.year}`);
    return bits.length ? bits.join(' · ') : `الأغنية بتبدأ بحرف «${[...song.title][0]}»`;
  }
  const words = song.title.trim().split(/\s+/);
  const artistLetter = song.artist ? ` · المطرب بيبدأ بحرف «${[...song.artist][0]}»` : '';
  return `الاسم من ${words.length} ${words.length > 2 ? 'كلمات' : words.length === 2 ? 'كلمتين' : 'كلمة'} وبيبدأ بحرف «${[...song.title][0]}»${artistLetter}`;
}

/** جولة واحدة: تحميل المقطع، عكسه، التايمر، الإجابة. */
export default function PlayRound({ song, session, prefs, onPrefs, onFinish, onLoadFail }) {
  const practice = session.mode === 'practice';
  const [phase, setPhase] = useState('loading'); // loading | ready
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(session.timer);
  const [answer, setAnswer] = useState('');
  const [hints, setHints] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const bufferRef = useRef(null);
  const deadlineRef = useRef(null);
  const doneRef = useRef(false);
  const stateRef = useRef({});
  stateRef.current = { hints, secondsLeft };

  const finish = useCallback(
    (kind) => {
      if (doneRef.current) return;
      doneRef.current = true;
      stopPlayback();
      onFinish({ kind, secondsLeft: Math.max(0, stateRef.current.secondsLeft), hints: stateRef.current.hints });
    },
    [onFinish],
  );

  // تحميل وعكس المقطع. بنبدأ التشغيل علطول لأن الضغط اللي فتح الجولة هو التفاعل.
  useEffect(() => {
    let cancelled = false;
    doneRef.current = false;
    (async () => {
      try {
        setVolume(prefs.volume, prefs.muted);
        const clip = await prepareReversedClip(song);
        if (cancelled) return;
        bufferRef.current = clip.buffer;
        setPhase('ready');
        deadlineRef.current = Date.now() + session.timer * 1000;
        setPlaying(true);
        const ok = await playBuffer(clip.buffer, () => setPlaying(false));
        if (!cancelled) setBlocked(!ok);
      } catch (e) {
        if (!cancelled) onLoadFail(e);
      }
    })();
    return () => {
      cancelled = true;
      stopPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.id]);

  useEffect(() => {
    setVolume(prefs.volume, prefs.muted);
  }, [prefs.volume, prefs.muted]);

  // التايمر بيشتغل من لحظة ما المقطع يجهز (مش في التدريب)
  useEffect(() => {
    if (phase !== 'ready' || practice) return undefined;
    const id = setInterval(() => {
      const left = Math.max(0, (deadlineRef.current - Date.now()) / 1000);
      setSecondsLeft(left);
      if (left <= 0) finish('timeout');
    }, 200);
    return () => clearInterval(id);
  }, [phase, practice, finish]);

  const replay = async () => {
    if (!bufferRef.current) return;
    ensureContext();
    setPlaying(true);
    const ok = await playBuffer(bufferRef.current, () => setPlaying(false));
    setBlocked(!ok);
  };
  const stop = () => {
    stopPlayback();
    setPlaying(false);
  };

  const submit = (e) => {
    e.preventDefault();
    if (phase !== 'ready' || !answer.trim()) return;
    const res = checkAnswer(answer, song);
    if (res.correct) {
      finish('correct');
      return;
    }
    const used = attempts + 1;
    setAttempts(used);
    setAnswer('');
    if (used >= MAX_ATTEMPTS) {
      finish('wrong');
    } else {
      setFeedback({ key: Date.now(), text: `مش دي 🙈 باقي لك ${MAX_ATTEMPTS - used} ${MAX_ATTEMPTS - used === 1 ? 'محاولة' : 'محاولات'}` });
    }
  };

  const hintTexts = [];
  for (let i = 1; i <= hints; i += 1) hintTexts.push(buildHint(song, i));
  const pct = practice ? 100 : Math.max(0, Math.min(100, (secondsLeft / session.timer) * 100));
  const low = !practice && secondsLeft <= 5;

  return (
    <div className="rts-round">
      <div className="rts-player">
        <div className={`rts-disc ${playing ? 'is-playing' : ''}`} aria-hidden="true">
          <span className="rts-disc__hole" />
        </div>
        <div className="rts-player__body">
          <p className="rts-player__title">
            {phase === 'loading' ? 'بنجهّز المقطع ونقلبه…' : playing ? 'شغّال بالمقلوب 🎧' : 'المقطع وقف'}
          </p>
          {blocked ? (
            <p className="rts-warn" role="status">
              الموبايل منع التشغيل التلقائي. اضغط ▶ «شغّل» عشان تسمع (ولو مفيش صوت، شوف إن الموبايل مش صامت).
            </p>
          ) : null}
          {phase === 'loading' ? (
            <Button variant="ghost" size="sm" onClick={() => onLoadFail(new Error('تخطّيتها بإيدك'))}>
              تخطّي الأغنية دي
            </Button>
          ) : null}
          <div className="rts-player__buttons">
            <Button
              variant="secondary"
              icon={phase === 'loading' ? LoaderCircle : RotateCcw}
              onClick={replay}
              disabled={phase !== 'ready'}
            >
              {playing ? 'من الأول' : 'شغّل تاني'}
            </Button>
            {playing ? (
              <Button variant="ghost" icon={Square} onClick={stop} aria-label="وقف" />
            ) : (
              <Button variant="ghost" icon={Play} onClick={replay} disabled={phase !== 'ready'} aria-label="شغّل" />
            )}
            <label className="rts-volume">
              <button
                type="button"
                className="rts-iconbtn"
                onClick={() => onPrefs({ ...prefs, muted: !prefs.muted })}
                aria-label={prefs.muted ? 'شغّل الصوت' : 'اكتم الصوت'}
              >
                {prefs.muted || prefs.volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={prefs.muted ? 0 : prefs.volume}
                onChange={(e) => onPrefs({ ...prefs, volume: Number(e.target.value), muted: false })}
                aria-label="مستوى الصوت"
              />
            </label>
          </div>
        </div>
        {!practice ? (
          <div className={`rts-timer ${low ? 'is-low' : ''}`} role="timer" aria-label="الوقت المتبقي">
            <span className="rts-timer__num">{Math.ceil(secondsLeft)}</span>
            <span className="rts-timer__unit">ث</span>
          </div>
        ) : (
          <div className="rts-timer rts-timer--practice">تدريب</div>
        )}
      </div>

      {!practice ? (
        <div className="rts-bar" aria-hidden="true">
          <span className={`rts-bar__fill ${low ? 'is-low' : ''}`} style={{ width: `${pct}%` }} />
        </div>
      ) : null}

      {hintTexts.length ? (
        <ul className="rts-hints">
          {hintTexts.map((h, i) => (
            <li key={i}>
              <Lightbulb size={15} aria-hidden="true" /> {h}
            </li>
          ))}
        </ul>
      ) : null}

      <form className="rts-answer" onSubmit={submit}>
        <input
          className={`rts-input ${feedback ? 'is-wrong' : ''}`}
          key={feedback?.key ?? 'a'}
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
          }}
          placeholder="اكتب اسم الأغنية أو المطرب…"
          autoComplete="off"
          autoFocus
          disabled={phase !== 'ready'}
          aria-label="إجابتك"
        />
        <Button type="submit" icon={Send} disabled={phase !== 'ready' || !answer.trim()}>
          ابعت الإجابة
        </Button>
      </form>
      {feedback ? (
        <p className="rts-feedback" role="status">
          {feedback.text}
        </p>
      ) : null}

      <div className="rts-actions">
        <Button
          variant="secondary"
          icon={Lightbulb}
          onClick={() => setHints((h) => Math.min(MAX_HINTS, h + 1))}
          disabled={phase !== 'ready' || hints >= MAX_HINTS}
        >
          {hints >= MAX_HINTS ? 'خلصت التلميحات' : practice ? 'تلميح' : `تلميح (-${HINT_PENALTY} نقطة)`}
        </Button>
        <Button variant="ghost" icon={Eye} onClick={() => finish('revealed')} disabled={phase !== 'ready'}>
          اكشف الإجابة {practice ? '' : '(من غير نقط)'}
        </Button>
      </div>
    </div>
  );
}
