import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, Play, Trophy, Timer, Check, X, KeyRound, Eye, EyeOff, Home } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import './password-game.css';
import {
  RULES, RULE_COUNT, ruleText, evaluate, unlockedCount, firstFailing, isWin, scoreOf, todayInfo,
  SPECIALS, EMOJI, ROMAN, GOLD, MONTH_LABELS,
} from './logic.js';
import { loadStore, saveStore } from './store.js';
import { sfx } from './sound.js';

const GAME_ID = 'password-game';
const AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/[0-9]/g, (d) => AR[d]);
const fmt = (s) => `${ar(Math.floor(s / 60))}:${ar(String(s % 60).padStart(2, '0'))}`;
const CHIPS = [...SPECIALS, EMOJI, ROMAN, GOLD, '!'];

export default function PasswordGame() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [phase, setPhase] = useState('menu'); // menu | play | won
  const [pwd, setPwd] = useState('');
  const [unlocked, setUnlocked] = useState(1);
  const [seconds, setSeconds] = useState(0);
  const [edits, setEdits] = useState(0);
  const [show, setShow] = useState(true);
  const [won, setWon] = useState(null);
  const ctx = useMemo(() => todayInfo(), []);
  const storeRef = useRef(store);
  storeRef.current = store;
  const startRef = useRef(0);
  const inputRef = useRef(null);
  const recordedRef = useRef(false);

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);
  const play = (name) => { if (storeRef.current.sound) sfx[name]?.(); };

  const results = useMemo(() => evaluate(pwd, ctx), [pwd, ctx]);
  const failing = firstFailing(results, unlocked);
  const passedCount = results.slice(0, unlocked).filter(Boolean).length;

  useEffect(() => {
    if (phase !== 'play') return undefined;
    const id = setInterval(() => {
      if (startRef.current) setSeconds(Math.floor((Date.now() - startRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [phase]);

  const saveProgress = useCallback((reached, score, time, isWon) => {
    const cur = storeRef.current;
    patch({
      plays: cur.plays + 1,
      wins: cur.wins + (isWon ? 1 : 0),
      bestRule: Math.max(cur.bestRule, reached),
      bestScore: Math.max(cur.bestScore, score),
      bestTime: isWon ? (cur.bestTime === null ? time : Math.min(cur.bestTime, time)) : cur.bestTime,
    });
  }, [patch]);

  const onChange = (value) => {
    if (phase !== 'play') return;
    if (!startRef.current && value) startRef.current = Date.now();
    const res = evaluate(value, ctx);
    const prevFail = firstFailing(evaluate(pwd, ctx), unlocked);
    const next = unlockedCount(res, unlocked);
    setPwd(value);
    setEdits((e) => e + 1);
    if (next > unlocked) { setUnlocked(next); play('unlock'); }
    else if (firstFailing(res, unlocked) > -1 && prevFail === -1) play('fail');
    else play('type');
    if (isWin(res)) {
      const time = startRef.current ? Math.max(1, Math.floor((Date.now() - startRef.current) / 1000)) : 0;
      const score = scoreOf(RULE_COUNT, true, time);
      const record = score > storeRef.current.bestScore;
      saveProgress(RULE_COUNT, score, time, true);
      recordedRef.current = true;
      recordPlay(GAME_ID, score);
      play('win');
      setSeconds(time);
      setWon({ time, score, len: [...value].length, edits: edits + 1, record, password: value });
      setPhase('won');
    }
  };

  const begin = () => {
    play('click');
    startRef.current = 0;
    recordedRef.current = false;
    setPwd(''); setUnlocked(1); setSeconds(0); setEdits(0); setWon(null);
    setPhase('play');
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const leave = () => {
    // لو كان في تقدّم حقيقي (٣ قواعد على الأقل) وانت بتبدأ من جديد، بنسجّله
    if (phase === 'play' && unlocked >= 3 && !recordedRef.current) {
      const score = scoreOf(unlocked, false, seconds);
      saveProgress(unlocked, score, seconds, false);
      recordPlay(GAME_ID, score);
    }
  };
  const restart = () => { leave(); begin(); };
  const toMenu = () => { play('click'); leave(); setPhase('menu'); };

  const insert = (txt) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? pwd.length;
    const end = el?.selectionEnd ?? pwd.length;
    onChange(pwd.slice(0, start) + txt + pwd.slice(end));
    setTimeout(() => { el?.focus(); const pos = start + txt.length; el?.setSelectionRange(pos, pos); }, 0);
  };

  const soundBtn = (
    <button type="button" className="pw-iconbtn" aria-label={store.sound ? 'اقفل الصوت' : 'شغّل الصوت'} aria-pressed={store.sound} onClick={() => patch({ sound: !store.sound })}>
      {store.sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  );

  if (phase === 'menu') {
    return (
      <div className="pw">
        <div className="panel pw-hero">
          <KeyRound size={44} aria-hidden="true" className="pw-hero__icon" />
          <h3>لعبة كلمة السر</h3>
          <p>اكتب باسورد. كل ما تحقق القاعدة اللي قدامك، بتظهرلك قاعدة جديدة أغرب منها. فيه {ar(RULE_COUNT)} قاعدة، والباسورد لازم يحقق كلهم مع بعض في نفس الوقت.</p>
          <Button size="lg" fullWidth icon={Play} onClick={begin} className="pw-start">ابدأ اللعب</Button>
          <div className="pw-hero__row">
            <span className="pw-best"><Trophy size={16} aria-hidden="true" /> أبعد قاعدة: <b>{ar(store.bestRule)}</b> من {ar(RULE_COUNT)}</span>
            {soundBtn}
          </div>
        </div>
        <div className="panel pw-how">
          <h3>إزاي تلعب</h3>
          <ol>
            <li>اكتب في الخانة، والقواعد بتتشيك لحظة بلحظة (أخضر ✓ أو أحمر ✗).</li>
            <li>القاعدة الجديدة بتظهر لما كل القواعد اللي قبلها تتحقق.</li>
            <li>لو كسرت قاعدة قديمة وانت بتحقق الجديدة، هتتلون بالأحمر وتصلحها.</li>
            <li>الوقت بيبدأ من أول حرف تكتبه. خلّص بأقل وقت.</li>
          </ol>
          <div className="pw-stats">
            <div><b>{ar(store.bestScore)}</b><span>أعلى نقاط</span></div>
            <div><b>{store.bestTime === null ? '—' : fmt(store.bestTime)}</b><span>أسرع فوز</span></div>
            <div><b>{ar(store.wins)}</b><span>مرات الفوز</span></div>
            <div><b>{ar(store.plays)}</b><span>جولات</span></div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'won' && won) {
    return (
      <div className="pw">
        <div className="panel pw-hero pw-win" role="status">
          <Trophy size={52} aria-hidden="true" className="pw-hero__icon pw-hero__icon--win" />
          <h3>كسبت! الباسورد اتقبل 🎉</h3>
          <p>حققت كل الـ {ar(RULE_COUNT)} قاعدة. الباسورد ده أقوى من أي حاجة اتكتبت في مصر.</p>
          {won.record && <p className="pw-record">رقم قياسي جديد! 🔥</p>}
          <div className="pw-stats">
            <div><b>{ar(won.score)}</b><span>النقاط</span></div>
            <div><b>{fmt(won.time)}</b><span>الوقت</span></div>
            <div><b>{ar(won.len)}</b><span>طول الباسورد</span></div>
            <div><b>{ar(won.edits)}</b><span>مرات الكتابة</span></div>
            <div><b>{ar(RULE_COUNT)}/{ar(RULE_COUNT)}</b><span>القواعد</span></div>
            <div><b>{fmt(store.bestTime ?? won.time)}</b><span>أسرع فوز</span></div>
          </div>
          <code className="pw-final" dir="auto">{won.password}</code>
          <Button size="lg" fullWidth icon={RotateCcw} onClick={begin}>العب تاني</Button>
          <Button variant="ghost" fullWidth icon={Home} onClick={toMenu}>رجوع</Button>
        </div>
      </div>
    );
  }

  const visible = RULES.slice(0, unlocked).map((r, i) => ({ r, i, ok: results[i] })).reverse();
  return (
    <div className="pw">
      <div className="pw-top">
        <div className="pw-counter" aria-live="polite">قاعدة <b>{ar(unlocked)}</b> <span>من {ar(RULE_COUNT)}</span></div>
        <span className="pw-pill"><Timer size={15} aria-hidden="true" /> <b>{fmt(seconds)}</b></span>
        <span className="pw-pill pw-pill--best"><Trophy size={15} aria-hidden="true" /> <b>{ar(store.bestRule)}</b></span>
        <div className="pw-top__actions">
          {soundBtn}
          <button type="button" className="pw-iconbtn" aria-label="ابدأ من الأول" onClick={restart}><RotateCcw size={20} /></button>
        </div>
      </div>
      <div className="pw-progress" role="progressbar" aria-valuemin={0} aria-valuemax={RULE_COUNT} aria-valuenow={passedCount}><i style={{ width: `${(passedCount / RULE_COUNT) * 100}%` }} /></div>

      <div className={`panel pw-input ${failing === -1 ? 'is-ok' : pwd ? 'is-bad' : ''}`}>
        <label htmlFor="pw-field" className="pw-label">اكتب الباسورد بتاعك</label>
        <div className="pw-field">
          <input
            id="pw-field" ref={inputRef} className="pw-text" type="text" dir="auto" value={pwd} placeholder="ابدأ اكتب هنا..."
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} data-1p-ignore
            style={show ? undefined : { WebkitTextSecurity: 'disc' }}
            onChange={(e) => onChange(e.target.value)}
          />
          <button type="button" className="pw-iconbtn" aria-label={show ? 'اخفي الباسورد' : 'اظهر الباسورد'} onClick={() => setShow((v) => !v)}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        <div className="pw-meta"><span>الطول: <b>{ar([...pwd].length)}</b></span><span>{failing === -1 ? 'كل القواعد الظاهرة تمام ✓' : `واقف عند قاعدة ${ar(failing + 1)}`}</span></div>
        <div className="pw-chips" aria-label="رموز جاهزة للإدخال">
          {CHIPS.map((c, i) => (
            <button key={`${c}-${i}`} type="button" className="pw-chip" dir="ltr" onClick={() => insert(c)}>{c}</button>
          ))}
        </div>
      </div>

      {failing > -1 && pwd && (
        <p className="pw-alert" role="alert"><X size={16} aria-hidden="true" /> القاعدة {ar(failing + 1)} لسه مش متحققة</p>
      )}

      <ul className="pw-rules">
        {visible.map(({ r, i, ok }) => (
          <li key={r.id} className={`pw-rule ${ok ? 'is-ok' : 'is-bad'} ${i === unlocked - 1 ? 'is-new' : ''}`} data-rule={r.id}>
            <span className="pw-rule__mark" aria-hidden="true">{ok ? <Check size={16} /> : <X size={16} />}</span>
            <span className="pw-rule__body">
              <small>قاعدة {ar(i + 1)} · {ok ? 'متحققة' : 'مش متحققة'}</small>
              <b>{ruleText(i, ctx)}</b>
              {r.id === 'month' && !ok && <em>الشهر ده: {MONTH_LABELS[ctx.month]}</em>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
