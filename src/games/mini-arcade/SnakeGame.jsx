import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Play, RotateCcw } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../shared/mini.css';
import { sfx } from '../shared/sound.js';
import { usePersist } from '../shared/useBest.js';

const GAME_ID = 'mini-arcade';
const N = 17;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

const fresh = () => ({
  snake: [[8, 8], [8, 9], [8, 10]],
  dir: 'up',
  food: [8, 4],
  status: 'idle',
  eaten: 0,
});

export default function SnakeGame({ sound }) {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist('mini-arcade.snake', { best: 0 });
  const [g, setG] = useState(fresh);
  const gRef = useRef(g);
  gRef.current = g;
  const stRef = useRef(st);
  stRef.current = st;
  const timer = useRef(null);
  const touch = useRef(null);
  const reported = useRef(true);

  const placeFood = (snake) => {
    const busy = new Set(snake.map(([x, y]) => `${x},${y}`));
    const free = [];
    for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) if (!busy.has(`${x},${y}`)) free.push([x, y]);
    return free[Math.floor(Math.random() * free.length)] || null;
  };

  const gameOver = useCallback(() => {
    clearInterval(timer.current);
    const cur = gRef.current;
    if (!reported.current) {
      reported.current = true;
      recordPlay(GAME_ID, cur.eaten);
      if (cur.eaten > stRef.current.best) patch({ best: cur.eaten });
    }
    if (sound) sfx.boom();
    setG({ ...cur, status: 'over' });
  }, [patch, recordPlay, sound]);

  const step = useCallback(() => {
    const cur = gRef.current;
    if (cur.status !== 'playing') return;
    const [dx, dy] = DIRS[cur.dir];
    const [hx, hy] = cur.snake[0];
    const nx = hx + dx;
    const ny = hy + dy;
    if (nx < 0 || ny < 0 || nx >= N || ny >= N || cur.snake.some(([x, y]) => x === nx && y === ny)) {
      gameOver();
      return;
    }
    const ate = cur.food && nx === cur.food[0] && ny === cur.food[1];
    const snake = [[nx, ny], ...cur.snake];
    if (!ate) snake.pop();
    if (ate && sound) sfx.eat();
    const food = ate ? placeFood(snake) : cur.food;
    if (!food) { gameOver(); return; }
    setG({ ...cur, snake, food, eaten: cur.eaten + (ate ? 1 : 0) });
  }, [gameOver, sound]);

  const turn = useCallback((dir) => {
    const cur = gRef.current;
    const opp = { up: 'down', down: 'up', left: 'right', right: 'left' };
    if (opp[dir] === cur.dir) return;
    setG({ ...cur, dir });
  }, []);

  const start = () => {
    clearInterval(timer.current);
    reported.current = false;
    setG({ ...fresh(), status: 'playing' });
    timer.current = setInterval(step, 150);
  };

  useEffect(() => {
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    const onKey = (e) => {
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      if (gRef.current.status !== 'playing') { start(); return; }
      turn(d);
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); clearInterval(timer.current); };
  }, [turn]);

  const onStart = (e) => { const t = e.touches[0]; touch.current = [t.clientX, t.clientY]; };
  const onEnd = (e) => {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current[0];
    const dy = t.clientY - touch.current[1];
    touch.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
      if (gRef.current.status !== 'playing') start();
      return;
    }
    if (gRef.current.status !== 'playing') { start(); return; }
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  };

  const cells = [];
  const body = new Set(g.snake.map(([x, y]) => `${x},${y}`));
  for (let y = 0; y < N; y += 1) {
    for (let x = 0; x < N; x += 1) {
      const isHead = g.snake[0][0] === x && g.snake[0][1] === y;
      const isFood = g.food && g.food[0] === x && g.food[1] === y;
      cells.push(<div key={`${x},${y}`} className={`sn-c ${isHead ? 'h' : body.has(`${x},${y}`) ? 's' : isFood ? 'f' : ''}`} />);
    }
  }

  return (
    <div>
      <p className="pg-note">كل الأكل وكبّر من غير ما تخبط في الحيطة أو في نفسك. أكلت: <b>{g.eaten}</b> — الأفضل: <b>{st.best}</b></p>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        <div className="sn" style={{ gridTemplateColumns: `repeat(${N}, var(--cs, 18px))`, gap: 2, '--cs': '18px' }} onTouchStart={onStart} onTouchEnd={onEnd} role="grid" aria-label="لعبة الثعبان">
          {cells}
        </div>
      </div>
      <div className="pg-pad" aria-label="أزرار الحركة" style={{ marginTop: 10 }}>
        <span /><button type="button" aria-label="فوق" onClick={() => (g.status === 'playing' ? turn('up') : start())}><ArrowUp size={20} /></button><span />
        <button type="button" aria-label="شمال" onClick={() => turn('left')}><ArrowLeft size={20} /></button>
        <button type="button" aria-label="تحت" onClick={() => turn('down')}><ArrowDown size={20} /></button>
        <button type="button" aria-label="يمين" onClick={() => turn('right')}><ArrowRight size={20} /></button>
      </div>
      {g.status !== 'playing' && (
        <div style={{ textAlign: 'center', marginTop: 12 }}>
          <Button onClick={start}>{g.status === 'over' ? <><RotateCcw size={16} /> العب تاني</> : <><Play size={16} /> ابدأ</>}</Button>
        </div>
      )}
    </div>
  );
}
