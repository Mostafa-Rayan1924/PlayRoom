import { QUESTIONS } from './questions.js';

export const DIFFS = {
  mixed: { label: 'مختلط', time: 15, points: 15 },
  easy: { label: 'سهل', time: 20, points: 10 },
  medium: { label: 'متوسط', time: 15, points: 15 },
  hard: { label: 'صعب', time: 12, points: 20 },
};
export const MODES = {
  challenge: { label: 'تحدي ٢٠ سؤال', desc: '٢٠ سؤال ورا بعض من غير قلوب. حاول تجيب أعلى نتيجة.', lives: 0, length: 20 },
  endless: { label: 'لا نهائي', desc: '٣ قلوب. كل غلطة بتخسّرك قلب، واللعب مكمّل لحد ما القلوب تخلص.', lives: 3, length: Infinity },
};
export const LIVES_ENDLESS = 3;

export function diffLabel(d) { return DIFFS[d]?.label ?? d; }

export function poolFor(diff) {
  return diff === 'mixed' ? QUESTIONS : QUESTIONS.filter((q) => q.difficulty === diff);
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** رزمة أسئلة بدون تكرار. للوضع اللانهائي بنعيد الخلط لما تخلص (من غير ما نكرر السؤال الأخير على طول). */
export function buildDeck(diff, length, rng = Math.random) {
  const pool = poolFor(diff);
  let deck = shuffle(pool, rng);
  if (Number.isFinite(length)) return deck.slice(0, Math.min(length, deck.length));
  return deck;
}
export function refill(diff, last, rng = Math.random) {
  let deck = shuffle(poolFor(diff), rng);
  if (deck.length > 1 && deck[0].id === last?.id) deck.push(deck.shift());
  return deck;
}

export function isIntruder(q, index) { return index === q.intruder; }

export function scoreAnswer({ difficulty, secondsLeft = 0, timed, streak }) {
  const base = DIFFS[difficulty].points;
  const speed = timed ? Math.round((secondsLeft / DIFFS[difficulty].time) * 10) : 0;
  const streakBonus = Math.min(Math.max(streak - 1, 0), 5) * 2;
  return base + speed + streakBonus;
}

/** فحص سلامة البنك: بنستخدمه في الاختبار */
export function validateBank(bank = QUESTIONS) {
  const errors = [];
  const ids = new Set();
  const sets = new Set();
  for (const q of bank) {
    if (ids.has(q.id)) errors.push(`id مكرر ${q.id}`);
    ids.add(q.id);
    if (!['easy', 'medium', 'hard'].includes(q.difficulty)) errors.push(`صعوبة ${q.id}`);
    if (!q.category || !q.explanation) errors.push(`ناقص ${q.id}`);
    if (!Array.isArray(q.items) || q.items.length < 4 || q.items.length > 6) errors.push(`عدد العناصر ${q.id}`);
    if (!Number.isInteger(q.intruder) || q.intruder < 0 || q.intruder >= q.items.length) errors.push(`فهرس الغريب ${q.id}`);
    if (new Set(q.items).size !== q.items.length) errors.push(`عناصر مكررة ${q.id}`);
    const k = q.items.slice().sort().join('|');
    if (sets.has(k)) errors.push(`سؤال مكرر ${q.id}`);
    sets.add(k);
  }
  return errors;
}
