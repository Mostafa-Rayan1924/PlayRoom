import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Home, RotateCcw, Timer, Trophy, Volume2, VolumeX, Target, Flame } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import './mini.css';
import { sfx } from './sound.js';
import { shuffle, usePersist } from './useBest.js';

const LEVELS = { easy: 'سهل', medium: 'متوسط', hard: 'صعب', mixed: 'متنوع' };
const POINTS = { easy: 10, medium: 20, hard: 30 };
const TIME = { easy: 20, medium: 25, hard: 30 };
const MODES = {
  quick: { label: '١٥ سؤال', desc: 'جولة من ١٥ سؤال من غير قلوب.', len: 15, lives: 0 },
  survival: { label: 'بقاء', desc: '٣ قلوب. كل غلطة بتخسر قلب، وكمّل لحد ما تخلص.', len: Infinity, lives: 3 },
};

/**
 * محرك أسئلة اختيار من متعدد.
 * prop questions: [{ id, cat, level, q, options (٤ اختيارات), a (رقم الصح), why, extra? }]
 * prop renderBody(q, { revealed }) اختياري لعرض محتوى إضافي (زي مسار النوادي).
 */
export default function QuizEngine({ gameId, title, icon: Icon, intro, questions, categories, renderBody, glow }) {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist(gameId, { best: {}, sound: true, mode: 'quick', level: 'mixed', cat: 'all', timer: true });
  const [phase, setPhase] = useState('menu');
  const [run, setRun] = useState(null);
  const [left, setLeft] = useState(0);
  const [over, setOver] = useState(null);
  const runRef = useRef(null);
  runRef.current = run;
  const stRef = useRef(st);
  stRef.current = st;
  const deadline = useRef(0);
  const snd = (n) => { if (stRef.current.sound) sfx[n]?.(); };

  const pool = questions.filter((q) => (st.level === 'mixed' || q.level === st.level) && (st.cat === 'all' || q.cat === st.cat));
  const bestKey = `${st.mode}:${st.level}:${st.cat}`;
  const best = st.best[bestKey] ?? 0;

  const arm = (q, timed) => {
    if (!timed) { setLeft(0); return; }
    const t = TIME[q.level] ?? 25;
    deadline.current = performance.now() + t * 1000;
    setLeft(t);
  };

  const start = () => {
    const s = stRef.current;
    const m = MODES[s.mode];
    let deck = shuffle(pool);
    if (Number.isFinite(m.len)) deck = deck.slice(0, m.len);
    if (!deck.length) return;
    snd('click');
    setRun({ deck, i: 0, score: 0, streak: 0, bestStreak: 0, ok: 0, lives: m.lives, maxLives: m.lives, status: 'ask', pick: null, missed: [], timed: s.timer });
    arm(deck[0], s.timer);
    setOver(null);
    setPhase('play');
  };

  const finish = useCallback((r) => {
    const s = stRef.current;
    const key = `${s.mode}:${s.level}:${s.cat}`;
    const prev = s.best[key] ?? 0;
    const rec = r.score > prev;
    if (rec) patch({ best: { ...s.best, [key]: r.score } });
    snd(rec ? 'win' : 'over');
    recordPlay(gameId, r.score);
    setOver({ score: r.score, ok: r.ok, total: r.deck.slice(0, r.i + 1).length, rec, missed: r.missed, bestStreak: r.bestStreak });
    setRun(null);
    setPhase('over');
  }, [patch, recordPlay, gameId]);

  const answer = useCallback((idx, timedOut = false) => {
    const r = runRef.current;
    if (!r || r.status !== 'ask') return;
    const q = r.deck[r.i];
    const ok = !timedOut && idx === q.a;
    const streak = ok ? r.streak + 1 : 0;
    const secs = r.timed ? Math.max(0, (deadline.current - performance.now()) / 1000) : 0;
    const gain = ok ? POINTS[q.level] + (r.timed ? Math.round(secs / 3) : 0) + (streak >= 3 ? 5 : 0) : 0;
    snd(ok ? 'correct' : 'wrong');
    setRun({ ...r, status: ok ? 'right' : 'wrong', pick: timedOut ? null : idx, streak, bestStreak: Math.max(r.bestStreak, streak), score: r.score + gain, gain, ok: r.ok + (ok ? 1 : 0), lives: !ok && r.maxLives ? r.lives - 1 : r.lives, missed: ok ? r.missed : [...r.missed, q] });
  }, []);

  const next = () => {
    const r = runRef.current;
    if (!r || r.status === 'ask') return;
    const endless = !Number.isFinite(MODES[stRef.current.mode].len);
    if ((r.maxLives && r.lives <= 0) || (!endless && r.i >= r.deck.length - 1)) { finish(r); return; }
    let deck = r.deck;
    let i = r.i + 1;
    if (i >= deck.length) { deck = [...deck, ...shuffle(pool).filter((q) => q.id !== r.deck[r.i].id)]; }
    if (!deck[i]) { finish(r); return; }
    snd('click');
    setRun({ ...r, deck, i, status: 'ask', pick: null });
    arm(deck[i], r.timed);
  };

  const asking = phase === 'play' && run?.status === 'ask' && run?.timed;
  const qid = run?.deck[run.i]?.id;
  useEffect(() => {
    if (!asking) return undefined;
    let last = Infinity;
    const id = setInterval(() => {
      const l = Math.max(0, (deadline.current - performance.now()) / 1000);
      setLeft(l);
      const w = Math.ceil(l);
      if (l <= 3 && l > 0 && w < last) snd('tick');
      last = w;
      if (l <= 0) { clearInterval(id); answer(null, true); }
    }, 150);
    return () => clearInterval(id);
  }, [asking, qid, answer]);

  useEffect(() => {
    const onKey = (e) => {
      const r = runRef.current;
      if (phase !== 'play' || !r) return;
      if (r.status === 'ask' && /^[1-4]$/.test(e.key)) answer(Number(e.key) - 1);
      else if (r.status !== 'ask' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const q = run?.deck[run.i];
  const total = run && Number.isFinite(MODES[st.mode].len) ? run.deck.length : null;
  const tmax = q ? (TIME[q.level] ?? 25) : 25;

  return (
    <div className="pg" style={glow ? { '--pg-glow': glow } : undefined}>
      {phase === 'menu' && (
        <>
          <div className="panel pg-hero">
            {Icon && <Icon size={30} aria-hidden="true" />}
            <h3>{title}</h3>
            <p>{intro}</p>
          </div>
          <div className="rts-seg-wrap panel pg-set">
            <div className="pg-row"><span>الوضع</span>
              <div className="rts-seg">{Object.entries(MODES).map(([k, m]) => <button key={k} type="button" className={`rts-seg__btn ${st.mode === k ? 'is-on' : ''}`} onClick={() => patch({ mode: k })}>{m.label}</button>)}</div>
            </div>
            <p className="pg-note">{MODES[st.mode].desc}</p>
            <div className="pg-row"><span>الصعوبة</span>
              <div className="rts-seg">{Object.entries(LEVELS).map(([k, l]) => <button key={k} type="button" className={`rts-seg__btn ${st.level === k ? 'is-on' : ''}`} onClick={() => patch({ level: k })}>{l}</button>)}</div>
            </div>
            {categories && (
              <div className="pg-row"><span>القسم</span>
                <div className="rts-seg">{[['all', 'الكل'], ...Object.entries(categories)].map(([k, l]) => <button key={k} type="button" className={`rts-seg__btn ${st.cat === k ? 'is-on' : ''}`} onClick={() => patch({ cat: k })}>{l}</button>)}</div>
              </div>
            )}
            <div className="pg-row"><span>المؤقت</span>
              <div className="rts-seg">{[[true, 'شغال'], [false, 'مقفول']].map(([k, l]) => <button key={String(k)} type="button" className={`rts-seg__btn ${st.timer === k ? 'is-on' : ''}`} onClick={() => patch({ timer: k })}>{l}</button>)}</div>
            </div>
            <p className="pg-note">المتاح بالإعدادات دي: <b>{pool.length}</b> سؤال.{best > 0 && <> أفضل نتيجة: <b>{best}</b></>}</p>
          </div>
          <Button size="lg" fullWidth onClick={start} disabled={!pool.length}>ابدأ اللعب</Button>
        </>
      )}

      {phase === 'play' && run && q && (
        <>
          <div className="panel pg-bar">
            <div className="pg-stat"><Target size={15} aria-hidden="true" /><b>{run.score}</b><span>نقطة</span></div>
            <div className="pg-stat"><Flame size={15} aria-hidden="true" /><b>{run.streak}</b><span>ستريك</span></div>
            {run.maxLives > 0 && (
              <div className="pg-lives" aria-label={`القلوب ${run.lives}`}>
                {Array.from({ length: run.maxLives }, (_, k) => <Heart key={k} size={16} fill="currentColor" className={k < run.lives ? 'on' : 'off'} />)}
              </div>
            )}
            <div className="pg-stat"><b>{run.i + 1}</b><span>{total ? `/ ${total}` : ''}</span></div>
            {run.timed && <div className={`pg-stat ${left <= 5 && run.status === 'ask' ? 'is-low' : ''}`}><Timer size={15} aria-hidden="true" /><b>{run.status === 'ask' ? Math.ceil(left) : '—'}</b><span>ث</span></div>}
            <div className="pg-bar__actions">
              <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت" onClick={() => patch({ sound: !st.sound })}>{st.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
              <button type="button" className="btn btn--ghost btn--sm" aria-label="من الأول" onClick={start}><RotateCcw size={16} /></button>
              <button type="button" className="btn btn--ghost btn--sm" aria-label="القايمة" onClick={() => { setRun(null); setPhase('menu'); }}><Home size={16} /></button>
            </div>
          </div>
          {run.timed && <div className="pg-tbar"><i style={{ width: `${run.status === 'ask' ? (left / tmax) * 100 : 0}%` }} /></div>}
          <div className={`panel pg-card ${run.status === 'right' ? 'is-correct' : run.status === 'wrong' ? 'is-wrong' : ''}`} key={q.id}>
            <div className="pg-btns">
              {categories?.[q.cat] && <span className="pg-chip">{categories[q.cat]}</span>}
              <span className="pg-chip">{LEVELS[q.level]}</span>
            </div>
            {renderBody ? renderBody(q, { revealed: run.status !== 'ask' }) : null}
            <h3 className="pg-q">{q.q}</h3>
            <div className="pg-grid" role="group" aria-label="الاختيارات">
              {q.options.map((o, k) => {
                let cls = '';
                if (run.status !== 'ask') cls = k === q.a ? 'is-right' : k === run.pick ? 'is-wrong' : 'is-dim';
                return <button key={k} type="button" disabled={run.status !== 'ask'} className={`pg-opt ${cls}`} onClick={() => answer(k)}>{o}</button>;
              })}
            </div>
            {run.status !== 'ask' && (
              <>
                <p className={`pg-fb ${run.status === 'right' ? 'good' : 'bad'}`}>
                  {run.status === 'right' ? `صح! +${run.gain}` : run.pick === null ? 'الوقت خلص' : 'غلط'}
                </p>
                {q.why && <p className="pg-note">{q.why}</p>}
                <Button onClick={next}>{(run.maxLives && run.lives <= 0) || (total && run.i >= run.deck.length - 1) ? 'النتيجة' : 'السؤال الجاي'}</Button>
              </>
            )}
          </div>
        </>
      )}

      {phase === 'over' && over && (
        <div className="panel pg-over">
          <Trophy size={34} aria-hidden="true" />
          <h3>{over.rec ? 'رقم قياسي جديد!' : 'خلصت الجولة'}</h3>
          <div className="pg-big">{over.score}</div>
          <p className="pg-note">صح <b>{over.ok}</b> من <b>{over.total}</b> | أطول ستريك <b>{over.bestStreak}</b></p>
          {over.missed.length > 0 && (
            <ul className="pg-list">
              {over.missed.slice(0, 12).map((m) => <li key={m.id}><b>{m.q}</b><span>الإجابة: {m.options[m.a]}</span></li>)}
            </ul>
          )}
          <div className="pg-btns">
            <Button onClick={start}>العب تاني</Button>
            <Button variant="secondary" onClick={() => setPhase('menu')}>القايمة</Button>
          </div>
        </div>
      )}
    </div>
  );
}
