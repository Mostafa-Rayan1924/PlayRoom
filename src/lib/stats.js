import { readJSON, STORAGE_KEYS, writeJSON } from './storage.js';
import { GAMES } from '../data/games.js';

export const RECENT_LIMIT = 6;

export function createEmptyStats() {
  return {
    totalPlays: 0,
    bestScore: null,
    lastPlayedAt: null,
    perGame: {},
    recent: [],
  };
}

export function normalizeStats(raw) {
  const stats = { ...createEmptyStats(), ...(raw ?? {}) };
  return {
    totalPlays: Number.isFinite(stats.totalPlays) ? stats.totalPlays : 0,
    bestScore: Number.isFinite(stats.bestScore) ? stats.bestScore : null,
    lastPlayedAt: typeof stats.lastPlayedAt === 'string' ? stats.lastPlayedAt : null,
    perGame: stats.perGame && typeof stats.perGame === 'object' ? stats.perGame : {},
    recent: Array.isArray(stats.recent) ? stats.recent.filter((entry) => entry && entry.gameId) : [],
  };
}

export function loadStats() {
  return normalizeStats(readJSON(STORAGE_KEYS.stats, createEmptyStats()));
}

export function saveStats(stats) {
  return writeJSON(STORAGE_KEYS.stats, stats);
}

/** بيتسجل أول ما اللاعب يفتح شاشة لعبة — ده اللي بيغذي قسم "لعبتها قريب". */
export function withVisit(stats, gameId) {
  const at = new Date().toISOString();
  const recent = [{ gameId, at }, ...stats.recent.filter((entry) => entry.gameId !== gameId)].slice(
    0,
    RECENT_LIMIT,
  );
  return { ...stats, recent };
}

/**
 * بيتسجل بعد أي جولة حقيقية. الألعاب لسه مش متعمّلة،
 * بس الدالة جاهزة لأول ما نضيف اللعب.
 */
export function withPlay(stats, gameId, score = null) {
  const at = new Date().toISOString();
  const current = stats.perGame[gameId] ?? { plays: 0, bestScore: null, lastPlayedAt: null };
  const numericScore = Number.isFinite(score) ? score : null;
  const bestScore =
    numericScore === null
      ? current.bestScore ?? null
      : current.bestScore === null
        ? numericScore
        : Math.max(current.bestScore, numericScore);

  return {
    ...stats,
    totalPlays: stats.totalPlays + 1,
    bestScore:
      numericScore === null
        ? stats.bestScore
        : stats.bestScore === null
          ? numericScore
          : Math.max(stats.bestScore, numericScore),
    lastPlayedAt: at,
    perGame: {
      ...stats.perGame,
      [gameId]: {
        plays: (current.plays ?? 0) + 1,
        bestScore,
        lastPlayedAt: at,
      },
    },
    recent: [
      { gameId, at },
      ...stats.recent.filter((entry) => entry.gameId !== gameId),
    ].slice(0, RECENT_LIMIT),
  };
}

export function getGameStats(stats, gameId) {
  const entry = stats.perGame[gameId];
  return {
    plays: entry?.plays ?? 0,
    bestScore: entry?.bestScore ?? null,
    lastPlayedAt: entry?.lastPlayedAt ?? null,
  };
}

export function getRecentGames(stats, limit = RECENT_LIMIT) {
  const seen = new Set();
  return stats.recent
    .filter((entry) => {
      if (seen.has(entry.gameId)) return false;
      seen.add(entry.gameId);
      return GAMES.some((game) => game.id === entry.gameId);
    })
    .slice(0, limit);
}

export function getPlayedGamesCount(stats) {
  return Object.values(stats.perGame).filter((entry) => (entry?.plays ?? 0) > 0).length;
}
