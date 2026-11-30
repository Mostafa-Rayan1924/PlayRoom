import { PLAYERS_A } from './players-a.js';
import { PLAYERS_B } from './players-b.js';
import { makeOptions } from '../shared/useBest.js';

const LV = { e: 'easy', m: 'medium', h: 'hard' };
const ALL = [...PLAYERS_A, ...PLAYERS_B];
const NAMES = ALL.map((p) => p[0]);

export const QUESTIONS = ALL.map(([name, lv, clubs], i) => {
  const options = makeOptions(name, NAMES);
  return {
    id: `fc${i + 1}`,
    cat: 'career',
    level: LV[lv],
    q: 'مين اللاعب ده؟',
    clubs,
    options,
    a: options.indexOf(name),
    why: `${name}: ${clubs.join(' ← ')}`,
  };
});
