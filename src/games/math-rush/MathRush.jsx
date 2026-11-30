import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../shared/mini.css';
import { sfx } from '../shared/sound.js';
import { shuffle, usePersist } from '../shared/useBest.js';

const GAME_ID = 'math-rush';
const DURATION = 60;

const rnd = (n) => Math.floor(Math.random() * n);

function makeQuestion(level) {
  let q;
  if (level < 3) {
    const a = 3 + rnd(18);
    const b = 3 + rnd(18);
    q = Math.random() < 0.5
      ? { text: `${a} + ${b}`, a: a + b }
      : { text: `${a + b} − ${b}`, a };
  } else if (level < 6) {
    const a = 3 + rnd(9);
    const b = 3 + rnd(9);
    q = { text: `${a} × ${b}`, a: a * b };
  } else if (level < 9) {
    const a = 12 + rnd(30);
    const b = 12 + rnd(30);
    q = Math.random() < 0.5
      ? { text: `${a} + ${b}`, a: a + b }
      : { text: `${a * 2} ÷ 2`, a };
  } else {
    const a = 6 + rnd(9);
    const b = 6 + rnd(9);
    const c = 5 + rnd(20);
    q = Math.random() < 0.5
      ? { text: `${a} × ${b} + ${c}`, a: a * b + c }
      : { text: `${a * b} − ${c}`, a: a * b - c };
  }
  const near = new Set([q.a]);
  while (near.size < 4) {
    const d = q.a + (rnd(2) ? 1 : -1) * (1 + rnd(Math.max(3, Math.round(q.a * 0.15))));
    if (d >= 0) near.add(d);
  }
  return { ...q, options: shuffle([...near]) };
}

export default function MathRush() {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist(GAME_ID, { best: 0, sound: true });
  const [g, setG] = useState({ status: 'idle', score: 0, streak: 0, left: DURATION, q: null, picked: null });
  const gRef = useRef(g);
  gRef.current = g;
  const stRef = useRef(st);
  stRef.current = st;
  const timer = useRef(null);
  const reported = useRef(false);

  useEffect(() => () => clearInterval(timer.current), []);

  const stop = useCallback(() => {
    clearInterval(timer.current);
    const cur = gRef.current;
    if (!reported.current) {
      reported.current = true;
      recordPlay(GAME_ID, cur.score);
      if (cur.score > stRef.current.best) patch({ best: cur.score });
    }
    if (stRef.current.sound) sfx.over();
    setG({ ...cur, status: 'over' });
  }, [patch, recordPlay]);

  const start = () => {
    reported.current = false;
    clearInterval(timer.current);
    setG({ status: 'playing', score: 0, streak: 0, left: DURATION, q: makeQuestion(0), picked: null });
    timer.current = setInterval(() => {
      const cur = gRef.current;
      if (cur.status !== 'playing') return;
      if (cur.left <= 1) { stop(); return; }
      if (cur.left <= 6 && stRef.current.sound) sfx.tick();
      setG({ ...cur, left: cur.left - 1 });
    }, 1000);
  };

  const answer = (v) => {
    const cur = gRef.current;
    if (cur.status !== 'playing' || cur.picked !== null) return;
    const right = v === cur.q.a;
    const streak = right ? cur.streak + 1 : 0;
    const score = cur.score + (right ? 1 + Math.floor(streak / 5) : 0);
    if (stRef.current.sound) (right ? sfx.pop : sfx.wrong)();
    setG({ ...cur, picked: v, score, streak });
    setTimeout(() => {
      const c2 = gRef.current;
      if (c2.status !== 'playing') return;
      setG({ ...c2, picked: null, q: makeQuestion(Math.min(12, c2.score)) });
    }, right ? 250 : 700);
  };

  const tone = g.left <= 10 ? '#f87171' : 'var(--text)';
  return (
    <div className="pg" style={{ '--pg-glow': 'rgba(52,211,153,.18)' }}>
      <div className="panel pg-bar">
        <div className="pg-stat"><b>{g.score}</b><span>نقطة</span></div>
        <div className="pg-stat"><b style={{ color: tone }}>{g.left}</b><span>ثانية</span></div>
        <div className="pg-stat"><b>{st.best}</b><span>الأفضل</span></div>
        <div className="pg-bar__actions">
          <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت" onClick={() => patch({ sound: !st.sound })}>{st.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <button type="button" className="btn btn--ghost btn--sm" aria-label="من الأول" onClick={start}><RotateCcw size={16} /></button>
        </div>
      </div>
      <p className="pg-note">حل أكبر عدد مسائل في دقيقة. المسائل بتصعّب كل ما تقدّم، وكل ٥ إجابات صح ورا بعض بتزوّد النقاط.</p>
      {g.status === 'idle' && (
        <div className="panel pg-over"><h3>جاهز؟</h3>
          <p className="pg-note">جمع وطرح وضرب وقسمة بسرعة جنون.</p>
          <Button onClick={start}><Play size={16} /> ابدأ</Button></div>
      )}
      {g.status === 'playing' && g.q && (
        <div className="panel" style={{ textAlign: 'center', padding: 20 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 800, direction: 'ltr', marginBottom: 18 }}>{g.q.text} = ؟</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, direction: 'ltr' }}>
            {g.q.options.map((v) => {
              const cls = g.picked === null ? '' : v === g.q.a ? 'btn--primary' : v === g.picked ? '' : '';
              const style = g.picked === null ? {} : v === g.q.a
                ? { background: '#16a34a', borderColor: '#16a34a' }
                : v === g.picked ? { background: '#7f1d1d', borderColor: '#7f1d1d' } : {};
              return (
                <button type="button" key={v} className={`btn ${cls}`} style={{ fontSize: 22, fontWeight: 800, ...style }} onClick={() => answer(v)}>{v}</button>
              );
            })}
          </div>
          {g.streak >= 5 && <p className="pg-note" style={{ marginTop: 10 }}>سلسلة {g.streak}! نقاط مضاعفة</p>}
        </div>
      )}
      {g.status === 'over' && (
        <div className="panel pg-over"><h3>الوقت خلص!</h3>
          <div className="pg-big">{g.score}</div>
          <p className="pg-note">{g.score >= st.best && g.score > 0 ? 'رقم قياسي جديد!' : `أفضل نتيجة: ${st.best}`}</p>
          <Button onClick={start}>العب تاني</Button></div>
      )}
    </div>
  );
}
