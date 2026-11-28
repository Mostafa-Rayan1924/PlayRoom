import assert from 'node:assert/strict';
import { WHO_BANK } from './questions.js';
import { validateBank, isCorrect, normalize, roundScore } from './logic.js';

const errs = validateBank();
assert.deepEqual(errs, [], errs.join('\n'));
assert.ok(WHO_BANK.length >= 100, `count ${WHO_BANK.length}`);
const cats = new Set(WHO_BANK.map((q) => q.category));
assert.equal(cats.size, 7);
for (const q of WHO_BANK) {
  assert.ok(isCorrect(q, q.name), q.id + ' ar');
  assert.ok(isCorrect(q, '  ' + q.nameEn.toUpperCase() + '  '), q.id + ' en');
  for (const a of q.aliases) assert.ok(isCorrect(q, a), `${q.id} alias ${a}`);
  // الإجابة مش بتتقبل لشخصية تانية
  for (const o of WHO_BANK) if (o.id !== q.id && o.category === q.category) assert.ok(!isCorrect(o, q.name), `${o.id} accepts ${q.name}`);
}
const salah = WHO_BANK.find((q) => q.nameEn === 'Mohamed Salah');
assert.ok(isCorrect(salah, 'mo   SALAH'));
assert.ok(isCorrect(salah, 'محمد   صلاح'));
assert.ok(!isCorrect(salah, 'محمد'));
assert.ok(!isCorrect(salah, ''));
assert.ok(isCorrect(WHO_BANK.find((q) => q.nameEn === 'Albert Einstein'), 'Albert Einstien'));
assert.ok(isCorrect(WHO_BANK.find((q) => q.nameEn === 'Cleopatra'), 'كليوباترة'.replace('ة', 'ا')));
assert.equal(normalize('الأهلي'), normalize('اهلي'));
assert.ok(roundScore({ cluesShown: 1 }) > roundScore({ cluesShown: 2 }));
assert.ok(roundScore({ cluesShown: 5 }) >= 10);
const byDiff = Object.fromEntries(['easy', 'medium', 'hard'].map((d) => [d, WHO_BANK.filter((q) => q.difficulty === d).length]));
console.log('OK', WHO_BANK.length, byDiff);
