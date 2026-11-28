/* منطق "متلمسش الأحمر" — قواعد، توليد أهداف، توقيت، ونقاط.
   كل حاجة هنا خالصة من أي state بتاع React عشان تتختبر لوحدها. */

export const COLORS = {
  red: { label: 'الأحمر', hex: '#ef4444' },
  green: { label: 'الأخضر', hex: '#22c55e' },
  blue: { label: 'الأزرق', hex: '#3b82f6' },
  yellow: { label: 'الأصفر', hex: '#eab308' },
  purple: { label: 'البنفسجي', hex: '#a855f7' },
};
export const COLOR_IDS = Object.keys(COLORS);

/** أضداد الألوان لقاعدة "دوس العكس" — مقصودة على 4 ألوان عشان تفضل واضحة */
const OPPOSITE = { red: 'green', green: 'red', blue: 'yellow', yellow: 'blue' };

export const SHAPES = { circle: 'الدواير', square: 'المربعات', triangle: 'المثلثات' };
export const SHAPE_IDS = Object.keys(SHAPES);

export const SYMBOLS = { star: '★', skull: '☠', heart: '♥' };
export const SYMBOL_IDS = Object.keys(SYMBOLS);

export const DIFFS = {
  easy: { label: 'سهل', lives: 3, speed: 1.18, base: 10 },
  medium: { label: 'متوسط', lives: 2, speed: 1.0, base: 15 },
  hard: { label: 'صعب', lives: 1, speed: 0.82, base: 25 },
};

export const MODES = {
  endless: {
    label: 'لا نهائي',
    desc: 'العب لحد ما المحاولات تخلص. السرعة بتزيد كل جولة، والقواعد بتتغير ورا بعضها.',
    timed: false,
  },
  timed: {
    label: '٦٠ ثانية',
    desc: 'عندك دقيقة واحدة تجمع فيها أعلى نقاط. الغلطة بتكلفك محاولة وبتكسر الكومبو.',
    timed: true,
    total: 60_000,
  },
};

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

/* ---------------- القواعد ----------------
   كل قاعدة: id, kind ('tap' = دوس المطابق / 'avoid' = دوس كل حاجة إلا)،
   text (التعليمة الرئيسية)، hint (توضيح)، test(tile) = هل البلاطة دي "صح". */
export function makeRule(prevId, rng = Math.random) {
  const builders = [
    () => {
      const c = pick(COLOR_IDS, rng);
      return {
        id: 'tap-color', kind: 'tap', color: c,
        text: `دوس ${COLORS[c].label}`, hint: 'اللون ده بس، أي شكل أو رمز تاني تجاهله',
        test: (t) => t.color === c,
      };
    },
    () => ({
      id: 'avoid-red', kind: 'avoid',
      text: 'متلمسش الأحمر', hint: 'دوس أي حاجة إلا الأحمر',
      test: (t) => t.color !== 'red',
    }),
    () => {
      const c = pick(COLOR_IDS.filter((x) => x !== 'red'), rng);
      return {
        id: 'avoid-color', kind: 'avoid', color: c,
        text: `بلاش ${COLORS[c].label}`, hint: `دوس أي لون إلا ${COLORS[c].label}`,
        test: (t) => t.color !== c,
      };
    },
    () => {
      const s = pick(SHAPE_IDS, rng);
      return {
        id: 'tap-shape', kind: 'tap', shape: s,
        text: `دوس ${SHAPES[s]} بس`, hint: 'الشكل هو اللي مهم، اللون مش مهم',
        test: (t) => t.shape === s,
      };
    },
    () => {
      const s = pick(SHAPE_IDS, rng);
      return {
        id: 'avoid-shape', kind: 'avoid', shape: s,
        text: `بلاش ${SHAPES[s]}`, hint: 'دوس أي شكل تاني',
        test: (t) => t.shape !== s,
      };
    },
    () => {
      const word = pick(COLOR_IDS, rng);
      const ink = pick(COLOR_IDS.filter((x) => x !== word), rng);
      return {
        id: 'stroop', kind: 'tap', color: word, ink,
        text: 'دوس اللون المكتوب، مش لون الحبر', hint: 'اقرأ الكلمة ومتبصش على لونها',
        word: COLORS[word].label, wordInk: COLORS[ink].hex,
        test: (t) => t.color === word,
      };
    },
    () => {
      const c = pick(Object.keys(OPPOSITE), rng);
      return {
        id: 'opposite', kind: 'tap', color: c,
        text: `دوس عكس ${COLORS[c].label}`, hint: `يعني ${COLORS[OPPOSITE[c]].label}`,
        test: (t) => t.color === OPPOSITE[c],
      };
    },
    () => {
      const s = pick(SYMBOL_IDS, rng);
      return {
        id: 'avoid-symbol', kind: 'avoid', symbol: s,
        text: `بلاش اللي عليه ${SYMBOLS[s]}`, hint: 'دوس أي بلاطة مفيهاش الرمز ده',
        test: (t) => t.symbol !== s,
      };
    },
    () => {
      const s = pick(SYMBOL_IDS, rng);
      return {
        id: 'tap-symbol', kind: 'tap', symbol: s,
        text: `دوس اللي عليه ${SYMBOLS[s]}`, hint: 'الرمز هو اللي مهم',
        test: (t) => t.symbol === s,
      };
    },
    () => {
      const c = pick(COLOR_IDS, rng);
      return {
        id: 'tap-twice', kind: 'tap', color: c, taps: 2,
        text: `دوس ${COLORS[c].label} مرتين`, hint: 'كل بلاطة من اللون ده محتاجة دستين',
        test: (t) => t.color === c,
      };
    },
  ];
  let rule = pick(builders, rng)();
  // منفضلش نكرر نفس القاعدة مرتين ورا بعض غير نادراً
  while (rule.id === prevId && rng() < 0.85) rule = pick(builders, rng)();
  return rule;
}

/* ---------------- البلاطات ---------------- */
export function makeTileAttrs(rng = Math.random) {
  return {
    color: pick(COLOR_IDS, rng),
    shape: pick(SHAPE_IDS, rng),
    symbol: rng() < 0.3 ? pick(SYMBOL_IDS, rng) : 'none',
  };
}

/**
 * ضمان عدالة الجولة: لو القاعدة "دوس X" ومفيش أي بلاطة مطابقة على الشاشة،
 * البلاطة الجديدة بتتعدل تبقى مطابقة. ولو القاعدة "بلاش X" ومفيش أي فخ،
 * البلاطة الجديدة بتتعدل تبقى فخ. كده مفيش جولة مستحيلة ولا جولة ببلاش.
 */
export function enforce(rule, attrs) {
  const t = { ...attrs };
  switch (rule.id) {
    case 'tap-color':
    case 'stroop':
    case 'tap-twice':
      t.color = rule.color;
      break;
    case 'opposite':
      t.color = OPPOSITE[rule.color];
      break;
    case 'tap-shape':
      t.shape = rule.shape;
      break;
    case 'tap-symbol':
      t.symbol = rule.symbol;
      break;
    case 'avoid-red':
      t.color = 'red';
      break;
    case 'avoid-color':
      t.color = rule.color;
      break;
    case 'avoid-shape':
      t.shape = rule.shape;
      break;
    case 'avoid-symbol':
      t.symbol = rule.symbol;
      break;
    default:
      break;
  }
  return t;
}

/* ---------------- الشبكة والمكان ----------------
   أماكن ثابتة (4 أعمدة × 3 صفوف) جوه الساحة، فمفيش بلاطة بتطلع بره
   منطقة اللعب ولا بتتراكب فوق التانية. */
export const GRID_COLS = 4;
export const GRID_ROWS = 3;
export const CELL_COUNT = GRID_COLS * GRID_ROWS;

export function freeCell(occupied, rng = Math.random) {
  const free = [];
  for (let i = 0; i < CELL_COUNT; i += 1) if (!occupied.has(i)) free.push(i);
  if (!free.length) return -1;
  return pick(free, rng);
}

/** إحداثيات الخلية كنسب مئوية من الساحة */
export function cellPos(cell) {
  return {
    x: ((cell % GRID_COLS) / GRID_COLS) * 100,
    y: (Math.floor(cell / GRID_COLS) / GRID_ROWS) * 100,
  };
}

/* ---------------- التدرج في الصعوبة ---------------- */
/** عمر البلاطة على الشاشة — بيقصر كل ما الجولة تتقدم */
export function tileLife(diffKey, level) {
  const d = DIFFS[diffKey] ?? DIFFS.medium;
  return Math.max(650, Math.round((1750 - (level - 1) * 85) * d.speed));
}

/** أقصى عدد بلاطات ظاهر في نفس الوقت */
export function maxActive(level) {
  return Math.min(7, 3 + Math.floor((level - 1) / 2));
}

/** مدة الجولة الواحدة (نفس القاعدة) بالمللي ثانية */
export function roundMs(level) {
  return Math.max(5000, 9000 - (level - 1) * 450);
}

/** الفاصل بين ظهور بلاطة واللي بعدها */
export function spawnGap(diffKey, rng = Math.random) {
  const d = DIFFS[diffKey] ?? DIFFS.medium;
  return Math.round((260 + rng() * 320) * d.speed);
}

/* ---------------- النقاط ---------------- */
/** مضاعف الكومبو: ×1 في الأول، وبيزيد كل 4 صح ورا بعض لحد ×5 */
export function comboMult(combo) {
  return 1 + Math.min(4, Math.floor(Math.max(0, combo - 1) / 4));
}

export function tapPoints(diffKey, combo) {
  const d = DIFFS[diffKey] ?? DIFFS.medium;
  return d.base * comboMult(combo);
}
