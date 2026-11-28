import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2, VolumeX, Pause, Play, RotateCcw, Home, Settings, Check, X, Heart, Flame, Trophy, ArrowLeft, BookOpen, ChevronDown, Search, MapPin,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import './flags-quiz.css';
import { COUNTRIES, BY_CODE, REGIONS } from './countries.js';
import {
  MODES, DIFFS, CONTENTS, TIMER_OPTIONS, START_LIVES, poolFor, buildDeck, isCorrect, scoreFor, accuracy,
} from './logic.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';
import { flagUrl } from './flags.js';

const GAME_ID = 'flags-quiz';
const MODE_TEXT = {
  quick20: ['٢٠ سؤال', 'جولة سريعة'],
  quick50: ['٥٠ سؤال', 'للجلسات الطويلة'],
  endless: ['لا نهائي', 'لحد ما الدول تخلص'],
  survival: ['البقاء', '٣ قلوب، كل غلطة بتخسّرك قلب'],
};
const DIFF_TEXT = { mixed: 'مختلط', easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
const DIFF_HINT = { mixed: 'كل الدول', easy: 'الدول المشهورة', medium: 'دول متوسطة الشهرة', hard: 'دول نادرة' };
const CONTENT_TEXT = { flags: ['🚩', 'الأعلام'], capitals: ['🏛️', 'العواصم'], mixed: ['🎲', 'أعلام وعواصم'] };
const LETTERS = ['١', '٢', '٣', '٤'];

function Seg({ value, options, onChange, label }) {
  return (
    <div className="flg-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" className={`flg-seg__btn ${String(value) === String(v) ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

function Flag({ code, className = '' }) {
  return <img className={`flg-flag ${className}`} src={flagUrl(code)} alt="" draggable="false" />;
}

export default function FlagsQuiz() {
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
  const [guideQ, setGuideQ] = useState('');
  const storeRef = useRef(store);
  storeRef.current = store;
  const runRef = useRef(null);
  runRef.current = run;
  const deadlineRef = useRef(0);
  const remainingRef = useRef(0);

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);
  const playSfx = (name) => { if (storeRef.current.sound) sfx[name]?.(); };

  const poolSize = poolFor(store.diff, store.region).length;
  const modeLen = MODES[store.mode].length;
  const regionLabel = store.region === 'all' ? 'كل العالم' : REGIONS[store.region].label;
  const summary = `${CONTENT_TEXT[store.content][1]} · ${Number.isFinite(modeLen) ? `${Math.min(modeLen, poolSize)} سؤال` : MODE_TEXT[store.mode][0]} · ${DIFF_TEXT[store.diff]} · ${regionLabel}`;

  const finish = useCallback((r, reason) => {
    const cur = storeRef.current;
    const key = bestKey(r.mode, r.content, r.diff, r.region);
    const prev = cur.best[key] ?? { score: 0, streak: 0 };
    const isRecord = r.score > prev.score;
    const correct = r.answers.filter((a) => a.ok).length;
    const stats = {
      games: cur.stats.games + (r.answers.length ? 1 : 0),
      answered: cur.stats.answered + r.answers.length,
      correct: cur.stats.correct + correct,
      bestStreak: Math.max(cur.stats.bestStreak, r.bestStreak),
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
    const deck = buildDeck(s.diff, s.region, s.content, s.mode);
    if (!deck.length) return;
    playSfx('click');
    setRun({
      mode: s.mode, content: s.content, diff: s.diff, region: s.region, timed: s.timer, secs: s.timerSecs, deck, idx: 0, score: 0, streak: 0, bestStreak: 0,
      lives: MODES[s.mode].lives ? START_LIVES : null, answers: [], status: 'asking', picked: null, gain: 0,
    });
    armTimer(s.timer, s.timerSecs);
    setOver(null);
    setPaused(false);
    setTab('play');
    setPhase('play');
  };

  const toMenu = () => { playSfx('click'); setRun(null); setOver(null); setPaused(false); setPhase('menu'); };

  const answer = useCallback((picked) => {
    const r = runRef.current;
    if (!r || r.status !== 'asking') return;
    const q = r.deck[r.idx];
    const ok = isCorrect(q, picked);
    const streak = ok ? r.streak + 1 : 0;
    const gain = scoreFor(q, picked, streak);
    if (storeRef.current.sound) sfx[ok ? 'correct' : 'wrong']();
    setRun({
      ...r, status: 'answered', picked, gain, streak, bestStreak: Math.max(r.bestStreak, streak),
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
    setRun({ ...r, idx: r.idx + 1, status: 'asking', picked: null, gain: 0 });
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
      if (left <= 0) { clearInterval(id); answer(''); }
    }, 100);
    return () => clearInterval(id);
  }, [ticking, qid, answer]);

  // لوحة المفاتيح: ١-٤ للإجابة، Enter للتالي
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const onKey = (e) => {
      const r = runRef.current;
      if (!r || paused) return;
      if (r.status === 'answered' && e.key === 'Enter') { e.preventDefault(); next(); return; }
      const n = Number(e.key);
      if (r.status === 'asking' && n >= 1 && n <= 4) answer(r.deck[r.idx].choices[n - 1].code);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, paused, next, answer]);

  // تحميل علم السؤال الجاي مسبقاً
  useEffect(() => {
    if (!run) return;
    const nq = run.deck[run.idx + 1];
    if (nq) { const i = new Image(); i.src = flagUrl(nq.code); }
  }, [run?.idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = run ? run.deck[run.idx] : null;
  const total = run ? run.deck.length : 0;
  const answered = run?.status === 'answered';
  const isLast = run && (run.idx >= total - 1 || run.lives === 0);
  const best = store.best[bestKey(store.mode, store.content, store.diff, store.region)];
  const bestEntries = Object.entries(store.best).filter(([, v]) => v.score > 0).sort((a, b) => b[1].score - a[1].score).slice(0, 12)
    .map(([k, v]) => { const [m, c, d, r] = k.split(':'); return { k, m, c, d, r, ...v }; });
  const verdict = (r2, q2) => (r2.picked === '' ? ['is-timeout', 'الوقت خلص ⏰'] : isCorrect(q2, r2.picked) ? ['is-right', 'صح! 🎉'] : ['is-wrong', 'غلط 😅']);

  const guide = COUNTRIES.filter((c) => !guideQ.trim() || c.name.includes(guideQ.trim()) || c.capital.includes(guideQ.trim()));

  return (
    <div className="flg" dir="rtl" lang="ar">
      {phase === 'menu' && (
        <div className="flg-menu">
          <nav className="flg-tabs" aria-label="أعلام وعواصم">
            {[['play', 'العب الآن'], ['guide', 'دليل الدول'], ['how', 'طريقة اللعب'], ['best', 'أفضل النتائج']].map(([id, l]) => (
              <button key={id} type="button" className={`flg-tab ${tab === id ? 'is-on' : ''}`} onClick={() => setTab(id)}>{l}</button>
            ))}
          </nav>

          {tab === 'play' && (
            <>
              <div className="panel flg-hero">
                <div className="flg-hero__flags" aria-hidden="true">
                  {['eg', 'br', 'jp', 'fr'].map((c, i) => <Flag key={c} code={c} className={`flg-hero__f flg-hero__f--${i}`} />)}
                </div>
                <h3>أعلام وعواصم</h3>
                <p>شوف العلم واختار الدولة، أو شوف الدولة واختار عاصمتها. ١٩٥ دولة من كل العالم.</p>
                <Button size="lg" fullWidth icon={Play} onClick={start} disabled={poolSize === 0} className="flg-start">ابدأ اللعب</Button>
                <p className="flg-summary">{summary}</p>
                {best && best.score > 0 && <p className="flg-best"><Trophy size={15} aria-hidden="true" /> أفضل نتيجة بالإعدادات دي: <b>{best.score}</b></p>}
              </div>

              <div className="panel flg-quick">
                <div className="flg-set">
                  <span>إيه اللي تلعبه؟</span>
                  <div className="flg-contents">
                    {CONTENTS.map((id) => (
                      <button key={id} type="button" className={`flg-content ${store.content === id ? 'is-on' : ''}`} onClick={() => patch({ content: id })}>
                        <i aria-hidden="true">{CONTENT_TEXT[id][0]}</i><b>{CONTENT_TEXT[id][1]}</b>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flg-set">
                  <span>الصعوبة</span>
                  <Seg label="الصعوبة" value={store.diff} onChange={(v) => patch({ diff: v })} options={DIFFS.map((d) => [d, DIFF_TEXT[d]])} />
                  <small className="flg-hint">{DIFF_HINT[store.diff]} · {poolSize} دولة</small>
                </div>
              </div>

              <button type="button" className="flg-settings-toggle" aria-expanded={showSettings} onClick={() => setShowSettings((v) => !v)}>
                <Settings size={17} aria-hidden="true" /> إعدادات أكتر <ChevronDown size={16} className={showSettings ? 'is-flipped' : ''} aria-hidden="true" />
              </button>

              {showSettings && (
                <div className="panel flg-settings">
                  <div className="flg-set">
                    <span>نوع اللعب</span>
                    <div className="flg-modes">
                      {Object.keys(MODES).map((id) => (
                        <button key={id} type="button" className={`flg-mode ${store.mode === id ? 'is-on' : ''}`} onClick={() => patch({ mode: id })}>
                          <b>{MODE_TEXT[id][0]}</b><small>{MODE_TEXT[id][1]}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flg-set">
                    <span>المنطقة</span>
                    <div className="flg-cats" role="group" aria-label="المنطقة">
                      <button type="button" className={`flg-cat ${store.region === 'all' ? 'is-on' : ''}`} onClick={() => patch({ region: 'all' })}>🌐 كل العالم</button>
                      {Object.entries(REGIONS).map(([id, r]) => (
                        <button key={id} type="button" className={`flg-cat ${store.region === id ? 'is-on' : ''}`} onClick={() => patch({ region: id })}>{r.emoji} {r.label}</button>
                      ))}
                    </div>
                  </div>
                  <div className="flg-set flg-set--row">
                    <span>مؤقت</span>
                    <Seg label="مؤقت" value={store.timer ? store.timerSecs : 'off'}
                      onChange={(v) => (v === 'off' ? patch({ timer: false }) : patch({ timer: true, timerSecs: v }))}
                      options={[['off', 'مقفول'], ...TIMER_OPTIONS.map((s) => [s, `${s} ثانية`])]} />
                  </div>
                  <div className="flg-set flg-set--row">
                    <span>الصوت</span>
                    <Seg label="الصوت" value={store.sound ? 'on' : 'off'} onChange={(v) => patch({ sound: v === 'on' })} options={[['on', 'شغال'], ['off', 'مقفول']]} />
                  </div>
                  <Button variant="secondary" fullWidth onClick={() => setShowSettings(false)}>تمام</Button>
                </div>
              )}
            </>
          )}

          {tab === 'guide' && (
            <div className="panel flg-guide">
              <h3>دليل الدول</h3>
              <label className="flg-search">
                <Search size={16} aria-hidden="true" />
                <input type="search" value={guideQ} onChange={(e) => setGuideQ(e.target.value)} placeholder="دوّر على دولة أو عاصمة" aria-label="بحث" />
              </label>
              <p className="flg-muted">{guide.length} من {COUNTRIES.length} دولة</p>
              <ul className="flg-guide__list">
                {guide.map((c) => (
                  <li key={c.code}>
                    <Flag code={c.code} className="flg-guide__flag" />
                    <span><b>{c.name}</b><small>{c.capital}</small></span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === 'how' && (
            <div className="panel flg-how">
              <h3>طريقة اللعب</h3>
              <ol>
                <li>اختار تلعب أعلام، عواصم، أو الاتنين مع بعض.</li>
                <li>كل سؤال له ٤ اختيارات وإجابة واحدة بس صح. تقدر تدوس ١ لـ ٤ من الكيبورد.</li>
                <li>كل دولة بتظهر مرة واحدة بس في الجولة، فمفيش تكرار.</li>
                <li>السهل دول مشهورة، والصعب دول نادرة. بعد كل إجابة بتشوف اسم الدولة وعاصمتها.</li>
              </ol>
              <h4>النقاط</h4>
              <p>سهل ١٠، متوسط ٢٠، صعب ٣٠. بونص +٥ من ٣ صح ورا بعض، و+١٠ من ٥ صح ورا بعض.</p>
              <Button size="lg" fullWidth icon={Play} onClick={start} disabled={poolSize === 0}>ابدأ اللعب</Button>
            </div>
          )}

          {tab === 'best' && (
            <div className="panel flg-bestpanel">
              <h3>أفضل النتائج</h3>
              {bestEntries.length === 0 ? <p className="flg-muted">لسه ما لعبتش. أول جولة بتبدأ السجل.</p> : (
                <ul className="flg-bestlist">
                  {bestEntries.map((e) => (
                    <li key={e.k}>
                      <span>{CONTENT_TEXT[e.c]?.[1]} · {MODE_TEXT[e.m]?.[0]} · {DIFF_TEXT[e.d]} · {e.r === 'all' ? 'كل العالم' : REGIONS[e.r]?.label}</span>
                      <b>{e.score} نقطة</b>
                    </li>
                  ))}
                </ul>
              )}
              <h4>إحصائياتك</h4>
              <div className="flg-statgrid">
                <div><b>{store.stats.games}</b><span>جولات</span></div>
                <div><b>{store.stats.answered}</b><span>أسئلة</span></div>
                <div><b>{accuracy(store.stats.correct, store.stats.answered)}%</b><span>الدقة</span></div>
                <div><b>{store.stats.bestStreak}</b><span>أطول ستريك</span></div>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'play' && run && q && (
        <div className="flg-game">
          <div className="flg-top">
            <div className="flg-counter"><b>{run.idx + 1}</b>{Number.isFinite(MODES[run.mode].length) ? <span> / {total}</span> : null}</div>
            <div className="flg-pills">
              <span className="flg-pill"><Trophy size={14} aria-hidden="true" /> <b>{run.score}</b></span>
              {run.streak >= 2 && <span className="flg-pill is-hot"><Flame size={14} aria-hidden="true" /> <b>{run.streak}</b></span>}
              {run.lives !== null && (
                <span className="flg-pill" aria-label={`${run.lives} قلوب`}>
                  {Array.from({ length: START_LIVES }).map((_, i) => <Heart key={i} size={14} className={i < run.lives ? 'is-full' : 'is-empty'} aria-hidden="true" />)}
                </span>
              )}
            </div>
            <div className="flg-top__actions">
              <button type="button" className="flg-iconbtn" aria-label={store.sound ? 'اقفل الصوت' : 'شغّل الصوت'} onClick={() => patch({ sound: !store.sound })}>
                {store.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              <button type="button" className="flg-iconbtn" aria-label="إيقاف مؤقت" onClick={togglePause} disabled={answered}><Pause size={18} /></button>
            </div>
          </div>

          <div className="flg-progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={run.idx + (answered ? 1 : 0)}>
            <i style={{ width: `${((run.idx + (answered ? 1 : 0)) / total) * 100}%` }} />
          </div>
          {run.timed && <div className="flg-timer"><i className={timeLeft <= 5 ? 'is-low' : ''} style={{ width: `${answered ? 0 : (timeLeft / run.secs) * 100}%` }} /></div>}

          {paused ? (
            <div className="panel flg-paused">
              <h3>⏸ اللعبة واقفة</h3>
              <Button size="lg" fullWidth icon={Play} onClick={togglePause}>كمّل</Button>
              <div className="flg-row">
                <Button variant="secondary" icon={RotateCcw} onClick={start}>ابدأ من الأول</Button>
                <Button variant="ghost" icon={Home} onClick={toMenu}>خروج</Button>
              </div>
            </div>
          ) : (
            <div className={`panel flg-card ${answered ? verdict(run, q)[0] : ''}`} key={q.id}>
              <div className="flg-chips">
                <span className="flg-chip">{q.type === 'flag' ? '🚩 أعلام' : '🏛️ عواصم'}</span>
                <span className={`flg-chip flg-chip--${q.diff}`}>
                  <i className="flg-dots" aria-hidden="true">{[1, 2, 3].map((n) => <u key={n} className={n <= ({ easy: 1, medium: 2, hard: 3 })[q.diff] ? 'is-on' : ''} />)}</i>
                  {DIFF_TEXT[q.diff]}
                </span>
              </div>

              {q.type === 'flag' ? (
                <>
                  <div className="flg-stage"><Flag code={q.code} className="flg-stage__flag" /></div>
                  <p className="flg-ask">دي علم أنهي دولة؟</p>
                </>
              ) : (
                <div className="flg-capq">
                  <p className="flg-ask">إيه عاصمة</p>
                  <p className="flg-country">{BY_CODE[q.code].name}؟</p>
                </div>
              )}

              <div className="flg-choices" role="group" aria-label="الاختيارات">
                {q.choices.map((c, i) => {
                  const isAns = c.code === q.answer;
                  const isPick = run.picked === c.code;
                  const cls = answered ? (isAns ? 'is-correct' : isPick ? 'is-bad' : 'is-dim') : '';
                  return (
                    <button key={c.code} type="button" className={`flg-choice ${cls}`} disabled={answered} onClick={() => answer(c.code)}>
                      <span className="flg-choice__n" aria-hidden="true">{LETTERS[i]}</span>
                      <span className="flg-choice__t">{c.text}</span>
                      {answered && isAns && <Check size={20} className="flg-choice__i" aria-hidden="true" />}
                      {answered && isPick && !isAns && <X size={20} className="flg-choice__i" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>

              {answered && (
                <div className="flg-result" role="status" aria-live="polite">
                  <p className={`flg-verdict ${verdict(run, q)[0]}`}>
                    {verdict(run, q)[1]}
                    {run.gain > 0 && <span className="flg-gain">+{run.gain}</span>}
                  </p>
                  <p className="flg-learn">
                    <Flag code={q.code} className="flg-learn__flag" />
                    <span><b>{BY_CODE[q.code].name}</b><small><MapPin size={13} aria-hidden="true" /> {BY_CODE[q.code].capital}</small></span>
                  </p>
                  <Button size="lg" fullWidth iconAfter={ArrowLeft} onClick={next} autoFocus>{isLast ? 'شوف النتيجة' : 'السؤال التالي'}</Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {phase === 'over' && over && (
        <div className="flg-over">
          <div className="panel flg-overcard">
            <h3>{over.reason === 'lives' ? 'خلصت القلوب 💔' : over.reason === 'exhausted' ? 'خلصت كل الدول المتاحة! 👏' : 'خلصت الجولة!'}</h3>
            {over.record && <p className="flg-new">رقم قياسي جديد! 🏆</p>}
            <div className="flg-final"><b>{over.score}</b><span>النقاط</span></div>
            <div className="flg-statgrid flg-statgrid--3">
              <div><b className="is-good">{over.correct}</b><span>صح</span></div>
              <div><b className="is-bad">{over.wrong}</b><span>غلط</span></div>
              <div><b>{over.acc}%</b><span>الدقة</span></div>
              <div><b>{over.bestStreak}</b><span>أطول ستريك</span></div>
            </div>
            <Button size="lg" fullWidth icon={RotateCcw} onClick={start}>العب تاني</Button>
            <Button size="lg" fullWidth variant="secondary" icon={Home} onClick={toMenu}>القايمة الرئيسية</Button>
            {over.answers.length > 0 && (
              <button type="button" className="flg-reviewbtn" onClick={() => setReviewOpen((v) => !v)} aria-expanded={reviewOpen}>
                <BookOpen size={16} aria-hidden="true" /> {reviewOpen ? 'اخفي المراجعة' : 'راجع إجاباتك'} <ChevronDown size={16} className={reviewOpen ? 'is-flipped' : ''} aria-hidden="true" />
              </button>
            )}
          </div>
          {reviewOpen && (
            <ol className="flg-review">
              {over.answers.map((a, i) => {
                const c = BY_CODE[a.q.code];
                const pickedText = a.picked ? a.q.choices.find((x) => x.code === a.picked)?.text : 'الوقت خلص';
                return (
                  <li key={a.q.id} className={`panel ${a.ok ? 'is-right' : 'is-wrong'}`}>
                    <Flag code={c.code} className="flg-review__flag" />
                    <div>
                      <p className="flg-review__q"><span className="flg-review__n">{i + 1}</span> {c.name} · {c.capital}</p>
                      {!a.ok && <p className="flg-review__a">إجابتك: {pickedText} ({a.q.type === 'flag' ? 'اسم الدولة' : 'العاصمة'})</p>}
                    </div>
                    <span className="flg-review__mark">{a.ok ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
