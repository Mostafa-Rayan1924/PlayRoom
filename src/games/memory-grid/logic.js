export const GRIDS = {
  3: { label: '3×3', cells: 9 },
  4: { label: '4×4', cells: 16 },
  5: { label: '5×5', cells: 25 },
};

export const DIFFS = {
  easy: { label: 'سهل', start: 3, add: 1, allowRepeat: false, base: 10, timedTotal: 75 },
  medium: { label: 'متوسط', start: 3, add: 1, allowRepeat: true, base: 15, timedTotal: 60 },
  hard: { label: 'صعب', start: 4, add: 2, allowRepeat: true, base: 25, timedTotal: 45 },
};

export const MODES = {
  classic: {
    label: 'كلاسيك',
    desc: 'غلطة واحدة بتنهي الجولة. الترتيب بيزيد خطوة كل مستوى، كمّل لأعلى مستوى تقدر عليه.',
    timed: false,
  },
  endless: {
    label: 'لا نهائي',
    desc: 'مفيش سقف: الترتيب بيزيد أسرع والعرض بينتر كل مستوى. هتوصل لفين؟',
    timed: false,
    endless: true,
  },
  timed: {
    label: 'تحدي الوقت',
    desc: 'عدّاد بينزل، وكل مستوى بتخلّصه بيضيف ثواني. الغلطة بتخصم ٥ ثواني وبتعيد العرض.',
    timed: true,
  },
};

export const SPEEDS = {
  slow: { label: 'هادي', mult: 1.35 },
  normal: { label: 'عادي', mult: 1 },
  fast: { label: 'سريع', mult: 0.68 },
};

/** عدد الخطوات الجديدة اللي بتتضاف كل مستوى */
export function stepsPerLevel(diffKey, mode) {
  const d = DIFFS[diffKey] ?? DIFFS.medium;
  return MODES[mode]?.endless ? d.add + 1 : d.add;
}

/** زمن إضاءة المربع والفاصل بين الإضاءات — بيقصر كل ما المستوى يزيد */
export function timing(diffKey, speedKey, level, mode) {
  const s = SPEEDS[speedKey] ?? SPEEDS.normal;
  const diffFactor = diffKey === 'hard' ? 0.8 : diffKey === 'medium' ? 0.9 : 1;
  const ramp = Math.max(0.45, 1 - (level - 1) * (MODES[mode]?.endless ? 0.05 : 0.03));
  return {
    on: Math.round(560 * s.mult * ramp * diffFactor),
    gap: Math.round(320 * s.mult * ramp),
  };
}

/** توليد/تمديد الترتيب. الترتيب القديم بيفضل زي ما هو والجديد بيتلحق في الآخر بس. */
export function extendSequence(seq, cells, count, allowRepeat, rng = Math.random) {
  const out = [...seq];
  for (let i = 0; i < count; i += 1) {
    let v = Math.floor(rng() * cells);
    while (!allowRepeat && out.length > 0 && v === out[out.length - 1]) {
      v = Math.floor(rng() * cells);
    }
    out.push(v);
  }
  return out;
}

export function tilePoints(diffKey, level) {
  return (DIFFS[diffKey] ?? DIFFS.medium).base + (level - 1) * 2;
}

export function levelBonus(diffKey, level) {
  return (DIFFS[diffKey] ?? DIFFS.medium).base * 3 + level * 5;
}

export const TIMED_LEVEL_BONUS_SEC = 3;
export const TIMED_WRONG_PENALTY_SEC = 5;

export function startRun({ grid, diff, mode }) {
  const d = DIFFS[diff] ?? DIFFS.medium;
  const cells = GRIDS[grid]?.cells ?? 9;
  const seq = extendSequence([], cells, d.start, d.allowRepeat);
  return {
    seq,
    cells,
    grid,
    diff,
    mode,
    level: 1,
    score: 0,
    streak: 0,
    inputIdx: 0,
    timed: Boolean(MODES[mode]?.timed),
    totalLeft: d.timedTotal,
    timedTotal: d.timedTotal,
  };
}
