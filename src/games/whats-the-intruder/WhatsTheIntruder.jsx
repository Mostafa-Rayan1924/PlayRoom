import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2, VolumeX, RotateCcw, Trophy, Flame, Timer, Heart, Home, ArrowLeft, ScanSearch, Target, Check, X, Infinity as InfIcon,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../reverse-the-song/reverse-the-song.css';
import './whats-the-intruder.css';
import { DIFFS, MODES, diffLabel, poolFor, buildDeck, refill, isIntruder, scoreAnswer } from './logic.js';
import { QUESTIONS } from './questions.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';

const GAME_ID = 'whats-the-intruder';

function Seg({ value, options, onChange, label }) {
  return (
    <div className="rts-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" className={`rts-seg__btn ${String(value) === String(v) ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export default function WhatsTheIntruder() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [phase, setPhase] = useState('menu'); // menu | play | over
  const [run, setRun] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [over, setOver] = useState(null);
  const [newRecord, setNewRecord] = useState(false);
  const storeRef = useRef(store);
  storeRef.current = store;
  const runRef = useRef(null);
  runRef.current = run;
  const deadlineRef = useRef(0);

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);
  const playSfx = (name) => { if (storeRef.current.sound) sfx[name]?.(); };

  const mode = MODES[store.mode];
  const bk = bestKey(store.mode, store.diff);
  const best = store.best[bk] ?? { score: 0, streak: 0 };
  const poolSize = poolFor(store.diff).length;

  const finish = useCallback((r) => {
    const cur = storeRef.current;
    const key = bestKey(r.mode, r.diff);
    const prev = cur.best[key] ?? { score: 0, streak: 0 };
    const isRecord = r.score > prev.score;
    patch({ best: { ...cur.best, [key]: { score: Math.max(prev.score, r.score), streak: Math.max(prev.streak, r.bestStreak) } } });
    setNewRecord(isRecord);
    if (cur.sound) sfx[isRecord ? 'record' : 'over']();
    recordPlay(GAME_ID, r.score);
    setOver({
      score: r.score, correct: r.correct, answered: r.results.length, bestStreak: r.bestStreak,
      livesOut: r.maxLives > 0 && r.lives === 0,
      missed: r.results.filter((x) => !x.ok).map((x) => x.q),
    });
    setRun(null);
    setPhase('over');
  }, [patch, recordPlay]);

  const armTimer = (q, timed) => {
    if (!timed) { setTimeLeft(0); return; }
    const t = DIFFS[q.difficulty].time;
    deadlineRef.current = performance.now() + t * 1000;
    setTimeLeft(t);
  };

  const start = () => {
    const s = storeRef.current;
    const m = MODES[s.mode];
    const deck = buildDeck(s.diff, m.length);
    if (!deck.length) return;
    playSfx('click');
    const r = {
      mode: s.mode, diff: s.diff, timed: s.timer, deck, idx: 0, score: 0, streak: 0, bestStreak: 0, correct: 0,
      lives: m.lives, maxLives: m.lives, status: 'asking', picked: null, gain: 0, timedOut: false, results: [],
    };
    setRun(r);
    armTimer(deck[0], s.timer);
    setNewRecord(false);
    setOver(null);
    setPhase('play');
  };

  const backToMenu = () => { playSfx('click'); setRun(null); setOver(null); setPhase('menu'); };

  /** اختيار عنصر (index) أو انتهاء الوقت (null) */
  const answer = useCallback((index, timedOut = false) => {
    const r = runRef.current;
    if (!r || r.status !== 'asking') return;
    const q = r.deck[r.idx];
    const ok = !timedOut && isIntruder(q, index);
    const streak = ok ? r.streak + 1 : 0;
    const secondsLeft = r.timed ? Math.max(0, (deadlineRef.current - performance.now()) / 1000) : 0;
    const gain = ok ? scoreAnswer({ difficulty: q.difficulty, secondsLeft, timed: r.timed, streak }) : 0;
    const lives = !ok && r.maxLives > 0 ? Math.max(0, r.lives - 1) : r.lives;
    if (storeRef.current.sound) sfx[ok ? 'correct' : 'wrong']();
    setRun({
      ...r, status: ok ? 'correct' : 'wrong', picked: timedOut ? null : index, timedOut, gain, lives, streak,
      bestStreak: Math.max(r.bestStreak, streak), score: r.score + gain, correct: r.correct + (ok ? 1 : 0),
      results: [...r.results, { q, ok }],
    });
  }, []);

  const next = () => {
    const r = runRef.current;
    if (!r || r.status === 'asking') return;
    const lastQ = r.deck[r.idx];
    const finite = Number.isFinite(MODES[r.mode].length);
    const outOfLives = r.maxLives > 0 && r.lives === 0;
    if (outOfLives || (finite && r.idx >= r.deck.length - 1)) { finish(r); return; }
    let deck = r.deck;
    let idx = r.idx + 1;
    if (idx >= deck.length) { deck = [...deck, ...refill(r.diff, lastQ)]; }
    playSfx('click');
    const nr = { ...r, deck, idx, status: 'asking', picked: null, gain: 0, timedOut: false };
    setRun(nr);
    armTimer(deck[idx], r.timed);
  };

  // المؤقت
  const asking = phase === 'play' && run?.status === 'asking' && run?.timed;
  const qid = run?.deck[run.idx]?.id;
  useEffect(() => {
    if (!asking) return undefined;
    let lastWhole = Infinity;
    const id = setInterval(() => {
      const left = Math.max(0, (deadlineRef.current - performance.now()) / 1000);
      setTimeLeft(left);
      const whole = Math.ceil(left);
      if (left <= 3 && whole < lastWhole && left > 0 && storeRef.current.sound) sfx.tick();
      lastWhole = whole;
      if (left <= 0) { clearInterval(id); answer(null, true); }
    }, 100);
    return () => clearInterval(id);
  }, [asking, qid, answer]);

  // اختصارات الكيبورد: ١-٦ للاختيار، Enter للتالي
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      const r = runRef.current;
      if (!r) return;
      if (r.status === 'asking') {
        const n = Number(e.key);
        if (n >= 1 && n <= r.deck[r.idx].items.length) answer(n - 1);
      } else if (e.key === 'Enter') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const q = run ? run.deck[run.idx] : null;
  const total = q ? DIFFS[q.difficulty].time : 1;
  const pct = Math.min(100, (timeLeft / total) * 100);
  const finite = run ? Number.isFinite(MODES[run.mode].length) : false;

  return (
    <div className="int">
      {phase === 'menu' && (
        <div className="int-menu">
          <div className="panel int-hero">
            <div className="int-hero__demo" aria-hidden="true">
              <span>🍎</span><span>🍌</span><span>🍊</span><span className="is-odd">🚗</span>
            </div>
            <h3>مين الغريب؟</h3>
            <p>كام حاجة بينهم رابط واحد، وحاجة واحدة بس مش منهم. دوس عليها قبل الوقت ما يخلص. البنك فيه {QUESTIONS.length} سؤال.</p>
          </div>

          <div className="int-modes">
            {Object.entries(MODES).map(([id, m]) => (
              <button key={id} type="button" className={`panel int-mode ${store.mode === id ? 'is-on' : ''}`} onClick={() => patch({ mode: id })}>
                <b>{m.label}</b>
                <span>{m.desc}</span>
              </button>
            ))}
          </div>

          <div className="panel int-settings">
            <div className="int-settings__row">
              <span>الصعوبة</span>
              <Seg label="الصعوبة" value={store.diff} onChange={(v) => patch({ diff: v })}
                options={Object.entries(DIFFS).map(([v, d]) => [v, d.label])} />
            </div>
            <div className="int-settings__row">
              <span>المؤقت</span>
              <Seg label="المؤقت" value={store.timer ? 'on' : 'off'} onChange={(v) => patch({ timer: v === 'on' })}
                options={[['on', 'شغال'], ['off', 'مقفول']]} />
            </div>
            <p className="int-pool">
              {store.timer
                ? <>المؤقت لكل سؤال: {DIFFS[store.diff === 'mixed' ? 'medium' : store.diff].time} ثانية تقريباً (حسب صعوبة السؤال)، والوقت اللي بيفضل بيزوّد النقاط.</>
                : 'من غير مؤقت: خد وقتك، بس مفيش بونص سرعة.'}
              {' '}المتاح بالإعدادات دي: <b>{poolSize}</b> سؤال.
            </p>
          </div>

          {best.score > 0 && (
            <div className="panel int-best">
              <Trophy size={16} aria-hidden="true" />
              <span>
                أفضل نتيجة في {mode.label} / {DIFFS[store.diff].label}: <b>{best.score}</b> نقطة
                {best.streak > 1 && <>، أطول ستريك <b>{best.streak}</b></>}
              </span>
            </div>
          )}

          <Button size="lg" fullWidth icon={ScanSearch} onClick={start}>ابدأ اللعب</Button>
        </div>
      )}

      {phase === 'play' && run && q && (
        <div className="int-game">
          <div className="panel int-bar">
            <div className="int-stat"><Target size={15} aria-hidden="true" /><b>{run.score}</b><span>نقطة</span></div>
            <div className={`int-stat ${run.streak >= 3 ? 'is-hot' : ''}`}><Flame size={15} aria-hidden="true" /><b>{run.streak}</b><span>ستريك</span></div>
            {run.maxLives > 0 && (
              <div className="int-stat int-lives" aria-label={`القلوب ${run.lives}`}>
                {Array.from({ length: run.maxLives }, (_, i) => (
                  <Heart key={i} size={16} aria-hidden="true" className={i < run.lives ? 'is-on' : 'is-off'} fill="currentColor" />
                ))}
              </div>
            )}
            <div className="int-stat">
              <b>{run.idx + 1}</b>
              <span>{finite ? `/ ${run.deck.length}` : <InfIcon size={14} aria-label="لا نهائي" />}</span>
            </div>
            {run.timed && (
              <div className={`int-stat int-time ${timeLeft <= 5 && run.status === 'asking' ? 'is-low' : ''}`}>
                <Timer size={15} aria-hidden="true" /><b>{run.status === 'asking' ? Math.ceil(timeLeft) : '—'}</b><span>ث</span>
              </div>
            )}
            <div className="int-bar__actions">
              <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت"
                onClick={() => { playSfx('click'); patch({ sound: !storeRef.current.sound }); }}>
                {store.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={start} aria-label="من الأول"><RotateCcw size={16} /></button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={backToMenu} aria-label="القايمة"><Home size={16} /></button>
            </div>
          </div>

          {finite && <div className="int-pbar"><i style={{ width: `${((run.idx + (run.status === 'asking' ? 0 : 1)) / run.deck.length) * 100}%` }} /></div>}
          {run.timed && <div className="int-tbar"><i className={timeLeft <= 5 ? 'is-low' : ''} style={{ width: `${run.status === 'asking' ? pct : 0}%` }} /></div>}

          <div className={`panel int-card is-${run.status}`} key={q.id}>
            <div className="int-chips">
              <span className="int-chip">{q.category}</span>
              <span className={`int-chip int-chip--${q.difficulty}`}>{diffLabel(q.difficulty)}</span>
            </div>
            <h3 className="int-q">إيه الحاجة الغريبة؟</h3>

            <div className={`int-grid int-grid--${q.items.length}`} role="group" aria-label="الاختيارات">
              {q.items.map((it, i) => {
                const done = run.status !== 'asking';
                const isRight = done && i === q.intruder;
                const isWrong = done && i === run.picked && i !== q.intruder;
                return (
                  <button
                    key={`${q.id}-${i}`}
                    type="button"
                    data-testid={`opt-${i}`}
                    className={`int-opt ${isRight ? 'is-right' : ''} ${isWrong ? 'is-wrong' : ''} ${done && !isRight && !isWrong ? 'is-dim' : ''}`}
                    style={{ animationDelay: `${i * 55}ms` }}
                    disabled={done}
                    onClick={() => answer(i)}
                  >
                    <kbd>{i + 1}</kbd>
                    <span dir="auto">{it}</span>
                    {isRight && <Check size={18} aria-hidden="true" className="int-opt__mark" />}
                    {isWrong && <X size={18} aria-hidden="true" className="int-opt__mark" />}
                  </button>
                );
              })}
            </div>

            {run.status !== 'asking' && (
              <div className="int-result" role="status">
                <p className={`int-feedback ${run.status === 'correct' ? 'is-good' : 'is-bad'}`}>
                  {run.status === 'correct' ? <><Check size={18} aria-hidden="true" /> صح! 🎉</>
                    : run.timedOut ? '⏰ الوقت خلص' : <><X size={18} aria-hidden="true" /> غلط</>}
                  {run.status === 'correct' && <span className="int-gain">+{run.gain}</span>}
                </p>
                <p className="int-expl"><b dir="auto">{q.items[q.intruder]}</b> هو الغريب. {q.explanation}</p>
                <Button icon={ArrowLeft} onClick={next} autoFocus>
                  {(run.maxLives > 0 && run.lives === 0) || (finite && run.idx >= run.deck.length - 1) ? 'شوف النتيجة' : 'السؤال اللي بعده'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'over' && over && (
        <div className="panel int-over">
          <h3>{over.livesOut ? 'القلوب خلصت!' : 'خلصت الجولة!'}</h3>
          {newRecord && <p className="int-new">🏆 رقم قياسي جديد!</p>}
          <div className="int-over__score"><b>{over.score}</b><span>نقطة</span></div>
          <div className="int-over__stats">
            <div className="int-stat"><Check size={15} aria-hidden="true" /><b>{over.correct}</b><span>من {over.answered} صح</span></div>
            <div className="int-stat"><Flame size={15} aria-hidden="true" /><b>{over.bestStreak}</b><span>أطول ستريك</span></div>
            <div className="int-stat"><Target size={15} aria-hidden="true" /><b>{over.answered ? Math.round((over.correct / over.answered) * 100) : 0}%</b><span>دقة</span></div>
          </div>
          {over.missed.length > 0 && (
            <div className="int-missed">
              <h4>اللي فاتك</h4>
              <ul>
                {over.missed.map((m) => (
                  <li key={m.id}><b dir="auto">{m.items[m.intruder]}</b><span>{m.explanation}</span></li>
                ))}
              </ul>
            </div>
          )}
          <div className="int-row">
            <Button icon={RotateCcw} onClick={start}>العب تاني</Button>
            <Button variant="secondary" icon={Home} onClick={backToMenu}>القايمة</Button>
          </div>
        </div>
      )}
    </div>
  );
}
