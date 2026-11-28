import { readJSON, writeJSON } from '../../lib/storage.js';
import { normalizeText } from '../reverse-the-song/normalize.js';
import { DEFAULT_SETTINGS } from './logic.js';

const KEY = 'playroom:impostor:v1';
const HISTORY_MAX = 50;

export function loadStore() {
  const s = readJSON(KEY, {}) ?? {};
  return {
    names: Array.isArray(s.names) && s.names.length >= 3 ? s.names.slice(0, 12).map(String) : ['', '', ''],
    settings: { ...DEFAULT_SETTINGS, ...(s.settings ?? {}) },
    customWords: typeof s.customWords === 'string' ? s.customWords : '',
    used: Array.isArray(s.used) ? s.used.slice(-400) : [],
    history: Array.isArray(s.history) ? s.history.slice(0, HISTORY_MAX) : [],
    wins: s.wins && typeof s.wins === 'object' ? s.wins : {},
  };
}

export function saveStore(s) {
  return writeJSON(KEY, s);
}

export const nameKey = (n) => normalizeText(n);

/** بيضيف نتيجة ماتش للتاريخ وبيحدّث الانتصارات لكل لاعب */
export function recordMatch(store, match) {
  const wins = { ...store.wins };
  match.players.forEach((p) => {
    const k = nameKey(p.name);
    const cur = wins[k] ?? { name: p.name, wins: 0, games: 0, impostorWins: 0, impostorGames: 0 };
    const won = match.winners.includes(p.id);
    const wasImp = match.impostorIds.includes(p.id);
    wins[k] = {
      name: p.name,
      wins: cur.wins + (won ? 1 : 0),
      games: cur.games + 1,
      impostorWins: cur.impostorWins + (wasImp && won ? 1 : 0),
      impostorGames: cur.impostorGames + (wasImp ? 1 : 0),
    };
  });
  const entry = {
    at: Date.now(),
    category: match.category,
    word: match.word,
    normalWin: match.normalWin,
    impostors: match.players.filter((p) => match.impostorIds.includes(p.id)).map((p) => p.name),
    players: match.players.map((p) => ({ name: p.name, points: match.points[p.id] ?? 0 })),
  };
  return { ...store, wins, history: [entry, ...store.history].slice(0, HISTORY_MAX) };
}
