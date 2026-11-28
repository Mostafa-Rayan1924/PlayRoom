import { WHO_BANK } from './questions.js';

export const MAX_CLUES = 5;
export const DIFFS = {
  mixed: { label: 'مختلط' },
  easy: { label: 'سهل' },
  medium: { label: 'متوسط' },
  hard: { label: 'صعب' },
};
export const MODES = {
  challenge: { label: 'تحدي ١٠ جولات', desc: '١٠ شخصيات ورا بعض. حاول تجيب أعلى نتيجة.', length: 10 },
  endless: { label: 'لا نهائي', desc: 'شخصيات من غير نهاية. العب لحد ما تحب وإنهي الجولة في أي وقت.', length: Infinity },
};
export const ROUND_TIME = 60;
/** النقاط حسب عدد الأدلة المكشوفة: دليل واحد = ١٠٠ ... خمسة أدلة = ٢٠ */
export const CLUE_POINTS = [100, 80, 60, 40, 20];
export const WRONG_PENALTY = 10;
export const HINT_COST = 15;
export const MIN_SCORE = 10;
export const TIME_BONUS_MAX = 20;

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** تطبيع الإجابة: صغير/كبير، مسافات، تشكيل، همزات، ياء/ألف مقصورة، تاء مربوطة، "ال" التعريف، "the"، علامات الترقيم */
export function normalize(input) {
  let s = String(input ?? '').toLowerCase().normalize('NFKD');
  s = s.replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f]/g, '');
  s = s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  s = s.replace(/&/g, ' and ');
  s = s.replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const words = s.split(/\s+/).filter(Boolean).map((w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w));
  const filtered = words.filter((w, i) => !(i === 0 && w === 'the' && words.length > 1));
  return filtered.join('').replace(/ee/g, 'i').replace(/ou/g, 'u');
}

export function editDistance(a, b) {
  if (a === b) return 0;
  const m = a.length; const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

export function answerKeys(q) {
  return [...new Set([q.name, q.nameEn, ...q.aliases].map(normalize).filter(Boolean))];
}

/** غلطة حرف مسموحة في الإجابات من ٧ حروف، وحرفين في اللي من ١٣ حرف فأكتر */
export function fuzzyTol(key) { return key.length >= 13 ? 2 : key.length >= 7 ? 1 : 0; }

export function isCorrect(q, input) {
  const g = normalize(input);
  if (g.length < 2) return false;
  return answerKeys(q).some((k) => k === g || (fuzzyTol(k) > 0 && g.length >= 6 && editDistance(k, g) <= fuzzyTol(k)));
}

export function poolFor(diff, cat) {
  return WHO_BANK.filter((q) => (diff === 'mixed' || q.difficulty === diff) && (cat === 'all' || q.category === cat));
}

export function shuffle(arr, rng = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function buildDeck(diff, cat, length, rng = Math.random) {
  const deck = shuffle(poolFor(diff, cat), rng);
  return Number.isFinite(length) ? deck.slice(0, Math.min(length, deck.length)) : deck;
}
export function refill(diff, cat, last, rng = Math.random) {
  const deck = shuffle(poolFor(diff, cat), rng);
  if (deck.length > 1 && deck[0].id === last?.id) deck.push(deck.shift());
  return deck;
}

/** نقاط الجولة لو الإجابة صح */
export function roundScore({ cluesShown, wrong = 0, hintUsed = false, secondsLeft = 0, timed = false, streak = 1 }) {
  const base = CLUE_POINTS[Math.min(Math.max(cluesShown, 1), MAX_CLUES) - 1];
  const cut = wrong * WRONG_PENALTY + (hintUsed ? HINT_COST : 0);
  const core = Math.max(MIN_SCORE, base - cut);
  const time = timed ? Math.round((secondsLeft / ROUND_TIME) * TIME_BONUS_MAX) : 0;
  const streakBonus = Math.min(Math.max(streak - 1, 0), 5) * 5;
  return core + time + streakBonus;
}

/** تلميح الحروف: عدد الكلمات وأول حرف من الاسم (بالعربي) */
export function hintText(q) {
  const words = q.name.split(/\s+/).filter(Boolean);
  const first = [...q.name][0];
  return `الاسم من ${words.length === 1 ? 'كلمة واحدة' : `${words.length} كلمات`}، وبيبدأ بحرف "${first}".`;
}

export function validateBank(bank = WHO_BANK) {
  const errors = [];
  const ids = new Set(); const names = new Set(); const owner = new Map();
  for (const q of bank) {
    if (ids.has(q.id)) errors.push(`id مكرر ${q.id}`);
    ids.add(q.id);
    if (names.has(q.nameEn)) errors.push(`اسم مكرر ${q.nameEn}`);
    names.add(q.nameEn);
    if (!['easy', 'medium', 'hard'].includes(q.difficulty)) errors.push(`صعوبة ${q.id}`);
    if (!q.category) errors.push(`تصنيف ${q.id}`);
    if (!Array.isArray(q.clues) || q.clues.length !== 5 || q.clues.some((c) => !c || c.length < 8)) errors.push(`أدلة ${q.id}`);
    if (new Set(q.clues).size !== 5) errors.push(`أدلة مكررة ${q.id}`);
    for (const c of q.clues) {
      for (const k of [normalize(q.name), normalize(q.nameEn)]) {
        if (k.length >= 4 && normalize(c).includes(k) && c !== q.clues[4]) errors.push(`دليل بيكشف الاسم ${q.id}: ${k}`);
      }
    }
    for (const k of answerKeys(q)) {
      if (owner.has(k) && owner.get(k) !== q.id) errors.push(`إجابة متداخلة ${k}: ${owner.get(k)} / ${q.id}`);
      owner.set(k, q.id);
    }
  }
  const entries = [...owner.entries()];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [a, ia] = entries[i]; const [b, ib] = entries[j];
      if (ia === ib) continue;
      const tol = Math.max(fuzzyTol(a), fuzzyTol(b));
      if (tol && a.length >= 6 && b.length >= 6 && editDistance(a, b) <= tol) errors.push(`إجابات قريبة ${a}/${b}`);
    }
  }
  return errors;
}
