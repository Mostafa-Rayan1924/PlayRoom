import MainNavigation from './MainNavigation.jsx';
import SiteFooter from './SiteFooter.jsx';

export default function AppLayout({ activeSection, isGameScreen = false, children }) {
  return (
    <div className="app-shell">
      <div className="app-bg" aria-hidden="true" />
      <a className="skip-link" href="#main">
        روح للمحتوى
      </a>
      <MainNavigation activeSection={activeSection} />
      <main className={`site-main ${isGameScreen ? 'site-main--game' : ''}`.trim()} id="main">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
