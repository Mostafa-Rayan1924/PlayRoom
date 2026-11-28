import { COUNTRIES, BY_CODE, LOOKALIKE_GROUPS, REGIONS } from './countries.js';

export const DIFFS = ['mixed', 'easy', 'medium', 'hard'];
export const CONTENTS = ['flags', 'capitals', 'mixed'];
export const POINTS = { easy: 10, medium: 20, hard: 30 };
export const TIMER_OPTIONS = [10, 15, 20];
export const START_LIVES = 3;
export const CHOICES = 4;
/** length: عدد الأسئلة (Infinity = لحد ما الدول تخلص أو القلوب تخلص) */
export const MODES = {
  quick20: { length: 20, lives: false },
  quick50: { length: 50, lives: false },
  endless: { length: Infinity, lives: false },
  survival: { length: Infinity, lives: true },
};

export function rand() {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 4294967296;
  } catch {
    return Math.random();
  }
}

export function shuffle(list, rnd = rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const lookalikes = new Map();
for (const g of LOOKALIKE_GROUPS) for (const c of g) lookalikes.set(c, [...(lookalikes.get(c) ?? []), ...g.filter((x) => x !== c)]);
const isLookalike = (a, b) => (lookalikes.get(a) ?? []).includes(b);

const norm = (s) => String(s).replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
/** نفس النص أو واحد جوه التاني (القدس / القدس الشرقية) = ممكن يتلخبط */
export function clashes(a, b) {
  const x = norm(a); const y = norm(b);
  return x === y || x.includes(y) || y.includes(x);
}

const textOf = (type, c) => (type === 'flag' ? c.name : c.capital);

/** الدول المسموح بيها كاختيارات غلط لسؤال معين (من غير أي لبس) */
export function distractorPool(type, correct, all = COUNTRIES) {
  return all.filter((c) => c.code !== correct.code
    && !isLookalike(correct.code, c.code)
    && !clashes(textOf(type, c), textOf(type, correct)));
}

/** بيختار ٣ اختيارات غلط: الأقرب في المنطقة الأول، وبنراعي الصعوبة. بلا تكرار نص ولا أعلام متشابهة مع بعض. */
export function pickDistractors(type, correct, rnd = rand, all = COUNTRIES) {
  const pool = distractorPool(type, correct, all);
  const nSame = { easy: 1, medium: 2, hard: 3 }[correct.diff] ?? 2;
  const sameRegion = shuffle(pool.filter((c) => c.region === correct.region), rnd);
  // سهل: الاختيارات الغلط من الدول المعروفة أكتر، عشان السؤال ما يبقاش بالصدفة
  const preferKnown = (list) => (correct.diff === 'easy' ? [...list.filter((c) => c.tier <= 2), ...list.filter((c) => c.tier > 2)] : list);
  const others = preferKnown(shuffle(pool.filter((c) => c.region !== correct.region), rnd));
  const out = [];
  const ok = (c) => !out.some((o) => o.code === c.code || clashes(textOf(type, o), textOf(type, c)) || isLookalike(o.code, c.code));
  const take = (list, n) => { for (const c of list) { if (out.length >= n) break; if (ok(c)) out.push(c); } };
  take(preferKnown(sameRegion), nSame);
  take(others, CHOICES - 1);
  take(sameRegion, CHOICES - 1);
  take(shuffle(pool, rnd), CHOICES - 1);
  return out;
}

export function makeQuestion(type, correct, rnd = rand, all = COUNTRIES) {
  const wrong = pickDistractors(type, correct, rnd, all);
  const choices = shuffle([correct, ...wrong], rnd).map((c) => ({ code: c.code, text: textOf(type, c) }));
  return { id: `${type}:${correct.code}`, type, code: correct.code, diff: correct.diff, region: correct.region, choices, answer: correct.code };
}

export function poolFor(diff, region, all = COUNTRIES) {
  return all.filter((c) => (diff === 'mixed' || c.diff === diff) && (region === 'all' || c.region === region));
}

/** كل دولة بتظهر مرة واحدة بس في الجلسة (حتى في الوضع المختلط) */
export function buildDeck(diff, region, content, modeId, all = COUNTRIES, rnd = rand) {
  const mode = MODES[modeId] ?? MODES.quick20;
  let countries = shuffle(poolFor(diff, region, all), rnd);
  if (Number.isFinite(mode.length)) countries = countries.slice(0, mode.length);
  return countries.map((c) => makeQuestion(content === 'mixed' ? (rnd() < 0.5 ? 'flag' : 'capital') : content === 'capitals' ? 'capital' : 'flag', c, rnd, all));
}

export const isCorrect = (q, picked) => typeof picked === 'string' && picked === q.answer;

export function streakBonus(streak) {
  if (streak >= 5) return 10;
  if (streak >= 3) return 5;
  return 0;
}
export function scoreFor(q, picked, streakAfter) {
  return isCorrect(q, picked) ? POINTS[q.diff] + streakBonus(streakAfter) : 0;
}
export const accuracy = (correct, answered) => (answered > 0 ? Math.round((correct / answered) * 100) : 0);

/** فحص صحة البيانات. بيرجع قايمة أخطاء (فاضية = سليم) */
export function validateCountries(list = COUNTRIES) {
  const errs = [];
  const codes = new Set(); const names = new Set(); const caps = new Map();
  const arabic = /[\u0600-\u06FF]/;
  for (const c of list) {
    const w = (m) => errs.push(`${c.code}: ${m}`);
    if (!/^[a-z]{2}$/.test(c.code)) w('bad code');
    if (codes.has(c.code)) w('duplicate code');
    codes.add(c.code);
    if (!c.name || !arabic.test(c.name)) w('missing Arabic name');
    if (!c.capital || !arabic.test(c.capital)) w('missing Arabic capital');
    if (/[A-Za-z]/.test(c.name + c.capital)) w('Latin letters in text');
    if (names.has(norm(c.name))) w('duplicate name');
    names.add(norm(c.name));
    caps.set(norm(c.capital), [...(caps.get(norm(c.capital)) ?? []), c.code]);
    if (![1, 2, 3].includes(c.tier)) w('bad tier');
    if (!REGIONS[c.region]) w('bad region');
  }
  // نفس العاصمة لدولتين مسموح بيها للقدس بس (إسرائيل/فلسطين)، والأسئلة بتمنع ظهورهم مع بعض
  for (const [k, v] of caps) if (v.length > 1 && !(k === norm('القدس') && v.length === 2)) errs.push(`duplicate capital ${k}: ${v.join(',')}`);
  return errs;
}

/** فحص سؤال: ٤ اختيارات، إجابة واحدة، مفيش تكرار ولا لبس */
export function validateQuestion(q) {
  const errs = [];
  if (q.choices.length !== CHOICES) errs.push('choice count');
  const texts = q.choices.map((c) => c.text);
  if (new Set(q.choices.map((c) => c.code)).size !== CHOICES) errs.push('duplicate code');
  if (new Set(texts.map(norm)).size !== CHOICES) errs.push('duplicate text');
  if (q.choices.filter((c) => c.code === q.answer).length !== 1) errs.push('answer count');
  const correct = q.choices.find((c) => c.code === q.answer);
  for (const c of q.choices) {
    if (c === correct) continue;
    if (clashes(c.text, correct.text)) errs.push(`clash ${c.text}/${correct.text}`);
    if (isLookalike(q.answer, c.code)) errs.push(`lookalike ${c.code}/${q.answer}`);
  }
  return errs;
}

export { BY_CODE };
