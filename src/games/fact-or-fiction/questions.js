import { SCI, BODY, ANIMALS } from './bank-sci.js';
import { SPACE, GEO, HISTORY } from './bank-world.js';
import { RECORDS, FOOD, INVENT } from './bank-life.js';
import { WEIRD, PSYCH, SPORTS } from './bank-mind.js';
import { EGYPT, MYTHS, GENERAL } from './bank-culture.js';

/** التصنيفات الخمستاشر. الأيقونات إيموجي عشان نفضل من غير مكتبات زيادة. */
export const CATEGORIES = {
  sci: { emoji: '🔬', label: 'علوم وتكنولوجيا', en: 'Science & Technology' },
  body: { emoji: '🫀', label: 'جسم الإنسان', en: 'Human Body' },
  animals: { emoji: '🦒', label: 'حيوانات وطبيعة', en: 'Animals & Nature' },
  space: { emoji: '🚀', label: 'فضاء وفلك', en: 'Space & Astronomy' },
  geo: { emoji: '🌍', label: 'جغرافيا ودول', en: 'Geography & Countries' },
  history: { emoji: '🏺', label: 'تاريخ وحضارات', en: 'History & Ancient Civilizations' },
  records: { emoji: '🏆', label: 'أرقام قياسية', en: 'World Records' },
  food: { emoji: '🍽️', label: 'أكل وحياة يومية', en: 'Food & Daily Life' },
  inventions: { emoji: '💡', label: 'اختراعات واكتشافات', en: 'Inventions & Discoveries' },
  weird: { emoji: '🤯', label: 'غريبة بس حقيقية', en: 'Weird but True Facts' },
  psych: { emoji: '🧠', label: 'علم نفس وسلوك', en: 'Psychology & Human Behavior' },
  sports: { emoji: '⚽', label: 'رياضة', en: 'Sports' },
  egypt: { emoji: '🇪🇬', label: 'معلومات مصرية', en: 'Egyptian Facts' },
  myths: { emoji: '🕵️', label: 'خرافات وأوهام', en: 'Myths & Misconceptions' },
  general: { emoji: '🎓', label: 'ثقافة عامة', en: 'General Knowledge' },
};

const DIFF = { e: 'easy', m: 'medium', h: 'hard' };
const SOURCES = {
  sci: SCI, body: BODY, animals: ANIMALS, space: SPACE, geo: GEO, history: HISTORY, records: RECORDS,
  food: FOOD, inventions: INVENT, weird: WEIRD, psych: PSYCH, sports: SPORTS, egypt: EGYPT, myths: MYTHS, general: GENERAL,
};
const url = (ref) => (/^https?:/.test(ref) ? ref : `https://en.wikipedia.org/wiki/${ref}`);

function expand(category, rows) {
  return rows.map((r, i) => {
    const [ans, d, ar, en, exAr, exEn, ref, a, b] = r;
    const hasUrl = typeof a === 'string' && /^https?:/.test(a);
    const extraAr = hasUrl ? undefined : a;
    const extraEn = hasUrl ? undefined : b;
    return {
      id: `fof-${category}-${String(i + 1).padStart(2, '0')}`,
      statement: { ar, en },
      answer: ans === 1,
      category,
      difficulty: DIFF[d],
      explanation: { ar: exAr, en: exEn },
      extra: extraAr || extraEn ? { ar: extraAr || '', en: extraEn || '' } : null,
      source: hasUrl ? a : url(ref),
    };
  });
}

export const FOF_BANK = Object.entries(SOURCES).flatMap(([cat, rows]) => expand(cat, rows));
