import { useEffect, useState } from 'react';
import { BarChart3, Gamepad2, Home, Menu, Settings, X } from 'lucide-react';
import { GAMES } from '../../data/games.js';

const LINKS = [
  { id: 'home', label: 'الرئيسية', href: '#/', icon: Home },
  { id: 'games', label: 'الألعاب', href: '#/games', icon: Gamepad2 },
  { id: 'stats', label: 'الإحصائيات', href: '#/stats', icon: BarChart3 },
  { id: 'settings', label: 'الإعدادات', href: '#/settings', icon: Settings },
];

export default function MainNavigation({ activeSection = 'home' }) {
  const [menuOpen, setMenuOpen] = useState(false);

  // أي تنقل بين الشاشات بيقفل قائمة الموبايل لوحدها
  useEffect(() => {
    setMenuOpen(false);
  }, [activeSection]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <a className="brand" href="#/" aria-label="بلايروم · الرئيسية">
          <span className="brand__mark" aria-hidden="true">
            <Gamepad2 size={22} />
          </span>
          <span className="brand__text">
            <span className="brand__name">PLAYROOM</span>
            <span className="brand__sub">بلايروم</span>
          </span>
        </a>

        <nav className="nav" aria-label="التنقل الرئيسي">
          <ul className="nav__list">
            {LINKS.map((link) => (
              <li key={link.id}>
                <a
                  className={`nav__link ${activeSection === link.id ? 'is-active' : ''}`}
                  href={link.href}
                  aria-current={activeSection === link.id ? 'page' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-header__aside">
          <span className="header-chip">
            <span className="header-chip__dot" aria-hidden="true" />
            {GAMES.length} ألعاب
          </span>
          <button
            type="button"
            className="nav-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'اقفل القائمة' : 'افتح القائمة'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <div className={`mobile-menu ${menuOpen ? 'is-open' : ''}`.trim()} id="mobile-menu" hidden={!menuOpen}>
        <ul className="mobile-menu__list">
          {LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.id}>
                <a
                  className={`mobile-menu__link ${activeSection === link.id ? 'is-active' : ''}`}
                  href={link.href}
                  aria-current={activeSection === link.id ? 'page' : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{link.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </header>
  );
}
