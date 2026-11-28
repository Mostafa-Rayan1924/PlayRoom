// تشغيل: node src/games/flags-quiz/flags.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COUNTRIES, REGIONS } from './countries.js';
import {
  validateCountries, validateQuestion, buildDeck, makeQuestion, poolFor, isCorrect, scoreFor, streakBonus, MODES, DIFFS, CONTENTS, clashes,
} from './logic.js';

const dir = path.dirname(fileURLToPath(import.meta.url));

// ١) البيانات
const errs = validateCountries();
assert.deepEqual(errs, [], errs.join('\n'));
assert.equal(COUNTRIES.length, 195, `count ${COUNTRIES.length}`);
for (const must of ['eg', 'sa', 'ps', 'va', 'ss', 'tl', 'cd', 'cg', 'sz', 'mk', 'kp', 'kr']) assert.ok(COUNTRIES.some((c) => c.code === must), must);
for (const c of COUNTRIES) {
  assert.ok(fs.existsSync(path.join(dir, 'flags', `${c.code}.svg`)), `flag file ${c.code}`);
  const svg = fs.readFileSync(path.join(dir, 'flags', `${c.code}.svg`), 'utf8');
  assert.ok(svg.includes('<svg') && svg.includes('viewBox'), `svg ${c.code}`);
}
assert.equal(fs.readdirSync(path.join(dir, 'flags')).filter((f) => f.endsWith('.svg')).length, 195, 'extra flag files');
const tiers = [1, 2, 3].map((t) => COUNTRIES.filter((c) => c.tier === t).length);
for (const n of tiers) assert.ok(n >= 40, `tier sizes ${tiers}`);
for (const r of Object.keys(REGIONS)) assert.ok(COUNTRIES.some((c) => c.region === r), r);
// المعروفة لازم تكون سهلة
for (const c of ['eg', 'us', 'fr', 'br', 'sa', 'jp']) assert.equal(COUNTRIES.find((x) => x.code === c).diff, 'easy');
console.log('data ok:', COUNTRIES.length, 'countries; tiers', tiers.join('/'));

// ٢) كل دولة × كل نوع × ٢٠ محاولة: ٤ اختيارات، إجابة واحدة، مفيش لبس
let checked = 0;
for (const c of COUNTRIES) for (const type of ['flag', 'capital']) for (let i = 0; i < 20; i += 1) {
  const q = makeQuestion(type, c);
  const e = validateQuestion(q);
  assert.deepEqual(e, [], `${q.id}: ${e.join(';')}`);
  assert.equal(q.answer, c.code);
  checked += 1;
}
console.log('questions validated:', checked);

// ٣) أزواج الأعلام المتطابقة تقريباً عمرها ما بتظهر مع بعض
const pairs = [['id', 'mc'], ['td', 'ro'], ['ie', 'ci'], ['nl', 'lu'], ['sk', 'si'], ['ml', 'gn']];
for (const [a, b] of pairs) {
  const A = COUNTRIES.find((c) => c.code === a);
  for (let i = 0; i < 300; i += 1) assert.ok(!makeQuestion('flag', A).choices.some((x) => x.code === b), `${a}/${b} together`);
}
// القدس (إسرائيل / فلسطين)
for (const code of ['il', 'ps']) for (let i = 0; i < 200; i += 1) {
  const q = makeQuestion('capital', COUNTRIES.find((c) => c.code === code));
  assert.equal(q.choices.filter((c) => clashes(c.text, 'القدس')).length, 1);
}

// ٤) الأوضاع والطوابير: مفيش تكرار
for (const mode of Object.keys(MODES)) for (const diff of DIFFS) for (const content of CONTENTS) for (const region of ['all', 'A', 'O']) {
  const deck = buildDeck(diff, region, content, mode);
  assert.equal(new Set(deck.map((q) => q.code)).size, deck.length, `dup country in deck ${mode}/${diff}/${content}/${region}`);
  assert.equal(new Set(deck.map((q) => q.id)).size, deck.length);
  const pool = poolFor(diff, region).length;
  assert.equal(deck.length, Number.isFinite(MODES[mode].length) ? Math.min(MODES[mode].length, pool) : pool);
  for (const q of deck) {
    assert.deepEqual(validateQuestion(q), []);
    assert.ok(diff === 'mixed' || q.diff === diff);
    assert.ok(region === 'all' || q.region === region);
    if (content === 'flags') assert.equal(q.type, 'flag');
    if (content === 'capitals') assert.equal(q.type, 'capital');
  }
}
// الجولة الطويلة بتغطي كل الـ ١٩٥ دولة
const full = buildDeck('mixed', 'all', 'flags', 'endless');
assert.equal(full.length, 195);
assert.equal(new Set(full.map((q) => q.code)).size, 195);
assert.equal(buildDeck('mixed', 'all', 'mixed', 'endless').length, 195);

// ٥) النقاط
const easyQ = full.find((q) => q.diff === 'easy'); const hardQ = full.find((q) => q.diff === 'hard');
assert.equal(scoreFor(easyQ, easyQ.answer, 1), 10);
assert.equal(scoreFor(hardQ, hardQ.answer, 1), 30);
assert.equal(scoreFor(hardQ, hardQ.answer, 5), 40);
assert.equal(scoreFor(easyQ, 'zz', 1), 0); assert.equal(scoreFor(easyQ, null, 0), 0);
assert.ok(isCorrect(easyQ, easyQ.answer) && !isCorrect(easyQ, undefined));
assert.equal(streakBonus(2), 0); assert.equal(streakBonus(3), 5);
console.log('ALL TESTS PASSED');
