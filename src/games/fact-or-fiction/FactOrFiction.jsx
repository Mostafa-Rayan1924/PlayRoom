import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2, VolumeX, Pause, Play, RotateCcw, Home, Settings, Check, X, Heart, Flame, Trophy, ArrowLeft, ArrowRight, Scale, BookOpen, ChevronDown, ExternalLink,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import './fact-or-fiction.css';
import { CATEGORIES, FOF_BANK } from './questions.js';
import {
  MODES, DIFFS, TIMER_OPTIONS, START_LIVES, poolFor, buildDeck, isCorrect, scoreFor, accuracy,
} from './logic.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';
import { STR } from './strings.js';

const GAME_ID = 'fact-or-fiction';

function Seg({ value, options, onChange, label }) {
  return (
    <div className="fof-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" className={`fof-seg__btn ${String(value) === String(v) ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export default function FactOrFiction() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [tab, setTab] = useState('play');
  const [showSettings, setShowSettings] = useState(false);
  const [phase, setPhase] = useState('menu'); // menu | play | over
  const [run, setRun] = useState(null);
  const [over, setOver] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const storeRef = useRef(store);
  storeRef.current = store;
  const runRef = useRef(null);
  runRef.current = run;
  const deadlineRef = useRef(0);
  const remainingRef = useRef(0);

  const lang = store.lang === 'en' ? 'en' : 'ar';
  const t = STR[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const Next = lang === 'ar' ? ArrowLeft : ArrowRight;

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);
  const playSfx = (name) => { if (storeRef.current.sound) sfx[name]?.(); };

  const catName = (id) => (lang === 'ar' ? CATEGORIES[id].label : CATEGORIES[id].en);
  const poolSize = poolFor(store.diff, store.cat).length;
  const modeLen = MODES[store.mode].length;
  const summary = `${Number.isFinite(modeLen) ? t.qCount(Math.min(modeLen, poolSize)) : t.modes[store.mode][0]} · ${t.diffs[store.diff]} · ${store.cat === 'all' ? t.allCats : catName(store.cat)}`;

  const setMode = (m) => {
    const p = { mode: m };
    if (m === 'category' && store.cat === 'all') p.cat = 'sci';
    patch(p);
  };
  const setCat = (c) => {
    const p = { cat: c };
    if (c === 'all' && store.mode === 'category') p.mode = 'quick20';
    patch(p);
  };

  const finish = useCallback((r, reason) => {
    const cur = storeRef.current;
    const key = bestKey(r.mode, r.diff, r.cat);
    const prev = cur.best[key] ?? { score: 0, streak: 0 };
    const isRecord = r.score > prev.score;
    const correct = r.answers.filter((a) => a.ok).length;
    const byCat = { ...cur.stats.byCat };
    r.answers.forEach((a) => {
      const c = byCat[a.q.category] ?? [0, 0];
      byCat[a.q.category] = [c[0] + 1, c[1] + (a.ok ? 1 : 0)];
    });
    const stats = {
      games: cur.stats.games + (r.answers.length ? 1 : 0),
      answered: cur.stats.answered + r.answers.length,
      correct: cur.stats.correct + correct,
      bestStreak: Math.max(cur.stats.bestStreak, r.bestStreak),
      byCat,
    };
    patch({ best: { ...cur.best, [key]: { score: Math.max(prev.score, r.score), streak: Math.max(prev.streak, r.bestStreak) } }, stats });
    if (cur.sound) sfx[isRecord && r.score > 0 ? 'record' : 'over']();
    if (r.answers.length > 0) recordPlay(GAME_ID, r.score);
    setOver({
      score: r.score, correct, wrong: r.answers.length - correct, answered: r.answers.length, bestStreak: r.bestStreak,
      acc: accuracy(correct, r.answers.length), answers: r.answers, reason, record: isRecord && r.score > 0,
    });
    setRun(null);
    setPaused(false);
    setReviewOpen(false);
    setPhase('over');
  }, [patch, recordPlay]);

  const armTimer = (timed, secs) => {
    if (!timed) { setTimeLeft(0); return; }
    deadlineRef.current = performance.now() + secs * 1000;
    remainingRef.current = secs;
    setTimeLeft(secs);
  };

  const start = () => {
    const s = storeRef.current;
    const deck = buildDeck(s.diff, s.cat, s.mode);
    if (!deck.length) return;
    playSfx('click');
    const lives = (MODES[s.mode].lives || s.lives) ? START_LIVES : null;
    setRun({
      mode: s.mode, diff: s.diff, cat: s.cat, timed: s.timer, secs: s.timerSecs, deck, idx: 0, score: 0, streak: 0, bestStreak: 0,
      lives, answers: [], status: 'asking', picked: null, gain: 0, timedOut: false,
    });
    armTimer(s.timer, s.timerSecs);
    setOver(null);
    setPaused(false);
    setPhase('play');
  };

  const toMenu = () => { playSfx('click'); setRun(null); setOver(null); setPaused(false); setPhase('menu'); };

  const answer = useCallback((picked, timedOut = false) => {
    const r = runRef.current;
    if (!r || r.status !== 'asking') return;
    const q = r.deck[r.idx];
    const ok = isCorrect(q, picked);
    const streak = ok ? r.streak + 1 : 0;
    const gain = scoreFor(q, picked, streak);
    if (storeRef.current.sound) sfx[ok ? 'correct' : 'wrong']();
    setRun({
      ...r, status: 'answered', picked, timedOut, gain, streak, bestStreak: Math.max(r.bestStreak, streak),
      score: r.score + gain, lives: r.lives !== null && !ok ? r.lives - 1 : r.lives,
      answers: [...r.answers, { q, picked, ok }],
    });
  }, []);

  const next = useCallback(() => {
    const r = runRef.current;
    if (!r || r.status !== 'answered') return;
    if (r.lives === 0) { finish(r, 'lives'); return; }
    if (r.idx >= r.deck.length - 1) { finish(r, Number.isFinite(MODES[r.mode].length) ? 'done' : 'exhausted'); return; }
    playSfx('flip');
    setRun({ ...r, idx: r.idx + 1, status: 'asking', picked: null, gain: 0, timedOut: false });
    armTimer(r.timed, r.secs);
  }, [finish]); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePause = () => {
    const r = runRef.current;
    if (!r) return;
    if (!paused) {
      remainingRef.current = Math.max(0, (deadlineRef.current - performance.now()) / 1000);
      setPaused(true);
    } else {
      deadlineRef.current = performance.now() + remainingRef.current * 1000;
      setPaused(false);
    }
    playSfx('click');
  };

  // المؤقت
  const ticking = phase === 'play' && run?.status === 'asking' && run?.timed && !paused;
  const qid = run?.deck[run.idx]?.id;
  useEffect(() => {
    if (!ticking) return undefined;
    let lastWhole = Infinity;
    const id = setInterval(() => {
      const left = Math.max(0, (deadlineRef.current - performance.now()) / 1000);
      setTimeLeft(left);
      const whole = Math.ceil(left);
      if (left <= 5 && whole < lastWhole && left > 0 && storeRef.current.sound) sfx.tick();
      lastWhole = whole;
      if (left <= 0) { clearInterval(id); answer(null, true); }
    }, 100);
    return () => clearInterval(id);
  }, [ticking, qid, answer]);

  // لوحة المفاتيح: Enter للتالي
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      const r = runRef.current;
      if (!r || paused) return;
      if (r.status === 'answered' && e.key === 'Enter') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, paused, next]);

  const q = run ? run.deck[run.idx] : null;
  const total = run ? run.deck.length : 0;
  const answered = run?.status === 'answered';
  const isLast = run && (run.idx >= total - 1 || run.lives === 0);
  const bk = bestKey(store.mode, store.diff, store.cat);
  const best = store.best[bk];

  const bestEntries = Object.entries(store.best)
    .filter(([, v]) => v.score > 0)
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 12)
    .map(([k, v]) => {
      const [m, d, c] = k.split(':');
      return { k, m, d, c, ...v };
    });

  return (
    <div className="fof" dir={dir} lang={lang}>
      {phase === 'menu' && (
        <div className="fof-menu">
          <nav className="fof-tabs" aria-label={t.title}>
            {[['play', t.tabPlay], ['how', t.tabHow], ['best', t.tabBest]].map(([id, l]) => (
              <button key={id} type="button" className={`fof-tab ${tab === id ? 'is-on' : ''}`} onClick={() => setTab(id)}>{l}</button>
            ))}
            <button type="button" className="fof-lang" onClick={() => patch({ lang: lang === 'ar' ? 'en' : 'ar' })} aria-label="Language">{t.lang}</button>
          </nav>

          {tab === 'play' && (
            <>
              <div className="panel fof-hero">
                <div className="fof-hero__badge" aria-hidden="true"><span>✓</span><span>✕</span></div>
                <h3>{t.title}</h3>
                <p>{t.tagline}</p>
                <Button size="lg" fullWidth icon={Play} onClick={start} disabled={poolSize === 0} className="fof-start">{t.start}</Button>
                <p className="fof-summary">{summary}</p>
                {poolSize === 0 && <p className="fof-warn" role="alert">{t.empty}</p>}
                {best && best.score > 0 && <p className="fof-best"><Trophy size={15} aria-hidden="true" /> {t.modeBest}: <b>{best.score}</b></p>}
              </div>

              <button type="button" className="fof-settings-toggle" aria-expanded={showSettings} onClick={() => setShowSettings((v) => !v)}>
                <Settings size={17} aria-hidden="true" /> {t.settings} <ChevronDown size={16} className={showSettings ? 'is-flipped' : ''} aria-hidden="true" />
              </button>

              {showSettings && (
                <div className="panel fof-settings">
                  <div className="fof-set">
                    <span>{t.modeLabel}</span>
                    <div className="fof-modes">
                      {Object.keys(MODES).map((id) => (
                        <button key={id} type="button" className={`fof-mode ${store.mode === id ? 'is-on' : ''}`} onClick={() => setMode(id)}>
                          <b>{t.modes[id][0]}</b><small>{t.modes[id][1]}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="fof-set">
                    <span>{t.diffLabel}</span>
                    <Seg label={t.diffLabel} value={store.diff} onChange={(v) => patch({ diff: v })} options={DIFFS.map((d) => [d, t.diffs[d]])} />
                  </div>
                  <div className="fof-set">
                    <span>{t.catLabel}</span>
                    <div className="fof-cats" role="group" aria-label={t.catLabel}>
                      <button type="button" className={`fof-cat ${store.cat === 'all' ? 'is-on' : ''}`} onClick={() => setCat('all')}>🎲 {t.allCats}</button>
                      {Object.keys(CATEGORIES).map((id) => (
                        <button key={id} type="button" className={`fof-cat ${store.cat === id ? 'is-on' : ''}`} onClick={() => setCat(id)}>{CATEGORIES[id].emoji} {catName(id)}</button>
                      ))}
                    </div>
                  </div>
                  <div className="fof-set fof-set--row">
                    <span>{t.timerLabel}</span>
                    <Seg label={t.timerLabel} value={store.timer ? store.timerSecs : 'off'}
                      onChange={(v) => (v === 'off' ? patch({ timer: false }) : patch({ timer: true, timerSecs: v }))}
                      options={[['off', t.off], ...TIMER_OPTIONS.map((s) => [s, `${s} ${t.secs}`])]} />
                  </div>
                  <div className="fof-set fof-set--row">
                    <span>{t.livesLabel}</span>
                    <Seg label={t.livesLabel} value={store.lives ? 'on' : 'off'} onChange={(v) => patch({ lives: v === 'on' })} options={[['off', t.off], ['on', t.on]]} />
                  </div>
                  <div className="fof-set fof-set--row">
                    <span>{t.soundLabel}</span>
                    <Seg label={t.soundLabel} value={store.sound ? 'on' : 'off'} onChange={(v) => patch({ sound: v === 'on' })} options={[['on', t.on], ['off', t.off]]} />
                  </div>
                  <div className="fof-set fof-set--row">
                    <span>{t.langLabel}</span>
                    <Seg label={t.langLabel} value={lang} onChange={(v) => patch({ lang: v })} options={[['ar', 'العربية'], ['en', 'English']]} />
                  </div>
                  <p className="fof-pool">{t.poolInfo(poolSize)} · {t.bank(FOF_BANK.length)}</p>
                  <Button variant="secondary" fullWidth onClick={() => setShowSettings(false)}>{t.close}</Button>
                </div>
              )}
            </>
          )}

          {tab === 'how' && (
            <div className="panel fof-how">
              <h3>{t.howTitle}</h3>
              <ol>{t.how.map((s) => <li key={s}>{s}</li>)}</ol>
              <h4>{t.pointsTitle}</h4>
              <p>{t.points}</p>
              <Button size="lg" fullWidth icon={Play} onClick={() => { setTab('play'); start(); }} disabled={poolSize === 0}>{t.start}</Button>
            </div>
          )}

          {tab === 'best' && (
            <div className="panel fof-bestpanel">
              <h3>{t.bestTitle}</h3>
              {bestEntries.length === 0 ? <p className="fof-muted">{t.noBest}</p> : (
                <ul className="fof-bestlist">
                  {bestEntries.map((e) => (
                    <li key={e.k}>
                      <span>{t.modes[e.m]?.[0] ?? e.m} · {t.diffs[e.d] ?? e.d} · {e.c === 'all' ? t.allCats : (CATEGORIES[e.c] ? catName(e.c) : e.c)}</span>
                      <b>{t.bestRow(e.score)}</b>
                    </li>
                  ))}
                </ul>
              )}
              <h4>{t.statsTitle}</h4>
              <div className="fof-statgrid">
                <div><b>{store.stats.games}</b><span>{t.gamesN}</span></div>
                <div><b>{store.stats.answered}</b><span>{t.answeredN}</span></div>
                <div><b>{accuracy(store.stats.correct, store.stats.answered)}%</b><span>{t.overallAcc}</span></div>
                <div><b>{store.stats.bestStreak}</b><span>{t.bestStreak}</span></div>
              </div>
              {Object.keys(store.stats.byCat).length > 0 && (
                <>
                  <h4>{t.byCat}</h4>
                  <ul className="fof-catstats">
                    {Object.entries(store.stats.byCat).filter(([c]) => CATEGORIES[c]).map(([c, [n, ok]]) => (
                      <li key={c}>
                        <span>{CATEGORIES[c].emoji} {catName(c)}</span>
                        <div className="fof-mini"><i style={{ width: `${accuracy(ok, n)}%` }} /></div>
                        <b>{accuracy(ok, n)}%</b>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {phase === 'play' && run && q && (
        <div className="fof-game">
          <div className="fof-top">
            <div className="fof-counter">
              <b>{run.idx + 1}</b>{Number.isFinite(MODES[run.mode].length) ? <span> / {total}</span> : null}
            </div>
            <div className="fof-pills">
              <span className="fof-pill"><Trophy size={14} aria-hidden="true" /> <b>{run.score}</b></span>
              {run.streak >= 2 && <span className="fof-pill is-hot"><Flame size={14} aria-hidden="true" /> <b>{run.streak}</b></span>}
              {run.lives !== null && (
                <span className="fof-pill" aria-label={`${run.lives}`}>
                  {Array.from({ length: START_LIVES }).map((_, i) => <Heart key={i} size={14} className={i < run.lives ? 'is-full' : 'is-empty'} aria-hidden="true" />)}
                </span>
              )}
            </div>
            <div className="fof-top__actions">
              <button type="button" className="fof-iconbtn" aria-label={store.sound ? 'Sound off' : 'Sound on'}
                onClick={() => { patch({ sound: !store.sound }); }}>
                {store.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              <button type="button" className="fof-iconbtn" aria-label={t.pause} onClick={togglePause} disabled={answered}><Pause size={18} /></button>
            </div>
          </div>

          <div className="fof-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={run.idx + (answered ? 1 : 0)}>
            <i style={{ width: `${((run.idx + (answered ? 1 : 0)) / total) * 100}%` }} />
          </div>
          {run.timed && <div className="fof-timer"><i className={timeLeft <= 5 ? 'is-low' : ''} style={{ width: `${answered ? 0 : (timeLeft / run.secs) * 100}%` }} /></div>}

          {paused ? (
            <div className="panel fof-paused">
              <h3>⏸ {t.paused}</h3>
              <Button size="lg" fullWidth icon={Play} onClick={togglePause}>{t.resume}</Button>
              <div className="fof-row">
                <Button variant="secondary" icon={RotateCcw} onClick={start}>{t.restart}</Button>
                <Button variant="ghost" icon={Home} onClick={toMenu}>{t.quit}</Button>
              </div>
            </div>
          ) : (
            <div className={`panel fof-card ${answered ? (run.picked === null ? 'is-timeout' : isCorrect(q, run.picked) ? 'is-right' : 'is-wrong') : ''}`} key={q.id}>
              <div className="fof-chips">
                <span className="fof-chip">{CATEGORIES[q.category].emoji} {catName(q.category)}</span>
                <span className={`fof-chip fof-chip--${q.difficulty}`}>
                  <i className="fof-dots" aria-hidden="true">{[1, 2, 3].map((n) => <u key={n} className={n <= ({ easy: 1, medium: 2, hard: 3 })[q.difficulty] ? 'is-on' : ''} />)}</i>
                  {t.diffs[q.difficulty]}
                </span>
              </div>

              <p className="fof-statement" dir={dir}>{q.statement[lang]}</p>

              {!answered && (
                <div className="fof-answers">
                  <button type="button" className="fof-btn fof-btn--true" onClick={() => answer(true)}><Check size={30} aria-hidden="true" /><span>{t.fact}</span></button>
                  <button type="button" className="fof-btn fof-btn--false" onClick={() => answer(false)}><X size={30} aria-hidden="true" /><span>{t.fiction}</span></button>
                </div>
              )}

              {answered && (
                <div className="fof-result" role="status" aria-live="polite">
                  <p className={`fof-verdict ${run.picked === null ? 'is-timeout' : isCorrect(q, run.picked) ? 'is-right' : 'is-wrong'}`}>
                    {run.picked === null ? t.timeUp : isCorrect(q, run.picked) ? t.correct : t.wrong}
                    {run.gain > 0 && <span className="fof-gain">+{run.gain}</span>}
                  </p>
                  <p className="fof-answerline">{t.answerWas(q.answer)}</p>
                  <p className="fof-explain">{q.explanation[lang]}</p>
                  {q.extra && q.extra[lang] && <p className="fof-extra"><Scale size={15} aria-hidden="true" /> <span><b>{t.didYouKnow}:</b> {q.extra[lang]}</span></p>}
                  <Button size="lg" fullWidth iconAfter={Next} onClick={next} autoFocus>{isLast ? t.seeResults : t.next}</Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {phase === 'over' && over && (
        <div className="fof-over">
          <div className="panel fof-overcard">
            <h3>{over.reason === 'lives' ? t.noLives : over.reason === 'exhausted' ? t.exhausted : t.over}</h3>
            {over.record && <p className="fof-new">{t.newRecord}</p>}
            <div className="fof-final"><b>{over.score}</b><span>{t.finalScore}</span></div>
            <div className="fof-statgrid fof-statgrid--3">
              <div><b className="is-good">{over.correct}</b><span>{t.rightN}</span></div>
              <div><b className="is-bad">{over.wrong}</b><span>{t.wrongN}</span></div>
              <div><b>{over.acc}%</b><span>{t.acc}</span></div>
              <div><b>{over.bestStreak}</b><span>{t.bestStreak}</span></div>
            </div>
            <Button size="lg" fullWidth icon={RotateCcw} onClick={start}>{t.again}</Button>
            <Button size="lg" fullWidth variant="secondary" icon={Home} onClick={toMenu}>{t.home}</Button>
            {over.answers.length > 0 && (
              <button type="button" className="fof-reviewbtn" onClick={() => setReviewOpen((v) => !v)} aria-expanded={reviewOpen}>
                <BookOpen size={16} aria-hidden="true" /> {reviewOpen ? t.hideReview : t.review} <ChevronDown size={16} className={reviewOpen ? 'is-flipped' : ''} aria-hidden="true" />
              </button>
            )}
          </div>
          {reviewOpen && (
            <ol className="fof-review">
              {over.answers.map((a, i) => (
                <li key={a.q.id} className={`panel ${a.ok ? 'is-right' : 'is-wrong'}`}>
                  <div className="fof-review__head">
                    <span className="fof-review__n">{i + 1}</span>
                    <span className="fof-review__mark">{a.ok ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}</span>
                    <small>{CATEGORIES[a.q.category].emoji} {catName(a.q.category)}</small>
                  </div>
                  <p className="fof-review__q" dir={dir}>{a.q.statement[lang]}</p>
                  <p className="fof-review__a">
                    <b>{t.answerWas(a.q.answer)}</b>
                    <span> · {t.yourAnswer}: {a.picked === null ? t.none : a.picked ? t.fact : t.fiction}</span>
                  </p>
                  <p className="fof-review__e">{a.q.explanation[lang]}</p>
                  {a.q.extra && a.q.extra[lang] && <p className="fof-review__x">💡 {a.q.extra[lang]}</p>}
                  <a className="fof-review__src" href={a.q.source} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} aria-hidden="true" /> {t.source}</a>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
