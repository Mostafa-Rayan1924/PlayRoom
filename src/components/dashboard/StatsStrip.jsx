import { Gamepad2, Hourglass, Sparkles, Trophy } from 'lucide-react';
import { formatNumber } from '../../lib/format.js';

export default function StatsStrip({ totalGames, availableGames, totalPlays, bestScore }) {
  const cards = [
    {
      id: 'total',
      label: 'عدد الألعاب',
      value: formatNumber(totalGames),
      hint: 'في الهَب دلوقتي',
      icon: Gamepad2,
      tone: 'accent',
    },
    {
      id: 'available',
      label: 'متاحة للعب',
      value: formatNumber(availableGames),
      hint: 'والباقي قريباً',
      icon: Sparkles,
      tone: 'muted',
    },
    {
      id: 'plays',
      label: 'جولات اتلعبت',
      value: formatNumber(totalPlays),
      hint: totalPlays > 0 ? 'من آخر مرة مسحت الإحصائيات' : 'لسه ما لعبتش حاجة',
      icon: Hourglass,
      tone: 'muted',
    },
    {
      id: 'best',
      label: 'أفضل نتيجة',
      value: Number.isFinite(bestScore) ? formatNumber(bestScore) : '—',
      hint: Number.isFinite(bestScore) ? 'أعلى رقم وصلتله' : 'بتظهر أول ما تلعب',
      icon: Trophy,
      tone: Number.isFinite(bestScore) ? 'gold' : 'muted',
    },
  ];

  return (
    <section className="stats-strip" aria-label="ملخص سريع">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.id} className={`stat-card stat-card--${card.tone}`}>
            <span className="stat-card__icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <span className="stat-card__label">{card.label}</span>
            <span className="stat-card__value">{card.value}</span>
            <span className="stat-card__hint">{card.hint}</span>
          </div>
        );
      })}
    </section>
  );
}
