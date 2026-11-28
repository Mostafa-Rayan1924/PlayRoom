import { normalizeText, levenshtein } from '../reverse-the-song/normalize.js';
import { poolFor } from './words.js';

export const LIMITS = { minPlayers: 3, maxPlayers: 12 };

/** أقصى عدد جواسيس: لازم الأغلبية تفضل لاعيبة عاديين */
export function maxImpostors(playerCount) {
  return Math.max(1, Math.floor((playerCount - 1) / 2));
}

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** اختار كلمة من غير تكرار (usedKeys بتتحدّث). لو خلصت الكلمات بنبدأ من الأول. */
export function pickWord(categoryId, difficulty, customWords, used = [], rnd = Math.random) {
  const pool = poolFor(categoryId, difficulty, customWords);
  if (!pool.length) return { entry: null, used };
  const key = (e) => `${categoryId}:${normalizeText(e.word)}`;
  let fresh = pool.filter((e) => !used.includes(key(e)));
  let nextUsed = used;
  if (!fresh.length) {
    fresh = pool;
    nextUsed = used.filter((k) => !k.startsWith(`${categoryId}:`));
  }
  const entry = fresh[Math.floor(rnd() * fresh.length)];
  return { entry, used: [...nextUsed, key(entry)] };
}

export function validateSetup({ names, impostors, category, customWords }) {
  const errors = [];
  const clean = names.map((n) => n.trim());
  if (clean.length < LIMITS.minPlayers || clean.length > LIMITS.maxPlayers) errors.push('عدد اللاعبين لازم يكون من ٣ لـ ١٢.');
  if (clean.some((n) => !n)) errors.push('كل لاعب لازم يكتب اسمه.');
  const norm = clean.map(normalizeText);
  if (new Set(norm).size !== norm.length) errors.push('فيه اسمين متشابهين، خلّي كل اسم مختلف.');
  if (impostors > maxImpostors(clean.length)) errors.push(`أقصى عدد جواسيس لـ ${clean.length} لاعبين هو ${maxImpostors(clean.length)}.`);
  if (category === 'custom') {
    const n = customWords.map((w) => w.trim()).filter(Boolean).length;
    if (n < 4) errors.push('ضيف على الأقل ٤ كلمات مخصصة.');
  }
  return errors;
}

/** يوزّع الأدوار: بيرجع مصفوفة ids للجواسيس */
export function pickImpostors(players, count, rnd = Math.random) {
  return shuffle(players.map((p) => p.id), rnd).slice(0, count);
}

/** ترتيب الأصوات: بيرجع { counts, accused } حيث accused هم أعلى K متهمين من غير تعادل على الحد */
export function tally(players, votes, k) {
  const counts = Object.fromEntries(players.map((p) => [p.id, 0]));
  Object.values(votes).forEach((t) => {
    if (t && t in counts) counts[t] += 1;
  });
  const ranked = [...players].sort((a, b) => counts[b.id] - counts[a.id]);
  const accused = [];
  let i = 0;
  while (i < ranked.length && accused.length < k) {
    const c = counts[ranked[i].id];
    if (c === 0) break;
    const group = ranked.filter((p) => counts[p.id] === c);
    if (accused.length + group.length > k) break; // تعادل بيعدّي الحد، محدّش يتتهم
    accused.push(...group.map((p) => p.id));
    i += group.length;
  }
  return { counts, accused };
}

/** تقييم التخمين الأخير */
export function guessMatches(raw, entry) {
  const strip = (x) => normalizeText(x).replace(/(^| )ال/g, '$1');
  const g = strip(raw);
  if (!g || !entry) return false;
  return [entry.word, ...(entry.aliases ?? [])].some((t) => {
    const n = strip(t);
    if (g === n) return true;
    if (n.length >= 6 && levenshtein(g, n) <= 1) return true;
    return false;
  });
}

/**
 * النتيجة والنقاط.
 * caught = الجواسيس اللي اتكشفوا، guesses = { impostorId: true/false } للتخمين الأخير.
 * - اللاعيبة العاديين بياخدوا نقطتين لو كشفوا كل الجواسيس ومحدّش خمّن الكلمة (+١ للي صوّت لجاسوس).
 * - كل جاسوس اتكشف ما خمّنش صح: صفر. جاسوس ما اتكشفش: ٣ نقط. جاسوس خمّن الكلمة صح: ٣ نقط.
 */
export function scoreRound(game, accused, guesses) {
  const imp = new Set(game.impostorIds);
  const caught = accused.filter((id) => imp.has(id));
  const guessedRight = caught.filter((id) => guesses[id]);
  const allCaught = caught.length === imp.size;
  const normalWin = allCaught && guessedRight.length === 0;
  const points = Object.fromEntries(game.players.map((p) => [p.id, 0]));
  game.players.forEach((p) => {
    if (imp.has(p.id)) {
      if (!caught.includes(p.id) || guessedRight.includes(p.id)) points[p.id] = 3;
    } else if (normalWin) {
      points[p.id] = 2 + (imp.has(game.votes[p.id]) ? 1 : 0);
    } else if (imp.has(game.votes[p.id])) {
      points[p.id] = 1;
    }
  });
  const winners = game.players.filter((p) => (imp.has(p.id) ? !normalWin : normalWin)).map((p) => p.id);
  return { caught, guessedRight, normalWin, points, winners };
}

export const DEFAULT_SETTINGS = {
  category: 'celebs',
  difficulty: 'mixed',
  impostors: 1,
  discussion: 180,
  voting: 20,
  showCategoryToImpostor: true,
};
