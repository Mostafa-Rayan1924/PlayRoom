import { SearchX } from 'lucide-react';
import GameCard from '../game/GameCard.jsx';
import Button from '../ui/Button.jsx';
import EmptyState from '../ui/EmptyState.jsx';

export default function GameGrid({ games, onClearFilters, showClear = false }) {
  if (games.length === 0) {
    return (
      <EmptyState
        icon={SearchX}
        title="مفيش لعبة بالاسم ده"
        description="جرّب كلمة تانية، أو رجّع الفلتر للكل وشوف الألعاب المتاحة."
        action={
          showClear ? (
            <Button variant="secondary" size="sm" onClick={onClearFilters}>
              رجّع كل الألعاب
            </Button>
          ) : null
        }
      />
    );
  }

  return (
    <div className="games-grid">
      {games.map((game) => (
        <GameCard key={game.id} game={game} />
      ))}
    </div>
  );
}
