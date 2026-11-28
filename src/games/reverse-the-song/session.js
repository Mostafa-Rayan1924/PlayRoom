import { readJSON, writeJSON } from '../../lib/storage.js';
import { scoreCorrect } from './scoring.js';

export const SESSION_KEY = 'playroom:reverse-the-song:session:v1';
export const BEST_KEY = 'playroom:reverse-the-song:best:v1';
export const PREFS_KEY = 'playroom:reverse-the-song:prefs:v1';
export const CHALLENGE_SIZE = 500;

export const MODES = {
  challenge: { id: 'challenge', label: 'تحدي الـ 500', hint: 'أغنية ورا أغنية، من غير تكرار، لحد ما تخلّص المكتبة (لحد 500).' },
  endless: { id: 'endless', label: 'من غير نهاية', hint: 'بيلف على المكتبة ويكرر بس لما تخلص كل الأغاني. بتلعب لحد ما تقول كفاية.' },
  practice: { id: 'practice', label: 'تدريب', hint: 'من غير تايمر ولا نقط. ريّح ودرّب ودنك.' },
};

export const DEFAULT_PREFS = { mode: 'challenge', timer: 30, difficulty: 'all', volume: 0.8, muted: false };

export function loadPrefs() {
  const p = { ...DEFAULT_PREFS, ...(readJSON(PREFS_KEY, {}) || {}) };
  if (![15, 30, 60].includes(p.timer)) p.timer = 30;
  if (!MODES[p.mode]) p.mode = 'challenge';
  if (!['all', 'easy', 'medium', 'hard'].includes(p.difficulty)) p.difficulty = 'all';
  p.volume = Number.isFinite(p.volume) ? Math.max(0, Math.min(1, p.volume)) : 0.8;
  p.muted = Boolean(p.muted);
  return p;
}
export const savePrefs = (p) => writeJSON(PREFS_KEY, p);

export function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createSession({ mode, timer, difficulty, songIds, skippedNoAudio = 0, rand = Math.random, now = Date.now }) {
  const order = shuffle(songIds, rand);
  return {
    v: 1,
    mode,
    timer,
    difficulty,
    order: mode === 'challenge' ? order.slice(0, CHALLENGE_SIZE) : order,
    index: 0,
    round: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correct: 0,
    wrong: 0,
    timeouts: 0,
    revealed: 0,
    skipped: 0,
    skippedNoAudio,
    hintsUsed: 0,
    results: [],
    startedAt: now(),
    finishedAt: null,
  };
}

export function isPracticeLike(s) {
  return s.mode === 'practice';
}

export function currentSongId(s) {
  return s.order[s.index] ?? null;
}

export function isComplete(s) {
  return s.mode === 'challenge' && s.index >= s.order.length;
}

/**
 * بيسجل نتيجة الجولة الحالية ويقدّم المؤشر.
 * kind: correct | wrong | timeout | revealed | skipped
 */
export function applyRound(s, { kind, secondsLeft = 0, hints = 0 }) {
  const songId = currentSongId(s);
  const next = { ...s, results: [...s.results] };
  let points = 0;
  let detail = null;
  next.hintsUsed += hints;

  if (kind === 'correct') {
    detail = scoreCorrect({
      secondsLeft,
      timerSeconds: s.timer,
      streakBefore: s.streak,
      hintsUsed: hints,
      practice: isPracticeLike(s),
    });
    points = detail.points;
    next.score += points;
    next.streak += 1;
    next.bestStreak = Math.max(next.bestStreak, next.streak);
    next.correct += 1;
  } else if (kind === 'skipped') {
    next.skipped += 1;
  } else {
    next.streak = 0;
    if (kind === 'wrong') next.wrong += 1;
    if (kind === 'timeout') next.timeouts += 1;
    if (kind === 'revealed') next.revealed += 1;
  }
  if (kind !== 'skipped') next.round += 1;
  next.results.push({ id: songId, kind, points, hints });
  next.index += 1;

  // الوضع المفتوح: لما نخلص الدور نبدأ دور جديد متلخبط (التكرار بس بعد ما كل الأغاني تتلعب)
  if ((s.mode === 'endless' || s.mode === 'practice') && next.index >= next.order.length) {
    const last = next.order[next.order.length - 1];
    let fresh = shuffle(s.order);
    if (fresh.length > 1 && fresh[0] === last) fresh = [...fresh.slice(1), fresh[0]];
    next.order = [...next.order, ...fresh];
  }
  if (isComplete(next)) next.finishedAt = Date.now();
  return { session: next, points, detail };
}

export function accuracy(s) {
  const answered = s.correct + s.wrong + s.timeouts + s.revealed;
  return answered === 0 ? 0 : Math.round((s.correct / answered) * 100);
}

export const loadSession = () => {
  const s = readJSON(SESSION_KEY, null);
  if (!s || s.v !== 1 || !Array.isArray(s.order) || !MODES[s.mode]) return null;
  return s;
};
export const saveSession = (s) => writeJSON(SESSION_KEY, s);
export const clearSession = () => {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
};

export function loadBest() {
  return readJSON(BEST_KEY, {}) || {};
}
export function updateBest(mode, session) {
  if (mode === 'practice') return loadBest();
  const best = loadBest();
  const cur = best[mode] ?? { score: 0, streak: 0 };
  const merged = {
    score: Math.max(cur.score ?? 0, session.score),
    streak: Math.max(cur.streak ?? 0, session.bestStreak),
  };
  const out = { ...best, [mode]: merged };
  writeJSON(BEST_KEY, out);
  return out;
}
