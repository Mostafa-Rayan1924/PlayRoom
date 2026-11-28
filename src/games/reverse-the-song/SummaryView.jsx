import { useMemo } from 'react';
import { PartyPopper, Trophy, Target, Flame, RotateCcw, Home, ListMusic } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import { accuracy, MODES } from './session.js';

const KIND_LABEL = { correct: 'صح', wrong: 'غلط', timeout: 'الوقت خلص', revealed: 'مكشوفة', skipped: 'اتخطت' };

export default function SummaryView({ session, songsById, best, onAgain, onHome }) {
  const complete = session.mode === 'challenge' && session.index >= session.order.length;
  const acc = accuracy(session);
  const bestForMode = best[session.mode];
  const confetti = useMemo(
    () => Array.from({ length: 28 }, (_, i) => ({ i, left: (i * 37) % 100, delay: (i % 7) * 0.15, hue: 250 + ((i * 23) % 90) })),
    [],
  );
  return (
    <div className="rts-summary">
      {complete ? (
        <div className="rts-confetti" aria-hidden="true">
          {confetti.map((c) => (
            <i key={c.i} style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, background: `hsl(${c.hue} 80% 65%)` }} />
          ))}
        </div>
      ) : null}
      <section className="rts-card rts-summary__hero">
        <PartyPopper size={38} aria-hidden="true" />
        <h3>{complete ? `خلصت التحدي كله! 🏆 (${session.order.length} أغنية)` : 'خلصت الجلسة'}</h3>
        <p>{MODES[session.mode].label}</p>
        <div className="rts-bigscore">{session.mode === 'practice' ? '—' : session.score}</div>
        <span className="rts-fine">{session.mode === 'practice' ? 'التدريب مابيحسبش نقط' : 'النتيجة النهائية'}</span>
        <div className="rts-stats rts-stats--4">
          <div><Target size={16} /><b>{acc}%</b><span>الدقة</span></div>
          <div><Flame size={16} /><b>{session.bestStreak}</b><span>أطول ستريك</span></div>
          <div><Trophy size={16} /><b>{session.correct}</b><span>إجابات صح</span></div>
          <div><ListMusic size={16} /><b>{session.round}</b><span>أغاني اتلعبت</span></div>
        </div>
        <div className="rts-breakline">
          <span>غلط: {session.wrong}</span><span>وقت خلص: {session.timeouts}</span><span>مكشوفة: {session.revealed}</span>
          <span>اتخطت: {session.skipped}</span><span>تلميحات: {session.hintsUsed}</span>
          {bestForMode && session.mode !== 'practice' ? <span>أحسن نتيجة: {bestForMode.score}</span> : null}
        </div>
        <div className="rts-startrow">
          <Button icon={RotateCcw} onClick={onAgain}>جلسة جديدة</Button>
          <Button variant="secondary" icon={Home} onClick={onHome}>رجوع للقايمة</Button>
        </div>
      </section>

      <section className="rts-card">
        <h4 className="rts-label">ملخص الجلسة</h4>
        <div className="rts-table-wrap">
          <table className="rts-table">
            <thead><tr><th>#</th><th>الأغنية</th><th>المطرب</th><th>النتيجة</th><th>نقط</th></tr></thead>
            <tbody>
              {session.results.map((r, i) => {
                const s = songsById.get(r.id);
                return (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{s?.title ?? '(اتمسحت)'}</td>
                    <td>{s?.artist ?? ''}</td>
                    <td><span className={`rts-pill rts-pill--${r.kind}`}>{KIND_LABEL[r.kind]}</span></td>
                    <td>{r.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
