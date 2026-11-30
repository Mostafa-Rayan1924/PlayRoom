import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../shared/mini.css';
import { sfx } from '../shared/sound.js';
import { usePersist } from '../shared/useBest.js';

const GAME_ID = 'mini-arcade';
const DURATION = 30;
const HOLES = 9;

export default function WhackGame({ sound }) {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist('mini-arcade.whack', { best: 0 });
  const [g, setG] = useState({ status: 'idle', score: 0, left: DURATION, mole: -1, bomb: -1 });
  const gRef = useRef(g);
  gRef.current = g;
  const stRef = useRef(st);
  stRef.current = st;
  const tick = useRef(null);
  const popper = useRef(null);
  const reported = useRef(true);

  useEffect(() => () => { clearInterval(tick.current); clearTimeout(popper.current); }, []);

  const stop = () => {
    clearInterval(tick.current);
    clearTimeout(popper.current);
    const cur = gRef.current;
    if (!reported.current) {
      reported.current = true;
      recordPlay(GAME_ID, cur.score);
      if (cur.score > stRef.current.best) patch({ best: cur.score });
    }
    if (sound) sfx.over();
    setG({ ...cur, status: 'over', mole: -1, bomb: -1 });
  };

  const start = () => {
    reported.current = false;
    clearInterval(tick.current);
    clearTimeout(popper.current);
    setG({ status: 'playing', score: 0, left: DURATION, mole: Math.floor(Math.random() * HOLES), bomb: -1 });
    tick.current = setInterval(() => {
      const cur = gRef.current;
      if (cur.status !== 'playing') return;
      if (cur.left <= 1) { stop(); return; }
      setG({ ...cur, left: cur.left - 1 });
    }, 1000);
    const pop = () => {
      const cur = gRef.current;
      if (cur.status !== 'playing') return;
      const bomb = Math.random() < 0.25 ? Math.floor(Math.random() * HOLES) : -1;
      let mole = Math.floor(Math.random() * HOLES);
      if (mole === bomb) mole = (mole + 1) % HOLES;
      setG({ ...cur, mole, bomb });
      popper.current = setTimeout(pop, cur.left < DURATION / 2 ? 600 : 850);
    };
    popper.current = setTimeout(pop, 700);
  };

  const whack = (i) => {
    const cur = gRef.current;
    if (cur.status !== 'playing') return;
    if (i === cur.mole) {
      if (sound) sfx.pop();
      setG({ ...cur, score: cur.score + 1, mole: -1 });
    } else if (i === cur.bomb) {
      if (sound) sfx.wrong();
      setG({ ...cur, score: Math.max(0, cur.score - 2), bomb: -1 });
    }
  };

  return (
    <div>
      <p className="pg-note">اضرب القنفذ 🦔 ومتلمسش القنبلة 💣 (ناقص نقطتين). عندك {DURATION} ثانية. النقاط: <b>{g.score}</b> — الأفضل: <b>{st.best}</b> — الوقت: <b>{g.left}</b></p>
      <div className="wm" role="grid" aria-label="اضرب القنفذ">
        {Array.from({ length: HOLES }, (_, i) => (
          <button type="button" key={i} onClick={() => whack(i)} aria-label={`جحر ${i + 1}`}>
            {i === g.mole ? '🦔' : i === g.bomb ? '💣' : ''}
          </button>
        ))}
      </div>
      <div style={{ textAlign: 'center', marginTop: 12 }}>
        {g.status !== 'playing' && <Button onClick={start}><Play size={16} /> {g.status === 'over' ? 'العب تاني' : 'ابدأ'}</Button>}
      </div>
    </div>
  );
}
