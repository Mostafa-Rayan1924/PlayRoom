import { LOVE } from './bank-love.js';
import { MEMORIES } from './bank-memories.js';
import { FUN } from './bank-fun.js';
import { KNOW } from './bank-know.js';
import { HONEST } from './bank-honest.js';
import { BOLD } from './bank-bold.js';
import { FUTURE } from './bank-future.js';
import { SCEN } from './bank-scen.js';
import { EITHER } from './bank-either.js';
import { FACTS } from './bank-facts.js';

/** التصنيفات العشرة بالظبط. */
export const CATEGORIES = {
  love: { emoji: '💕', label: 'الحب والرومانسية' },
  memories: { emoji: '📸', label: 'الذكريات' },
  fun: { emoji: '😂', label: 'الضحك والهزار' },
  know: { emoji: '🧩', label: 'اختبر معرفتك بيا' },
  honest: { emoji: '🫶', label: 'الصراحة والمشاعر' },
  bold: { emoji: '🔥', label: 'الجرأة' },
  future: { emoji: '🌅', label: 'المستقبل والأحلام' },
  scenarios: { emoji: '🎭', label: 'مواقف واختيارات' },
  either: { emoji: '⚖️', label: 'اختار بين اتنين' },
  facts: { emoji: '🔬', label: 'حقائق واختبارات' },
};

const DIFF = { e: 'easy', m: 'medium', h: 'hard' };
const TYPE = { o: 'open', c: 'choice', d: 'dare', z: 'quiz' };
const pad = (n) => String(n).padStart(3, '0');

function expand(category, rows) {
  return rows.map((r, i) => {
    const id = `cq-${category}-${pad(i + 1)}`;
    if (category === 'either') {
      return { id, text: r[0], category, type: 'either', difficulty: 'easy', options: r[1] };
    }
    if (category === 'facts') {
      const [text, , d, options, explanation, tag, answer] = r;
      return { id, text, category, type: 'quiz', difficulty: DIFF[d], options, explanation, tag, answer };
    }
    const [text, t, d, options, followUp, instructions] = r;
    const q = { id, text, category, type: TYPE[t], difficulty: DIFF[d] };
    if (options && options.length) q.options = options;
    if (followUp) q.followUp = followUp;
    if (instructions) q.instructions = instructions;
    return q;
  });
}

const SOURCES = {
  love: LOVE, memories: MEMORIES, fun: FUN, know: KNOW, honest: HONEST, bold: BOLD,
  future: FUTURE, scenarios: SCEN, either: EITHER, facts: FACTS,
};

export const QUESTION_BANK = Object.entries(SOURCES).flatMap(([c, rows]) => expand(c, rows));
