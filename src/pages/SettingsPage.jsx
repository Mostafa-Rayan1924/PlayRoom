import { useState } from 'react';
import { Info, Palette, RotateCcw, Settings2, Sparkles, Trash2, Volume2 } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import Switch from '../components/ui/Switch.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useStats } from '../context/StatsContext.jsx';
import { ANIMATION_LEVELS } from '../lib/settings.js';

export default function SettingsPage() {
  const { settings, updateSetting, resetSettings } = useSettings();
  const { stats, resetStats } = useStats();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleResetStats = () => {
    resetStats();
    setConfirmOpen(false);
  };

  return (
    <div className="container page page--narrow">
      <header className="page-header">
        <span className="page-header__eyebrow">
          <Settings2 size={14} aria-hidden="true" />
          على مزاجك
        </span>
        <h1 className="page-header__title">الإعدادات</h1>
        <p className="page-header__description">
          أي تغيير هنا بيتحفظ على طول، ويفضل زي ما هو حتى بعد ما تقفل الصفحة وتفتحها تاني.
        </p>
      </header>

      <section className="panel" aria-labelledby="sound-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="sound-title">
              <Volume2 size={18} aria-hidden="true" /> الصوت
            </h2>
            <p className="panel__description">
              التحكم ده بيتطبق على أصوات الألعاب والموسيقى الخلفية أول ما نضيف اللعب.
            </p>
          </div>
        </div>

        <div className="setting-list">
          <Switch
            id="setting-sound"
            label="أصوات الألعاب"
            description="أصوات الصح والغلط والضغطات."
            checked={settings.sound}
            onChange={(value) => updateSetting('sound', value)}
          />
          <Switch
            id="setting-music"
            label="الموسيقى الخلفية"
            description="موسيقى هادية في الداشبورد وجوه الألعاب."
            checked={settings.music}
            onChange={(value) => updateSetting('music', value)}
          />
        </div>
      </section>

      <section className="panel" aria-labelledby="anim-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="anim-title">
              <Sparkles size={18} aria-hidden="true" /> الحركة والأنيميشن
            </h2>
            <p className="panel__description">
              قلّل الحركة لو الشاشة بتتعبك أو الجهاز بيتهنّج مع التوهج.
            </p>
          </div>
          <Palette size={18} className="panel__corner-icon" aria-hidden="true" />
        </div>

        <div className="segmented" role="radiogroup" aria-labelledby="anim-title">
          {ANIMATION_LEVELS.map((level) => {
            const active = settings.animations === level.id;
            return (
              <button
                key={level.id}
                type="button"
                role="radio"
                aria-checked={active}
                className={`segmented__item ${active ? 'is-active' : ''}`.trim()}
                onClick={() => updateSetting('animations', level.id)}
              >
                <span className="segmented__label">{level.label}</span>
                <span className="segmented__hint">{level.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="panel" aria-labelledby="data-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="data-title">
              <Trash2 size={18} aria-hidden="true" /> البيانات
            </h2>
            <p className="panel__description">
              عندك {stats.totalPlays} جولة مسجّلة. مسح الإحصائيات مش بيأثر على إعداداتك.
            </p>
          </div>
        </div>

        <div className="setting-actions">
          <Button variant="danger" icon={Trash2} onClick={() => setConfirmOpen(true)}>
            امسح كل الإحصائيات
          </Button>
          <Button variant="ghost" icon={RotateCcw} onClick={resetSettings}>
            رجّع الإعدادات الافتراضية
          </Button>
        </div>
      </section>

      <section className="panel panel--muted" aria-labelledby="about-title">
        <div className="panel__head">
          <div>
            <h2 className="panel__title" id="about-title">
              <Info size={18} aria-hidden="true" /> عن بلايروم
            </h2>
            <p className="panel__description">
              الإصدار 1.0 · هَب ألعاب محلي مبني بـ React وVite. مفيش سيرفر، مفيش حسابات، ومفيش أي
              بيانات بتطلع من جهازك.
            </p>
          </div>
        </div>
      </section>

      <Modal
        open={confirmOpen}
        title="متأكد إنك عايز تمسح كل الإحصائيات؟"
        description="كل الجولات والنتايج وآخر الألعاب اللي فتحتها هتتشال. الخطوة دي مش بترجع تاني."
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              إلغاء
            </Button>
            <Button variant="danger" onClick={handleResetStats} icon={Trash2}>
              امسح الكل
            </Button>
          </>
        }
      />
    </div>
  );
}
