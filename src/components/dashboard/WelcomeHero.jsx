import { BarChart3, Gamepad2, Layers, Sparkles, Volume2 } from 'lucide-react';
import { GAMES } from '../../data/games.js';
import Button from '../ui/Button.jsx';

export default function WelcomeHero() {
  const previewGames = GAMES.slice(0, 6);

  return (
    <section className="hero">
      <div className="hero__content">
        <span className="hero__eyebrow">
          <Sparkles size={14} aria-hidden="true" />
          {GAMES.length} ألعاب صغيرة · مكان واحد
        </span>

        <h1 className="hero__title">
          اختار لعبتك،
          <span className="hero__title-accent"> واقعد العب</span>
        </h1>

        <p className="hero__lead">
          بلايروم هَب ألعاب بيشتغل على جهازك من غير إنترنت ولا حسابات. ألعاب سريعة للفرفشة، ولوحدك أو
          مع أصحابك، وكل حاجة بتتحفظ على المتصفح بتاعك.
        </p>

        <div className="hero__actions">
          <Button as="a" href="#/games" size="lg" icon={Gamepad2}>
            اختار لعبة
          </Button>
          <Button as="a" href="#/stats" size="lg" variant="secondary" icon={BarChart3}>
            شوف إحصائياتك
          </Button>
        </div>

        <ul className="hero__meta">
          <li>
            <Layers size={15} aria-hidden="true" />
            {GAMES.length} ألعاب متاحة للاختيار
          </li>
          <li>
            <Volume2 size={15} aria-hidden="true" />
            صوت وحركة على مزاجك
          </li>
          <li>
            <Sparkles size={15} aria-hidden="true" />
            مفيش تحميل ولا تسجيل
          </li>
        </ul>
      </div>

      <div className="hero__visual" aria-hidden="true">
        <div className="hero-console">
          <span className="hero-console__glow" />
          <div className="hero-console__screen">
            <div className="hero-console__grid">
              {previewGames.map((game) => {
                const Icon = game.icon;
                return (
                  <span
                    key={game.id}
                    className="hero-console__tile"
                    style={{ '--accent-a': game.accent[0], '--accent-b': game.accent[1] }}
                  >
                    <Icon size={18} />
                  </span>
                );
              })}
            </div>
            <div className="hero-console__caption">
              <span className="hero-console__dot" />
              جاهز للعب
            </div>
          </div>
          <span className="hero-console__brand">PLAYROOM</span>
        </div>
      </div>
    </section>
  );
}
