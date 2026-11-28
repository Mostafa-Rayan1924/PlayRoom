import assert from 'node:assert/strict';
import { QUESTIONS } from './questions.js';
import { CATEGORIES, isCorrect, normalize, filterPool, buildDeck, scoreAnswer } from './logic.js';

assert.ok(QUESTIONS.length >= 100, `count ${QUESTIONS.length}`);
const ids = new Set(); const titles = new Set(); const emojis = new Set();
const cats = Object.keys(CATEGORIES).filter((c) => c !== 'all');
assert.deepEqual(cats.sort(), ['classic', 'modern', 'series']);
for (const q of QUESTIONS) {
  assert.ok(!ids.has(q.id), `dup id ${q.id}`); ids.add(q.id);
  const t = normalize(q.title);
  assert.ok(!titles.has(t), `dup title ${q.title}`); titles.add(t);
  assert.ok(!emojis.has(q.emojis), `dup emojis ${q.title}`); emojis.add(q.emojis);
  assert.ok(cats.includes(q.category), `cat ${q.id}`);
  assert.ok(['easy', 'medium', 'hard'].includes(q.difficulty), `diff ${q.id}`);
  assert.ok(q.emojis.length >= 2 && /^[\u0600-\u06FF0-9\s٠-٩A-Za-z'\-]+$/u.test(q.title.replace(/[:!?.,&]/g, '')), `title ${q.id}`);
  for (const a of q.answers) assert.ok(isCorrect(a, q), `${q.id} alias ${a}`);
  assert.ok(isCorrect('  ' + q.title + '  ', q));
  assert.ok(!isCorrect('', q));
}
// الإجابة مش بتتقبل لسؤال تاني
for (const q of QUESTIONS) for (const o of QUESTIONS) if (o.id !== q.id) assert.ok(!isCorrect(q.title, o), `${o.id} accepts ${q.title}`);
for (const c of cats) assert.ok(QUESTIONS.filter((q) => q.category === c).length >= 20, `small ${c}`);
assert.ok(filterPool('classic', 'all').length > 0);
assert.equal(buildDeck({ category: 'series', difficulty: 'all', order: 'bank', length: 5 }).length, 5);
assert.ok(scoreAnswer({ difficulty: 'easy', wrongAttempts: 0, hintUsed: false, streak: 1 }) > 0);
const by = Object.fromEntries(cats.map((c) => [c, QUESTIONS.filter((q) => q.category === c).length]));
console.log('OK', QUESTIONS.length, by);
