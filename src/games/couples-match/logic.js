import { QUESTIONS } from './questions.js';

export const ROUND_SIZE = 5;

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** بيختار ٥ أسئلة جديدة بعيد عن اللي اتسألت قبل كده لحد ما البنك يخلص. */
export function pickQuestions(seen = [], bank = QUESTIONS, n = ROUND_SIZE) {
  let pool = bank.filter((q) => !seen.includes(q.id));
  let used = seen;
  if (pool.length < n) { pool = bank; used = []; }
  const picked = shuffle(pool).slice(0, n);
  return { picked, seen: [...used, ...picked.map((q) => q.id)] };
}

export function score(a, b) {
  return a.reduce((s, x, i) => s + (x != null && x === b[i] ? 1 : 0), 0);
}

export const TIERS = [
  { emoji: '🙈', title: 'ولا حاجة! بس الحب بيتعلم', msg: 'صفر من خمسة؟ واضح إن لازم تقعدوا قعدة طويلة وتسألوا بعض أسئلة كتير. ابدأوا من دلوقتي!' },
  { emoji: '😅', title: 'لسه في أول الطريق', msg: 'واحدة بس صح. يعني لسه قدامكم حاجات كتير تكتشفوها عن بعض، وده الجميل.' },
  { emoji: '🤔', title: 'تعرفوا بعض بس مش أوي', msg: 'اتنين من خمسة. في أساس حلو، بس محتاجين تركزوا أكتر في تفاصيل بعض.' },
  { emoji: '😊', title: 'مش بطالين خالص', msg: 'تلاتة من خمسة. بتعرفوا بعض كويس، وشوية اهتمام زيادة هتوصلكم للكمال.' },
  { emoji: '😍', title: 'قربتوا جداً من الكمال', msg: 'أربعة من خمسة! تقريباً بتقروا أفكار بعض. غلطة واحدة بس وبتتسامح.' },
  { emoji: '❤️', title: 'انتوا بتحبوا بعض جداً', msg: 'خمسة من خمسة! انتوا فعلاً بتعرفوا بعض أكتر من نفسكم. ربنا يخليكم لبعض ❤️' },
];

export function tierFor(n) {
  return TIERS[Math.max(0, Math.min(ROUND_SIZE, n))];
}
