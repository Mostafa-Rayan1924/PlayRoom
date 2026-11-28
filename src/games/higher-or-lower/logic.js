import { CATEGORIES, NUMBER_SET, SETS } from './data.js';

export { CATEGORIES };
export const DIFFS = {
  easy: { label: 'سهل', gap: 0.18, time: 10, base: 10 },
  medium: { label: 'متوسط', gap: 0.06, time: 7, base: 15 },
  hard: { label: 'صعب', gap: 0.015, time: 5, base: 25 },
};
const ORDER = ['double', 'close', 'blitz', 'shield'];

/** كل خامس جولة (من الخامسة) جولة خاصة بالتناوب */
export function specialFor(round) {
  if (round < 4 || (round + 1) % 5 !== 0) return null;
  return ORDER[((round + 1) / 5 - 1) % ORDER.length];
}

export const revealMs = (round) => Math.max(450, 1300 - round * 45);
export const pauseMs = (round) => Math.max(350, 950 - round * 35);

export function timeFor(diffKey, round, special) {
  if (special === 'blitz') return 3;
  const d = DIFFS[diffKey];
  return Math.max(3, d.time - Math.floor(round / 6));
}

export function pointsFor(diffKey, streakBefore, special, mult) {
  const d = DIFFS[diffKey];
  return (d.base + 2 * Math.min(streakBefore, 30)) * mult + (special === 'shield' ? 20 : 0);
}

const fmtNum = (v) => {
  if (Number.isInteger(v)) return v.toLocaleString('en-US');
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
};
export const formatValue = (v, set) => `${fmtNum(v)}${set.unit ? ` ${set.unit}` : ''}`;

function randomSet(rng) {
  const kinds = [
    { id: 'r100', title: 'الرقم (1 لـ 100)', unit: '', range: [1, 100] },
    { id: 'r10k', title: 'الرقم (1 لـ 10,000)', unit: '', range: [1, 10000] },
    { id: 'temp', title: 'درجة الحرارة', unit: '°م', range: [-50, 50] },
    { id: 'dec', title: 'الرقم (كسور)', unit: '', range: [0, 10], decimals: 1 },
    { id: 'r1m', title: 'الرقم (لحد مليون)', unit: '', range: [1000, 1000000] },
  ];
  return kinds[Math.floor(rng() * kinds.length)];
}

export function makeSet(catId, setChoice, rng = Math.random) {
  if (catId === 'numbers') return { ...NUMBER_SET };
  if (catId === 'random') return randomSet(rng);
  const sets = SETS[catId];
  return sets.find((s) => s.id === setChoice) ?? sets[Math.floor(rng() * sets.length)];
}

export function buildPool(set, rng = Math.random) {
  if (set.range) {
    const [lo, hi] = set.range;
    const out = [];
    if (set.id === 'n') {
      for (let v = lo; v <= hi; v += 1) out.push({ label: String(v), value: v });
      return out;
    }
    const seen = new Set();
    const dec = set.decimals ?? 0;
    const f = 10 ** dec;
    while (out.length < 150) {
      const v = Math.round((lo + rng() * (hi - lo)) * f) / f;
      if (!seen.has(v)) {
        seen.add(v);
        out.push({ label: fmtNum(v), value: v });
      }
    }
    return out;
  }
  return set.items.map(([label, value]) => ({ label, value }));
}

/** يختار الجاي: بيحترم الصعوبة، وبيضيّق الفرق كل ما الجولات تزيد */
export function pickNext(pool, cur, used, { diff, round, special }, rng = Math.random) {
  let cands = pool.filter((p) => p.value !== cur.value && !used.has(p.label));
  if (!cands.length) {
    used.clear();
    cands = pool.filter((p) => p.value !== cur.value);
  }
  const vals = pool.map((p) => p.value);
  const range = Math.max(...vals) - Math.min(...vals) || 1;
  let chosen;
  if (special === 'close') {
    const sorted = [...cands].sort((a, b) => Math.abs(a.value - cur.value) - Math.abs(b.value - cur.value));
    const top = sorted.slice(0, Math.min(3, sorted.length));
    chosen = top[Math.floor(rng() * top.length)];
  } else {
    const frac = DIFFS[diff].gap * Math.max(0.1, 1 - round * 0.05);
    const good = cands.filter((p) => Math.abs(p.value - cur.value) >= frac * range);
    if (good.length) chosen = good[Math.floor(rng() * good.length)];
    else chosen = [...cands].sort((a, b) => Math.abs(b.value - cur.value) - Math.abs(a.value - cur.value))[0];
  }
  used.add(chosen.label);
  return chosen;
}

export function startRun(catId, setChoice, diff, rng = Math.random) {
  const set = makeSet(catId, setChoice, rng);
  const pool = buildPool(set, rng);
  const used = new Set();
  const cur = pool[Math.floor(rng() * pool.length)];
  used.add(cur.label);
  const next = pickNext(pool, cur, used, { diff, round: 0, special: null }, rng);
  return { set, pool, used, cur, next, round: 0, streak: 0, score: 0, shield: 0, bestRunStreak: 0, correct: 0 };
}

export const isCorrect = (dir, cur, next) => (dir === 'higher' ? next.value > cur.value : dir === 'lower' ? next.value < cur.value : false);
