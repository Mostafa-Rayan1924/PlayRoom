const KEY = 'playroom.fact-or-fiction.v1';
const base = {
  mode: 'quick20', diff: 'mixed', cat: 'all', timer: false, timerSecs: 20, lives: false, sound: true, lang: 'ar',
  best: {}, stats: { games: 0, answered: 0, correct: 0, bestStreak: 0, byCat: {} },
};

export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      ...base, ...raw, best: { ...(raw.best || {}) },
      stats: { ...base.stats, ...(raw.stats || {}), byCat: { ...((raw.stats || {}).byCat || {}) } },
    };
  } catch {
    return { ...base, best: {}, stats: { ...base.stats, byCat: {} } };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
export const bestKey = (mode, diff, cat) => `${mode}:${diff}:${cat}`;
