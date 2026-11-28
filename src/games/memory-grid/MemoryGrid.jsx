import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2, VolumeX, RotateCcw, Pause, Play, Trophy, Flame, Timer, Layers, Home, Zap,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../reverse-the-song/reverse-the-song.css';
import './memory-grid.css';
import {
  GRIDS, DIFFS, MODES, SPEEDS, timing, extendSequence, stepsPerLevel,
  tilePoints, levelBonus, startRun, TIMED_LEVEL_BONUS_SEC, TIMED_WRONG_PENALTY_SEC,
} from './logic.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';

const GAME_ID = 'memory-grid';

function Seg({ value, options, onChange, label }) {
  return (
    <div className="rts-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" className={`rts-seg__btn ${value === v ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

const hueFor = (idx) => Math.round((idx * 137.508) % 360);

export default function MemoryGrid() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [run, setRun] = useState(null);
  const [phase, setPhase] = useState('menu'); // menu | show | input | levelup | over
  const [paused, setPaused] = useState(false);
  const [lit, setLit] = useState(null); // { tile, kind: show|press|good|bad }
  const [banner, setBanner] = useState(null); // رسالة المستوى
  const [newRecord, setNewRecord] = useState(false);

  const runRef = useRef(null);
  const phaseRef = useRef('menu');
  const pausedRef = useRef(false);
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
  const setPz = (p) => { pausedRef.current = p; setPaused(p); };
  const playSfx = (name, ...args) => { if (storeRef.current.sound) sfx[name]?.(...args); };

  const bk = bestKey(store.grid, store.mode, store.diff);
  const best = store.best[bk] ?? { score: 0, level: 0, streak: 0 };

  const saveBest = (r) => {
    const prev = storeRef.current.best[bk] ?? { score: 0, level: 0, streak: 0 };
    const nb = {
      score: Math.max(prev.score, r.score),
      level: Math.max(prev.level, r.level),
      streak: Math.max(prev.streak, r.streak),
    };
    const isRecord = r.score > prev.score && prev.score >= 0 && r.score > 0;
    if (nb.score !== prev.score || nb.level !== prev.level || nb.streak !== prev.streak) {
      patch({ best: { ...storeRef.current.best, [bk]: nb } });
    }
    return isRecord && r.score > prev.score && prev.score !== 0 ? true : r.score > prev.score;
  };

  /* ---------- عرض الترتيب ---------- */
  const playSequence = useCallback((r, delay = 500) => {
    const s = storeRef.current;
    const { on, gap } = timing(s.diff, s.speed, r.level, r.mode);
    setPh('show');
    r.seq.forEach((tile, i) => {
      later(() => {
        if (pausedRef.current) return;
        setLit({ tile, kind: 'show' });
        playSfx('tile', tile);
      }, delay + i * (on + gap));
      later(() => setLit((cur) => (cur?.kind === 'show' ? null : cur)), delay + i * (on + gap) + on);
    });
    later(() => {
      if (pausedRef.current) return;
      setLit(null);
      setPh('input');
    }, delay + r.seq.length * (on + gap) + 250);
  }, []);

  const start = () => {
    clearAll();
    const s = storeRef.current;
    playSfx('start');
    const r = startRun({ grid: s.grid, diff: s.diff, mode: s.mode });
    runRef.current = r;
    setRun({ ...r });
    setNewRecord(false);
    setBanner(null);
    setPz(false);
    playSequence(r);
  };

  const finish = (r, timeout = false) => {
    clearAll();
    const record = saveBest(r);
    setNewRecord(record);
    recordPlay(GAME_ID, r.score);
    setBanner(timeout ? 'الوقت خلص!' : null);
    setPh('over');
  };

  /* ---------- عدّاد تحدي الوقت ---------- */
  useEffect(() => {
    if (!run?.timed || paused || (phase !== 'show' && phase !== 'input')) return undefined;
    const id = setInterval(() => {
      const r = runRef.current;
      if (!r) return;
      r.totalLeft = Math.max(0, +(r.totalLeft - 0.1).toFixed(2));
      setRun({ ...r });
      if (r.totalLeft <= 0) finish(r, true);
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused, run?.timed]);

  /* ---------- إيقاف مؤقت ---------- */
  const togglePause = () => {
    if (phaseRef.current !== 'show' && phaseRef.current !== 'input') return;
    playSfx('click');
    if (!pausedRef.current) {
      clearAll(); // بنوقف كل التايمرات
      setPz(true);
    } else {
      setPz(false);
      if (phaseRef.current === 'show') {
        // إعادة عرض الترتيب من الأول عشان ميحصلش كشف جزئي
        playSequence(runRef.current, 700);
      }
    }
  };

  /* ---------- ضغطة لاعب على مربع ---------- */
  const press = (tile) => {
    if (phaseRef.current !== 'input' || pausedRef.current) return;
    const r = runRef.current;
    playSfx('press', tile);
    const expected = r.seq[r.inputIdx];
    if (tile === expected) {
      setLit({ tile, kind: 'good' });
      later(() => setLit((cur) => (cur?.tile === tile && cur?.kind === 'good' ? null : cur)), 220);
      const nr = { ...r, inputIdx: r.inputIdx + 1, score: r.score + tilePoints(r.diff, r.level) };
      runRef.current = nr;
      setRun({ ...nr });
      if (nr.inputIdx >= nr.seq.length) {
        // المستوى خلص صح — مكافأة + مستوى جديد
        const bonus = levelBonus(nr.diff, nr.level);
        nr.score += bonus;
        nr.streak += 1;
        if (nr.timed) nr.totalLeft = +(nr.totalLeft + TIMED_LEVEL_BONUS_SEC).toFixed(2);
        const add = stepsPerLevel(nr.diff, nr.mode);
        const nl = {
          ...nr,
          level: nr.level + 1,
          inputIdx: 0,
          seq: extendSequence(nr.seq, nr.cells, add, DIFFS[nr.diff].allowRepeat),
        };
        runRef.current = nl;
        setRun({ ...nl });
        saveBest(nl);
        playSfx('levelup');
        setBanner(`المستوى ${nr.level} صح! +${bonus}${nr.timed ? ` و+${TIMED_LEVEL_BONUS_SEC} ثانية` : ''}`);
        setPh('levelup');
        later(() => { setBanner(null); playSequence(nl); }, 1300);
      }
    } else {
      // غلط
      setLit({ tile, kind: 'bad' });
      playSfx('wrong');
      later(() => setLit((cur) => (cur?.kind === 'bad' ? null : cur)), 450);
      if (r.timed) {
        const nr = { ...r, inputIdx: 0, totalLeft: Math.max(0, +(r.totalLeft - TIMED_WRONG_PENALTY_SEC).toFixed(2)) };
        runRef.current = nr;
        setRun({ ...nr });
        setBanner(`غلط! -${TIMED_WRONG_PENALTY_SEC} ثواني، شوف الترتيب تاني`);
        if (nr.totalLeft <= 0) { later(() => finish(nr, true), 700); return; }
        setPh('levelup');
        later(() => { setBanner(null); playSequence(nr, 600); }, 1100);
      } else {
        const nr = { ...r, streak: 0 };
        runRef.current = nr;
        later(() => finish(nr), 700);
      }
    }
  };

  const backToMenu = () => {
    clearAll();
    playSfx('click');
    setPz(false);
    setLit(null);
    setBanner(null);
    runRef.current = null;
    setRun(null);
    setPh('menu');
  };

  const inGame = phase !== 'menu' && phase !== 'over';
  const timePct = run?.timed ? Math.max(0, (run.totalLeft / run.timedTotal) * 100) : 0;

  return (
    <div className="mg">
      {phase === 'menu' && (
        <div className="mg-menu">
          <div className="panel mg-hero">
            <span className="rts-hero__kicker">ذاكرة وتركيز</span>
            <h2 className="rts-hero__title">شبكة الذاكرة</h2>
            <p className="rts-hero__sub">
              مربعات بتضيء بترتيب، وعليك تكرر نفس الترتيب من غير ولا غلطة. كل مستوى بيزود خطوة، والسرعة بتحمى.
            </p>
          </div>

          <div className="mg-modes">
            {Object.entries(MODES).map(([id, m]) => (
              <button
                key={id}
                type="button"
                className={`panel mg-mode ${store.mode === id ? 'is-on' : ''}`}
                onClick={() => patch({ mode: id })}
              >
                <b>{m.label}</b>
                <span>{m.desc}</span>
              </button>
            ))}
          </div>

          <div className="panel mg-settings">
            <div className="mg-settings__row">
              <span>حجم الشبكة</span>
              <Seg label="حجم الشبكة" value={store.grid} onChange={(v) => patch({ grid: v })}
                options={Object.entries(GRIDS).map(([v, g]) => [Number(v), g.label])} />
            </div>
            <div className="mg-settings__row">
              <span>الصعوبة</span>
              <Seg label="الصعوبة" value={store.diff} onChange={(v) => patch({ diff: v })}
                options={Object.entries(DIFFS).map(([v, d]) => [v, d.label])} />
            </div>
            <div className="mg-settings__row">
              <span>سرعة العرض</span>
              <Seg label="سرعة العرض" value={store.speed} onChange={(v) => patch({ speed: v })}
                options={Object.entries(SPEEDS).map(([v, s]) => [v, s.label])} />
            </div>
          </div>

          {(best.score > 0 || best.level > 0) && (
            <div className="panel mg-best">
              <Trophy size={16} aria-hidden="true" />
              <span>أفضل نتيجة في الإعداد ده: <b>{best.score}</b> نقطة، مستوى <b>{best.level}</b>، ستريك <b>{best.streak}</b></span>
            </div>
          )}

          <Button size="lg" fullWidth icon={Play} onClick={start}>ابدأ اللعب</Button>
        </div>
      )}

      {inGame && run && (
        <div className="mg-game">
          <div className="panel mg-bar">
            <div className="mg-stat"><Zap size={15} aria-hidden="true" /><b>{run.score}</b><span>نقطة</span></div>
            <div className="mg-stat"><Layers size={15} aria-hidden="true" /><b>{run.level}</b><span>مستوى</span></div>
            <div className="mg-stat"><Flame size={15} aria-hidden="true" /><b>{run.streak}</b><span>ستريك</span></div>
            {run.timed && (
              <div className={`mg-stat mg-stat--time ${run.totalLeft <= 10 ? 'is-low' : ''}`}>
                <Timer size={15} aria-hidden="true" /><b>{Math.ceil(run.totalLeft)}</b><span>ثانية</span>
              </div>
            )}
            <div className="mg-bar__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={togglePause}
                disabled={phase !== 'show' && phase !== 'input'} aria-label={paused ? 'كمّل' : 'وقفة'}>
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => { playSfx('click'); const snd = !storeRef.current.sound; patch({ sound: snd }); }} aria-label="الصوت">
                {store.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={start} aria-label="من الأول">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          {run.timed && (
            <div className="mg-tbar"><i style={{ width: `${timePct}%` }} className={run.totalLeft <= 10 ? 'is-low' : ''} /></div>
          )}

          <p className={`mg-msg ${phase === 'input' ? 'is-your-turn' : ''}`}>
            {banner ? banner
              : phase === 'show' ? 'ركّز… شوف الترتيب'
              : phase === 'input' ? `دورك — كرر الترتيب (${run.inputIdx} من ${run.seq.length})`
              : '…'}
          </p>

          <div
            className={`mg-grid mg-grid--${run.grid} ${phase !== 'input' || paused ? 'is-locked' : ''}`}
            style={{ '--cols': run.grid }}
            role="group" aria-label="شبكة الذاكرة"
          >
            {Array.from({ length: run.cells }, (_, i) => (
              <button
                key={i}
                type="button"
                className={`mg-tile ${lit?.tile === i ? `is-lit is-${lit.kind}` : ''}`}
                style={{ '--hue': hueFor(i) }}
                onClick={() => press(i)}
                disabled={phase !== 'input' || paused}
                aria-label={`مربع ${i + 1}`}
              />
            ))}
          </div>

          {paused && (
            <div className="mg-paused">
              <div className="panel mg-paused__card">
                <Pause size={26} aria-hidden="true" />
                <b>وقفة</b>
                <span>الشبكة مخفية عشان محدش يغش 😄</span>
                <Button icon={Play} onClick={togglePause}>كمّل</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'over' && run && (
        <div className="panel mg-over">
          <h3>الجولة خلصت!</h3>
          {banner && <p className="mg-over__why">{banner}</p>}
          {newRecord && <p className="mg-new">🏆 رقم قياسي جديد!</p>}
          <div className="mg-over__stats">
            <div className="mg-stat"><Zap size={15} aria-hidden="true" /><b>{run.score}</b><span>نقطة</span></div>
            <div className="mg-stat"><Layers size={15} aria-hidden="true" /><b>{run.level}</b><span>مستوى</span></div>
            <div className="mg-stat"><Flame size={15} aria-hidden="true" /><b>{run.streak}</b><span>ستريك</span></div>
            <div className="mg-stat"><Trophy size={15} aria-hidden="true" /><b>{best.level}</b><span>أفضل مستوى</span></div>
          </div>
          <div className="mg-row">
            <Button icon={RotateCcw} onClick={start}>العب تاني</Button>
            <Button variant="secondary" icon={Home} onClick={backToMenu}>القايمة</Button>
          </div>
        </div>
      )}
    </div>
  );
}
