import { CATEGORIES } from './logic.js';

const KEY = 'playroom.emoji-movie.v1';
const base = {
  best: {}, sound: true, mode: 'lives', diff: 'all', category: 'all', order: 'random', length: 10,
};

export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const merged = { ...base, ...raw, best: { ...(raw.best || {}) } };
    if (!(merged.category in CATEGORIES)) merged.category = 'all'; // تصنيف قديم اتشال
    return merged;
  } catch {
    return { ...base, best: {} };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
export const bestKey = (mode, diff) => `${mode}:${diff}`;
