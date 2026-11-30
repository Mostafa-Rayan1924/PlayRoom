import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../shared/mini.css';
import { sfx } from '../shared/sound.js';
import { usePersist } from '../shared/useBest.js';
import { ANSWERS, EXTRA } from './words.js';

const GAME_ID = 'wordle-ar';
const TRIES = 6;
const LEN = 5;
const VALID = new Set([...ANSWERS, ...EXTRA]);

const norm = (w) =>
  w.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');

const KB = [
  ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
  ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط'],
  ['ئ', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ'],
];

const fresh = () => ({
  answer: ANSWERS[Math.floor(Math.random() * ANSWERS.length)],
  rows: [],
  input: '',
  status: 'playing',
});

function grade(guess, answer) {
  const marks = Array(LEN).fill('x');
  const rest = {};
  for (let i = 0; i < LEN; i += 1) {
    if (guess[i] === answer[i]) marks[i] = 'g';
    else rest[answer[i]] = (rest[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < LEN; i += 1) {
    if (marks[i] === 'x' && rest[guess[i]] > 0) { marks[i] = 'y'; rest[guess[i]] -= 1; }
  }
  return marks;
}

export default function WordleAr() {
  const { recordPlay } = useStats();
  const [st, patch] = usePersist(GAME_ID, { best: 0, streak: 0, sound: true });
  const [g, setG] = useState(fresh);
  const [toast, setToast] = useState('');
  const gRef = useRef(g);
  gRef.current = g;
  const stRef = useRef(st);
  stRef.current = st;
  const reported = useRef(false);
  const toastTimer = useRef(null);

  const say = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1600);
  }, []);

  const finish = useCallback((won, tries) => {
    if (reported.current) return;
    reported.current = true;
    const score = won ? TRIES - tries + 1 : 0;
    const streak = won ? stRef.current.streak + 1 : 0;
    patch({ streak, best: Math.max(stRef.current.best, streak) });
    recordPlay(GAME_ID, score);
    if (stRef.current.sound) (won ? sfx.win : sfx.over)();
  }, [patch, recordPlay]);

  const submit = useCallback(() => {
    const cur = gRef.current;
    if (cur.status !== 'playing') return;
    if (cur.input.length < LEN) { say('كمّل الخمس حروف'); return; }
    if (!VALID.has(cur.input)) { say('الكلمه دي مش في القاموس'); return; }
    const marks = grade(cur.input, cur.answer);
    const rows = [...cur.rows, { word: cur.input, marks }];
    const won = cur.input === cur.answer;
    const lost = !won && rows.length >= TRIES;
    const status = won ? 'won' : lost ? 'lost' : 'playing';
    if (stRef.current.sound) (won ? sfx.correct : sfx.click)();
    setG({ ...cur, rows, input: '', status });
    if (won || lost) finish(won, rows.length);
  }, [finish, say]);

  const press = useCallback((key) => {
    const cur = gRef.current;
    if (cur.status !== 'playing') return;
    if (key === 'enter') { submit(); return; }
    if (key === 'back') { setG({ ...cur, input: cur.input.slice(0, -1) }); return; }
    const letters = norm(key);
    if (cur.input.length + letters.length > LEN) return;
    if (stRef.current.sound) sfx.tick();
    setG({ ...cur, input: cur.input + letters });
  }, [submit]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Enter') { press('enter'); return; }
      if (e.key === 'Backspace') { press('back'); return; }
      if (/^[\u0621-\u064A]$/.test(e.key)) press(e.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  const restart = () => {
    const cur = gRef.current;
    if (cur.status === 'playing' && cur.rows.length > 0 && !reported.current) {
      reported.current = true;
      patch({ streak: 0 });
      recordPlay(GAME_ID, 0);
    }
    reported.current = false;
    setG(fresh());
  };

  const keyState = (k) => {
    const letters = norm(k);
    let best = '';
    const rank = { g: 3, y: 2, x: 1, '': 0 };
    for (const r of g.rows) {
      for (let i = 0; i < LEN; i += 1) {
        if (letters.includes(r.word[i]) && rank[r.marks[i]] > rank[best]) best = r.marks[i];
      }
    }
    return best;
  };

  return (
    <div className="pg" style={{ '--pg-glow': 'rgba(56,189,248,.18)' }}>
      <div className="panel pg-bar">
        <div className="pg-stat"><b>{st.streak}</b><span>سلسلة</span></div>
        <div className="pg-stat"><b>{st.best}</b><span>أفضل سلسلة</span></div>
        <div className="pg-bar__actions">
          <button type="button" className="btn btn--ghost btn--sm" aria-label="الصوت" onClick={() => patch({ sound: !st.sound })}>{st.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
          <button type="button" className="btn btn--ghost btn--sm" aria-label="كلمة جديدة" onClick={restart}><RotateCcw size={16} /></button>
        </div>
      </div>
      <p className="pg-note">خمّن الكلمة من 5 حروف في {TRIES} محاولات. الهمزة والتاء المربوطة والألف المقصورة بتتحسب للحرف الأصلي.</p>
      <div className="wd-board" role="grid" aria-label="محاولات التخمين">
        {Array.from({ length: TRIES }, (_, r) => {
          const row = g.rows[r];
          const isCurrent = r === g.rows.length && g.status === 'playing';
          const letters = row ? row.word : isCurrent ? g.input : '';
          return (
            <div className="wd-row" key={r}>
              {Array.from({ length: LEN }, (_, c) => (
                <div key={c} className={`wd-cell ${row ? row.marks[c] : letters[c] ? 'f' : ''}`}>{letters[c] || ''}</div>
              ))}
            </div>
          );
        })}
      </div>
      {toast && <p className="pg-note" style={{ color: 'var(--warn, #fbbf24)', fontWeight: 700 }}>{toast}</p>}
      <div className="wd-kb">
        <button type="button" className="wd-key wide" onClick={() => press('enter')}>ادخل</button>
        {KB.flat().map((k) => (
          <button type="button" key={k} className={`wd-key ${keyState(k)}`} onClick={() => press(k)}>{k}</button>
        ))}
        <button type="button" className="wd-key wide" aria-label="مسح" onClick={() => press('back')}><Delete size={16} /></button>
      </div>
      {g.status === 'won' && (
        <div className="panel pg-over"><h3>مظبوط!</h3>
          <p className="pg-note">جبتها في <b>{g.rows.length}</b> من {TRIES} محاولات. السلسلة: <b>{st.streak}</b></p>
          <Button onClick={restart}>كلمة جديدة</Button></div>
      )}
      {g.status === 'lost' && (
        <div className="panel pg-over"><h3>خلصت المحاولات</h3>
          <p className="pg-note">الكلمة كانت: <b style={{ fontSize: 22 }}>{g.answer}</b></p>
          <Button onClick={restart}>حاول تاني</Button></div>
      )}
    </div>
  );
}
