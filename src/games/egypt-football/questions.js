import { ROWS_A } from './rows-a.js';
import { ROWS_B } from './rows-b.js';
import { shuffle } from '../shared/useBest.js';

export const CATEGORIES = { nat: 'المنتخب', clubs: 'الأندية', stars: 'النجوم', afcon: 'أفريقيا' };
const LV = { e: 'easy', m: 'medium', h: 'hard' };

function expand(rows, prefix) {
  return rows.map(([cat, lv, q, right, w1, w2, w3, why], i) => {
    const opts = shuffle([right, w1, w2, w3]);
    return { id: `${prefix}${i + 1}`, cat, level: LV[lv], q, options: opts, a: opts.indexOf(right), why: why || '' };
  });
}

export const QUESTIONS = [...expand(ROWS_A, 'a'), ...expand(ROWS_B, 'b')];
