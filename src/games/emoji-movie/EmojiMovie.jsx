import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2, VolumeX, RotateCcw, Trophy, Flame, Timer, Heart, Home, Lightbulb, Eye, ArrowLeft, Send, Film, Target, Check,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../reverse-the-song/reverse-the-song.css';
import './emoji-movie.css';
import {
  CATEGORIES, DIFFS, MODES, LENGTHS, diffLabel, filterPool, buildDeck, isCorrect, scoreAnswer, fallbackHint,
} from './logic.js';
import { QUESTIONS } from './questions.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';

const GAME_ID = 'emoji-movie-challenge';

function Seg({ value, options, onChange, label }) {
  return (
    <div className="rts-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" className={`rts-seg__btn ${String(value) === String(v) ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export default function EmojiMovie() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [phase, setPhase] = useState('menu'); // menu | play | over
  const [run, setRun] = useState(null);
  const [answer, setAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [over, setOver] = useState(null);
  const [newRecord, setNewRecord] = useState(false);
  const [shake, setShake] = useState(0);
  const inputRef = useRef(null);
  const storeRef = useRef(store);
  storeRef.current = store;
  const runRef = useRef(null);
  runRef.current = run;

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);
  const playSfx = (name) => { if (storeRef.current.sound) sfx[name]?.(); };

  const pool = filterPool(store.category, store.diff);
  const deckSize = store.length > 0 ? Math.min(store.length, pool.length) : pool.length;
  const bk = bestKey(store.mode, store.diff);
  const best = store.best[bk] ?? { score: 0, streak: 0 };
  const mode = MODES[store.mode];

  const finish = useCallback((r) => {
    const cur = storeRef.current;
    const key = bestKey(r.mode, r.diff);
    const prev = cur.best[key] ?? { score: 0, streak: 0 };
    const isRecord = r.score > prev.score;
    patch({
      best: { ...cur.best, [key]: { score: Math.max(prev.score, r.score), streak: Math.max(prev.streak, r.bestStreak) } },
    });
    setNewRecord(isRecord);
    if (cur.sound) sfx[isRecord ? 'record' : 'over']();
    recordPlay(GAME_ID, r.score);
    setOver({
      score: r.score,
      correct: r.correct,
      total: r.deck.length,
      answered: r.results.length,
      bestStreak: r.bestStreak,
      livesOut: r.lives === 0 && r.maxLives > 0,
      missed: r.results.filter((x) => !x.ok).map((x) => x.q),
    });
    setRun(null);
    setPhase('over');
  }, [patch, recordPlay]);

  const start = () => {
    const s = storeRef.current;
    const deck = buildDeck({ category: s.category, difficulty: s.diff, order: s.order, length: s.length });
    if (!deck.length) return;
    const m = MODES[s.mode];
    playSfx('click');
    setRun({
      mode: s.mode, diff: s.diff, deck, idx: 0, score: 0, streak: 0, bestStreak: 0, correct: 0,
      lives: m.lives, maxLives: m.lives, wrong: 0, hintUsed: false, hintText: '',
      status: 'asking', feedback: null, gain: 0, results: [], final: false,
    });
    setAnswer('');
    setTimeLeft(m.timed ? DIFFS[deck[0].difficulty].time : 0);
    setNewRecord(false);
    setOver(null);
    setPhase('play');
  };

  useEffect(() => { if (phase === 'play' && run?.status === 'asking') inputRef.current?.focus(); }, [phase, run?.idx, run?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  /** بيقفل السؤال بنتيجة (صح أو كشف) ويحدّث الحالة */
  const resolve = (r, ok, { lifeLoss = false, timedOut = false, gain = 0 } = {}) => {
    const q = r.deck[r.idx];
    const lives = lifeLoss ? Math.max(0, r.lives - 1) : r.lives;
    const streak = ok ? r.streak + 1 : 0;
    const out = {
      ...r,
      lives,
      streak,
      bestStreak: Math.max(r.bestStreak, streak),
      score: r.score + gain,
      correct: r.correct + (ok ? 1 : 0),
      gain,
      status: ok ? 'correct' : 'revealed',
      feedback: ok ? 'صح! 🎉' : timedOut ? 'الوقت خلص ⏰' : 'الإجابة الصح:',
      results: [...r.results, { q, ok }],
    };
    out.final = (r.maxLives > 0 && lives === 0) || r.idx >= r.deck.length - 1;
    return out;
  };

  const loseLifeAndStay = (r) => {
    const lives = Math.max(0, r.lives - 1);
    return { ...r, lives, streak: 0, wrong: r.wrong + 1 };
  };

  const submit = (e) => {
    e?.preventDefault();
    const r = runRef.current;
    if (!r || r.status !== 'asking') return;
    if (!answer.trim()) return;
    const q = r.deck[r.idx];
    if (isCorrect(answer, q)) {
      playSfx('correct');
      const gain = scoreAnswer({
        difficulty: q.difficulty,
        wrongAttempts: r.wrong,
        hintUsed: r.hintUsed,
        secondsLeft: MODES[r.mode].timed ? timeLeft : 0,
        streak: r.streak + 1,
      });
      setRun(resolve(r, true, { gain }));
      return;
    }
    playSfx('wrong');
    setShake((n) => n + 1);
    if (r.maxLives === 0) {
      setRun({ ...r, wrong: r.wrong + 1, streak: 0, feedback: 'مش هو. جرّب تاني 🙂' });
      setAnswer('');
      return;
    }
    const next = loseLifeAndStay(r);
    if (next.lives === 0) {
      setRun(resolve({ ...next, lives: 1 }, false, { lifeLoss: true }));
    } else {
      setRun({ ...next, feedback: 'غلط! خسرت قلب ❤️' });
    }
    setAnswer('');
  };

  const useHint = () => {
    const r = runRef.current;
    if (!r || r.status !== 'asking' || r.hintUsed) return;
    playSfx('hint');
    const q = r.deck[r.idx];
    setRun({ ...r, hintUsed: true, hintText: q.hint || fallbackHint(q) });
  };

  const reveal = () => {
    const r = runRef.current;
    if (!r || r.status !== 'asking') return;
    playSfx('reveal');
    setRun(resolve(r, false, { lifeLoss: r.maxLives > 0 }));
  };

  const next = () => {
    const r = runRef.current;
    if (!r || r.status === 'asking') return;
    playSfx('click');
    if (r.final) { finish(r); return; }
    const idx = r.idx + 1;
    const q = r.deck[idx];
    setRun({ ...r, idx, wrong: 0, hintUsed: false, hintText: '', status: 'asking', feedback: null, gain: 0 });
    setAnswer('');
    setTimeLeft(MODES[r.mode].timed ? DIFFS[q.difficulty].time : 0);
  };

  // مؤقت السؤال في وضع الوقت
  const timedActive = phase === 'play' && run && MODES[run.mode].timed && run.status === 'asking';
  const qKey = run ? `${run.idx}` : '';
  useEffect(() => {
    if (!timedActive) return undefined;
    const startedAt = Date.now();
    const total = DIFFS[runRef.current.deck[runRef.current.idx].difficulty].time;
    const id = setInterval(() => {
      const left = Math.max(0, total - (Date.now() - startedAt) / 1000);
      setTimeLeft(left);
      if (left <= 0) {
        clearInterval(id);
        const r = runRef.current;
        if (r && r.status === 'asking') {
          if (storeRef.current.sound) sfx.wrong();
          setRun(resolve(r, false, { lifeLoss: true, timedOut: true }));
        }
      } else if (left <= 5 && Math.abs(left - Math.round(left)) < 0.06 && storeRef.current.sound) {
        sfx.tick();
      }
    }, 100);
    return () => clearInterval(id);
  }, [timedActive, qKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const backToMenu = () => { playSfx('click'); setRun(null); setOver(null); setPhase('menu'); };

  const q = run?.deck[run.idx];
  const totalTime = q ? DIFFS[q.difficulty].time : 1;
  const timePct = run && MODES[run.mode].timed ? Math.max(0, (timeLeft / totalTime) * 100) : 0;

  return (
    <div className="emc">
      {phase === 'menu' && (
        <div className="emc-menu">
          <div className="panel emc-hero">
            <span className="rts-hero__kicker">سينما وتخمين</span>
            <h2 className="rts-hero__title">فيلم بالإيموجي</h2>
            <div className="emc-hero__emojis" aria-hidden="true">🎬 🍿 🎥</div>
            <p className="rts-hero__sub">
              فيلم أو مسلسل مصري متلخّص في كام إيموجي، وعليك تخمّن اسمه. البنك فيه {QUESTIONS.length} عمل: أفلام مصرية كلاسيكية وحديثة ومسلسلات مصرية.
            </p>
          </div>

          <div className="emc-modes">
            {Object.entries(MODES).map(([id, m]) => (
              <button key={id} type="button" className={`panel emc-mode ${store.mode === id ? 'is-on' : ''}`} onClick={() => patch({ mode: id })}>
                <b>{m.label}</b>
                <span>{m.desc}</span>
              </button>
            ))}
          </div>

          <div className="panel emc-settings">
            <div className="emc-settings__row">
              <span>الصعوبة</span>
              <Seg label="الصعوبة" value={store.diff} onChange={(v) => patch({ diff: v })}
                options={Object.entries(DIFFS).map(([v, d]) => [v, d.label])} />
            </div>
            <div className="emc-settings__row">
              <span>التصنيف</span>
              <Seg label="التصنيف" value={store.category} onChange={(v) => patch({ category: v })}
                options={Object.entries(CATEGORIES)} />
            </div>
            <div className="emc-settings__row">
              <span>ترتيب الأسئلة</span>
              <Seg label="الترتيب" value={store.order} onChange={(v) => patch({ order: v })}
                options={[['random', 'عشوائي'], ['sequential', 'بالترتيب']]} />
            </div>
            <div className="emc-settings__row">
              <span>عدد الأسئلة</span>
              <Seg label="العدد" value={store.length} onChange={(v) => patch({ length: Number(v) })}
                options={Object.entries(LENGTHS)} />
            </div>
            <p className="emc-pool">
              {pool.length > 0
                ? <>هتلعب <b>{deckSize}</b> سؤال من <b>{pool.length}</b> متاح بالإعدادات دي.</>
                : 'مفيش أسئلة بالتصنيف والصعوبة دول. غيّر واحد منهم.'}
            </p>
          </div>

          {best.score > 0 && (
            <div className="panel emc-best">
              <Trophy size={16} aria-hidden="true" />
              <span>
                أفضل نتيجة في {mode.label} / {DIFFS[store.diff].label}: <b>{best.score}</b> نقطة
                {best.streak > 1 && <>، أطول ستريك <b>{best.streak}</b></>}
              </span>
            </div>
          )}

          <Button size="lg" fullWidth icon={Film} onClick={start} disabled={pool.length === 0}>ابدأ اللعب</Button>
        </div>
      )}

      {phase === 'play' && run && q && (
        <div className="emc-game">
          <div className="panel emc-bar">
            <div className="emc-stat"><Target size={15} aria-hidden="true" /><b>{run.score}</b><span>نقطة</span></div>
            <div className={`emc-stat ${run.streak >= 3 ? 'is-hot' : ''}`}><Flame size={15} aria-hidden="true" /><b>{run.streak}</b><span>ستريك</span></div>
            {run.maxLives > 0 && (
              <div className="emc-stat emc-lives" aria-label={`القلوب ${run.lives}`}>
                {Array.from({ length: run.maxLives }, (_, i) => (
                  <Heart key={i} size={16} aria-hidden="true" className={i < run.lives ? 'is-on' : 'is-off'} fill="currentColor" />
                ))}
              </div>
            )}
            <div className="emc-stat emc-progress"><b>{run.idx + 1}</b><span>/ {run.deck.length}</span></div>
            {MODES[run.mode].timed && (
              <div className={`emc-stat emc-time ${timeLeft <= 5 && run.status === 'asking' ? 'is-low' : ''}`}>
                <Timer size={15} aria-hidden="true" /><b>{Math.ceil(timeLeft)}</b><span>ث</span>
              </div>
            )}
            <div className="emc-bar__actions">
              <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت"
                onClick={() => { playSfx('click'); patch({ sound: !storeRef.current.sound }); }}>
                {store.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={start} aria-label="من الأول"><RotateCcw size={16} /></button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={backToMenu} aria-label="القايمة"><Home size={16} /></button>
            </div>
          </div>

          <div className="emc-pbar"><i style={{ width: `${((run.idx + (run.status === 'asking' ? 0 : 1)) / run.deck.length) * 100}%` }} /></div>
          {MODES[run.mode].timed && (
            <div className="emc-tbar"><i className={timeLeft <= 5 ? 'is-low' : ''} style={{ width: `${run.status === 'asking' ? timePct : 0}%` }} /></div>
          )}

          <div className={`panel emc-card is-${run.status}`} key={q.id}>
            <div className="emc-chips">
              <span className="emc-chip">{CATEGORIES[q.category]}</span>
              <span className={`emc-chip emc-chip--${q.difficulty}`}>{diffLabel(q.difficulty)}</span>
            </div>
            <div className="emc-emojis" role="img" aria-label="إيموجي الفيلم" data-testid="emojis">{q.emojis}</div>

            {run.status === 'asking' ? (
              <>
                <form className={`emc-form ${shake ? 'is-shake' : ''}`} key={`f${shake}`} onSubmit={submit}>
                  <input
                    ref={inputRef}
                    className="emc-input"
                    dir="auto"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="اكتب اسم الفيلم…"
                    aria-label="إجابتك"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                  <Button type="submit" icon={Send} disabled={!answer.trim()}>أجاوب</Button>
                </form>
                {run.feedback && <p className="emc-feedback is-bad" role="status">{run.feedback}</p>}
                {run.hintText && <p className="emc-hint" role="note"><Lightbulb size={15} aria-hidden="true" /> {run.hintText}</p>}
                <div className="emc-tools">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={useHint} disabled={run.hintUsed}>
                    <Lightbulb size={15} aria-hidden="true" /> تلميح {run.hintUsed ? '' : '(نص النقاط)'}
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={reveal}>
                    <Eye size={15} aria-hidden="true" /> اكشف الإجابة{run.maxLives > 0 ? ' (-قلب)' : ''}
                  </button>
                </div>
              </>
            ) : (
              <div className="emc-result" role="status">
                <p className={`emc-feedback ${run.status === 'correct' ? 'is-good' : 'is-bad'}`}>
                  {run.status === 'correct' && <Check size={18} aria-hidden="true" />} {run.feedback}
                </p>
                <b className="emc-title" dir="auto">{q.title}</b>
                {run.status === 'correct' && <span className="emc-gain">+{run.gain}</span>}
                <Button icon={ArrowLeft} onClick={next} autoFocus>
                  {run.final ? 'شوف النتيجة' : 'السؤال اللي بعده'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'over' && over && (
        <div className="panel emc-over">
          <h3>{over.livesOut ? 'القلوب خلصت!' : 'خلصت الجولة!'}</h3>
          {newRecord && <p className="emc-new">🏆 رقم قياسي جديد!</p>}
          <div className="emc-over__score"><b>{over.score}</b><span>نقطة</span></div>
          <div className="emc-over__stats">
            <div className="emc-stat"><Check size={15} aria-hidden="true" /><b>{over.correct}</b><span>من {over.answered} إجابة صح</span></div>
            <div className="emc-stat"><Flame size={15} aria-hidden="true" /><b>{over.bestStreak}</b><span>أطول ستريك</span></div>
            <div className="emc-stat"><Target size={15} aria-hidden="true" /><b>{over.answered ? Math.round((over.correct / over.answered) * 100) : 0}%</b><span>دقة</span></div>
          </div>
          {over.missed.length > 0 && (
            <div className="emc-missed">
              <h4>أعمال فاتتك</h4>
              <ul>
                {over.missed.map((m) => <li key={m.id}><span className="emc-missed__e">{m.emojis}</span><b dir="auto">{m.title}</b></li>)}
              </ul>
            </div>
          )}
          <div className="emc-row">
            <Button icon={RotateCcw} onClick={start}>العب تاني</Button>
            <Button variant="secondary" icon={Home} onClick={backToMenu}>القايمة</Button>
          </div>
        </div>
      )}
    </div>
  );
}
