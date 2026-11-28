// بنك "مين أنا؟": كل شخصية ليها ٥ أدلة بتتكشف من الأغمض للأوضح، وإجابات بديلة بالعربي والإنجليزي.
import { BANK_A } from './bank-a.js';
import { BANK_B } from './bank-b.js';
import { BANK_ARAB } from './bank-arab.js';

export const CATEGORIES = {
  egyptian: { label: 'مشاهير مصريين', emoji: '🇪🇬' },
  arab: { label: 'مشاهير عرب', emoji: '🌍' },
  scientist: { label: 'علماء ومفكرين', emoji: '🔬' },
  football: { label: 'لاعبين كورة', emoji: '⚽' },
  international: { label: 'مشاهير عالميين', emoji: '🌟' },
  movie: { label: 'شخصيات أفلام', emoji: '🎬' },
  cartoon: { label: 'شخصيات كرتون', emoji: '🧸' },
  historical: { label: 'شخصيات تاريخية', emoji: '🏛️' },
  general: { label: 'شخصيات عامة', emoji: '🎭' },
};

export const WHO_BANK = [...BANK_A, ...BANK_B, ...BANK_ARAB].map(([category, difficulty, name, nameEn, aliases, clues], i) => ({
  id: `who-${String(i + 1).padStart(3, '0')}`,
  name, nameEn, category, difficulty, clues, aliases,
}));
