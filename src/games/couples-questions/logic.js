import { QUESTION_BANK, CATEGORIES } from './questions.js';

export const POINTS = { easy: 1, medium: 2, hard: 3 };
export const TYPES = ['open', 'choice', 'either', 'quiz', 'dare'];
export const DIFFICULTIES = ['easy', 'medium', 'hard'];

/** الأوضاع السبعة. guess = وضع تخمين بين الشريكين. */
export const MODES = {
  random: { title: 'عب عشوائي', desc: 'أسئلة من كل التصنيفات، وتقدر تتخطى', emoji: '🎲', length: Infinity },
  category: { title: 'اختار التصنيف', desc: 'اختار الموضوع اللي نفسكم تتكلموا فيه', emoji: '🗂️', length: Infinity },
  test: { title: 'اختبروا بعض', desc: 'واحد يجاوب والتاني يخمّن، وبعدين تبدلوا', emoji: '🎯', length: 10, guess: true },
  who: { title: 'مين يعرف التاني أكتر؟', desc: 'نقاط ونسبة توافق في الآخر', emoji: '🏆', length: 15, guess: true, points: true },
  deep: { title: 'أسئلة عميقة', desc: 'كلام من القلب، على مهلكم', emoji: '🌙', length: Infinity },
  bold: { title: 'ليلة الجرأة', desc: 'تحديات خفيفة ومحترمة، والتخطي دايما مجاني', emoji: '🔥', length: Infinity },
  quick20: { title: 'تحدي ٢٠ سؤال', desc: '٢٠ سؤال عشوائي ونتيجة في الآخر', emoji: '⚡', length: 20 },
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

/** أسئلة ينفع الشريك التاني يخمّن إجابتها (إجابة شخصية). */
export const isGuessable = (q) => q.category === 'know' || q.type === 'either' || q.type === 'choice';
const DEEP_CATS = ['honest', 'love', 'future', 'memories'];

export function poolFor(modeId, cat = 'all', bank = QUESTION_BANK) {
  switch (modeId) {
    case 'category': return bank.filter((q) => q.category === cat);
    case 'test':
    case 'who': return bank.filter(isGuessable);
    case 'deep': return bank.filter((q) => DEEP_CATS.includes(q.category) && q.type === 'open' && q.difficulty !== 'easy');
    case 'bold': return bank.filter((q) => q.category === 'bold');
    default: return bank;
  }
}

/** الدك بيتخلط بالكامل: كل سؤال مرة واحدة بس في الجلسة. */
export function buildDeck(modeId, cat = 'all', bank = QUESTION_BANK, rnd = rand) {
  const mode = MODES[modeId] ?? MODES.random;
  const mixed = shuffle(poolFor(modeId, cat, bank), rnd);
  return Number.isFinite(mode.length) ? mixed.slice(0, mode.length) : mixed;
}

export function compatibility(correct, total) {
  return total > 0 ? Math.round((correct / total) * 100) : 0;
}

export function compatLabel(pct) {
  if (pct >= 90) return 'روح واحدة في جسمين! 💞';
  if (pct >= 70) return 'عارفين بعض كويس أوي 💕';
  if (pct >= 50) return 'نص النص، وفي حاجات حلوة لسه هتكتشفوها ✨';
  if (pct >= 30) return 'لسه فيه مفاجآت كتير، كملوا أسئلة 😉';
  return 'إنتم محتاجين قعدة طويلة وكتير من القهوة ☕';
}

export function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** تحقق من سلامة البنك: بيرجّع قايمة أخطاء فاضية لو كله تمام. */
export function validateBank(bank = QUESTION_BANK) {
  const errs = [];
  const ids = new Set();
  const texts = new Set();
  const norm = (s) => s.replace(/[\u064B-\u0652ـ؟?!.،,\s]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  for (const q of bank) {
    if (!q.id) errs.push('no id');
    if (ids.has(q.id)) errs.push(`dup id ${q.id}`);
    ids.add(q.id);
    if (!q.text || q.text.length < 8) errs.push(`short text ${q.id}`);
    const n = norm(q.text || '');
    if (texts.has(n)) errs.push(`dup text ${q.id}`);
    texts.add(n);
    if (!CATEGORIES[q.category]) errs.push(`bad category ${q.id}`);
    if (!TYPES.includes(q.type)) errs.push(`bad type ${q.id}`);
    if (!DIFFICULTIES.includes(q.difficulty)) errs.push(`bad diff ${q.id}`);
    if (!/[\u0600-\u06FF]/.test(q.text)) errs.push(`not arabic ${q.id}`);
    if ((q.type === 'choice' || q.type === 'either' || q.type === 'quiz') && (!q.options || q.options.length < 2)) errs.push(`options ${q.id}`);
    if (q.type === 'either' && q.options.length !== 2) errs.push(`either needs 2 ${q.id}`);
    if (q.type === 'quiz' && !(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)) errs.push(`quiz answer ${q.id}`);
    if (q.type === 'quiz' && !['علمي', 'ترفيهي'].includes(q.tag)) errs.push(`quiz tag ${q.id}`);
    if (q.options && new Set(q.options).size !== q.options.length) errs.push(`dup options ${q.id}`);
  }
  return errs;
}
