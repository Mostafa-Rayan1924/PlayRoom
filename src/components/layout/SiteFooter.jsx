import { ShieldCheck } from 'lucide-react';

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <span className="site-footer__name">PLAYROOM</span>
          <span className="site-footer__note">هَب ألعاب صغير، بيشتغل على جهازك.</span>
        </div>
        <p className="site-footer__meta">
          <ShieldCheck size={15} aria-hidden="true" />
          مفيش سيرفر ولا حسابات · كل حاجة بتتحفظ على المتصفح بتاعك.
        </p>
        <span className="site-footer__version">الإصدار 1.0</span>
      </div>
    </footer>
  );
}
