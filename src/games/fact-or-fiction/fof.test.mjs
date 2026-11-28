import assert from 'node:assert/strict';
import { FOF_BANK, CATEGORIES } from './questions.js';
import { validateBank, buildDeck, poolFor, isCorrect, scoreFor, streakBonus, MODES, shuffle, accuracy, orderPool } from './logic.js';

const errs = validateBank();
assert.deepEqual(errs, [], errs.join('\n'));
assert.ok(FOF_BANK.length >= 500, `count ${FOF_BANK.length}`);
assert.equal(Object.keys(CATEGORIES).length, 15);
const T = FOF_BANK.filter((q) => q.answer).length; const F = FOF_BANK.length - T;
assert.ok(Math.abs(T - F) <= 5, `balance ${T}/${F}`);
const by = Object.fromEntries(['easy', 'medium', 'hard'].map((d) => [d, FOF_BANK.filter((q) => q.difficulty === d).length]));
for (const v of Object.values(by)) assert.ok(Math.abs(v - FOF_BANK.length / 3) < 25, JSON.stringify(by));
for (const c of Object.keys(CATEGORIES)) assert.ok(FOF_BANK.filter((q) => q.category === c).length >= 30, c);
// scoring
const e = FOF_BANK.find((q) => q.difficulty === 'easy'); const m = FOF_BANK.find((q) => q.difficulty === 'medium'); const h = FOF_BANK.find((q) => q.difficulty === 'hard');
assert.equal(scoreFor(e, e.answer, 1), 10); assert.equal(scoreFor(m, m.answer, 1), 20); assert.equal(scoreFor(h, h.answer, 1), 30);
assert.equal(scoreFor(e, !e.answer, 1), 0); assert.equal(scoreFor(e, null, 0), 0);
assert.equal(streakBonus(2), 0); assert.equal(streakBonus(3), 5); assert.equal(streakBonus(5), 10);
assert.ok(isCorrect(e, e.answer) && !isCorrect(e, !e.answer) && !isCorrect(e, undefined));
// decks
for (const mode of Object.keys(MODES)) for (const diff of ['mixed', 'easy', 'medium', 'hard']) {
  const cat = mode === 'category' ? 'egypt' : 'all';
  const deck = buildDeck(diff, cat, mode);
  assert.equal(new Set(deck.map((q) => q.id)).size, deck.length, 'dup in deck');
  if (Number.isFinite(MODES[mode].length)) assert.equal(deck.length, Math.min(MODES[mode].length, poolFor(diff, cat).length));
  else assert.equal(deck.length, poolFor(diff, cat).length);
  for (const q of deck) { assert.ok(diff === 'mixed' || q.difficulty === diff); assert.ok(cat === 'all' || q.category === cat); }
}
for (const c of Object.keys(CATEGORIES)) assert.ok(buildDeck('mixed', c, 'category').length === 20);
assert.deepEqual(buildDeck('mixed', 'nope', 'quick20'), []);
assert.equal(buildDeck('mixed', 'all', 'quick50').length, 50);
// shuffle is a permutation and not constant
const ids = FOF_BANK.map((q) => q.id); const s1 = shuffle(ids); assert.deepEqual([...s1].sort(), [...ids].sort()); assert.notDeepEqual(s1, shuffle(ids));
assert.equal(orderPool(FOF_BANK).length, FOF_BANK.length);
assert.equal(accuracy(3, 4), 75); assert.equal(accuracy(0, 0), 0);
console.log('OK', FOF_BANK.length, `T${T}/F${F}`, by);
