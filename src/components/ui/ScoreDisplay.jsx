import { Trophy } from 'lucide-react';
import { formatNumber } from '../../lib/format.js';

/**
 * بيظهر أفضل نتيجة. لو مفيش نتيجة لسه بيظهر "—" مع توضيح،
 * عشان ما يبقاش في أرقام وهمية.
 */
export default function ScoreDisplay({
  score = null,
  label = 'أفضل نتيجة',
  hint,
  size = 'md',
  className = '',
}) {
  const hasScore = Number.isFinite(score);

  return (
    <div className={`score-display score-display--${size} ${className}`.trim()}>
      <span className="score-display__icon" aria-hidden="true">
        <Trophy size={size === 'sm' ? 15 : 18} />
      </span>
      <span className="score-display__body">
        <span className="score-display__label">{label}</span>
        <span className={`score-display__value ${hasScore ? '' : 'is-empty'}`}>
          {hasScore ? formatNumber(score) : '—'}
        </span>
        {hint ? <span className="score-display__hint">{hint}</span> : null}
      </span>
    </div>
  );
}
