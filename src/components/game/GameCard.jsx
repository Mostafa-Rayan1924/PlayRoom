import { Play, Users } from 'lucide-react';
import { getCategory } from '../../data/games.js';
import Badge from '../ui/Badge.jsx';
import DifficultyMeter from '../ui/DifficultyMeter.jsx';

/**
 * كارت اللعبة في الداشبورد. اللينك على الهاش بيفتح شاشة اللعبة
 * من غير reload، والكارت كله قابل للضغط والكيبورد بيوصله.
 */
export default function GameCard({ game }) {
  const Icon = game.icon;
  const category = getCategory(game.category);

  return (
    <a
      className="game-card"
      href={`#/games/${game.id}`}
      style={{ '--accent-a': game.accent[0], '--accent-b': game.accent[1] }}
    >
      <span className="game-card__glow" aria-hidden="true" />
      <span className="game-card__top">
        <span className="game-card__icon" aria-hidden="true">
          <Icon size={24} />
        </span>
        {game.playable ? <Badge tone="accent">جاهزة للعب</Badge> : <Badge tone="soon">قريباً</Badge>}
      </span>

      <span className="game-card__heading">
        <span className="game-card__title">{game.title}</span>
        <span className="game-card__title-en">{game.titleEn}</span>
      </span>

      <span className="game-card__description">{game.description}</span>

      <span className="game-card__meta">
        <DifficultyMeter difficulty={game.difficulty} />
        <span className="game-card__players">
          <Users size={13} aria-hidden="true" />
          {game.players}
        </span>
      </span>

      <span className="game-card__footer">
        <span className="game-card__cta">
          <Play size={14} aria-hidden="true" />
          العب
        </span>
        <span className="game-card__category">{category.label}</span>
      </span>
    </a>
  );
}
