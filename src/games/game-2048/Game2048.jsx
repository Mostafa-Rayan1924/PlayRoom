import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../shared/mini.css';
import { sfx } from '../shared/sound.js';
import { usePersist } from '../shared/useBest.js';
import { addRandom, canMove, emptyBoard, maxTile, move } from './logic.js';

const GAME_ID = 'game-2048';

function fresh() {
  let b = addRandom(emptyBoard()).board;
  b = addRandom(b).board;
  return { board: b, score: 0, prev: null, won: false, over: false, newAt: null, keepGoing: false };
}

export default function Game2048() {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist('game-2048', { best: 0, sound: true });
  const [g, setG] = useState(fresh);
  const gRef = useRef(g);
  gRef.current = g;
  const stRef = useRef(st);
  stRef.current = st;
  const touch = useRef(null);
  const reported = useRef(false);

  const play = useCallback((dir) => {
    const cur = gRef.current;
    if (cur.over) return;
    const res = move(cur.board, dir);
    if (!res.moved) return;
    const added = addRandom(res.board);
    const score = cur.score + res.gain;
    const over = !canMove(added.board);
    const won = cur.won || maxTile(added.board) >= 2048;
    if (stRef.current.sound) (res.gain ? sfx.pop : sfx.click)();
    if (score > stRef.current.best) patch({ best: score });
    if (over && stRef.current.sound) sfx.over();
    setG({ ...cur, board: added.board, score, prev: { board: cur.board, score: cur.score }, over, won, newAt: added.at });
  }, [patch]);

  useEffect(() => {
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' };
    const onKey = (e) => {
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      play(d);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [play]);

  useEffect(() => {
    if (g.over && !reported.current) { reported.current = true; recordPlay(GAME_ID, g.score); }
    if (!g.over) reported.current = false;
  }, [g.over, g.score, recordPlay]);

  const restart = () => {
    const cur = gRef.current;
    if (!cur.over && cur.score > 0 && !reported.current) recordPlay(GAME_ID, cur.score);
    reported.current = false;
    setG(fresh());
  };
  const undo = () => {
    const cur = gRef.current;
    if (!cur.prev) return;
    setG({ ...cur, board: cur.prev.board, score: cur.prev.score, prev: null, over: false, newAt: null });
  };
  const onStart = (e) => { const t = e.touches[0]; touch.current = [t.clientX, t.clientY]; };
  const onEnd = (e) => {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current[0];
    const dy = t.clientY - touch.current[1];
    touch.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    play(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  };

  return (
    <div className="pg" style={{ '--pg-glow': 'rgba(250,204,21,.18)' }}>
      <div className="panel pg-bar">
        <div className="pg-stat"><b>{g.score}</b><span>نقطة</span></div>
        <div className="pg-stat"><b>{st.best}</b><span>الأفضل</span></div>
        <div className="pg-bar__actions">
          <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت" onClick={() => patch({ sound: !st.sound })}>{st.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <button type="button" className="btn btn--ghost btn--sm" aria-label="تراجع" onClick={undo} disabled={!g.prev}><Undo2 size={16} /></button>
          <button type="button" className="btn btn--ghost btn--sm" aria-label="من الأول" onClick={restart}><RotateCcw size={16} /></button>
        </div>
      </div>
      <p className="pg-note">دمّج الأرقام المتشابهة لحد ما توصل ٢٠٤٨. حرّك بالأسهم أو بالسحب على الشاشة.</p>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        <div className="g48" onTouchStart={onStart} onTouchEnd={onEnd} role="grid" aria-label="لوحة اللعبة">
          {g.board.flat().map((v, i) => (
            <div key={i} className={`${v ? (v > 2048 ? 't-big' : `t-${v}`) : ''} ${g.newAt === i ? 'is-new' : ''}`}>{v || ''}</div>
          ))}
        </div>
      </div>
      <div className="pg-pad" aria-label="أزرار الحركة">
        <span /><button type="button" aria-label="فوق" onClick={() => play('up')}><ArrowUp size={20} /></button><span />
        <button type="button" aria-label="شمال" onClick={() => play('left')}><ArrowLeft size={20} /></button>
        <button type="button" aria-label="تحت" onClick={() => play('down')}><ArrowDown size={20} /></button>
        <button type="button" aria-label="يمين" onClick={() => play('right')}><ArrowRight size={20} /></button>
      </div>
      {g.won && !g.over && !g.keepGoing && (
        <div className="panel pg-over"><h3>وصلت ٢٠٤٨!</h3><p className="pg-note">كمّل عشان تكسر رقمك القياسي.</p>
          <Button onClick={() => setG({ ...g, keepGoing: true })}>كمّل</Button></div>
      )}
      {g.over && (
        <div className="panel pg-over"><h3>مفيش حركات تانية</h3><div className="pg-big">{g.score}</div>
          <p className="pg-note">أكبر رقم وصلتله: <b>{maxTile(g.board)}</b></p>
          <Button onClick={restart}>العب تاني</Button></div>
      )}
    </div>
  );
}
