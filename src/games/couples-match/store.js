const KEY = 'playroom.couples-match.v1';
const base = { names: ['', ''], best: 0, rounds: 0 };
export function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {
      names: Array.isArray(raw.names) ? [String(raw.names[0] ?? ''), String(raw.names[1] ?? '')] : ['', ''],
      best: Number.isFinite(raw.best) ? raw.best : 0,
      rounds: Number.isFinite(raw.rounds) ? raw.rounds : 0,
    };
  } catch { return { ...base, names: ['', ''] }; }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
