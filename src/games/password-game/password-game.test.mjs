// تشغيل: node src/games/password-game/password-game.test.mjs
import assert from 'node:assert/strict';
import {
  RULES, RULE_COUNT, DAILY_WORDS, MONTHS, BANNED_CHAR, evaluate, solve, norm, unlockedCount, firstFailing, isWin, scoreOf, todayInfo,
} from './logic.js';

assert.ok(RULE_COUNT >= 20 && RULE_COUNT <= 25, `rule count ${RULE_COUNT}`);
assert.equal(new Set(RULES.map((r) => r.id)).size, RULE_COUNT, 'duplicate ids');

// ١) بيانات: مفيش كلمة فيها حرف ممنوع أو رقم أو مسافة، ومفيش تكرار
for (const w of DAILY_WORDS) {
  assert.ok(!norm(w).includes(BANNED_CHAR), `word has banned char: ${w}`);
  assert.ok(!/[0-9A-Za-z\s]/.test(w), `word has bad chars: ${w}`);
}
assert.equal(new Set(DAILY_WORDS).size, DAILY_WORDS.length);
for (const m of MONTHS) assert.ok(!m.includes(BANNED_CHAR), m);

// ٢) لكل كلمة × شهر × يوم (١-٣١): فيه حل بيحقق كل القواعد مع بعض
let solved = 0;
let maxLen = 0;
for (const word of DAILY_WORDS) {
  for (let month = 0; month < 12; month++) {
    for (let day = 1; day <= 31; day++) {
      const ctx = { word, month, day };
      const pwd = solve(ctx);
      assert.ok(pwd, `no solution for ${JSON.stringify(ctx)}`);
      const res = evaluate(pwd, ctx);
      if (!res.every(Boolean)) assert.fail(`solution fails ${RULES[res.indexOf(false)].id} for ${JSON.stringify(ctx)}: ${pwd}`);
      // وبالتالي كل بداية (أول k قاعدة) ليها حل
      for (let k = 1; k <= RULE_COUNT; k++) assert.ok(res.slice(0, k).every(Boolean));
      solved++;
      maxLen = Math.max(maxLen, [...pwd].length);
    }
  }
}

// ٣) فتح القواعد واحدة واحدة
const ctx = todayInfo(new Date(2026, 10, 28));
const pwd = solve(ctx);
let un = 1;
const typed = [];
let reachedOrder = [];
for (let i = 1; i <= [...pwd].length; i++) {
  const cur = [...pwd].slice(0, i).join('');
  un = unlockedCount(evaluate(cur, ctx), un);
  reachedOrder.push(un);
}
assert.ok(reachedOrder.every((v, i) => i === 0 || v >= reachedOrder[i - 1]), 'unlock must be monotonic');
assert.equal(unlockedCount(new Array(RULE_COUNT).fill(true), 1), RULE_COUNT);
assert.equal(unlockedCount([false, true, true], 1), 1);
assert.equal(firstFailing([true, false, true], 3), 1);
assert.ok(isWin(evaluate(pwd, ctx)));
assert.ok(!isWin(evaluate('abc', ctx)));
assert.equal(unlockedCount(evaluate('', ctx), 1), 1);

// ٤) قواعد منفردة (حالات حدية)
const byId = Object.fromEntries(RULES.map((r) => [r.id, r]));
const c = { word: 'كشري', month: 10, day: 28 };
assert.ok(byId.riddle.check('xإبرةx', c) && byId.riddle.check('ابره', c) && !byId.riddle.check('ابر', c));
assert.ok(byId.capital.check('القاهرة', c) && byId.capital.check('القاهره', c));
assert.ok(byId.div7.check('x140', c) && !byId.div7.check('x141', c) && !byId.div7.check('007', c));
assert.ok(byId.selflen.check('abcdefg7', c) === false && byId.selflen.check('abcdefg8', c) === true);
assert.ok(byId.upmax.check('ABCDEF', c) && !byId.upmax.check('ABCDEFG', c));
assert.ok(byId.even.check('كك', c) && !byId.even.check('ك', c));
assert.ok(byId.end.check('a!', c) && !byId.end.check('!a', c));
assert.ok(byId.start.check('a1', c) && !byId.start.check('1a', c));
assert.ok(byId.sum.check('a9999', c) === false && byId.sum.check('9998', c) === true);
assert.ok(scoreOf(23, true, 100) > scoreOf(23, false, 100));
console.log(`OK: ${RULE_COUNT} rules, ${solved} contexts solved, max solution length ${maxLen}`);
