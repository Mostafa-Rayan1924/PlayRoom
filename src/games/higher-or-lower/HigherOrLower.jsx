import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUp, ArrowDown, Volume2, VolumeX, RotateCcw, Trophy, Flame, Timer, Shield, Play } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../reverse-the-song/reverse-the-song.css';
import './higher-or-lower.css';
import { SETS, SPECIALS } from './data.js';
import {
  CATEGORIES, DIFFS, specialFor, revealMs, pauseMs, timeFor, pointsFor, formatValue, pickNext, startRun, isCorrect,
} from './logic.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';

const GAME_ID = 'higher-or-lower';

function Seg({ value, options, onChange, label }) {
  return (
    <div className="rts-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" className={`rts-seg__btn ${value === v ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

/** رقم بيلف عشوانياً وبعدين يثبت على القيمة الحقيقية */
function Rolling({ run, final, ms, sound }) {
  const [shown, setShown] = useState(null);
  useEffect(() => {
    const end = Date.now() + ms * 0.75;
    const id = setInterval(() => {
      if (Date.now() >= end) {
        clearInterval(id);
        setShown(final);
        return;
      }
      setShown(run.pool[Math.floor(Math.random() * run.pool.length)].value);
      if (sound) sfx.roll();
    }, 55);
    return () => clearInterval(id);
  }, [run, final, ms, sound]);
  return <>{formatValue(shown ?? final, run.set)}</>;
}

export default function HigherOrLower() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [run, setRun] = useState(null);
  const [phase, setPhase] = useState('menu'); // menu | guess | reveal | over
  const [outcome, setOutcome] = useState(null); // { ok, dir, pts, shieldUsed, special, timeout }
  const [left, setLeft] = useState(0);
  const [flash, setFlash] = useState(null);
  const runRef = useRef(null);
  const phaseRef = useRef('menu');
  const timers = useRef([]);
  const storeRef = useRef(store);
  storeRef.current = store;

  const patch = useCallback((p) => {
    setStore((s) => { const n = { ...s, ...p }; saveStore(n); return n; });
  }, []);

  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); };
  const clearAll = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => clearAll(), []);
  const setPh = (p) => { phaseRef.current = p; setPhase(p); };
  const play = (name) => { if (storeRef.current.sound) sfx[name]?.(); };

  const special = run ? specialFor(run.round) : null;
  const timed = store.timer || special === 'blitz';
  const total = run ? timeFor(store.diff, run.round, special) : 0;

  const bk = bestKey(store.cat, store.diff);
  const best = store.best[bk] ?? { score: 0, streak: 0 };

  const saveBest = (score, streak) => {
    const prev = storeRef.current.best[bk] ?? { score: 0, streak: 0 };
    const nb = { score: Math.max(prev.score, score), streak: Math.max(prev.streak, streak) };
    if (nb.score !== prev.score || nb.streak !== prev.streak) patch({ best: { ...storeRef.current.best, [bk]: nb } });
  };

  const beginRound = (r) => {
    runRef.current = r;
    setRun({ ...r });
    setOutcome(null);
    setFlash(null);
    setPh('guess');
    if (specialFor(r.round)) play('special');
  };

  const start = () => {
    clearAll();
    const s = storeRef.current;
    play('click');
    const r = startRun(s.cat, s.setChoice, s.diff);
    beginRound(r);
  };

  const finish = (r) => {
    saveBest(r.score, r.bestRunStreak);
    recordPlay(GAME_ID, r.score);
    setPh('over');
  };

  const answer = useCallback((dir) => {
    if (phaseRef.current !== 'guess') return;
    const r = runRef.current;
    const sp = specialFor(r.round);
    const ok = isCorrect(dir, r.cur, r.next);
    setPh('reveal');
    setOutcome({ ok: null, dir, special: sp, timeout: dir === null });
    play('click');
    later(() => {
      let pts = 0;
      let shieldUsed = false;
      const nr = { ...r, used: r.used };
      if (ok) {
        pts = pointsFor(storeRef.current.diff, r.streak, sp, sp ? SPECIALS[sp].mult : 1);
        nr.score += pts;
        nr.streak += 1;
        nr.correct += 1;
        nr.bestRunStreak = Math.max(nr.bestRunStreak, nr.streak);
        if (sp === 'shield') nr.shield = 1;
        play('correct');
        saveBest(nr.score, nr.bestRunStreak);
      } else if (r.shield > 0) {
        nr.shield = 0;
        shieldUsed = true;
        play('shield');
      } else {
        play('wrong');
      }
      setOutcome({ ok: ok || shieldUsed, dir, pts, shieldUsed, special: sp, timeout: dir === null, wrong: !ok && !shieldUsed });
      setFlash(ok || shieldUsed ? 'ok' : 'bad');
      setRun({ ...nr });
      runRef.current = nr;
      if (!ok && !shieldUsed) {
        later(() => finish(nr), 900);
        return;
      }
      later(() => {
        const round = nr.round + 1;
        const next = pickNext(nr.pool, nr.next, nr.used, { diff: storeRef.current.diff, round, special: specialFor(round) });
        beginRound({ ...nr, cur: nr.next, next, round });
      }, pauseMs(r.round));
    }, revealMs(r.round));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // المؤقت
  useEffect(() => {
    if (phase !== 'guess' || !timed) return undefined;
    const endAt = Date.now() + total * 1000;
    setLeft(total);
    let lastSec = total;
    const id = setInterval(() => {
      const rem = Math.max(0, (endAt - Date.now()) / 1000);
      setLeft(rem);
      const sec = Math.ceil(rem);
      if (sec !== lastSec && sec <= 3 && sec > 0) { lastSec = sec; play('tick'); }
      if (rem <= 0) { clearInterval(id); answer(null); }
    }, 100);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, run?.round, timed, total]);

  // كيبورد
  useEffect(() => {
    const h = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowUp') { e.preventDefault(); answer('higher'); }
      if (e.key === 'ArrowDown') { e.preventDefault(); answer('lower'); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [answer]);

  // أداة اختبار: بتتفعل بس لو localStorage فيه hol-debug=1
  useEffect(() => {
    if (localStorage.getItem('hol-debug') === '1') {
      window.__holPeek = () => runRef.current && { cur: runRef.current.cur.value, next: runRef.current.next.value, round: runRef.current.round };
    }
  }, []);

  const toMenu = () => { clearAll(); setPh('menu'); setRun(null); play('click'); };

  /* ================= menu ================= */
  if (phase === 'menu') {
    const cat = CATEGORIES.find((c) => c.id === store.cat) ?? CATEGORIES[0];
    const sets = SETS[store.cat];
    const gb = Object.entries(store.best).reduce((a, [, v]) => Math.max(a, v.score), 0);
    return (
      <div className="rts hol">
        <div className="rts-card rts-hero hol-hero">
          <div>
            <h3><ArrowUp size={20} /><ArrowDown size={20} /> أعلى ولا أقل</h3>
            <p>شايف رقم؟ خمّن اللي جاي أعلى ولا أقل. كل ما تصيب السلسلة بتكبر والجولات بتسخن: جولات خاصة وسرعة أعلى. غلطة واحدة وبتخلص.</p>
          </div>
          <div className="rts-stats">
            <div><b>{gb}</b><span>أعلى سكور</span></div>
            <div><b>{Math.max(0, ...Object.values(store.best).map((v) => v.streak))}</b><span>أطول سلسلة</span></div>
          </div>
        </div>

        <div className="rts-card">
          <h3>النوع</h3>
          <div className="hol-cats">
            {CATEGORIES.map((c) => (
              <button key={c.id} type="button" className={`rts-mode ${store.cat === c.id ? 'is-on' : ''}`} onClick={() => patch({ cat: c.id })}>
                <b>{c.emoji} {c.label}</b><span>{c.desc}</span>
              </button>
            ))}
          </div>
          {sets && sets.length > 1 ? (
            <div>
              <div className="rts-label">المجموعة</div>
              <Seg
                value={store.setChoice}
                options={[['random', 'عشوائي'], ...sets.map((s) => [s.id, s.title])]}
                onChange={(v) => patch({ setChoice: v })}
                label="المجموعة"
              />
            </div>
          ) : null}
          {cat.approx || (sets || []).some((s) => s.approx) ? (
            <p className="rts-fine">بعض القيم تقريبية وممكن تتغير مع الوقت. البيانات كلها محلية في ملف data.js وتقدر تعدّلها.</p>
          ) : null}
        </div>

        <div className="rts-card">
          <h3>الإعدادات</h3>
          <div className="rts-opts">
            <div>
              <div className="rts-label">الصعوبة</div>
              <Seg value={store.diff} options={Object.entries(DIFFS).map(([k, v]) => [k, v.label])} onChange={(v) => patch({ diff: v })} label="الصعوبة" />
            </div>
            <div>
              <div className="rts-label">مؤقت لكل جولة</div>
              <Seg value={store.timer ? 'on' : 'off'} options={[['off', 'من غير'], ['on', 'بمؤقت']]} onChange={(v) => patch({ timer: v === 'on' })} label="المؤقت" />
            </div>
            <div>
              <div className="rts-label">الصوت</div>
              <Seg value={store.sound ? 'on' : 'off'} options={[['on', 'شغال'], ['off', 'مكتوم']]} onChange={(v) => { patch({ sound: v === 'on' }); if (v === 'on') sfx.click(); }} label="الصوت" />
            </div>
          </div>
          <p className="rts-fine">أفضل نتيجة ليك هنا ({cat.label} / {DIFFS[store.diff].label}): {best.score} نقطة وسلسلة {best.streak}.</p>
          <Button size="lg" icon={Play} onClick={start}>ابدأ</Button>
        </div>
      </div>
    );
  }

  /* ================= play / over ================= */
  const over = phase === 'over';
  const revealing = phase === 'reveal' || over || (outcome && outcome.ok !== null);
  const sp = special && !over ? SPECIALS[special] : null;
  const lastSp = outcome?.special ? SPECIALS[outcome.special] : null;
  const isNum = !run.set.items;
  const rms = revealMs(run.round);

  return (
    <div className="rts hol">
      <div className={`rts-card hol-bar ${flash ? `is-${flash}` : ''}`}>
        <div className="hol-stat"><Trophy size={16} /><b data-testid="score">{run.score}</b><span>سكور</span></div>
        <div className="hol-stat"><Flame size={16} /><b data-testid="streak">{run.streak}</b><span>سلسلة</span></div>
        <div className="hol-stat"><b data-testid="best">{Math.max(best.streak, run.bestRunStreak)}</b><span>أفضل سلسلة</span></div>
        <div className="hol-stat"><b>{Math.max(best.score, run.score)}</b><span>أفضل سكور</span></div>
        {run.shield ? <div className="hol-shield" title="درع"><Shield size={16} /> درع</div> : null}
        <button type="button" className="rts-iconbtn hol-snd" aria-label="الصوت" onClick={() => patch({ sound: !store.sound })}>
          {store.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      </div>

      {sp ? (
        <div className={`hol-special hol-special--${special}`} data-testid="special"><b>{sp.emoji} {sp.label}</b><span>{sp.note}</span></div>
      ) : null}

      <div className="rts-card hol-stage">
        <div className="hol-metric">{run.set.title}{timed && phase === 'guess' ? <span className="hol-time"><Timer size={14} /> {Math.ceil(left)}ث</span> : null}</div>
        {timed && phase === 'guess' ? (
          <div className="hol-tbar"><i style={{ width: `${Math.max(0, (left / total) * 100)}%` }} className={left <= 3 ? 'is-low' : ''} /></div>
        ) : null}
        <div className="hol-duel">
          <div className="hol-card hol-card--cur">
            <span className="hol-tag">الحالي</span>
            {isNum ? null : <div className="hol-name">{run.cur.label}</div>}
            <div className="hol-value" data-testid="cur">{formatValue(run.cur.value, run.set)}</div>
          </div>
          <div className="hol-vs">؟</div>
          <div className={`hol-card hol-card--next ${revealing && outcome?.ok === true ? 'is-ok' : ''} ${revealing && outcome?.wrong ? 'is-bad' : ''} ${revealing ? 'is-rev' : ''}`}>
            <span className="hol-tag">الجاي</span>
            {isNum ? null : <div className="hol-name">{run.next.label}</div>}
            <div className="hol-value" data-testid="next">
              {revealing ? (
                <Rolling key={`${run.round}-${run.cur.label}-${run.next.label}`} run={run} final={run.next.value} ms={outcome?.ok === null || phase === 'reveal' ? rms : 0} sound={false} />
              ) : '؟؟؟'}
            </div>
          </div>
        </div>

        {outcome && outcome.ok !== null ? (
          <div className={`hol-msg ${outcome.ok ? 'is-ok' : 'is-bad'}`} data-testid="msg" role="status">
            {outcome.shieldUsed ? '🛡️ الدرع حماك من الغلطة! كمّل.' : outcome.ok ? `صح! +${outcome.pts} نقطة${lastSp && lastSp.mult > 1 ? ` (${lastSp.note})` : ''}${outcome.special === 'shield' ? ' وخدت درع 🛡️' : ''}` : outcome.timeout ? 'الوقت خلص! ⏰' : 'غلط! خلصت الجولة.'}
          </div>
        ) : <div className="hol-msg">{phase === 'guess' ? 'اللي جاي أعلى ولا أقل؟' : '…'}</div>}

        {!over ? (
          <div className="hol-actions">
            <button type="button" className="hol-btn hol-btn--up" disabled={phase !== 'guess'} onClick={() => answer('higher')} data-testid="higher">
              <ArrowUp size={26} /> أعلى
            </button>
            <button type="button" className="hol-btn hol-btn--down" disabled={phase !== 'guess'} onClick={() => answer('lower')} data-testid="lower">
              <ArrowDown size={26} /> أقل
            </button>
          </div>
        ) : null}
        {!over ? <p className="rts-fine hol-keys">اختصار: سهم لفوق = أعلى، سهم لتحت = أقل</p> : null}
      </div>

      {over ? (
        <div className="rts-card hol-over" data-testid="over">
          <h3>خلصت الجولة</h3>
          <div className="rts-stats">
            <div><b>{run.score}</b><span>سكور</span></div>
            <div><b>{run.bestRunStreak}</b><span>أطول سلسلة</span></div>
            <div><b>{run.correct}</b><span>إجابات صح</span></div>
          </div>
          {run.score > 0 && run.score >= best.score ? <p className="hol-new">🏆 رقم قياسي جديد!</p> : <p className="rts-fine">أفضل سكور ليك: {best.score}</p>}
          <div className="hol-row">
            <Button icon={RotateCcw} onClick={start} data-testid="restart">العب تاني</Button>
            <Button variant="ghost" onClick={toMenu}>الإعدادات</Button>
          </div>
        </div>
      ) : (
        <div className="hol-row"><Button variant="ghost" size="sm" icon={RotateCcw} onClick={start} data-testid="restart-mid">ابدأ من الأول</Button><Button variant="ghost" size="sm" onClick={toMenu}>الإعدادات</Button></div>
      )}
    </div>
  );
}
