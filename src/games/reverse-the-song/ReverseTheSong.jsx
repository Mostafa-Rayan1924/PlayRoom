import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Flag, Library, Upload, Music } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import './reverse-the-song.css';
import { useLibrary } from './useLibrary.js';
import IntroView from './IntroView.jsx';
import PlayRound from './PlayRound.jsx';
import ResultCard from './ResultCard.jsx';
import SummaryView from './SummaryView.jsx';
import LibraryView from './LibraryView.jsx';
import ImportView from './ImportView.jsx';
import { ensureContext, setVolume, stopPlayback } from './audio.js';
import {
  applyRound,
  clearSession,
  createSession,
  currentSongId,
  isComplete,
  loadBest,
  loadPrefs,
  loadSession,
  savePrefs,
  saveSession,
  updateBest,
} from './session.js';

const GAME_ID = 'reverse-the-song';

export default function ReverseTheSong() {
  const lib = useLibrary();
  const { recordPlay } = useStats();
  const [view, setView] = useState('intro'); // intro | play | summary | library | import
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [session, setSession] = useState(null);
  const [saved, setSaved] = useState(() => loadSession());
  const [result, setResult] = useState(null);
  const [finished, setFinished] = useState(null);
  const [best, setBest] = useState(() => loadBest());
  const [notice, setNotice] = useState('');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const failStreak = useRef(0);
  const sessionRef = useRef(null);
  sessionRef.current = session;

  const songsById = useMemo(() => new Map(lib.songs.map((s) => [s.id, s])), [lib.songs]);
  const playable = useMemo(
    () => lib.songs.filter((s) => lib.hasAudio(s) && (prefs.difficulty === 'all' || s.difficulty === prefs.difficulty)),
    [lib, prefs.difficulty],
  );

  useEffect(() => () => stopPlayback(), []);

  const changePrefs = useCallback((p) => {
    setPrefs(p);
    savePrefs(p);
    setVolume(p.volume, p.muted);
  }, []);

  const finishSession = useCallback(
    (s) => {
      stopPlayback();
      const done = { ...s, finishedAt: s.finishedAt ?? Date.now() };
      if (s.mode !== 'practice') setBest(updateBest(s.mode, done));
      if (done.round > 0) recordPlay(GAME_ID, s.mode === 'practice' ? null : done.score);
      clearSession();
      setSaved(null);
      setSession(null);
      setResult(null);
      setFinished(done);
      setView('summary');
    },
    [recordPlay],
  );

  const start = () => {
    ensureContext(); // ضغطة المستخدم = إذن تشغيل الصوت
    const total = lib.songs.filter((s) => prefs.difficulty === 'all' || s.difficulty === prefs.difficulty).length;
    const s = createSession({
      mode: prefs.mode,
      timer: prefs.timer,
      difficulty: prefs.difficulty,
      songIds: playable.map((x) => x.id),
      skippedNoAudio: total - playable.length,
    });
    failStreak.current = 0;
    saveSession(s);
    setSession(s);
    setResult(null);
    setNotice('');
    setView('play');
  };

  const resume = () => {
    ensureContext();
    // نشيل من الدور الأغاني اللي اتمسحت أو اتشال صوتها
    const s = { ...saved };
    failStreak.current = 0;
    setSession(s);
    setResult(null);
    setNotice('');
    setView('play');
  };

  // بنعدّي على الأغاني اللي مابقاش ليها مصدر صوت (اتمسحت/اتشال صوتها)
  const song = useMemo(() => {
    if (!session) return null;
    const id = currentSongId(session);
    return id ? songsById.get(id) ?? null : null;
  }, [session, songsById]);

  useEffect(() => {
    if (view !== 'play' || !session || result || !lib.ready) return;
    if (isComplete(session)) {
      finishSession(session);
      return;
    }
    if (!song || !lib.hasAudio(song)) {
      const { session: next } = applyRound(session, { kind: 'skipped' });
      saveSession(next);
      setSession(next);
    }
  }, [view, session, song, result, lib, finishSession]);

  const onRoundDone = useCallback(
    ({ kind, secondsLeft, hints }) => {
      failStreak.current = 0;
      const cur = sessionRef.current;
      if (!cur) return;
      const { session: next, points, detail } = applyRound(cur, { kind, secondsLeft, hints });
      sessionRef.current = next;
      saveSession(next);
      setSession(next);
      setResult({ kind, song: songsById.get(currentSongId(cur)), points, detail, last: isComplete(next) });
    },
    [songsById],
  );

  const onLoadFail = useCallback(
    (err) => {
      failStreak.current += 1;
      const title = song?.title ?? '';
      setNotice(`اتخطينا «${title}» لأن الصوت ماشتغلش (${err?.message ?? 'خطأ'}).`);
      const cur = sessionRef.current;
      if (cur) {
        const { session: next } = applyRound(cur, { kind: 'skipped' });
        sessionRef.current = next;
        saveSession(next);
        setSession(next);
      }
      if (failStreak.current >= 8) {
        setNotice('الصوت مابيشتغلش لعدة أغاني ورا بعض. اتأكد من اتصال النت وجرّب تاني بعد شوية، أو ارفع ملفاتك من تبويب «استيراد ورفع».');
        setView('intro');
        setSaved(loadSession());
        setSession(null);
      }
    },
    [song],
  );

  const next = () => {
    ensureContext();
    if (result?.last) {
      finishSession(session);
      return;
    }
    setResult(null);
  };

  const nav = (v) => {
    stopPlayback();
    if (v === 'intro') setSaved(loadSession());
    setView(v);
  };

  const backFromPlay = () => {
    stopPlayback();
    setSaved(loadSession());
    setSession(null);
    setResult(null);
    setView('intro');
  };

  const tabs = [
    { id: 'intro', label: 'اللعبة', icon: Music },
    { id: 'library', label: 'المكتبة', icon: Library },
    { id: 'import', label: 'استيراد ورفع', icon: Upload },
  ];
  const inGame = view === 'play';

  return (
    <div className="rts">
      {!inGame ? (
        <nav className="rts-tabs" aria-label="أقسام اللعبة">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`rts-tab ${view === t.id || (t.id === 'intro' && view === 'summary') ? 'is-on' : ''}`}
              onClick={() => nav(t.id)}
            >
              <t.icon size={16} aria-hidden="true" /> {t.label}
            </button>
          ))}
        </nav>
      ) : null}

      {lib.error ? <p className="rts-warn">مشكلة في تخزين المتصفح (IndexedDB): {lib.error}</p> : null}
      {notice && view !== 'play' ? <p className="rts-warn" role="status">{notice}</p> : null}

      {view === 'intro' ? (
        <IntroView
          prefs={prefs}
          onPrefs={changePrefs}
          lib={lib}
          playableCount={playable.length}
          saved={saved}
          best={best}
          onStart={start}
          onResume={resume}
          onNav={nav}
        />
      ) : null}

      {view === 'play' && session ? (
        <div className="rts-play">
          <div className="rts-topbar">
            <Button variant="ghost" size="sm" icon={ArrowRight} onClick={backFromPlay}>خروج (بيتحفظ تقدمك)</Button>
            <div className="rts-counter">
              <span>
                أغنية <b>{Math.min(session.round + (result ? 0 : 1), session.mode === 'challenge' ? session.order.length : 9999)}</b>
                {session.mode === 'challenge' ? ` من ${session.order.length}` : ''}
              </span>
              {session.mode !== 'practice' ? <span>النقط <b>{session.score}</b></span> : null}
              {session.mode !== 'practice' ? <span>ستريك <b>{session.streak}</b>🔥</span> : null}
            </div>
            <Button variant="ghost" size="sm" icon={Flag} onClick={() => setConfirmEnd(true)}>خلّص الجلسة</Button>
          </div>
          {session.mode === 'challenge' ? (
            <div className="rts-progressline" aria-label="تقدم الجلسة">
              <span style={{ width: `${(session.index / Math.max(1, session.order.length)) * 100}%` }} />
            </div>
          ) : null}
          {notice ? <p className="rts-warn" role="status">{notice}</p> : null}
          {session.skippedNoAudio > 0 && session.round === 0 && !result ? (
            <p className="rts-fine">{session.skippedNoAudio} أغنية من غير صوت اتخطيت.</p>
          ) : null}

          {result ? (
            <ResultCard result={result} session={session} last={result.last} onNext={next} practice={session.mode === 'practice'} />
          ) : song && lib.hasAudio(song) ? (
            <PlayRound
              key={`${session.index}-${song.id}`}
              song={song}
              session={session}
              prefs={prefs}
              onPrefs={changePrefs}
              onFinish={onRoundDone}
              onLoadFail={onLoadFail}
            />
          ) : (
            <p className="rts-fine">بنحضّر الأغنية الجاية…</p>
          )}
        </div>
      ) : null}

      {view === 'summary' && finished ? (
        <SummaryView
          session={finished}
          songsById={songsById}
          best={best}
          onAgain={() => nav('intro')}
          onHome={() => nav('intro')}
        />
      ) : null}
      {view === 'library' ? <LibraryView lib={lib} onNav={nav} /> : null}
      {view === 'import' ? <ImportView lib={lib} /> : null}

      <Modal
        open={confirmEnd}
        title="تخلّص الجلسة؟"
        description="هتشوف النتيجة النهائية وهتتسجل في الإحصائيات، ومش هتقدر تكمّلها بعد كده."
        onClose={() => setConfirmEnd(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmEnd(false)}>كمّل لعب</Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmEnd(false);
                finishSession(session);
              }}
            >
              خلّصها
            </Button>
          </>
        }
      />
    </div>
  );
}
