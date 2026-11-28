import assert from 'node:assert';
import { QUESTIONS } from './questions.js';
import { validateBank, buildDeck, refill, scoreAnswer, poolFor } from './logic.js';
assert.deepEqual(validateBank(), []);
assert.ok(QUESTIONS.length >= 100);
for (const d of ['easy','medium','hard']) assert.ok(poolFor(d).length >= 30, d);
const deck = buildDeck('mixed', 20);
assert.equal(deck.length, 20); assert.equal(new Set(deck.map(q=>q.id)).size, 20);
const r = refill('easy', deck[0]); assert.equal(r.length, 36);
assert.ok(scoreAnswer({difficulty:'hard',secondsLeft:12,timed:true,streak:6}) === 20+10+10);
assert.equal(scoreAnswer({difficulty:'easy',secondsLeft:0,timed:false,streak:1}), 10);
// المواقع متنوعة
const pos = new Set(QUESTIONS.map(q=>q.intruder)); assert.ok(pos.size >= 5);
console.log('ok', QUESTIONS.length);
