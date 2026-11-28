// محرك لعبة كلمة السر: كل القواعد بتتشيك محلي، من غير أي API.

const AR_MARKS = /[\u064B-\u065F\u0670\u0640]/g;
/** توحيد الحروف العربي: همزات الألف، التاء المربوطة، الألف المقصورة، وشيل التشكيل. */
export function norm(s) {
  return s.replace(AR_MARKS, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
}

export const MONTHS = ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو', 'يوليو', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'];
export const MONTH_LABELS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

// كلمات اليوم: بتتغير كل يوم (٣٠ كلمة بتلف). من غير حرف "ز" وأرقام.
export const DAILY_WORDS = [
  'كشري', 'فلافل', 'نيل', 'هرم', 'شاي', 'طعمية', 'ترماي', 'بلح', 'فول', 'قهوة',
  'كنافة', 'مولد', 'سحور', 'فانوس', 'ملوخية', 'حواوشي', 'جمل', 'نخلة', 'شمس', 'سفينة',
  'عيش', 'بسبوسة', 'قلعة', 'مترو', 'كورنيش', 'سد', 'فسيخ', 'جرجير', 'تمر', 'صحرا',
];
export const BANNED_CHAR = 'ز';
export const SPECIALS = '!@#$%^&*';
export const EMOJI = '🐪';
export const ROMAN = 'XXXV';
export const RIDDLE_ANSWER = 'ابره';
export const CAPITAL = 'القاهره';
export const GOLD = 'Au';
export const FIB = ['144', '233', '377', '610', '987'];
export const UPPER_MAX = 6;
export const MIN_LEN_1 = 8;
export const MIN_LEN_2 = 30;
export const DIGIT_SUM = 35;

export function dayOfYear(d) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d - start) / 86400000);
}
export function todayInfo(d = new Date()) {
  return { day: d.getDate(), month: d.getMonth(), word: DAILY_WORDS[dayOfYear(d) % DAILY_WORDS.length] };
}

const digitsOf = (p) => (p.match(/[0-9]/g) || []);
const digitSum = (p) => digitsOf(p).reduce((a, b) => a + Number(b), 0);
const arabicCount = (p) => (p.match(/[\u0621-\u064A]/g) || []).length;
const upperCount = (p) => (p.match(/[A-Z]/g) || []).length;

function has3DigitMultipleOf7(p) {
  for (let i = 0; i + 3 <= p.length; i++) {
    const t = p.slice(i, i + 3);
    if (/^[1-9][0-9]{2}$/.test(t) && Number(t) % 7 === 0) return true;
  }
  return false;
}

/**
 * القواعد بالترتيب. كل قاعدة: id, text(ctx), hint(ctx)?, check(password, ctx) -> bool
 * ctx = { day, month, word }
 */
export const RULES = [
  { id: 'len8', text: () => `الباسورد لازم يكون ${MIN_LEN_1} حروف على الأقل.`, check: (p) => [...p].length >= MIN_LEN_1 },
  { id: 'digit', text: () => 'لازم يكون فيه رقم إنجليزي (0-9) واحد على الأقل.', check: (p) => /[0-9]/.test(p) },
  { id: 'upper', text: () => 'لازم حرف إنجليزي كبير (A-Z).', check: (p) => /[A-Z]/.test(p) },
  { id: 'special', text: () => `لازم رمز خاص من دول: ${SPECIALS}`, check: (p) => [...SPECIALS].some((c) => p.includes(c)) },
  { id: 'sum', text: () => `مجموع كل الأرقام اللي في الباسورد لازم يساوي ${DIGIT_SUM} بالظبط.`, check: (p) => digitSum(p) === DIGIT_SUM },
  { id: 'month', text: () => 'لازم يكون فيه اسم شهر ميلادي بالعربي (زي: مارس).', check: (p) => MONTHS.some((m) => norm(p).includes(m)) },
  { id: 'roman', text: () => `اكتب ٣٥ بالأرقام الرومانية: ${ROMAN}`, check: (p) => p.includes(ROMAN) },
  { id: 'riddle', text: () => 'فزورة: إيه اللي له عين ومبيشوفش؟ اكتب الإجابة.', check: (p) => norm(p).includes(RIDDLE_ANSWER) },
  { id: 'word', text: (c) => `كلمة النهارده هي «${c.word}». لازم تكون جوه الباسورد.`, check: (p, c) => norm(p).includes(norm(c.word)) },
  { id: 'nozay', text: () => `ممنوع حرف «${BANNED_CHAR}». الحرف ده اتحظر النهارده.`, check: (p) => !norm(p).includes(BANNED_CHAR) },
  { id: 'emoji', text: () => `لازم إيموجي الجمل ${EMOJI}، أصل مصر من غيره مش مصر.`, check: (p) => p.includes(EMOJI) },
  { id: 'day', text: (c) => `اكتب رقم يوم النهارده في الشهر: ${c.day}`, check: (p, c) => p.includes(String(c.day)) },
  { id: 'capital', text: () => 'عاصمة مصر إيه؟ لازم تتكتب بالعربي.', check: (p) => norm(p).includes(CAPITAL) },
  { id: 'gold', text: () => `الرمز الكيميائي للدهب هو ${GOLD}. اكتبه بنفس الحروف الكبيرة والصغيرة.`, check: (p) => p.includes(GOLD) },
  { id: 'div7', text: () => 'لازم ٣ أرقام ورا بعض يكوّنوا رقم (من ١٠٠ لـ ٩٩٩) بيقبل القسمة على ٧.', check: (p) => has3DigitMultipleOf7(p) },
  { id: 'fib', text: () => 'لازم رقم من متتالية فيبوناتشي أكبر من ١٠٠: 144 أو 233 أو 377 أو 610 أو 987.', check: (p) => FIB.some((f) => p.includes(f)) },
  { id: 'nospace', text: () => 'ممنوع المسافات. الباسورد مش جملة.', check: (p) => !/\s/.test(p) },
  { id: 'upmax', text: () => `الحروف الإنجليزي الكبيرة متزيدش عن ${UPPER_MAX} حروف. بلاش دوشة.`, check: (p) => upperCount(p) <= UPPER_MAX },
  { id: 'len30', text: () => `الباسورد لازم يوصل ${MIN_LEN_2} حرف على الأقل. اللي مش طويل مش آمن.`, check: (p) => [...p].length >= MIN_LEN_2 },
  { id: 'even', text: () => 'عدد الحروف العربي في الباسورد لازم يكون زوجي.', check: (p) => arabicCount(p) % 2 === 0 },
  { id: 'selflen', text: () => 'لازم تكتب طول الباسورد نفسه بالأرقام جواه. (لو طوله ٤٠ يبقى فيه 40)', check: (p) => p.includes(String([...p].length)) },
  { id: 'start', text: () => 'لازم يبدأ بحرف إنجليزي (A-Z أو a-z).', check: (p) => /^[A-Za-z]/.test(p) },
  { id: 'end', text: () => 'ولازم ينتهي بعلامة التعجب ! عشان تفرح إنك خلصت.', check: (p) => p.endsWith('!') },
];

export const RULE_COUNT = RULES.length;
export const ruleText = (i, ctx) => RULES[i].text(ctx);

/** بيرجع حالة كل القواعد: [{ ok }] */
export function evaluate(password, ctx) {
  return RULES.map((r) => r.check(password, ctx));
}

/**
 * عدد القواعد المفتوحة: قاعدة جديدة بتظهر لما كل القواعد المفتوحة تتحقق.
 * `reached` = أعلى قاعدة اتفتحت في الجولة (بيدخل فيها المستخدم).
 */
export function unlockedCount(results, prevUnlocked = 1) {
  let n = Math.max(1, prevUnlocked);
  while (n < results.length && results.slice(0, n).every(Boolean)) n += 1;
  return n;
}

export function firstFailing(results, unlocked) {
  for (let i = 0; i < unlocked; i++) if (!results[i]) return i;
  return -1;
}

export function isWin(results) {
  return results.every(Boolean);
}

export function scoreOf(reached, won, seconds) {
  return reached * 100 + (won ? Math.max(0, 1200 - seconds) : 0);
}

/**
 * حل جاهز: بيبني باسورد بيحقق كل القواعد مع بعض لأي يوم/شهر/كلمة.
 * بيجرب أطوال كتير ومتغيرات لحد ما التحقق الفعلي (RULES) ينجح.
 * بنستخدمه في الاختبار وكـ«استسلام» اختياري ما بنعرضوش للاعب.
 */
export function solve(ctx) {
  const month = MONTHS[ctx.month];
  const div7s = ['140', '154', '210', '105'];
  for (const fib of FIB) {
    for (const d7 of div7s) {
      for (let L = MIN_LEN_2; L <= 120; L++) {
        for (const extra of ['', 'ا']) {
          const lenStr = String(L);
          const fixed = [ROMAN, month, RIDDLE_ANSWER, ctx.word, EMOJI, '@', CAPITAL, GOLD, `a${ctx.day}`, `a${fib}`, `a${d7}`, `a${lenStr}`, extra].join('');
          const rest = DIGIT_SUM - digitSum(fixed);
          if (rest < 0) continue;
          const filler = rest > 0 ? `a${'9'.repeat(Math.floor(rest / 9))}${rest % 9 ? String(rest % 9) : ''}` : '';
          const pad = L - ([...fixed].length + [...filler].length + 1);
          if (pad < 0) continue;
          const pwd = `${fixed}${filler}${'ك'.repeat(pad)}!`;
          if (evaluate(pwd, ctx).every(Boolean)) return pwd;
        }
      }
    }
  }
  return null;
}
