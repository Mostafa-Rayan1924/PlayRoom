import { useEffect, useRef, useState } from 'react';
import { Flag, MousePointerClick, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../shared/mini.css';
import { sfx } from '../shared/sound.js';
import { usePersist } from '../shared/useBest.js';
import { buildBoard, isWin, reveal } from './logic.js';

const GAME_ID = 'minesweeper';
const ROWS = 9;
const COLS = 9;
const MINES = 12;

const fresh = () => ({ board: null, status: 'idle', secs: 0, flags: 0 });

export default function Minesweeper() {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist(GAME_ID, { best: 0, sound: true });
  const [g, setG] = useState(fresh);
  const [flagMode, setFlagMode] = useState(false);
  const gRef = useRef(g);
  gRef.current = g;
  const stRef = useRef(st);
  stRef.current = st;
  const reported = useRef(false);
  const timer = useRef(null);
  const longPress = useRef(null);

  useEffect(() => () => clearInterval(timer.current), []);

  const startTimer = () => {
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      const cur = gRef.current;
      if (cur.status === 'playing') setG({ ...cur, secs: cur.secs + 1 });
    }, 1000);
  };

  const endGame = (won, board, secs) => {
    clearInterval(timer.current);
    if (!reported.current) {
      reported.current = true;
      recordPlay(GAME_ID, won ? Math.max(1, 300 - secs) : 0);
      if (won && (stRef.current.best === 0 || secs < stRef.current.best)) patch({ best: secs });
    }
    if (stRef.current.sound) (won ? sfx.win : sfx.boom)();
    setG({ board, status: won ? 'won' : 'lost', secs, flags: gRef.current.flags });
  };

  const open = (i) => {
    const cur = gRef.current;
    if (cur.status === 'lost' || cur.status === 'won') return;
    let board = cur.board;
    let status = cur.status;
    if (!board) {
      board = buildBoard(ROWS, COLS, MINES, i);
      status = 'playing';
      startTimer();
      setG({ ...cur, board, status });
    }
    if (board[i].flag || board[i].open) return;
    const { board: next, boom } = reveal(board, i, ROWS, COLS);
    if (stRef.current.sound && !boom) sfx.pop();
    if (boom) { endGame(false, next, gRef.current.secs); return; }
    if (isWin(next)) { endGame(true, next, gRef.current.secs); return; }
    setG({ ...gRef.current, board: next, status });
  };

  const toggleFlag = (i) => {
    const cur = gRef.current;
    if (!cur.board || cur.status === 'won' || cur.status === 'lost') return;
    const cell = cur.board[i];
    if (cell.open) return;
    const board = cur.board.map((c, j) => (j === i ? { ...c, flag: !c.flag } : c));
    if (stRef.current.sound) sfx.click();
    setG({ ...cur, board, flags: cur.flags + (cell.flag ? -1 : 1) });
  };

  const tap = (i) => { if (flagMode) toggleFlag(i); else open(i); };
  const onDown = (i) => { longPress.current = setTimeout(() => { toggleFlag(i); longPress.current = null; }, 350); };
  const onUp = (i) => {
    if (longPress.current) { clearTimeout(longPress.current); longPress.current = null; tap(i); }
  };

  const restart = () => {
    const cur = gRef.current;
    if (cur.status === 'playing' && !reported.current) { reported.current = true; recordPlay(GAME_ID, 0); }
    reported.current = false;
    clearInterval(timer.current);
    setG(fresh());
  };

  const fmt = (s) => `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, '0')}`;
  const empty = !g.board;

  return (
    <div className="pg" style={{ '--pg-glow': 'rgba(248,113,113,.18)' }}>
      <div className="panel pg-bar">
        <div className="pg-stat"><b>{MINES - g.flags}</b><span>ألغام</span></div>
        <div className="pg-stat"><b>{fmt(g.secs)}</b><span>وقت</span></div>
        <div className="pg-stat"><b>{st.best ? fmt(st.best) : '—'}</b><span>الأفضل</span></div>
        <div className="pg-bar__actions">
          <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت" onClick={() => patch({ sound: !st.sound })}>{st.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <button type="button" className="btn btn--ghost btn--sm" aria-label="من الأول" onClick={restart}><RotateCcw size={16} /></button>
        </div>
      </div>
      <p className="pg-note">افتح كل الخلايا من غير ما تلمس لغم. دوس مطوّلًا أو فعّل وضع العلم عشان تعلّم على اللغم. أول نقرة دايمًا آمنة.</p>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
        <Button variant={flagMode ? 'primary' : 'ghost'} onClick={() => setFlagMode((v) => !v)}>
          {flagMode ? <Flag size={16} /> : <MousePointerClick size={16} />}
          {flagMode ? 'وضع العلم شغال' : 'وضع الفتح شغال'}
        </Button>
      </div>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${COLS}, var(--cs, 32px))`, gap: 3, '--cs': '32px' }} role="grid" aria-label="لوحة الألغام">
          {(g.board || Array.from({ length: ROWS * COLS }, () => null)).map((c, i) => (
            <button
              type="button"
              key={i}
              className={`mn-c ${c?.open ? 'o' : ''} ${c?.open && c.mine ? 'b' : ''} ${c?.flag ? 'fl' : ''}`}
              onMouseDown={() => onDown(i)}
              onMouseUp={() => onUp(i)}
              onMouseLeave={() => { if (longPress.current) { clearTimeout(longPress.current); longPress.current = null; } }}
              onTouchStart={() => onDown(i)}
              onTouchEnd={(e) => { e.preventDefault(); onUp(i); }}
              onContextMenu={(e) => { e.preventDefault(); toggleFlag(i); }}
              aria-label={`خلية ${i + 1}`}
            >
              {c ? (c.open ? (c.mine ? '💣' : c.n ? <span className={`mn-${c.n}`}>{c.n}</span> : '') : c.flag ? '🚩' : '') : ''}
            </button>
          ))}
        </div>
      </div>
      {empty && <p className="pg-note" style={{ textAlign: 'center' }}>دوس على أي خلية عشان تبدأ.</p>}
      {g.status === 'won' && (
        <div className="panel pg-over"><h3>نضّفت الحقل كله!</h3>
          <p className="pg-note">خلصت في <b>{fmt(g.secs)}</b></p>
          <Button onClick={restart}>العب تاني</Button></div>
      )}
      {g.status === 'lost' && (
        <div className="panel pg-over"><h3>بوم!</h3>
          <p className="pg-note">دست على لغم. حاول تاني.</p>
          <Button onClick={restart}>العب تاني</Button></div>
      )}
    </div>
  );
}
