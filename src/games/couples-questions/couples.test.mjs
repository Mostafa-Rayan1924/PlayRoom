import assert from 'node:assert/strict';
import { QUESTION_BANK, CATEGORIES } from './questions.js';
import { validateBank, buildDeck, poolFor, MODES, shuffle, compatibility, isGuessable } from './logic.js';

const errs = validateBank();
assert.deepEqual(errs, [], errs.join('\n'));
assert.ok(QUESTION_BANK.length >= 500, `count ${QUESTION_BANK.length}`);
assert.equal(Object.keys(CATEGORIES).length, 10);
assert.deepEqual(Object.values(CATEGORIES).map((c) => c.label), [
  'الحب والرومانسية', 'الذكريات', 'الضحك والهزار', 'اختبر معرفتك بيا', 'الصراحة والمشاعر',
  'الجرأة', 'المستقبل والأحلام', 'مواقف واختيارات', 'اختار بين اتنين', 'حقائق واختبارات',
]);
for (const c of Object.keys(CATEGORIES)) assert.ok(QUESTION_BANK.filter((q) => q.category === c).length >= 40, c);
assert.equal(new Set(QUESTION_BANK.map((q) => q.id)).size, QUESTION_BANK.length);
assert.equal(new Set(QUESTION_BANK.map((q) => q.text)).size, QUESTION_BANK.length);
for (const d of ['easy', 'medium', 'hard']) assert.ok(QUESTION_BANK.some((q) => q.difficulty === d), d);
assert.ok(QUESTION_BANK.some((q) => q.instructions) && QUESTION_BANK.some((q) => q.followUp));
// الأوضاع السبعة
assert.equal(Object.keys(MODES).length, 7);
for (const m of Object.keys(MODES)) {
  const deck = buildDeck(m, 'love');
  assert.ok(deck.length >= (MODES[m].length === Infinity ? 40 : MODES[m].length) - 0, `${m} deck ${deck.length}`);
  assert.equal(new Set(deck.map((q) => q.id)).size, deck.length, `${m} repeats`);
}
assert.equal(buildDeck('quick20').length, 20);
assert.equal(buildDeck('random').length, QUESTION_BANK.length);
assert.ok(buildDeck('category', 'fun').every((q) => q.category === 'fun'));
assert.ok(buildDeck('bold').every((q) => q.category === 'bold'));
assert.ok(buildDeck('test').every(isGuessable));
assert.ok(poolFor('deep').length >= 60);
// عشوائية بدون تكرار
const a = buildDeck('random').map((q) => q.id); const b = buildDeck('random').map((q) => q.id);
assert.notDeepEqual(a, b);
const ids = QUESTION_BANK.map((q) => q.id);
assert.deepEqual([...shuffle(ids)].sort(), [...ids].sort());
assert.equal(compatibility(3, 4), 75); assert.equal(compatibility(0, 0), 0);
console.log('OK', QUESTION_BANK.length, Object.fromEntries(Object.keys(CATEGORIES).map((c) => [c, QUESTION_BANK.filter((q) => q.category === c).length])));
