import { getDifficulty } from '../../data/games.js';

export default function DifficultyMeter({ difficulty, showLabel = true, className = '' }) {
  const meta = getDifficulty(difficulty);

  return (
    <span className={`difficulty difficulty--${meta.tone} ${className}`.trim()}>
      <span className="difficulty__dots" aria-hidden="true">
        {[1, 2, 3].map((step) => (
          <span key={step} className={`difficulty__dot ${step <= meta.level ? 'is-on' : ''}`} />
        ))}
      </span>
      {showLabel ? <span className="difficulty__label">{meta.label}</span> : null}
      <span className="visually-hidden">مستوى الصعوبة: {meta.label}</span>
    </span>
  );
}
