import { Hourglass, Play, RotateCcw, Sparkles } from 'lucide-react';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';

export default function ComingSoon({ game }) {
  const Icon = game.icon;

  return (
    <section
      className="coming-soon"
      style={{ '--accent-a': game.accent[0], '--accent-b': game.accent[1] }}
      aria-labelledby="coming-soon-title"
    >
      <div className="coming-soon__stage" aria-hidden="true">
        <span className="coming-soon__ring" />
        <span className="coming-soon__ring coming-soon__ring--outer" />
        <span className="coming-soon__icon">
          <Icon size={42} />
        </span>
      </div>

      <Badge tone="soon" icon={Hourglass}>
        قريباً
      </Badge>

      <h2 className="coming-soon__title" id="coming-soon-title">
        اللعبة دي لسه بتتبني
      </h2>
      <p className="coming-soon__description">
        الشاشة جاهزة ومكان اللعب محجوز، وكل حاجة حوالين اللعبة متظبطة. هنضيف اللعب نفسه في التحديث
        الجاي، ونتايجك هتتحفظ هنا على طول.
      </p>

      {game.plan ? (
        <p className="coming-soon__plan">
          <Sparkles size={15} aria-hidden="true" />
          {game.plan}
        </p>
      ) : null}

      <div className="coming-soon__controls" aria-label="أدوات اللعبة">
        <Button icon={Play} disabled>
          ابدأ اللعب
        </Button>
        <Button variant="secondary" icon={RotateCcw} disabled>
          إعادة
        </Button>
      </div>
      <p className="coming-soon__hint">الأزرار دي هتشتغل أول ما اللعبة تتضاف.</p>
    </section>
  );
}
