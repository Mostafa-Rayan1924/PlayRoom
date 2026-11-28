import { QUESTIONS } from './questions.js';

export const CATEGORIES = {
  all: 'الكل',
  classic: 'أفلام مصرية كلاسيكية',
  modern: 'أفلام مصرية حديثة',
  series: 'مسلسلات مصرية',
};

export const DIFFS = {
  all: { label: 'مختلط', points: 20, time: 25 },
  easy: { label: 'سهل', points: 10, time: 30 },
  medium: { label: 'متوسط', points: 20, time: 22 },
  hard: { label: 'صعب', points: 30, time: 16 },
};
const DIFF_LABELS = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };
export const diffLabel = (d) => DIFF_LABELS[d] ?? d;

/** practice = محاولات مفتوحة، lives = 3 قلوب، timed = وقت لكل سؤال + 3 قلوب */
export const MODES = {
  practice: { label: 'تدريب', desc: 'محاولات مفتوحة من غير خسارة. الغلط بتجرب تاني.', lives: 0, timed: false },
  lives: { label: 'قلوب', desc: '3 قلوب. كل إجابة غلط بتخسّرك قلب، ولو خلصوا الجولة بتنتهي.', lives: 3, timed: false },
  timed: { label: 'ضد الوقت', desc: 'مؤقت لكل سؤال و3 قلوب. الغلط أو انتهاء الوقت بيكلّفك قلب.', lives: 3, timed: true },
};

export const LENGTHS = { 10: '10 أسئلة', 20: '20 سؤال', 0: 'كل الأسئلة' };

/* ---------- تطبيع الإجابة ---------- */

const AR_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** بيطبّع النص: حروف صغيرة، من غير تشكيل ولا علامات ولا همزات، & = and */
export function normalize(input) {
  let s = String(input ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // accents لاتينية
    .replace(AR_DIACRITICS, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  s = s.replace(/^(the|a|an|فيلم|film|movie)\s+/, '');
  return s;
}

const squash = (s) => s.replace(/\s+/g, '');

function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** كام غلطة إملائية بنسامح فيها حسب طول الإجابة */
function tolerance(len) {
  if (len >= 12) return 2;
  if (len >= 6) return 1;
  return 0;
}

/** هل الإجابة مقبولة؟ بتطابق الأسماء البديلة، بتتسامح مع المسافات وغلطة إملائية بسيطة */
export function isCorrect(input, question) {
  const given = squash(normalize(input));
  if (!given) return false;
  return question.answers.some((ans) => {
    const target = squash(normalize(ans));
    if (!target) return false;
    if (given === target) return true;
    const tol = tolerance(target.length);
    return tol > 0 && lev(given, target, tol) <= tol;
  });
}

/* ---------- ترتيب وتصفية ---------- */

export function filterPool(category, difficulty, questions = QUESTIONS) {
  return questions.filter(
    (q) => (category === 'all' || q.category === category) && (difficulty === 'all' || q.difficulty === difficulty),
  );
}

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** بيبني ترتيب الجولة: عشوائي من غير تكرار أو بترتيب البنك */
export function buildDeck({ category, difficulty, order, length }, rand = Math.random, questions = QUESTIONS) {
  const pool = filterPool(category, difficulty, questions);
  const ordered = order === 'random' ? shuffle(pool, rand) : pool;
  return length > 0 ? ordered.slice(0, length) : ordered;
}

/* ---------- نقاط ---------- */

export const HINT_FACTOR = 0.5;

export function streakBonus(streak) {
  return Math.min(Math.max(streak - 1, 0), 5) * 5;
}

/**
 * نقاط الإجابة الصح: أساس الصعوبة، -25% عن كل محاولة غلط (حد أدنى 40%)، نص النقاط لو اتستخدم التلميح،
 * وبونص ثواني متبقية في وضع الوقت وبونص ستريك.
 */
export function scoreAnswer({ difficulty, wrongAttempts, hintUsed, secondsLeft = 0, streak }) {
  const base = DIFFS[difficulty]?.points ?? 20;
  let pts = base * Math.max(0.4, 1 - 0.25 * wrongAttempts);
  if (hintUsed) pts *= HINT_FACTOR;
  pts = Math.round(pts);
  return pts + Math.max(0, Math.floor(secondsLeft)) + streakBonus(streak);
}

/** تلميح احتياطي لو السؤال مفيهوش تلميح مكتوب */
export function fallbackHint(question) {
  const words = question.title.trim().split(/\s+/).length;
  const first = [...question.title.trim()][0];
  return `${words} ${words === 1 ? 'كلمة' : 'كلمات'}، بيبدأ بحرف «${first}»`;
}
