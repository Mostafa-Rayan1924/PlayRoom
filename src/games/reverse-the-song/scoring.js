export const TIMER_OPTIONS = [15, 30, 60];
export const BASE_POINTS = 100;
export const SPEED_BONUS_MAX = 50;
export const HINT_PENALTY = 25;
export const MAX_HINTS = 2;
export const MAX_ATTEMPTS = 3;
export const MAX_MULTIPLIER = 2;

/** المضاعف بيعتمد على الستريك قبل الإجابة دي: كل إجابة صح متتالية +10% لحد x2. */
export function streakMultiplier(streakBefore) {
  return Math.min(MAX_MULTIPLIER, 1 + 0.1 * Math.max(0, streakBefore));
}

export function scoreCorrect({ secondsLeft, timerSeconds, streakBefore, hintsUsed, practice = false }) {
  if (practice) return { points: 0, base: 0, speed: 0, penalty: 0, multiplier: 1 };
  const frac = timerSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / timerSeconds)) : 0;
  const speed = Math.round(SPEED_BONUS_MAX * frac);
  const penalty = HINT_PENALTY * Math.min(MAX_HINTS, Math.max(0, hintsUsed));
  const multiplier = streakMultiplier(streakBefore);
  const raw = BASE_POINTS + speed - penalty;
  const points = Math.max(10, Math.round(raw * multiplier));
  return { points, base: BASE_POINTS, speed, penalty, multiplier };
}
