const KEY = 'playroom.higher-or-lower.v1';
const base = { best: {}, sound: true, cat: 'numbers', setChoice: 'random', diff: 'medium', timer: false };

export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...base, ...raw, best: { ...(raw.best || {}) } };
  } catch {
    return { ...base };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
export const bestKey = (cat, diff) => `${cat}:${diff}`;
