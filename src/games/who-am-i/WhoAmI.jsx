import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2, VolumeX, RotateCcw, Trophy, Flame, Timer, Home, UserRoundSearch, Target, Check, Eye, Lightbulb, Send, ArrowLeft, Flag, Infinity as InfIcon,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../reverse-the-song/reverse-the-song.css';
import './who-am-i.css';
import {
  DIFFS, MODES, MAX_CLUES, CLUE_POINTS, ROUND_TIME, HINT_COST, WRONG_PENALTY,
  poolFor, buildDeck, refill, isCorrect, roundScore, hintText,
} from './logic.js';
import { CATEGORIES, WHO_BANK } from './questions.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';

const GAME_ID = 'who-am-i';
const diffLabel = (d) => DIFFS[d]?.label ?? d;

function Seg({ value, options, onChange, label }) {
  return (
    <div className="rts-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" className={`rts-seg__btn ${String(value) === String(v) ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export default function WhoAmI() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [phase, setPhase] = useState('menu'); // menu | play | over
  const [run, setRun] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [over, setOver] = useState(null);
  const [newRecord, setNewRecord] = useState(false);
  const [guess, setGuess] = useState('');
  const [shake, setShake] = useState(0);
  const storeRef = useRef(store);
  storeRef.current = store;
  const runRef = useRef(null);
  runRef.current = run;
  const deadlineRef = useRef(0);
  const inputRef = useRef(null);

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);
  const playSfx = (name) => { if (storeRef.current.sound) sfx[name]?.(); };

  const mode = MODES[store.mode];
  const bk = bestKey(store.mode, store.diff, store.cat);
  const best = store.best[bk] ?? { score: 0, streak: 0 };
  const poolSize = poolFor(store.diff, store.cat).length;

  const finish = useCallback((r) => {
    const cur = storeRef.current;
    const key = bestKey(r.mode, r.diff, r.cat);
    const prev = cur.best[key] ?? { score: 0, streak: 0 };
    const isRecord = r.score > prev.score;
    patch({ best: { ...cur.best, [key]: { score: Math.max(prev.score, r.score), streak: Math.max(prev.streak, r.bestStreak) } } });
    setNewRecord(isRecord);
    if (cur.sound) sfx[isRecord ? 'record' : 'over']();
    if (r.results.length > 0) recordPlay(GAME_ID, r.score);
    const won = r.results.filter((x) => x.ok);
    setOver({
      score: r.score, correct: won.length, answered: r.results.length, bestStreak: r.bestStreak,
      avgClues: won.length ? (won.reduce((s, x) => s + x.clues, 0) / won.length).toFixed(1) : '—',
      missed: r.results.filter((x) => !x.ok).map((x) => x.q),
    });
    setRun(null);
    setPhase('over');
  }, [patch, recordPlay]);

  const armTimer = (timed) => {
    if (!timed) { setTimeLeft(0); return; }
    deadlineRef.current = performance.now() + ROUND_TIME * 1000;
    setTimeLeft(ROUND_TIME);
  };

  const freshRound = { shown: 1, wrong: 0, hintUsed: false, hintOpen: false, status: 'asking', gain: 0, timedOut: false, note: '' };

  const start = () => {
    const s = storeRef.current;
    const deck = buildDeck(s.diff, s.cat, MODES[s.mode].length);
    if (!deck.length) return;
    playSfx('click');
    setRun({
      mode: s.mode, diff: s.diff, cat: s.cat, timed: s.timer, deck, idx: 0, score: 0, streak: 0, bestStreak: 0, results: [], ...freshRound,
    });
    armTimer(s.timer);
    setNewRecord(false);
    setOver(null);
    setGuess('');
    setPhase('play');
  };

  const backToMenu = () => { playSfx('click'); setRun(null); setOver(null); setPhase('menu'); };

  const endRound = useCallback((r, ok, { timedOut = false, wrongExtra = 0 } = {}) => {
    const q = r.deck[r.idx];
    const streak = ok ? r.streak + 1 : 0;
    const secondsLeft = r.timed ? Math.max(0, (deadlineRef.current - performance.now()) / 1000) : 0;
    const gain = ok ? roundScore({ cluesShown: r.shown, wrong: r.wrong, hintUsed: r.hintUsed, secondsLeft, timed: r.timed, streak }) : 0;
    if (storeRef.current.sound) sfx[ok ? 'correct' : 'reveal']();
    setRun({
      ...r, wrong: r.wrong + wrongExtra, status: ok ? 'correct' : 'revealed', timedOut, gain, streak,
      bestStreak: Math.max(r.bestStreak, streak), score: r.score + gain,
      results: [...r.results, { q, ok, clues: r.shown }],
    });
  }, []);

  const revealClue = () => {
    const r = runRef.current;
    if (!r || r.status !== 'asking' || r.shown >= MAX_CLUES) return;
    playSfx('clue');
    setRun({ ...r, shown: r.shown + 1, note: '' });
    inputRef.current?.focus();
  };

  const useHint = () => {
    const r = runRef.current;
    if (!r || r.status !== 'asking' || r.hintOpen) return;
    playSfx('hint');
    setRun({ ...r, hintOpen: true, hintUsed: true });
  };

  const giveUp = () => { const r = runRef.current; if (r?.status === 'asking') endRound(r, false); };

  const submit = (e) => {
    e?.preventDefault();
    const r = runRef.current;
    if (!r || r.status !== 'asking') return;
    const text = guess.trim();
    if (!text) return;
    const q = r.deck[r.idx];
    if (isCorrect(q, text)) { setGuess(''); endRound(r, true); return; }
    // غلط: خصم بسيط، ولو الأدلة كلها اتكشفت الجولة بتخلص
    if (r.shown >= MAX_CLUES) { setGuess(''); endRound(r, false, { wrongExtra: 1 }); return; }
    playSfx('wrong');
    setShake((n) => n + 1);
    setRun({ ...r, wrong: r.wrong + 1, note: `مش هو! (-${WRONG_PENALTY} نقطة من الجولة دي)` });
    setGuess('');
  };

  const next = () => {
    const r = runRef.current;
    if (!r || r.status === 'asking') return;
    const lastQ = r.deck[r.idx];
    const finite = Number.isFinite(MODES[r.mode].length);
    if (finite && r.idx >= r.deck.length - 1) { finish(r); return; }
    let deck = r.deck;
    const idx = r.idx + 1;
    if (idx >= deck.length) deck = [...deck, ...refill(r.diff, r.cat, lastQ)];
    playSfx('click');
    setRun({ ...r, deck, idx, ...freshRound });
    armTimer(r.timed);
    setGuess('');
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
      if (left <= 5 && whole < lastWhole && left > 0 && storeRef.current.sound) sfx.tick();
      lastWhole = whole;
      if (left <= 0) {
        clearInterval(id);
        const r = runRef.current;
        if (r?.status === 'asking') endRound(r, false, { timedOut: true });
      }
    }, 100);
    return () => clearInterval(id);
  }, [asking, qid, endRound]);

  // التركيز على خانة الإجابة في كل جولة جديدة
  useEffect(() => { if (phase === 'play' && run?.status === 'asking') inputRef.current?.focus(); }, [phase, qid, run?.status]);

  // Enter للتالي بعد انتهاء الجولة
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      const r = runRef.current;
      if (r && r.status !== 'asking' && e.key === 'Enter') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const q = run ? run.deck[run.idx] : null;
  const pct = Math.min(100, (timeLeft / ROUND_TIME) * 100);
  const finite = run ? Number.isFinite(MODES[run.mode].length) : false;
  const done = run && run.status !== 'asking';
  const lastRound = run && finite && run.idx >= run.deck.length - 1;
  const potential = run ? Math.max(10, CLUE_POINTS[run.shown - 1] - run.wrong * WRONG_PENALTY - (run.hintUsed ? HINT_COST : 0)) : 0;

  return (
    <div className="wai">
      {phase === 'menu' && (
        <div className="wai-menu">
          <div className="panel wai-hero">
            <div className="wai-hero__mask" aria-hidden="true"><span>؟</span></div>
            <div>
              <h3>مين أنا؟</h3>
              <p>شخصية مشهورة مستخبية. بنكشف لك دليل ورا التاني، وكل دليل بتحتاجه بيقلل نقاطك. خمّن بدري تاخد أكتر. البنك فيه {WHO_BANK.length} شخصية.</p>
            </div>
          </div>

          <div className="wai-modes">
            {Object.entries(MODES).map(([id, m]) => (
              <button key={id} type="button" className={`panel wai-mode ${store.mode === id ? 'is-on' : ''}`} onClick={() => patch({ mode: id })}>
                <b>{m.label}</b>
                <span>{m.desc}</span>
              </button>
            ))}
          </div>

          <div className="panel wai-settings">
            <div className="wai-settings__row">
              <span>الصعوبة</span>
              <Seg label="الصعوبة" value={store.diff} onChange={(v) => patch({ diff: v })}
                options={Object.entries(DIFFS).map(([v, d]) => [v, d.label])} />
            </div>
            <div className="wai-settings__col">
              <span>التصنيف</span>
              <div className="wai-cats" role="group" aria-label="التصنيف">
                <button type="button" className={`wai-cat ${store.cat === 'all' ? 'is-on' : ''}`} onClick={() => patch({ cat: 'all' })}>🎲 الكل</button>
                {Object.entries(CATEGORIES).map(([id, c]) => (
                  <button key={id} type="button" className={`wai-cat ${store.cat === id ? 'is-on' : ''}`} onClick={() => patch({ cat: id })}>
                    {c.emoji} {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="wai-settings__row">
              <span>المؤقت</span>
              <Seg label="المؤقت" value={store.timer ? 'on' : 'off'} onChange={(v) => patch({ timer: v === 'on' })}
                options={[['on', 'شغال'], ['off', 'مقفول']]} />
            </div>
            <p className="wai-pool">
              {store.timer ? `${ROUND_TIME} ثانية لكل شخصية، والوقت اللي بيفضل بيزوّد النقاط. لو الوقت خلص الإجابة بتتكشف.` : 'من غير مؤقت: خد وقتك، بس مفيش بونص سرعة.'}
              {' '}المتاح بالإعدادات دي: <b>{poolSize}</b> شخصية.
              {store.mode === 'challenge' && poolSize < 10 && poolSize > 0 && <> (الجولة هتبقى {poolSize} بس)</>}
            </p>
          </div>

          {best.score > 0 && (
            <div className="panel wai-best">
              <Trophy size={16} aria-hidden="true" />
              <span>
                أفضل نتيجة في {mode.label} / {diffLabel(store.diff)}: <b>{best.score}</b> نقطة
                {best.streak > 1 && <>، أطول ستريك <b>{best.streak}</b></>}
              </span>
            </div>
          )}

          <Button size="lg" fullWidth icon={UserRoundSearch} onClick={start} disabled={poolSize === 0}>ابدأ اللعب</Button>
        </div>
      )}

      {phase === 'play' && run && q && (
        <div className="wai-game">
          <div className="panel wai-bar">
            <div className="wai-stat"><Target size={15} aria-hidden="true" /><b>{run.score}</b><span>نقطة</span></div>
            <div className={`wai-stat ${run.streak >= 3 ? 'is-hot' : ''}`}><Flame size={15} aria-hidden="true" /><b>{run.streak}</b><span>ستريك</span></div>
            <div className="wai-stat">
              <b>{run.idx + 1}</b>
              <span>{finite ? `/ ${run.deck.length}` : <InfIcon size={14} aria-label="لا نهائي" />}</span>
            </div>
            {run.timed && (
              <div className={`wai-stat wai-time ${timeLeft <= 10 && run.status === 'asking' ? 'is-low' : ''}`}>
                <Timer size={15} aria-hidden="true" /><b>{run.status === 'asking' ? Math.ceil(timeLeft) : '—'}</b><span>ث</span>
              </div>
            )}
            <div className="wai-bar__actions">
              {!finite && <button type="button" className="btn btn--ghost btn--sm" onClick={() => finish(runRef.current)}><Flag size={15} /> إنهاء</button>}
              <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت"
                onClick={() => { playSfx('click'); patch({ sound: !storeRef.current.sound }); }}>
                {store.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={start} aria-label="من الأول"><RotateCcw size={16} /></button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={backToMenu} aria-label="القايمة"><Home size={16} /></button>
            </div>
          </div>

          {finite && <div className="wai-pbar"><i style={{ width: `${((run.idx + (done ? 1 : 0)) / run.deck.length) * 100}%` }} /></div>}
          {run.timed && <div className="wai-tbar"><i className={timeLeft <= 10 ? 'is-low' : ''} style={{ width: `${run.status === 'asking' ? pct : 0}%` }} /></div>}

          <div className={`panel wai-stage is-${run.status}`} key={q.id}>
            <div className="wai-chips">
              <span className="wai-chip">{CATEGORIES[q.category].emoji} {CATEGORIES[q.category].label}</span>
              <span className={`wai-chip wai-chip--${q.difficulty}`}>{diffLabel(q.difficulty)}</span>
            </div>

            <div className={`wai-id ${done ? 'is-open' : ''}`} aria-live="polite">
              {done
                ? <><span className="wai-id__q">{run.status === 'correct' ? '🎉' : run.timedOut ? '⏰' : '👀'}</span><b dir="auto">{q.name}</b><small dir="ltr">{q.nameEn}</small></>
                : <span className="wai-id__q wai-id__q--big">؟</span>}
            </div>

            <div className="wai-meter" aria-label={`الأدلة المكشوفة ${run.shown} من ${MAX_CLUES}`}>
              {CLUE_POINTS.map((p, i) => (
                <i key={p} className={i < run.shown ? 'is-on' : ''} />
              ))}
              {!done && <span className="wai-potential">الجولة دي بـ <b>{potential}</b> نقطة</span>}
            </div>

            <ol className="wai-clues">
              {q.clues.slice(0, run.shown).map((c, i) => (
                <li key={i} className={`wai-clue ${i === run.shown - 1 ? 'is-new' : ''}`}>
                  <span className="wai-clue__n">{i + 1}</span>
                  <span>{c}</span>
                </li>
              ))}
              {!done && run.shown < MAX_CLUES && (
                <li className="wai-clue wai-clue--locked" aria-hidden="true">
                  <span className="wai-clue__n">{run.shown + 1}</span><span>🔒 دليل لسه مستخبي</span>
                </li>
              )}
            </ol>

            {!done && run.hintOpen && <p className="wai-hint" role="status"><Lightbulb size={16} aria-hidden="true" /> {hintText(q)}</p>}

            {!done && (
              <>
                <form className="wai-form" onSubmit={submit}>
                  <input
                    key={shake}
                    ref={inputRef}
                    className={`wai-input ${run.note ? 'is-bad' : ''}`}
                    type="text"
                    dir="auto"
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    placeholder="اكتب اسمه بالعربي أو الإنجليزي"
                    aria-label="إجابتك"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck="false"
                  />
                  <Button type="submit" icon={Send} disabled={!guess.trim()}>خمّن</Button>
                </form>
                {run.note && <p className="wai-note" role="status">{run.note}</p>}
                {run.shown >= MAX_CLUES && !run.note && <p className="wai-note wai-note--soft">ده آخر دليل. غلطة تانية هتكشف الإجابة.</p>}
                <div className="wai-tools">
                  <button type="button" className="btn btn--secondary btn--sm" onClick={revealClue} disabled={run.shown >= MAX_CLUES}>
                    <Eye size={15} /> دليل تاني ({run.shown}/{MAX_CLUES})
                  </button>
                  <button type="button" className="btn btn--secondary btn--sm" onClick={useHint} disabled={run.hintOpen}>
                    <Lightbulb size={15} /> تلميح (-{HINT_COST})
                  </button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={giveUp}>اكشف الإجابة</button>
                </div>
              </>
            )}

            {done && (
              <div className="wai-result" role="status">
                <p className={`wai-feedback ${run.status === 'correct' ? 'is-good' : 'is-bad'}`}>
                  {run.status === 'correct'
                    ? <><Check size={18} aria-hidden="true" /> صح! بعد {run.shown} {run.shown === 1 ? 'دليل' : 'أدلة'} <span className="wai-gain">+{run.gain}</span></>
                    : run.timedOut ? 'الوقت خلص، دي الإجابة' : 'الإجابة هي:'}
                </p>
                {run.status === 'revealed' && run.shown < MAX_CLUES && (
                  <details className="wai-rest">
                    <summary>شوف باقي الأدلة</summary>
                    <ol start={run.shown + 1}>{q.clues.slice(run.shown).map((c) => <li key={c}>{c}</li>)}</ol>
                  </details>
                )}
                <Button icon={ArrowLeft} onClick={next} autoFocus>{lastRound ? 'شوف النتيجة' : 'الشخصية اللي بعدها'}</Button>
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'over' && over && (
        <div className="panel wai-over">
          <h3>{over.answered ? 'خلصت الجولة!' : 'لسه ما لعبتش'}</h3>
          {newRecord && <p className="wai-new">🏆 رقم قياسي جديد!</p>}
          <div className="wai-over__score"><b>{over.score}</b><span>نقطة</span></div>
          <div className="wai-over__stats">
            <div className="wai-stat"><Check size={15} aria-hidden="true" /><b>{over.correct}</b><span>من {over.answered} صح</span></div>
            <div className="wai-stat"><Flame size={15} aria-hidden="true" /><b>{over.bestStreak}</b><span>أطول ستريك</span></div>
            <div className="wai-stat"><Eye size={15} aria-hidden="true" /><b>{over.avgClues}</b><span>متوسط الأدلة</span></div>
          </div>
          {over.missed.length > 0 && (
            <div className="wai-missed">
              <h4>اللي فاتك</h4>
              <ul>{over.missed.map((m) => <li key={m.id}><b dir="auto">{m.name}</b><span dir="ltr">{m.nameEn}</span></li>)}</ul>
            </div>
          )}
          <div className="wai-row">
            <Button icon={RotateCcw} onClick={start}>العب تاني</Button>
            <Button variant="secondary" icon={Home} onClick={backToMenu}>القايمة</Button>
          </div>
        </div>
      )}
    </div>
  );
}
