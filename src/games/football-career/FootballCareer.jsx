import { Footprints } from 'lucide-react';
import QuizEngine from '../shared/QuizEngine.jsx';
import { QUESTIONS } from './questions.js';

function Path({ q }) {
  return (
    <div className="pg-clubs" aria-label="مسيرة اللاعب">
      {q.clubs.map((c, i) => (
        <span key={`${c}-${i}`} style={{ display: 'contents' }}>
          {i > 0 && <span className="pg-arrow">←</span>}
          <span className="pg-club">{c}</span>
        </span>
      ))}
    </div>
  );
}

export default function FootballCareer() {
  return (
    <QuizEngine
      gameId="football-career"
      title="مسار اللاعب"
      icon={Footprints}
      glow="rgba(34,211,238,.2)"
      intro="بنعرضلك الأندية اللي لعب فيها لاعب بالترتيب، وانت تعرف مين هو. من نجوم الزمن ده لأساطير زمان."
      questions={QUESTIONS}
      renderBody={(q) => <Path q={q} />}
    />
  );
}
