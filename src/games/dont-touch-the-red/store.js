const KEY = 'playroom.dont-touch-the-red.v1';
const base = { best: {}, sound: true, diff: 'medium', mode: 'endless' };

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
export const bestKey = (mode, diff) => `${mode}:${diff}`;
