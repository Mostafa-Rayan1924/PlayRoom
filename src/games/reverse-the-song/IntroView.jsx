import { Play, RotateCw, Library, Upload, Trophy, Info, Headphones } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { MODES } from './session.js';
import { TIMER_OPTIONS } from './scoring.js';
import { ENABLE_APPLE_PREVIEWS } from './config.js';

const DIFFS = [
  { id: 'all', label: 'الكل' },
  { id: 'easy', label: 'سهل' },
  { id: 'medium', label: 'متوسط' },
  { id: 'hard', label: 'صعب' },
];

function Seg({ options, value, onChange, label }) {
  return (
    <div className="rts-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={`rts-seg__btn ${value === o.id ? 'is-on' : ''}`}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function IntroView({ prefs, onPrefs, lib, playableCount, saved, onStart, onResume, onNav, best }) {
  const total = lib.songs.length;
  const withAudio = lib.songs.filter(lib.hasAudio).length;
  const modeBest = best[prefs.mode];
  return (
    <div className="rts-intro">
      <section className="rts-card rts-hero">
        <div className="rts-hero__text">
          <h3>اسمع بالمقلوب… وخمّن</h3>
          <p>هتسمع مقطع من أغنية مصرية مشغّل بالعكس. اكتب اسم الأغنية أو المطرب قبل ما الوقت يخلص. السرعة بتجيب نقط، والستريك بيضاعفها، والتلميح بياخد من نقطك.</p>
        </div>
        <div className="rts-stats">
          <div><b>{total}</b><span>أغنية في المكتبة</span></div>
          <div><b>{withAudio}</b><span>ليها صوت</span></div>
          <div><b>{total - withAudio}</b><span>محتاجة صوت</span></div>
        </div>
      </section>

      {saved ? (
        <section className="rts-card rts-resume">
          <div>
            <h4>عندك جلسة محفوظة</h4>
            <p>{MODES[saved.mode].label}: أغنية {saved.index + 1}{saved.mode === 'challenge' ? ` من ${saved.order.length}` : ''} · {saved.score} نقطة · ستريك {saved.streak}</p>
          </div>
          <Button icon={RotateCw} onClick={onResume}>كمّل من مكانك</Button>
        </section>
      ) : null}

      <section className="rts-card">
        <h4 className="rts-label">الوضع</h4>
        <div className="rts-modes">
          {Object.values(MODES).map((m) => (
            <button
              key={m.id}
              type="button"
              className={`rts-mode ${prefs.mode === m.id ? 'is-on' : ''}`}
              onClick={() => onPrefs({ ...prefs, mode: m.id })}
              aria-pressed={prefs.mode === m.id}
            >
              <b>{m.label}</b>
              <span>{m.hint}</span>
            </button>
          ))}
        </div>

        <div className="rts-opts">
          {prefs.mode !== 'practice' ? (
            <div>
              <h4 className="rts-label">وقت كل أغنية</h4>
              <Seg
                label="وقت كل أغنية"
                value={prefs.timer}
                onChange={(v) => onPrefs({ ...prefs, timer: v })}
                options={TIMER_OPTIONS.map((t) => ({ id: t, label: `${t} ثانية` }))}
              />
            </div>
          ) : null}
          <div>
            <h4 className="rts-label">صعوبة الأغاني</h4>
            <Seg label="الصعوبة" value={prefs.difficulty} onChange={(v) => onPrefs({ ...prefs, difficulty: v })} options={DIFFS} />
          </div>
        </div>

        {modeBest && prefs.mode !== 'practice' ? (
          <p className="rts-best"><Trophy size={15} /> أحسن نتيجة عندك: {modeBest.score} نقطة · أطول ستريك {modeBest.streak}</p>
        ) : null}

        <div className="rts-startrow">
          <Button size="lg" icon={Play} onClick={onStart} disabled={playableCount === 0}>
            {saved ? 'ابدأ جلسة جديدة' : 'ابدأ اللعب'} ({playableCount} أغنية جاهزة)
          </Button>
          <Button variant="secondary" icon={Library} onClick={() => onNav('library')}>مكتبة الأغاني</Button>
          <Button variant="secondary" icon={Upload} onClick={() => onNav('import')}>استيراد ورفع</Button>
        </div>
        {playableCount === 0 ? (
          <p className="rts-warn"><Info size={15} /> مفيش أغاني ليها صوت بالصعوبة دي. ارفع ملفات من «استيراد ورفع» أو غيّر الصعوبة.</p>
        ) : null}
      </section>

      <p className="rts-fine">
        <Headphones size={14} /> الصوت مابيشتغلش لحد ما تدوس ابدأ. {ENABLE_APPLE_PREVIEWS ? 'الأغاني اللي ملهاش ملف مرفوع بتشتغل من مقاطع المعاينة الرسمية (٣٠ ثانية) من Apple وقت اللعب بس، ومابتتخزنش.' : ''} الأغاني اللي من غير صوت بتتخطى تلقائي.
      </p>
    </div>
  );
}
