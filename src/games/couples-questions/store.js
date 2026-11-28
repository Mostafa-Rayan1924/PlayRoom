const KEY = 'playroom.couples-questions.v1';
const base = {
  scoring: true, names: ['', ''],
  favorites: [],
  stats: { sessions: 0, answered: 0, skipped: 0, correct: 0, guesses: 0, byCat: {}, bestCompat: 0 },
};

export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      ...base, ...raw,
      names: Array.isArray(raw.names) ? [String(raw.names[0] ?? ''), String(raw.names[1] ?? '')] : ['', ''],
      favorites: Array.isArray(raw.favorites) ? raw.favorites : [],
      stats: { ...base.stats, ...(raw.stats || {}), byCat: { ...((raw.stats || {}).byCat || {}) } },
    };
  } catch {
    return { ...base, names: ['', ''], favorites: [], stats: { ...base.stats, byCat: {} } };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
