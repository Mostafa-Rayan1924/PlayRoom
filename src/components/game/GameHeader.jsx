import { ArrowRight, Clock, Hourglass, Users } from 'lucide-react';
import { getCategory } from '../../data/games.js';
import Badge from '../ui/Badge.jsx';
import DifficultyMeter from '../ui/DifficultyMeter.jsx';

export default function GameHeader({ game }) {
  const Icon = game.icon;
  const category = getCategory(game.category);
  const CategoryIcon = category.icon;

  return (
    <header className="game-header">
      <a className="back-link" href="#/">
        <ArrowRight size={16} aria-hidden="true" />
        رجوع للرئيسية
      </a>

      <div className="game-header__main">
        <span
          className="game-header__icon"
          style={{ '--accent-a': game.accent[0], '--accent-b': game.accent[1] }}
          aria-hidden="true"
        >
          <Icon size={34} />
        </span>

        <div className="game-header__text">
          <div className="game-header__titles">
            <h1 className="game-header__title">{game.title}</h1>
            <span className="game-header__title-en">{game.titleEn}</span>
          </div>
          <p className="game-header__description">{game.description}</p>
          <div className="game-header__badges">
            <Badge tone="accent" icon={CategoryIcon}>
              {category.label}
            </Badge>
            <DifficultyMeter difficulty={game.difficulty} />
            <Badge icon={Users}>{game.players}</Badge>
            <Badge icon={Clock}>{game.duration}</Badge>
            {game.playable ? (
              <Badge tone="accent">جاهزة للعب</Badge>
            ) : (
              <Badge tone="soon" icon={Hourglass}>
                قريباً
              </Badge>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
