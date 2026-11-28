import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart, Play, Home, RotateCcw, ArrowRight, ArrowLeft, SkipForward, Timer, Star, Check, X, Eye, Trophy, Settings, ChevronDown, Trash2,
} from 'lucide-react';
import { useStats } from '../../context/StatsContext.jsx';
import './couples-questions.css';
import { CATEGORIES, QUESTION_BANK } from './questions.js';
import {
  MODES, POINTS, buildDeck, poolFor, shuffle, compatibility, compatLabel, fmtTime,
} from './logic.js';
import { loadStore, saveStore } from './store.js';

const GAME_ID = 'couples-question-bank';
const DIFF_LABEL = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const TYPE_LABEL = { open: 'سؤال مفتوح', choice: 'اختار إجابتك', either: 'اختار بين اتنين', quiz: 'اختبار', dare: 'تحدي جريء' };
const byId = Object.fromEntries(QUESTION_BANK.map((q) => [q.id, q]));

function newRun(mode, cat, deck, title) {
  return {
    mode, cat, title, deck, idx: 0, answers: {}, answered: [], skipped: [], favs: [], startedAt: Date.now(),
    step: 'answer', aPick: null, aText: '', gPick: null, gText: '', judged: null,
    rounds: [], pts: [0, 0], hits: [0, 0], tries: [0, 0],
  };
}

function Options({ q, value, onPick, locked, correct, disabledPick }) {
  return (
    <div className={`cq-options ${q.type === 'either' ? 'is-either' : ''}`} role="group" aria-label="الاختيارات">
      {q.options.map((o, i) => {
        const on = value === i;
        let cls = 'cq-opt';
        if (on) cls += ' is-on';
        if (locked && correct === i) cls += ' is-correct';
        if (locked && on && correct !== i && correct !== undefined) cls += ' is-wrong';
        return (
          <button key={o} type="button" className={cls} disabled={disabledPick} onClick={() => onPick(i)} aria-pressed={on}>
            <span className="cq-opt__dot" aria-hidden="true" />{o}
          </button>
        );
      })}
    </div>
  );
}

export default function CouplesQuestions() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [phase, setPhase] = useState('menu'); // menu | play | over | favs
  const [run, setRun] = useState(null);
  const [over, setOver] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const storeRef = useRef(store);
  storeRef.current = store;

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);

  const names = [store.names[0].trim() || 'الأول', store.names[1].trim() || 'التاني'];

  // مؤقت الجلسة
  useEffect(() => {
    if (phase !== 'play' || !run) return undefined;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - run.startedAt) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase, run?.startedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = (modeId, cat = 'all', customDeck = null, title = null) => {
    const deck = customDeck ?? buildDeck(modeId, cat);
    if (!deck.length) return;
    setRun(newRun(modeId, cat, deck, title ?? MODES[modeId].title));
    setElapsed(0);
    setOver(null);
    setPhase('play');
    if (typeof window !== 'undefined') window.scrollTo?.({ top: 0 });
  };

  const toggleFav = (id) => {
    const favs = storeRef.current.favorites;
    patch({ favorites: favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id] });
    setRun((r) => {
      if (!r) return r;
      const had = r.favs.includes(id);
      return { ...r, favs: had ? r.favs.filter((x) => x !== id) : [...r.favs, id] };
    });
  };

  const finish = (r) => {
    const cur = storeRef.current;
    const guessMode = !!MODES[r.mode]?.guess;
    const answeredQs = guessMode ? r.rounds.map((x) => byId[x.id]) : r.answered.map((id) => byId[id]);
    const catCount = {};
    answeredQs.forEach((q) => { if (q) catCount[q.category] = (catCount[q.category] || 0) + 1; });
    r.favs.forEach((id) => { const q = byId[id]; if (q) catCount[q.category] = (catCount[q.category] || 0) + 0.5; });
    const topCat = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    const hits = r.hits[0] + r.hits[1];
    const tries = r.tries[0] + r.tries[1];
    const compat = compatibility(hits, tries);
    const score = guessMode
      ? (MODES[r.mode].points ? r.pts[0] + r.pts[1] : hits)
      : r.answered.reduce((s, id) => s + POINTS[byId[id].difficulty], 0);
    const byCat = { ...cur.stats.byCat };
    answeredQs.forEach((q) => { if (q) byCat[q.category] = (byCat[q.category] || 0) + 1; });
    const answered = guessMode ? r.rounds.length : r.answered.length;
    patch({
      stats: {
        ...cur.stats,
        sessions: cur.stats.sessions + (answered ? 1 : 0),
        answered: cur.stats.answered + answered,
        skipped: cur.stats.skipped + r.skipped.length,
        correct: cur.stats.correct + hits,
        guesses: cur.stats.guesses + tries,
        byCat,
        bestCompat: r.mode === 'who' && tries ? Math.max(cur.stats.bestCompat, compat) : cur.stats.bestCompat,
      },
    });
    if (answered) recordPlay(GAME_ID, guessMode ? hits : score);
    setOver({
      mode: r.mode, cat: r.cat, title: r.title, answered, skipped: r.skipped.length, topCat, hits, tries, compat, score, guessMode,
      time: Math.floor((Date.now() - r.startedAt) / 1000), pts: r.pts, hitsBy: r.hits, triesBy: r.tries,
      total: r.deck.length, scoring: cur.scoring || guessMode, favs: r.favs.length,
    });
    setRun(null);
    setPhase('over');
  };

  const home = () => { setRun(null); setOver(null); setPhase('menu'); };
  const restart = () => { if (run) start(run.mode, run.cat, run.mode === 'favs' ? shuffle(run.deck) : null, run.title); };

  // ---- التنقل ----
  const advance = (r, patchR) => {
    const n = { ...r, ...patchR };
    if (n.idx + 1 >= n.deck.length) { finish(n); return; }
    setRun({ ...n, idx: n.idx + 1, step: 'answer', aPick: null, aText: '', gPick: null, gText: '', judged: null });
  };
  const goNext = () => {
    const q = run.deck[run.idx];
    const answered = run.answered.includes(q.id) ? run.answered : [...run.answered, q.id];
    advance(run, { answered, skipped: run.skipped.filter((x) => x !== q.id) });
  };
  const goSkip = () => {
    const q = run.deck[run.idx];
    advance(run, {
      skipped: run.skipped.includes(q.id) ? run.skipped : [...run.skipped, q.id],
      answered: run.answered.filter((x) => x !== q.id),
    });
  };
  const goPrev = () => {
    if (run.idx > 0) setRun({ ...run, idx: run.idx - 1 });
  };
  const setAnswer = (id, p) => setRun((r) => ({ ...r, answers: { ...r.answers, [id]: { ...(r.answers[id] || {}), ...p } } }));

  const endNow = () => {
    const guessMode = !!MODES[run.mode].guess;
    const n = guessMode ? run.rounds.length : run.answered.length;
    if (n === 0) home(); else finish(run);
  };

  // ---- أوضاع التخمين ----
  const answererIdx = run ? run.idx % 2 : 0;
  const guesserIdx = 1 - answererIdx;
  const finishRound = (ok) => {
    const q = run.deck[run.idx];
    const g = guesserIdx;
    const pts = [...run.pts]; const hits = [...run.hits]; const tries = [...run.tries];
    tries[g] += 1;
    if (ok) { hits[g] += 1; if (MODES[run.mode].points) pts[g] += POINTS[q.difficulty]; }
    advance(run, { rounds: [...run.rounds, { id: q.id, ok, who: g }], pts, hits, tries });
  };

  const pool = poolFor('random').length;
  const favs = store.favorites.filter((id) => byId[id]);
  const favQs = favs.map((id) => byId[id]);
  const counts = useMemo(() => Object.fromEntries(Object.keys(CATEGORIES).map((c) => [c, QUESTION_BANK.filter((q) => q.category === c).length])), []);

  // ================= الشاشة الرئيسية =================
  if (phase === 'menu') {
    return (
      <div className="cq" dir="rtl">
        <section className="cq-hero">
          <div className="cq-hero__hearts" aria-hidden="true">💞</div>
          <h3>بنك أسئلة المرتبطين</h3>
          <p>أسئلة بتقرّبكم من بعض: تضحكوا، تفتكروا، وتكتشفوا حاجات جديدة. من غير تسجيل ومن غير إجابات إجبارية.</p>
          <button type="button" className="cq-start" onClick={() => start('random')}>
            <Play size={22} aria-hidden="true" /> ابدأ اللعب
          </button>
          <small>{pool}+ سؤال بالعامية المصرية · {Object.keys(CATEGORIES).length} تصنيفات · ٧ أوضاع</small>
        </section>

        <section className="cq-section">
          <h4>التصنيفات</h4>
          <div className="cq-cats">
            {Object.entries(CATEGORIES).map(([id, c]) => (
              <button key={id} type="button" className="cq-cat" onClick={() => start('category', id)} data-cat={id}>
                <span className="cq-cat__emoji" aria-hidden="true">{c.emoji}</span>
                <span className="cq-cat__name">{c.label}</span>
                <small>{counts[id]} سؤال</small>
              </button>
            ))}
          </div>
        </section>

        <section className="cq-section">
          <h4>الأوضاع</h4>
          <div className="cq-modes">
            {Object.entries(MODES).filter(([id]) => id !== 'category').map(([id, m]) => (
              <button key={id} type="button" className="cq-mode" onClick={() => start(id)} data-mode={id}>
                <span className="cq-mode__emoji" aria-hidden="true">{m.emoji}</span>
                <span className="cq-mode__text"><b>{m.title}</b><small>{m.desc}</small></span>
              </button>
            ))}
          </div>
        </section>

        <section className="cq-section cq-row">
          <button type="button" className="cq-chip-btn" onClick={() => setPhase('favs')}>
            <Heart size={18} aria-hidden="true" /> المفضلة ({favs.length})
          </button>
          <button type="button" className="cq-chip-btn" onClick={() => setShowSettings((v) => !v)} aria-expanded={showSettings}>
            <Settings size={18} aria-hidden="true" /> الإعدادات <ChevronDown size={16} className={showSettings ? 'is-flipped' : ''} aria-hidden="true" />
          </button>
        </section>

        {showSettings && (
          <section className="cq-panel cq-settings">
            <label className="cq-switch">
              <input type="checkbox" checked={store.scoring} onChange={(e) => patch({ scoring: e.target.checked })} />
              <span>احسب النقاط في الأوضاع العادية</span>
            </label>
            <div className="cq-names">
              <label>اسم الشريك الأول<input type="text" maxLength={14} value={store.names[0]} placeholder="الأول" onChange={(e) => patch({ names: [e.target.value, store.names[1]] })} /></label>
              <label>اسم الشريك التاني<input type="text" maxLength={14} value={store.names[1]} placeholder="التاني" onChange={(e) => patch({ names: [store.names[0], e.target.value] })} /></label>
            </div>
            <div className="cq-statgrid">
              <div><b>{store.stats.sessions}</b><span>جلسة</span></div>
              <div><b>{store.stats.answered}</b><span>سؤال اتجاوب</span></div>
              <div><b>{store.stats.correct}/{store.stats.guesses}</b><span>تخمين صح</span></div>
              <div><b>{store.stats.bestCompat}%</b><span>أعلى توافق</span></div>
            </div>
          </section>
        )}
      </div>
    );
  }

  // ================= المفضلة =================
  if (phase === 'favs') {
    return (
      <div className="cq" dir="rtl">
        <div className="cq-top"><button type="button" className="cq-icon" onClick={home} aria-label="رجوع"><ArrowRight size={20} /></button><h4 className="cq-top__title">أسئلتكم المفضلة</h4></div>
        {favQs.length === 0 ? (
          <div className="cq-panel cq-empty"><span aria-hidden="true">🤍</span><p>لسه مفيش أسئلة مفضلة. دوس على القلب في أي سؤال تحبه وهيظهر هنا.</p></div>
        ) : (
          <>
            <button type="button" className="cq-primary" onClick={() => start('favs', 'all', shuffle(favQs), 'المفضلة')}><Play size={20} aria-hidden="true" /> العبوا بالمفضلة</button>
            <ul className="cq-favlist">
              {favQs.map((q) => (
                <li key={q.id} className="cq-panel">
                  <div><small>{CATEGORIES[q.category].emoji} {CATEGORIES[q.category].label}</small><p>{q.text}</p></div>
                  <button type="button" className="cq-icon" aria-label="شيل من المفضلة" onClick={() => toggleFav(q.id)}><Trash2 size={18} /></button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }

  // ================= النتيجة =================
  if (phase === 'over' && over) {
    const topCat = over.topCat ? CATEGORIES[over.topCat] : null;
    return (
      <div className="cq" dir="rtl">
        <section className="cq-hero cq-over">
          <div className="cq-hero__hearts" aria-hidden="true">{over.mode === 'who' ? '🏆' : '🎉'}</div>
          <h3>خلصتوا الجلسة!</h3>
          <p>{over.title}</p>
          {over.mode === 'who' && (
            <div className="cq-compat" aria-label="نسبة التوافق">
              <b>{over.compat}%</b><span>{compatLabel(over.compat)}</span>
            </div>
          )}
        </section>
        <div className="cq-statgrid cq-resultgrid">
          <div><b>{over.answered}</b><span>أسئلة اتجاوبت</span></div>
          <div><b>{over.skipped}</b><span>أسئلة اتخطت</span></div>
          <div><b>{fmtTime(over.time)}</b><span>مدة الجلسة</span></div>
          <div><b>{over.favs}</b><span>أسئلة في المفضلة</span></div>
          {over.guessMode && <div><b>{over.hits} / {over.tries}</b><span>تخمينات صح</span></div>}
          {over.scoring && <div><b>{over.score}</b><span>النقاط</span></div>}
        </div>
        {over.guessMode && over.mode === 'who' && (
          <div className="cq-panel cq-board">
            {[0, 1].map((i) => (
              <div key={i}><span>{names[i]}</span><b>{over.pts[i]} نقطة</b><small>{over.hitsBy[i]} من {over.triesBy[i]} تخمين صح</small></div>
            ))}
          </div>
        )}
        <div className="cq-panel cq-fav">
          <span aria-hidden="true">{topCat ? topCat.emoji : '💗'}</span>
          <div><small>التصنيف المفضل</small><b>{topCat ? topCat.label : 'لسه مفيش'}</b></div>
        </div>
        <button type="button" className="cq-primary" onClick={() => start(over.mode === 'favs' ? 'random' : over.mode, over.mode === 'category' ? (over.cat ?? 'love') : 'all')}><RotateCcw size={20} aria-hidden="true" /> العب مرة أخرى</button>
        <button type="button" className="cq-secondary" onClick={home}><Home size={20} aria-hidden="true" /> العودة للرئيسية</button>
      </div>
    );
  }

  // ================= شاشة السؤال =================
  if (phase !== 'play' || !run) return null;
  const q = run.deck[run.idx];
  const cat = CATEGORIES[q.category];
  const mode = MODES[run.mode] ?? MODES.random;
  const total = run.deck.length;
  const finite = Number.isFinite(mode.length) || run.mode === 'favs' || total < 400;
  const isFav = store.favorites.includes(q.id);
  const ans = run.answers[q.id] || {};
  const guess = !!mode.guess;
  const score = guess ? (mode.points ? run.pts[0] + run.pts[1] : run.hits[0] + run.hits[1])
    : run.answered.reduce((s, id) => s + POINTS[byId[id].difficulty], 0);
  const opts = q.options;
  const progress = Math.round((run.idx / total) * 100);

  const card = (children, extra = '') => (
    <div className={`cq-card ${extra}`} key={`${q.id}-${run.step}`} data-cat={q.category}>
      <div className="cq-card__top">
        <span className="cq-badge">{cat.emoji} {cat.label}</span>
        <button type="button" className={`cq-fav-btn ${isFav ? 'is-on' : ''}`} onClick={() => toggleFav(q.id)} aria-pressed={isFav} aria-label={isFav ? 'شيل من المفضلة' : 'ضيف للمفضلة'}>
          <Heart size={22} fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>
      <div className="cq-meta"><span>{TYPE_LABEL[q.type]}</span><span className={`cq-diff is-${q.difficulty}`}>{DIFF_LABEL[q.difficulty]}</span></div>
      {children}
    </div>
  );

  let body;
  if (!guess) {
    const quizDone = q.type === 'quiz' && ans.pick !== undefined;
    body = card(
      <>
        <h2 className="cq-q">{q.text}</h2>
        {q.instructions && <p className="cq-hint">💡 {q.instructions}</p>}
        {opts && <Options q={q} value={ans.pick} locked={quizDone} correct={q.type === 'quiz' ? q.answer : undefined} onPick={(i) => setAnswer(q.id, { pick: i })} disabledPick={quizDone} />}
        {quizDone && (
          <div className="cq-explain">
            <span className={`cq-tag ${q.tag === 'علمي' ? 'is-sci' : 'is-fun'}`}>{q.tag === 'علمي' ? '🔬 معلومة علمية' : '🎈 للتسلية بس، مش علم'}</span>
            <p>{ans.pick === q.answer ? 'إجابة صح! ' : 'مش دي. '}{q.explanation}</p>
          </div>
        )}
        {(q.type === 'open' || q.type === 'choice' || q.type === 'dare') && (
          <textarea className="cq-input" rows={3} maxLength={400} placeholder="اكتب إجابتك هنا لو حابب (اختياري)" value={ans.text || ''} onChange={(e) => setAnswer(q.id, { text: e.target.value })} aria-label="إجابتك" />
        )}
        {q.followUp && <details className="cq-follow"><summary>سؤال إضافي</summary><p>{q.followUp}</p></details>}
      </>,
    );
  } else {
    const A = names[answererIdx]; const G = names[guesserIdx];
    const isChoice = !!opts;
    const aTxt = isChoice ? opts[run.aPick] : (run.aText.trim() || 'قالها بصوته');
    const gTxt = isChoice ? opts[run.gPick] : (run.gText.trim() || 'قالها بصوته');
    const autoOk = isChoice ? run.aPick === run.gPick : null;
    if (run.step === 'answer') {
      body = card(
        <>
          <p className="cq-turn">دور <b>{A}</b> يجاوب عن نفسه. <b>{G}</b> يبعد عينه عن الشاشة 🙈</p>
          <h2 className="cq-q">{q.text}</h2>
          {isChoice
            ? <Options q={q} value={run.aPick} onPick={(i) => setRun({ ...run, aPick: i })} />
            : <textarea className="cq-input" rows={3} maxLength={300} placeholder="اكتب إجابتك (أو اتخطى الكتابة وقولها بعدين)" value={run.aText} onChange={(e) => setRun({ ...run, aText: e.target.value })} aria-label="إجابتك" />}
        </>,
      );
    } else if (run.step === 'guess') {
      body = card(
        <>
          <p className="cq-turn">دور <b>{G}</b> يخمّن إجابة <b>{A}</b> 🤔</p>
          <h2 className="cq-q">{q.text}</h2>
          {isChoice
            ? <Options q={q} value={run.gPick} onPick={(i) => setRun({ ...run, gPick: i })} />
            : <textarea className="cq-input" rows={3} maxLength={300} placeholder="اكتب تخمينك (أو قوله بصوت عالي)" value={run.gText} onChange={(e) => setRun({ ...run, gText: e.target.value })} aria-label="تخمينك" />}
        </>,
      );
    } else {
      body = card(
        <>
          <h2 className="cq-q">{q.text}</h2>
          <div className="cq-reveal">
            <div><small>إجابة {A}</small><b>{aTxt}</b></div>
            <div><small>تخمين {G}</small><b>{gTxt}</b></div>
          </div>
          {isChoice && <p className={`cq-verdict ${autoOk ? 'is-ok' : 'is-no'}`}>{autoOk ? '✅ خمّن صح!' : '❌ المرة دي لأ'}</p>}
          {!isChoice && run.judged === null && <p className="cq-turn"><b>{A}</b>، التخمين كان صح؟</p>}
          {!isChoice && run.judged !== null && <p className={`cq-verdict ${run.judged ? 'is-ok' : 'is-no'}`}>{run.judged ? '✅ خمّن صح!' : '❌ المرة دي لأ'}</p>}
        </>,
        run.judged === true || autoOk === true ? 'is-right' : '',
      );
    }
  }

  // أزرار التحكم
  let actions;
  if (!guess) {
    actions = (
      <div className="cq-actions">
        <button type="button" className="cq-next" onClick={goNext}>السؤال التالي <ArrowLeft size={22} aria-hidden="true" /></button>
        <button type="button" className="cq-btn" onClick={goPrev} disabled={run.idx === 0}><ArrowRight size={20} aria-hidden="true" /> السؤال السابق</button>
        <button type="button" className="cq-btn" onClick={goSkip}><SkipForward size={20} aria-hidden="true" /> تخطي السؤال</button>
      </div>
    );
  } else {
    const isChoice = !!opts;
    let main;
    if (run.step === 'answer') {
      main = <button type="button" className="cq-next" disabled={isChoice && run.aPick === null} onClick={() => setRun({ ...run, step: 'guess' })}>تم، ادّي الموبايل للشريك <ArrowLeft size={22} aria-hidden="true" /></button>;
    } else if (run.step === 'guess') {
      main = <button type="button" className="cq-next" disabled={isChoice && run.gPick === null} onClick={() => setRun({ ...run, step: 'reveal' })}><Eye size={22} aria-hidden="true" /> اكشف الإجابة</button>;
    } else if (isChoice) {
      main = <button type="button" className="cq-next" onClick={() => finishRound(run.aPick === run.gPick)}>السؤال التالي <ArrowLeft size={22} aria-hidden="true" /></button>;
    } else if (run.judged === null) {
      main = (
        <div className="cq-judge">
          <button type="button" className="cq-next is-yes" onClick={() => setRun({ ...run, judged: true })}><Check size={22} aria-hidden="true" /> خمّن صح</button>
          <button type="button" className="cq-next is-no" onClick={() => setRun({ ...run, judged: false })}><X size={22} aria-hidden="true" /> لأ</button>
        </div>
      );
    } else {
      main = <button type="button" className="cq-next" onClick={() => finishRound(run.judged)}>السؤال التالي <ArrowLeft size={22} aria-hidden="true" /></button>;
    }
    actions = (
      <div className="cq-actions">
        {main}
        <button type="button" className="cq-btn" onClick={goPrev} disabled><ArrowRight size={20} aria-hidden="true" /> السؤال السابق</button>
        <button type="button" className="cq-btn" onClick={goSkip}><SkipForward size={20} aria-hidden="true" /> تخطي السؤال</button>
      </div>
    );
  }

  const showScore = guess ? true : store.scoring;
  return (
    <div className="cq" dir="rtl">
      <div className="cq-top">
        <button type="button" className="cq-icon" onClick={home} aria-label="العودة للرئيسية"><Home size={20} /></button>
        <div className="cq-pills">
          <span className="cq-counter" aria-label="رقم السؤال">{finite ? `${run.idx + 1} / ${total}` : `السؤال ${run.idx + 1}`}</span>
          <span className="cq-pill"><Timer size={15} aria-hidden="true" /> {fmtTime(elapsed)}</span>
          {showScore && <span className="cq-pill"><Star size={15} aria-hidden="true" /> {score}</span>}
        </div>
        <button type="button" className="cq-icon" onClick={restart} aria-label="ابدأ من الأول"><RotateCcw size={19} /></button>
      </div>
      <div className="cq-modebar"><b>{run.title}</b>{run.mode === 'category' && <span>{cat.label}</span>}{guess && mode.points && <span>{names[0]} {run.pts[0]} · {names[1]} {run.pts[1]}</span>}</div>
      <div className="cq-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${progress}%` }} /></div>
      {body}
      {actions}
      <button type="button" className="cq-end" onClick={endNow}><Trophy size={16} aria-hidden="true" /> إنهاء وعرض النتيجة</button>
    </div>
  );
}
