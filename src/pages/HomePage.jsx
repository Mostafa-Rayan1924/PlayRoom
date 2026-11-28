import { useMemo, useState } from 'react';
import FeaturedGame from '../components/dashboard/FeaturedGame.jsx';
import GameFilters from '../components/dashboard/GameFilters.jsx';
import GameGrid from '../components/dashboard/GameGrid.jsx';
import RecentlyPlayed from '../components/dashboard/RecentlyPlayed.jsx';
import StatsStrip from '../components/dashboard/StatsStrip.jsx';
import WelcomeHero from '../components/dashboard/WelcomeHero.jsx';
import SectionHeading from '../components/ui/SectionHeading.jsx';
import { useStats } from '../context/StatsContext.jsx';
import { GAMES, getFeaturedGame, searchGames } from '../data/games.js';

export default function HomePage() {
  const { stats, recentGames } = useStats();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const featured = useMemo(() => getFeaturedGame(), []);

  const filteredGames = useMemo(() => {
    const inCategory =
      category === 'all' ? GAMES : GAMES.filter((game) => game.category === category);
    return searchGames(inCategory, query);
  }, [category, query]);

  const clearFilters = () => {
    setQuery('');
    setCategory('all');
  };

  return (
    <>
      <div className="container">
        <WelcomeHero />

        <StatsStrip
          totalGames={GAMES.length}
          availableGames={GAMES.filter((g) => g.playable).length}
          totalPlays={stats.totalPlays}
          bestScore={stats.bestScore}
        />

        <FeaturedGame game={featured} />

        <RecentlyPlayed entries={recentGames} />
      </div>

      <section className="section container" aria-labelledby="choose-game-title">
        <SectionHeading
          eyebrow="Choose Your Game"
          title="اختار لعبتك"
          id="choose-game-title"
          description="عشر ألعاب، كل واحدة بطعم مختلف. افتح أي لعبة وشوف شاشتها، واللعب هيتفعّل واحدة واحدة."
        />

        <GameFilters
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={setCategory}
          resultCount={filteredGames.length}
          totalCount={GAMES.length}
        />

        <GameGrid
          games={filteredGames}
          onClearFilters={clearFilters}
          showClear={query.trim().length > 0 || category !== 'all'}
        />
      </section>
    </>
  );
}
