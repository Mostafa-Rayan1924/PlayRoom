import { CATEGORIES } from './questions.js';

const KEY = 'playroom.who-am-i.v1';
const base = { best: {}, sound: true, mode: 'challenge', diff: 'mixed', cat: 'all', timer: true };

export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const merged = { ...base, ...raw, best: { ...(raw.best || {}) } };
    if (merged.cat !== 'all' && !(merged.cat in CATEGORIES)) merged.cat = 'all';
    return merged;
  } catch {
    return { ...base, best: {} };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
export const bestKey = (mode, diff, cat) => `${mode}:${diff}:${cat}`;
