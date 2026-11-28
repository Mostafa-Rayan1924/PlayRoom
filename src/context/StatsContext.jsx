import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createEmptyStats,
  getGameStats,
  getRecentGames,
  loadStats,
  saveStats,
  withPlay,
  withVisit,
} from '../lib/stats.js';

const StatsContext = createContext(null);

export function StatsProvider({ children }) {
  const [stats, setStats] = useState(() => loadStats());

  useEffect(() => {
    saveStats(stats);
  }, [stats]);

  const visitGame = useCallback((gameId) => {
    setStats((current) => withVisit(current, gameId));
  }, []);

  // جاهزة لأول ما نضيف لعب فعلي: recordPlay(gameId, score)
  const recordPlay = useCallback((gameId, score = null) => {
    setStats((current) => withPlay(current, gameId, score));
  }, []);

  const resetStats = useCallback(() => {
    setStats(createEmptyStats());
  }, []);

  const value = useMemo(
    () => ({
      stats,
      visitGame,
      recordPlay,
      resetStats,
      gameStats: (gameId) => getGameStats(stats, gameId),
      recentGames: getRecentGames(stats),
    }),
    [stats, visitGame, recordPlay, resetStats],
  );

  return <StatsContext.Provider value={value}>{children}</StatsContext.Provider>;
}

export function useStats() {
  const context = useContext(StatsContext);
  if (!context) throw new Error('useStats لازم يتستخدم جوه StatsProvider');
  return context;
}
