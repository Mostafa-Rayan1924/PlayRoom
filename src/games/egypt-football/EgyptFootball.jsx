import { Trophy } from 'lucide-react';
import QuizEngine from '../shared/QuizEngine.jsx';
import { QUESTIONS, CATEGORIES } from './questions.js';

export default function EgyptFootball() {
  return (
    <QuizEngine
      gameId="egypt-football"
      title="كورة مصرية"
      icon={Trophy}
      glow="rgba(239,68,68,.22)"
      intro="أسئلة عن المنتخب والأهلي والزمالك ونجوم الكورة المصرية: كأس العالم، كأس الأمم، الدوري، واللاعيبة اللي كتبوا التاريخ."
      questions={QUESTIONS}
      categories={CATEGORIES}
    />
  );
}
