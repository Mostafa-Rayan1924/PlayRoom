import { CheckCircle2, XCircle, Timer, Eye, ArrowLeft, Trophy } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';

const KINDS = {
  correct: { icon: CheckCircle2, title: 'برافو! إجابة صح 🎉', tone: 'ok' },
  wrong: { icon: XCircle, title: 'للأسف غلط', tone: 'bad' },
  timeout: { icon: Timer, title: 'الوقت خلص ⏰', tone: 'bad' },
  revealed: { icon: Eye, title: 'كشفنا الإجابة', tone: 'neutral' },
};

export default function ResultCard({ result, session, last, onNext, practice }) {
  const meta = KINDS[result.kind] ?? KINDS.revealed;
  const Icon = meta.icon;
  const { song, points, detail } = result;
  return (
    <div className={`rts-result rts-result--${meta.tone}`}>
      <div className="rts-result__head">
        <Icon size={30} aria-hidden="true" />
        <h3>{meta.title}</h3>
      </div>
      <div className="rts-result__song">
        {song.cover ? <img src={song.cover} alt="" className="rts-cover" referrerPolicy="no-referrer" loading="lazy" /> : null}
        <div>
          <p className="rts-result__name">{song.title}</p>
          <p className="rts-result__artist">{song.artist || 'مطرب مش متسجل'}</p>
          <p className="rts-result__meta">{[song.genre, song.year].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      {result.kind === 'correct' && !practice ? (
        <dl className="rts-breakdown">
          <div><dt>أساسي</dt><dd>+{detail.base}</dd></div>
          <div><dt>سرعة</dt><dd>+{detail.speed}</dd></div>
          {detail.penalty ? <div><dt>تلميحات</dt><dd>-{detail.penalty}</dd></div> : null}
          <div><dt>الستريك</dt><dd>x{detail.multiplier.toFixed(1)}</dd></div>
          <div className="is-total"><dt>الإجمالي</dt><dd>+{points}</dd></div>
        </dl>
      ) : null}
      {result.kind === 'revealed' && !practice ? <p className="rts-result__note">مفيش نقط على الإجابة المكشوفة والستريك رجع صفر.</p> : null}
      {result.kind !== 'correct' && result.kind !== 'revealed' && !practice ? <p className="rts-result__note">الستريك رجع صفر.</p> : null}
      <div className="rts-result__foot">
        {!practice ? (
          <span className="rts-chip"><Trophy size={14} /> {session.score} نقطة · ستريك {session.streak}</span>
        ) : null}
        <Button icon={ArrowLeft} onClick={onNext} autoFocus>
          {last ? 'شوف النتيجة النهائية' : 'الأغنية الجاية'}
        </Button>
      </div>
    </div>
  );
}
