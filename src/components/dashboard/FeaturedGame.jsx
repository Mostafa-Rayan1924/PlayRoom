import { ArrowLeft, Play, Sparkles, Users } from 'lucide-react';
import { getCategory } from '../../data/games.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import DifficultyMeter from '../ui/DifficultyMeter.jsx';

export default function FeaturedGame({ game }) {
  if (!game) return null;
  const Icon = game.icon;
  const category = getCategory(game.category);

  return (
    <section
      className="featured"
      style={{ '--accent-a': game.accent[0], '--accent-b': game.accent[1] }}
      aria-labelledby="featured-title"
    >
      <div className="featured__inner">
        <span className="featured__icon" aria-hidden="true">
          <Icon size={38} />
        </span>

        <div className="featured__body">
          <span className="featured__eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            لعبة اليوم
          </span>
          <h2 className="featured__title" id="featured-title">
            {game.title}
            <span className="featured__title-en">{game.titleEn}</span>
          </h2>
          <p className="featured__description">{game.description}</p>
          <div className="featured__meta">
            <Badge tone="accent">{category.label}</Badge>
            <DifficultyMeter difficulty={game.difficulty} />
            <span className="featured__players">
              <Users size={13} aria-hidden="true" />
              {game.players}
            </span>
          </div>
        </div>

        <div className="featured__action">
          <Button as="a" href={`#/games/${game.id}`} icon={Play} iconAfter={ArrowLeft}>
            شوف اللعبة
          </Button>
          <span className="featured__note">{game.playable ? 'جاهزة للعب دلوقتي' : 'اللعب هيتفعّل قريب'}</span>
        </div>
      </div>
    </section>
  );
}
