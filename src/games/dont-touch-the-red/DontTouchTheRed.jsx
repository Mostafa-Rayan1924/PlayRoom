import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Volume2, VolumeX, RotateCcw, Pause, Play, Trophy, Flame, Timer, Heart, Home, Zap, MousePointerClick, Gauge,
} from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { useStats } from '../../context/StatsContext.jsx';
import '../reverse-the-song/reverse-the-song.css';
import './dont-touch-the-red.css';
import {
  COLORS, SYMBOLS, DIFFS, MODES, makeRule, makeTileAttrs, enforce,
  freeCell, cellPos, tileLife, maxActive, roundMs, spawnGap, tapPoints, comboMult,
} from './logic.js';
import { loadStore, saveStore, bestKey } from './store.js';
import { sfx } from './sound.js';

const GAME_ID = 'dont-touch-the-red';
const TICK = 50;

function Seg({ value, options, onChange, label }) {
  return (
    <div className="rts-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" className={`rts-seg__btn ${value === v ? 'is-on' : ''}`} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export default function DontTouchTheRed() {
  const { recordPlay } = useStats();
  const [store, setStore] = useState(loadStore);
  const [phase, setPhase] = useState('menu'); // menu | countdown | play | over
  const [paused, setPaused] = useState(false);
  const [count, setCount] = useState(3);
  const [snap, setSnap] = useState(null); // لقطة من حالة اللعب للعرض
  const [over, setOver] = useState(null); // نتيجة الجولة المخلصة
  const [newRecord, setNewRecord] = useState(false);

  const g = useRef(null); // حالة اللعب المتغيرة (بتتحدث كل tick)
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

  const bk = bestKey(store.mode, store.diff);
  const best = store.best[bk] ?? { score: 0, correct: 0, bestReaction: 0 };

  const pushSnap = useCallback(() => {
    const game = g.current;
    if (!game) { setSnap(null); return; }
    setSnap({
      clock: game.clock,
      tiles: game.tiles.map((t) => ({ ...t })),
      rule: game.rule,
      ruleEndsAt: game.ruleEndsAt,
      ruleStartedAt: game.ruleStartedAt,
      level: game.level,
      score: game.score,
      combo: game.combo,
      lives: game.lives,
      timed: game.timed,
      timeLeft: game.timed ? Math.max(0, game.total - game.clock) : 0,
      flash: game.flash,
    });
  }, []);

  const saveBest = (game) => {
    const cur = storeRef.current;
    const prev = cur.best[bk] ?? { score: 0, correct: 0, bestReaction: 0 };
    const bestReaction = game.reactions.length
      ? Math.min(...game.reactions)
      : 0;
    const nb = {
      score: Math.max(prev.score, game.score),
      correct: Math.max(prev.correct, game.correct),
      bestReaction: prev.bestReaction && bestReaction
        ? Math.min(prev.bestReaction, bestReaction)
        : (prev.bestReaction || bestReaction),
    };
    const isRecord = game.score > prev.score && game.score > 0;
    if (nb.score !== prev.score || nb.correct !== prev.correct || nb.bestReaction !== prev.bestReaction) {
      patch({ best: { ...cur.best, [bk]: nb } });
    }
    return isRecord;
  };

  const finish = useCallback((game, reason) => {
    const record = saveBest(game);
    setNewRecord(record);
    if (record) playSfx('record'); else playSfx('over');
    recordPlay(GAME_ID, game.score);
    const avgReaction = game.reactions.length
      ? Math.round(game.reactions.reduce((a, b) => a + b, 0) / game.reactions.length)
      : 0;
    setOver({
      reason,
      score: game.score,
      correct: game.correct,
      wrong: game.wrong,
      misses: game.misses,
      maxCombo: game.maxCombo,
      level: game.level,
      avgReaction,
      bestReaction: game.reactions.length ? Math.min(...game.reactions) : 0,
    });
    g.current = null;
    setSnap(null);
    setPh('over');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bk, patch, recordPlay]);

  /* ---------- حلقة اللعب ---------- */
  useEffect(() => {
    if (phase !== 'play' || paused) return undefined;
    const id = setInterval(() => {
      const game = g.current;
      if (!game) return;
      game.clock += TICK;

      // انتهاء عمر البلاطات
      game.tiles = game.tiles.filter((t) => {
        if (t.done) {
          if (game.clock - t.doneAt >= 260) game.occupied.delete(t.cell);
          return game.clock - t.doneAt < 260;
        }
        if (game.clock >= t.dieAt) {
          if (game.rule.test(t)) {
            // بلاطة مطلوبة فاتت — كسر كومبو بس، مش خسارة محاولة
            game.combo = 0;
            game.misses += 1;
            game.flash = 'فاتتك!';
            later(() => { if (g.current === game) { game.flash = null; pushSnap(); } }, 650);
          }
          game.occupied.delete(t.cell);
          return false;
        }
        return true;
      });

      // تغيير القاعدة بين الجولات — بننضف الساحة عشان مفيش بلاطة قديمة تبقى فخ غير عادل
      if (game.clock >= game.ruleEndsAt) {
        game.level += 1;
        game.rule = makeRule(game.rule.id);
        game.ruleStartedAt = game.clock;
        game.ruleEndsAt = game.clock + roundMs(game.level);
        game.tiles.forEach((t) => game.occupied.delete(t.cell));
        game.tiles = [];
        game.nextSpawnAt = game.clock + 200;
        playSfx('rule');
      }

      // ظهور بلاطات جديدة
      const activeCount = game.tiles.filter((t) => !t.done).length;
      if (activeCount < maxActive(game.level) && game.clock >= game.nextSpawnAt) {
        const cell = freeCell(game.occupied);
        if (cell >= 0) {
          let attrs = makeTileAttrs();
          const active = game.tiles.filter((t) => !t.done);
          if (game.rule.kind === 'tap' && !active.some(game.rule.test)) attrs = enforce(game.rule, attrs);
          if (game.rule.kind === 'avoid' && !active.some((t) => !game.rule.test(t))) attrs = enforce(game.rule, attrs);
          const life = tileLife(game.diff, game.level);
          const matching = game.rule.test(attrs);
          game.tiles.push({
            ...attrs,
            id: game.nextId,
            cell,
            bornAt: game.clock,
            bornAtPerf: performance.now(),
            dieAt: game.clock + life,
            life,
            tapsLeft: matching ? (game.rule.taps ?? 1) : 1,
            done: false,
            result: null,
            badUntil: 0,
          });
          game.nextId += 1;
          game.occupied.add(cell);
          game.nextSpawnAt = game.clock + spawnGap(game.diff);
        } else {
          game.nextSpawnAt = game.clock + 150;
        }
      }

      // نهاية وضع الـ ٦٠ ثانية
      if (game.timed && game.clock >= game.total) {
        finish(game, 'time');
        return;
      }
      pushSnap();
    }, TICK);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, paused, finish, pushSnap]);

  /* ---------- بداية جولة ---------- */
  const start = () => {
    clearAll();
    playSfx('click');
    setOver(null);
    setNewRecord(false);
    setPz(false);
    setSnap(null);
    g.current = null;
    setPh('countdown');
    setCount(3);
    [3, 2, 1].forEach((n, i) => {
      later(() => { setCount(n); playSfx('tick'); }, i * 700);
    });
    later(() => {
      const s = storeRef.current;
      const rule = makeRule(null);
      g.current = {
        clock: 0,
        tiles: [],
        occupied: new Set(),
        rule,
        ruleStartedAt: 0,
        ruleEndsAt: roundMs(1),
        level: 1,
        score: 0,
        combo: 0,
        maxCombo: 0,
        lives: (DIFFS[s.diff] ?? DIFFS.medium).lives,
        correct: 0,
        wrong: 0,
        misses: 0,
        reactions: [],
        nextSpawnAt: 0,
        nextId: 1,
        flash: null,
        diff: s.diff,
        mode: s.mode,
        timed: Boolean(MODES[s.mode]?.timed),
        total: MODES[s.mode]?.total ?? 0,
      };
      playSfx('go');
      setPh('play');
      pushSnap();
    }, 3 * 700);
  };

  /* ---------- دستة اللاعب ---------- */
  const tap = (tileId) => {
    const game = g.current;
    if (!game || phaseRef.current !== 'play' || pausedRef.current) return;
    const t = game.tiles.find((x) => x.id === tileId);
    if (!t || t.done) return;

    if (game.rule.test(t)) {
      t.tapsLeft -= 1;
      if (t.tapsLeft > 0) {
        t.half = true;
        playSfx('half');
        pushSnap();
        return;
      }
      const reaction = Math.max(1, Math.round(performance.now() - t.bornAtPerf));
      game.reactions.push(reaction);
      game.combo += 1;
      game.maxCombo = Math.max(game.maxCombo, game.combo);
      game.score += tapPoints(game.diff, game.combo);
      game.correct += 1;
      t.done = true;
      t.doneAt = game.clock;
      t.result = 'good';
      playSfx('correct', game.combo);
      if (game.combo > 0 && game.combo % 8 === 0) playSfx('combo');
    } else {
      game.combo = 0;
      game.wrong += 1;
      game.lives -= 1;
      t.result = 'bad';
      t.badUntil = game.clock + 380;
      later(() => { if (g.current === game && !t.done) { t.result = null; pushSnap(); } }, 380);
      playSfx('wrong');
      if (game.lives <= 0) {
        finish(game, 'lives');
        return;
      }
    }
    pushSnap();
  };

  const togglePause = () => {
    if (phaseRef.current !== 'play') return;
    playSfx('click');
    setPz(!pausedRef.current);
  };

  const backToMenu = () => {
    clearAll();
    playSfx('click');
    setPz(false);
    g.current = null;
    setSnap(null);
    setOver(null);
    setPh('menu');
  };

  const inGame = phase === 'play' || phase === 'countdown';
  const rulePct = snap ? Math.max(0, Math.min(100,
    ((snap.ruleEndsAt - snap.clock) / (snap.ruleEndsAt - snap.ruleStartedAt)) * 100)) : 0;
  const timePct = snap?.timed ? Math.max(0, (snap.timeLeft / (MODES.timed.total)) * 100) : 0;

  return (
    <div className="dtr">
      {phase === 'menu' && (
        <div className="dtr-menu">
          <div className="panel dtr-hero">
            <span className="rts-hero__kicker">رد فعل وسرعة</span>
            <h2 className="rts-hero__title">متلمسش الأحمر</h2>
            <p className="rts-hero__sub">
              بلاطات مليانة ألوان وأشكال ورموز، والتعليمات بتتغير كل شوية. دوس الصح بسرعة، وغلطة واحدة ممكن تنهي كل حاجة.
            </p>
          </div>

          <div className="dtr-modes">
            {Object.entries(MODES).map(([id, m]) => (
              <button
                key={id}
                type="button"
                className={`panel dtr-mode ${store.mode === id ? 'is-on' : ''}`}
                onClick={() => patch({ mode: id })}
              >
                <b>{m.label}</b>
                <span>{m.desc}</span>
              </button>
            ))}
          </div>

          <div className="panel dtr-settings">
            <div className="dtr-settings__row">
              <span>الصعوبة</span>
              <Seg label="الصعوبة" value={store.diff} onChange={(v) => patch({ diff: v })}
                options={Object.entries(DIFFS).map(([v, d]) => [v, `${d.label} · ${d.lives} ${d.lives === 1 ? 'محاولة' : 'محاولات'}`])} />
            </div>
          </div>

          {(best.score > 0) && (
            <div className="panel dtr-best">
              <Trophy size={16} aria-hidden="true" />
              <span>
                أفضل نتيجة في الإعداد ده: <b>{best.score}</b> نقطة
                {best.correct > 0 && <>، <b>{best.correct}</b> دستة صح</>}
                {best.bestReaction > 0 && <>، أسرع رد فعل <b>{best.bestReaction} مللي ثانية</b></>}
              </span>
            </div>
          )}

          <Button size="lg" fullWidth icon={Play} onClick={start}>ابدأ اللعب</Button>
        </div>
      )}

      {inGame && (
        <div className="dtr-game">
          <div className="panel dtr-bar">
            <div className="dtr-stat"><Zap size={15} aria-hidden="true" /><b>{snap?.score ?? 0}</b><span>نقطة</span></div>
            <div className={`dtr-stat ${snap?.combo >= 4 ? 'is-combo' : ''}`}>
              <Flame size={15} aria-hidden="true" />
              <b>×{comboMult(snap?.combo ?? 0)}</b>
              <span>كومبو {snap?.combo ?? 0}</span>
            </div>
            <div className="dtr-stat dtr-lives" aria-label="المحاولات">
              {Array.from({ length: (DIFFS[store.diff] ?? DIFFS.medium).lives }, (_, i) => (
                <Heart key={i} size={16} aria-hidden="true"
                  className={i < (snap?.lives ?? 0) ? 'is-on' : 'is-off'}
                  fill="currentColor" />
              ))}
            </div>
            {snap?.timed && (
              <div className={`dtr-stat dtr-stat--time ${snap.timeLeft <= 10000 ? 'is-low' : ''}`}>
                <Timer size={15} aria-hidden="true" /><b>{Math.ceil(snap.timeLeft / 1000)}</b><span>ثانية</span>
              </div>
            )}
            <div className="dtr-bar__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={togglePause}
                disabled={phase !== 'play'} aria-label={paused ? 'كمّل' : 'وقفة'}>
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => { playSfx('click'); patch({ sound: !storeRef.current.sound }); }} aria-label="الصوت">
                {store.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={start} aria-label="من الأول">
                <RotateCcw size={16} />
              </button>
            </div>
          </div>

          {snap?.timed && (
            <div className="dtr-tbar"><i style={{ width: `${timePct}%` }} className={snap.timeLeft <= 10000 ? 'is-low' : ''} /></div>
          )}

          {phase === 'countdown' ? (
            <div className="panel dtr-count">
              <span className="dtr-count__num">{count}</span>
              <span className="dtr-count__txt">استعد…</span>
            </div>
          ) : snap && (
            <>
              <div className="panel dtr-rule" data-rule={snap.rule.id} data-color={snap.rule.color ?? ''} data-shape={snap.rule.shape ?? ''} data-symbol={snap.rule.symbol ?? ''} data-ink={snap.rule.ink ?? ''}>
                <div className="dtr-rule__txt">
                  {snap.rule.id === 'stroop' ? (
                    <>
                      <b>{snap.rule.text}:</b>
                      <span className="dtr-rule__word" style={{ color: snap.rule.wordInk }}>{snap.rule.word}</span>
                    </>
                  ) : (
                    <b>{snap.rule.text}</b>
                  )}
                  <small>{snap.rule.hint}</small>
                </div>
                <div className="dtr-rule__bar"><i style={{ width: `${rulePct}%` }} /></div>
              </div>

              {snap.flash && <p className="dtr-flash">{snap.flash}</p>}

              <div className="dtr-arena" role="group" aria-label="ساحة اللعب">
                {snap.tiles.map((t) => {
                  const pos = cellPos(t.cell);
                  const expiring = !t.done && (t.dieAt - snap.clock) < 320;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={[
                        'dtr-tile',
                        `dtr-tile--${t.shape}`,
                        t.done ? 'is-done is-good' : '',
                        t.result === 'bad' ? 'is-bad' : '',
                        t.half ? 'is-half' : '',
                        expiring ? 'is-expiring' : '',
                      ].filter(Boolean).join(' ')}
                      style={{
                        left: `${pos.x + 1.2}%`,
                        top: `${pos.y + 2.5}%`,
                        width: `${100 / 4 - 2.4}%`,
                        height: `${100 / 3 - 5}%`,
                        '--c': COLORS[t.color].hex,
                      }}
                      onPointerDown={() => tap(t.id)}
                      disabled={t.done}
                      data-color={t.color}
                      data-shape={t.shape}
                      data-symbol={t.symbol}
                      aria-label={`بلاطة ${COLORS[t.color].label}`}
                    >
                      {t.symbol !== 'none' && <span className="dtr-tile__sym">{SYMBOLS[t.symbol]}</span>}
                      {t.half && <span className="dtr-tile__half">!</span>}
                    </button>
                  );
                })}
                {paused && (
                  <div className="dtr-paused">
                    <div className="panel dtr-paused__card">
                      <Pause size={26} aria-hidden="true" />
                      <b>وقفة</b>
                      <span>اللعبة واقفة، خد نفسك</span>
                      <Button icon={Play} onClick={togglePause}>كمّل</Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {phase === 'over' && over && (
        <div className="panel dtr-over">
          <h3>{over.reason === 'time' ? 'الوقت خلص!' : 'لمست الغلط!'}</h3>
          {newRecord && <p className="dtr-new">🏆 رقم قياسي جديد!</p>}
          <div className="dtr-over__score">
            <b>{over.score}</b>
            <span>نقطة</span>
          </div>
          <div className="dtr-over__stats">
            <div className="dtr-stat"><MousePointerClick size={15} aria-hidden="true" /><b>{over.correct}</b><span>دستة صح</span></div>
            <div className="dtr-stat"><Flame size={15} aria-hidden="true" /><b>{over.maxCombo}</b><span>أطول كومبو</span></div>
            <div className="dtr-stat"><Gauge size={15} aria-hidden="true" /><b>{over.avgReaction || '—'}</b><span>متوسط رد الفعل (م.ث)</span></div>
            <div className="dtr-stat"><Zap size={15} aria-hidden="true" /><b>{over.bestReaction || '—'}</b><span>أسرع رد فعل (م.ث)</span></div>
          </div>
          <p className="dtr-over__detail">
            {over.wrong} غلطة · {over.misses} بلاطة فاتتك · وصلت للجولة {over.level}
          </p>
          <div className="dtr-row">
            <Button icon={RotateCcw} onClick={start}>العب تاني</Button>
            <Button variant="secondary" icon={Home} onClick={backToMenu}>القايمة</Button>
          </div>
        </div>
      )}
    </div>
  );
}
