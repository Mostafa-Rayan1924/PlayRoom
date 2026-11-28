import { ArrowLeft, Clock3 } from 'lucide-react';
import { getGameById } from '../../data/games.js';
import { formatRelative } from '../../lib/format.js';
import EmptyState from '../ui/EmptyState.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';

export default function RecentlyPlayed({ entries }) {
  const games = entries
    .map((entry) => ({ game: getGameById(entry.gameId), at: entry.at }))
    .filter((item) => item.game);

  return (
    <section className="section" aria-labelledby="recent-title">
      <SectionHeading
        eyebrow="آخر حاجة فتحتها"
        title="لعبتها قريب"
        id="recent-title"
        description="أي لعبة تفتحها بتظهر هنا، عشان ترجع لها بسرعة."
      />

      {games.length === 0 ? (
        <EmptyState
          icon={Clock3}
          title="لسه ما فتحتش أي لعبة"
          description="اختار لعبة من تحت وهتلاقيها هنا في المرة الجاية، حتى بعد ما تقفل الصفحة."
        />
      ) : (
        <ul className="recent-row">
          {games.map(({ game, at }) => {
            const Icon = game.icon;
            return (
              <li key={game.id}>
                <a
                  className="recent-card"
                  href={`#/games/${game.id}`}
                  style={{ '--accent-a': game.accent[0], '--accent-b': game.accent[1] }}
                >
                  <span className="recent-card__icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <span className="recent-card__body">
                    <span className="recent-card__title">{game.title}</span>
                    <span className="recent-card__time">{formatRelative(at)}</span>
                  </span>
                  <ArrowLeft size={16} aria-hidden="true" className="recent-card__arrow" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
