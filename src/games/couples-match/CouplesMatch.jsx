import { useRef, useState } from 'react';
import { Heart, Play, ArrowLeft, RotateCcw, Home, Check, X, Trophy, EyeOff } from 'lucide-react';
import { useStats } from '../../context/StatsContext.jsx';
import './couples-match.css';
import { ROUND_SIZE, pickQuestions, score, tierFor } from './logic.js';
import { loadStore, saveStore } from './store.js';

const GAME_ID = 'couples-match';

function Options({ q, value, onPick }) {
  return (
    <div className="cm-options" role="group" aria-label="الاختيارات">
      {q.options.map((o, i) => (
        <button key={o} type="button" className={`cm-opt ${value === i ? 'is-on' : ''}`} aria-pressed={value === i} onClick={() => onPick(i)}>
          <span className="cm-opt__dot" aria-hidden="true" />{o}
        </button>
      ))}
    </div>
  );
}

export default function CouplesMatch() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [phase, setPhase] = useState('menu'); // menu | answer | handover | guess | result
  const [roles, setRoles] = useState([0, 1]); // [اللي بيجاوب، اللي بيخمّن]
  const [qs, setQs] = useState([]);
  const [idx, setIdx] = useState(0);
  const [pick, setPick] = useState(null);
  const [a1, setA1] = useState([]);
  const [a2, setA2] = useState([]);
  const [newBest, setNewBest] = useState(false);
  const seenRef = useRef([]);

  const names = [store.names[0].trim() || 'اللاعب الأول', store.names[1].trim() || 'اللاعب التاني'];
  const setName = (i, v) => setStore((s) => { const n = { ...s, names: s.names.map((x, k) => (k === i ? v.slice(0, 16) : x)) }; saveStore(n); return n; });

  const begin = (r) => {
    const { picked, seen } = pickQuestions(seenRef.current);
    seenRef.current = seen;
    setRoles(r); setQs(picked); setIdx(0); setPick(null); setA1([]); setA2([]); setNewBest(false);
    setPhase('answer');
    window.scrollTo?.({ top: 0 });
  };

  const next = () => {
    if (pick == null) return;
    const answering = phase === 'answer';
    const list = [...(answering ? a1 : a2), pick];
    if (answering) setA1(list); else setA2(list);
    setPick(null);
    if (idx + 1 < ROUND_SIZE) { setIdx(idx + 1); return; }
    if (answering) { setPhase('handover'); setIdx(0); return; }
    const s = score(a1, list);
    const cur = store;
    const best = Math.max(cur.best, s);
    setNewBest(s > cur.best && s > 0);
    const n = { ...cur, best, rounds: cur.rounds + 1 };
    setStore(n); saveStore(n);
    recordPlay(GAME_ID, s);
    setPhase('result');
    window.scrollTo?.({ top: 0 });
  };

  const [who, other] = roles;
  const q = qs[idx];

  if (phase === 'menu') {
    return (
      <div className="cm">
        <div className="cm-hero">
          <div className="cm-hero__hearts" aria-hidden="true">💞</div>
          <h3>مين يعرف التاني أكتر؟</h3>
          <p>واحد فيكم بيجاوب ٥ أسئلة عن نفسه: أكله وخروجاته وذوقه. وبعدين التاني بيحاول يخمّن نفس الإجابات. شوفوا هتطابقوا كام من ٥!</p>
        </div>
        <div className="cm-panel cm-names">
          <label>اسم اللاعب الأول<input value={store.names[0]} onChange={(e) => setName(0, e.target.value)} placeholder="اختياري" maxLength={16} /></label>
          <label>اسم اللاعب التاني<input value={store.names[1]} onChange={(e) => setName(1, e.target.value)} placeholder="اختياري" maxLength={16} /></label>
        </div>
        <button type="button" className="cm-primary" onClick={() => begin([0, 1])}><Play size={22} />ابدأ اللعب</button>
        <div className="cm-best"><Trophy size={16} />أحسن نتيجة: <b>{store.best}/{ROUND_SIZE}</b><span>· {store.rounds} جولة</span></div>
      </div>
    );
  }

  if (phase === 'handover') {
    return (
      <div className="cm">
        <div className="cm-hero cm-hand">
          <div className="cm-hero__hearts" aria-hidden="true"><EyeOff size={44} /></div>
          <h3>إجاباتك اتسجلت يا {names[who]} ✅</h3>
          <p>إدّي الموبايل لـ <b>{names[other]}</b> من غير ما تبصّوا على الإجابات. دلوقتي هيحاول يخمّن إجاباتك في كل سؤال.</p>
        </div>
        <button type="button" className="cm-primary" onClick={() => setPhase('guess')}>أنا {names[other]}، يلا نخمّن<ArrowLeft size={22} /></button>
      </div>
    );
  }

  if (phase === 'result') {
    const s = score(a1, a2);
    const t = tierFor(s);
    return (
      <div className="cm">
        <div className="cm-hero cm-result">
          <div className="cm-hero__hearts" aria-hidden="true">{t.emoji}</div>
          <div className="cm-score" aria-label={`النتيجة ${s} من ${ROUND_SIZE}`}><b>{s}</b><span>/{ROUND_SIZE}</span></div>
          <h3>{t.title}</h3>
          <p>{t.msg}</p>
          {newBest && <div className="cm-badge">🏆 أحسن نتيجة جديدة!</div>}
        </div>
        <div className="cm-panel">
          <h4 className="cm-h">مراجعة الإجابات</h4>
          <ul className="cm-review">
            {qs.map((x, i) => {
              const ok = a1[i] === a2[i];
              return (
                <li key={x.id} className={ok ? 'is-ok' : 'is-no'}>
                  <div className="cm-review__q"><span className="cm-review__mark" aria-label={ok ? 'متطابق' : 'مش متطابق'}>{ok ? <Check size={16} /> : <X size={16} />}</span>{x.q}</div>
                  <div className="cm-review__a"><small>{names[who]}</small><b>{x.options[a1[i]]}</b></div>
                  <div className="cm-review__a"><small>{names[other]}</small><b>{x.options[a2[i]]}</b></div>
                </li>
              );
            })}
          </ul>
        </div>
        <button type="button" className="cm-primary" onClick={() => begin([other, who])}><RotateCcw size={20} />العب مرة أخرى (نبدّل الأدوار)</button>
        <button type="button" className="cm-secondary" onClick={() => setPhase('menu')}><Home size={18} />القايمة الرئيسية</button>
      </div>
    );
  }

  const answering = phase === 'answer';
  const player = answering ? who : other;
  return (
    <div className="cm">
      <div className="cm-top">
        <span className="cm-who">{answering ? `${names[player]} بيجاوب عن نفسه` : `${names[player]} بيخمّن إجابة ${names[who]}`}</span>
        <span className="cm-counter">{idx + 1}/{ROUND_SIZE}</span>
      </div>
      <div className="cm-progress" role="progressbar" aria-valuemin={0} aria-valuemax={ROUND_SIZE} aria-valuenow={idx + 1}><i style={{ width: `${((idx + 1) / ROUND_SIZE) * 100}%` }} /></div>
      <div className="cm-card" key={`${phase}-${idx}`}>
        <small className="cm-card__hint"><Heart size={14} />{answering ? 'جاوب بصراحة عن نفسك' : `إنت شايف ${names[who]} هيختار إيه؟`}</small>
        <h3>{q.q}</h3>
        <Options q={q} value={pick} onPick={setPick} />
      </div>
      <button type="button" className="cm-primary" disabled={pick == null} onClick={next}>
        {idx + 1 === ROUND_SIZE ? (answering ? 'خلصت' : 'شوف النتيجة') : 'التالي'}<ArrowLeft size={22} />
      </button>
    </div>
  );
}
