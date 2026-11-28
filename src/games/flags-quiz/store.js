const KEY = 'playroom.flags-quiz.v1';
const base = {
  mode: 'quick20', diff: 'mixed', content: 'flags', region: 'all', timer: false, timerSecs: 15, sound: true,
  best: {}, stats: { games: 0, answered: 0, correct: 0, bestStreak: 0 },
};

export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...base, ...raw, best: { ...(raw.best || {}) }, stats: { ...base.stats, ...(raw.stats || {}) } };
  } catch {
    return { ...base, best: {}, stats: { ...base.stats } };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
export const bestKey = (mode, content, diff, region) => `${mode}:${content}:${diff}:${region}`;
