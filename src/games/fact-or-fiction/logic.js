import { FOF_BANK, CATEGORIES } from './questions.js';

export const DIFFS = ['mixed', 'easy', 'medium', 'hard'];
export const POINTS = { easy: 10, medium: 20, hard: 30 };
export const TIMER_OPTIONS = [10, 20, 30];
export const START_LIVES = 3;
/** length: عدد الأسئلة (Infinity = لحد ما الأسئلة تخلص أو الحيوات تخلص) */
export const MODES = {
  quick20: { length: 20, lives: false },
  quick50: { length: 50, lives: false },
  endless: { length: Infinity, lives: false },
  survival: { length: Infinity, lives: true },
  category: { length: 20, lives: false },
};

/** مصدر عشوائية: crypto لو موجود، وإلا Math.random */
export function rand() {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 4294967296;
  } catch {
    return Math.random();
  }
}

/** Fisher–Yates */
export function shuffle(list, rnd = rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function poolFor(diff, cat, bank = FOF_BANK) {
  return bank.filter((q) => (diff === 'mixed' || q.difficulty === diff) && (cat === 'all' || q.category === cat));
}

/**
 * ترتيب عشوائي مع تفضيل ألا يتكرر نفس الموضوع (نفس المرجع) في الجلسة:
 * الأول بنختار سؤال واحد من كل موضوع، وبعدين الباقي. ومفيش سؤال بيتكرر أبداً.
 */
export function orderPool(pool, rnd = rand) {
  const seen = new Set();
  const first = [];
  const rest = [];
  for (const q of shuffle(pool, rnd)) {
    if (seen.has(q.source)) rest.push(q);
    else { seen.add(q.source); first.push(q); }
  }
  return [...first, ...rest];
}

export function buildDeck(diff, cat, modeId, bank = FOF_BANK, rnd = rand) {
  const mode = MODES[modeId] ?? MODES.quick20;
  const ordered = orderPool(poolFor(diff, cat, bank), rnd);
  return Number.isFinite(mode.length) ? ordered.slice(0, mode.length) : ordered;
}

export function streakBonus(streak) {
  if (streak >= 5) return 10;
  if (streak >= 3) return 5;
  return 0;
}

/** صح = نقاط الصعوبة + بونص الستريك (الستريك بعد الإجابة دي). غلط أو وقت خلص = صفر. */
export function scoreFor(q, picked, streakAfter) {
  if (!isCorrect(q, picked)) return 0;
  return POINTS[q.difficulty] + streakBonus(streakAfter);
}

/** picked: true = حقيقة، false = خيال، null = الوقت خلص */
export function isCorrect(q, picked) {
  return typeof picked === 'boolean' && picked === q.answer;
}

export const accuracy = (correct, answered) => (answered > 0 ? Math.round((correct / answered) * 100) : 0);

/** فحص صحة بيانات البنك. بيرجع قايمة أخطاء (فاضية = سليم) */
export function validateBank(bank = FOF_BANK) {
  const errs = [];
  const ids = new Set();
  const ar = new Set();
  const en = new Set();
  const norm = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  for (const q of bank) {
    const w = (m) => errs.push(`${q.id}: ${m}`);
    if (!q.id) w('no id');
    if (ids.has(q.id)) w('duplicate id');
    ids.add(q.id);
    if (!q.statement?.ar?.trim() || !q.statement?.en?.trim()) w('missing statement');
    const na = norm(q.statement?.ar); const ne = norm(q.statement?.en);
    if (ar.has(na)) w('duplicate Arabic statement');
    if (en.has(ne)) w('duplicate English statement');
    ar.add(na); en.add(ne);
    if (typeof q.answer !== 'boolean') w('answer must be boolean');
    if (!CATEGORIES[q.category]) w('bad category');
    if (!POINTS[q.difficulty]) w('bad difficulty');
    if (!q.explanation?.ar?.trim() || !q.explanation?.en?.trim()) w('missing explanation');
    if (!/^https:\/\/[^\s]+$/.test(q.source || '')) w('bad source url');
    if (q.extra && (!q.extra.ar && !q.extra.en)) w('empty extra');
  }
  return errs;
}
