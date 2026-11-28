const KEY = 'playroom.password-game.v1';
const base = { sound: true, bestRule: 0, bestScore: 0, bestTime: null, wins: 0, plays: 0 };

export function loadStore() {
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...base };
  }
}
export function saveStore(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* تجاهل */ }
}
