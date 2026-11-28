/**
 * تطبيع النصوص العربي/الإنجليزي ومطابقة الإجابات.
 * دوال نقية من غير اعتماد على المتصفح، عشان تتختبر لوحدها.
 */

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EXT_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹';

export function normalizeText(input) {
  if (input === null || input === undefined) return '';
  let text = String(input).toLowerCase();
  text = text.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)));
  text = text.replace(/[۰-۹]/g, (d) => String(EXT_ARABIC_INDIC.indexOf(d)));
  text = text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') // التشكيل
    .replace(/\u0640/g, '') // التطويل
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/گ/g, 'ك')
    .replace(/پ/g, 'ب')
    .replace(/چ/g, 'ج')
    .replace(/ڤ/g, 'ف');
  text = text.replace(/&/g, ' و ');
  text = text.replace(/[^\p{L}\p{N}\s]/gu, ' ');
  return text.replace(/\s+/g, ' ').trim();
}

function stripParens(raw) {
  return String(raw ?? '')
    .replace(/[([{].*?[)\]}]/g, ' ')
    .trim();
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const curr = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

function allowedDistance(len) {
  if (len <= 4) return 0;
  if (len <= 8) return 1;
  return 2;
}

/** هل الإجابة (متطبّعة) بتطابق الهدف (متطبّع)؟ */
function matchesTarget(answer, target) {
  if (!answer || !target) return false;
  if (answer === target) return true;

  const maxLen = Math.max(answer.length, target.length);
  if (levenshtein(answer, target) <= allowedDistance(maxLen)) return true;

  const aTokens = answer.split(' ');
  const tTokens = target.split(' ');

  // الإجابة فيها الاسم كله كلمات كاملة (مثلاً "اسم الأغنية + المطرب")
  if (target.length >= 3 && ` ${answer} `.includes(` ${target} `)) return true;

  // اللاعب كتب جزء من الاسم: لازم يغطي أغلب الاسم وكلماته كلها موجودة
  if (tTokens.length > 1 && aTokens.length >= 2) {
    const allIn = aTokens.every((tok) => tTokens.includes(tok));
    if (allIn && answer.length / target.length >= 0.6) return true;
  }
  return false;
}

export function targetsFor(song) {
  const out = new Set();
  const push = (value) => {
    const n = normalizeText(value);
    if (n) out.add(n);
  };
  push(song.title);
  push(stripParens(song.title));
  push(song.artist);
  push(stripParens(song.artist));
  String(song.aliases ?? '')
    .split(/[|؛;]/)
    .forEach(push);
  return [...out];
}

/**
 * بيرجع { correct, matched: 'title'|'artist'|'alias'|null }.
 * بيقبل اسم الأغنية أو المطرب.
 */
export function checkAnswer(rawAnswer, song) {
  const answer = normalizeText(rawAnswer);
  if (!answer) return { correct: false, matched: null };

  const title = [normalizeText(song.title), normalizeText(stripParens(song.title))];
  const artist = [normalizeText(song.artist), normalizeText(stripParens(song.artist))];
  // أغاني فيها كذا مطرب: كل مطرب لوحده يتقبل
  String(song.artist ?? '')
    .split(/\s*(?:&|,|و |feat\.?|ft\.?)\s*/i)
    .map(normalizeText)
    .filter((x) => x.length > 2)
    .forEach((x) => artist.push(x));

  if (title.some((t) => matchesTarget(answer, t))) return { correct: true, matched: 'title' };
  if (artist.some((t) => matchesTarget(answer, t))) return { correct: true, matched: 'artist' };

  const aliases = String(song.aliases ?? '')
    .split(/[|؛;]/)
    .map(normalizeText)
    .filter(Boolean);
  if (aliases.some((t) => matchesTarget(answer, t))) return { correct: true, matched: 'alias' };

  return { correct: false, matched: null };
}
