const KEY = 'playroom.memory-grid.v1';
const base = { best: {}, sound: true, grid: 3, diff: 'medium', speed: 'normal', mode: 'classic' };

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
export const bestKey = (grid, mode, diff) => `${grid}:${mode}:${diff}`;
