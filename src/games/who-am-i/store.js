const KEY = 'playroom.who-am-i.v1';
const base = { best: {}, sound: true, mode: 'challenge', diff: 'mixed', cat: 'all', timer: true };

export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...base, ...raw, best: { ...(raw.best || {}) } };
  } catch {
    return { ...base, best: {} };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
export const bestKey = (mode, diff, cat) => `${mode}:${diff}:${cat}`;
