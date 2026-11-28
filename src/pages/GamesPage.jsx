import { useMemo, useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import GameFilters from '../components/dashboard/GameFilters.jsx';
import GameGrid from '../components/dashboard/GameGrid.jsx';
import { GAMES, searchGames } from '../data/games.js';

export default function GamesPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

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
    <div className="container page">
      <header className="page-header">
        <span className="page-header__eyebrow">
          <LayoutGrid size={14} aria-hidden="true" />
          مكتبة الألعاب
        </span>
        <h1 className="page-header__title">كل الألعاب</h1>
        <p className="page-header__description">
          {GAMES.length} ألعاب مقسّمة على ألغاز، موسيقى، سرعة، معلومات، وجماعية. اختار اللي يناسب
          مزاجك دلوقتي.
        </p>
      </header>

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
    </div>
  );
}
