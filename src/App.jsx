import { useEffect, useMemo } from 'react';
import AppLayout from './components/layout/AppLayout.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import HomePage from './pages/HomePage.jsx';
import GamesPage from './pages/GamesPage.jsx';
import GamePage from './pages/GamePage.jsx';
import StatsPage from './pages/StatsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

/**
 * الشاشات كلها بتتبدل من غير ما الصفحة تعمل reload.
 * الراوتنج بيشتغل على الهاش (#/games/memory-grid) عشان يفضل شغال
 * حتى لو الملفات بتتفتح من أي مكان، والزرار "رجوع" في المتصفح بيفضل شغال.
 */
function renderRoute(segments) {
  const [first, second] = segments;

  if (!first) return <HomePage />;
  if (first === 'games') return second ? <GamePage gameId={second} /> : <GamesPage />;
  if (first === 'stats') return <StatsPage />;
  if (first === 'settings') return <SettingsPage />;
  return <NotFoundPage />;
}

export default function App() {
  const { segments, path } = useHashRoute();

  // أي انتقال بين شاشة وشاشة يبدأ من أول الصفحة
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [path]);

  const activeSection = segments[0] || 'home';
  const page = useMemo(() => renderRoute(segments), [path]);

  return (
    <AppLayout activeSection={activeSection} isGameScreen={segments[0] === 'games' && Boolean(segments[1])}>
      {page}
    </AppLayout>
  );
}
