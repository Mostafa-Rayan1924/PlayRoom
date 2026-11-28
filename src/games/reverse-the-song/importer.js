import { normalizeText } from './normalize.js';

export const TARGET_SONG_COUNT = 500;
export const DIFFICULTY_IDS = ['easy', 'medium', 'hard'];
export const CSV_HEADERS = ['title', 'artist', 'genre', 'year', 'difficulty', 'clue', 'aliases', 'cover'];

export const CSV_TEMPLATE =
  '\uFEFF' +
  CSV_HEADERS.join(',') +
  '\n' +
  '"عنوان الأغنية (املاه بنفسك)","اسم المطرب","مهرجان","","medium","تلميح اختياري","اسم تاني للأغنية اختياري","رابط صورة اختياري"\n';

export const JSON_TEMPLATE = JSON.stringify(
  [
    {
      title: 'عنوان الأغنية (املاه بنفسك)',
      artist: 'اسم المطرب',
      genre: 'مهرجان',
      year: null,
      difficulty: 'medium',
      clue: '',
      aliases: '',
      cover: '',
    },
  ],
  null,
  2,
);

/** CSV parser بسيط بيدعم الاقتباس والفاصلة والسطور داخل الحقول. */
export function parseCSV(text) {
  const src = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const delimiter = (src.split('\n')[0].match(/;/g) || []).length > (src.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i += 1;
        } else inQuotes = false;
      } else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field);
      field = '';
      if (row.some((c) => c.trim() !== '')) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

const HEADER_ALIASES = {
  title: ['title', 'song', 'name', 'العنوان', 'الاسم', 'اسم الاغنيه', 'الاغنيه'],
  artist: ['artist', 'singer', 'المطرب', 'الفنان', 'المغني'],
  genre: ['genre', 'النوع', 'النوع الموسيقي'],
  year: ['year', 'release year', 'السنه', 'سنه الاصدار'],
  difficulty: ['difficulty', 'level', 'الصعوبه'],
  clue: ['clue', 'hint', 'تلميح'],
  aliases: ['aliases', 'alias', 'اسماء تانيه'],
  cover: ['cover', 'image', 'cover image', 'الغلاف', 'صوره'],
};

function mapHeader(h) {
  const n = normalizeText(h);
  for (const [key, list] of Object.entries(HEADER_ALIASES)) {
    if (list.map(normalizeText).includes(n)) return key;
  }
  return null;
}

export function normalizeDifficulty(v) {
  const n = normalizeText(v);
  if (['easy', 'سهل', '1'].includes(n)) return 'easy';
  if (['hard', 'صعب', '3'].includes(n)) return 'hard';
  return 'medium';
}

export function cleanSongInput(raw) {
  const yearNum = Number.parseInt(raw.year, 10);
  return {
    title: String(raw.title ?? '').trim(),
    artist: String(raw.artist ?? '').trim(),
    genre: String(raw.genre ?? '').trim(),
    year: Number.isFinite(yearNum) && yearNum >= 1900 && yearNum <= 2100 ? yearNum : null,
    difficulty: normalizeDifficulty(raw.difficulty),
    clue: String(raw.clue ?? '').trim(),
    aliases: String(raw.aliases ?? '').trim(),
    cover: String(raw.cover ?? '').trim(),
  };
}

/** بيحوّل نص CSV أو JSON لقايمة أغاني نضيفة + أخطاء. */
export function parseCatalogText(text, hint = 'auto') {
  const trimmed = String(text ?? '').trim();
  const errors = [];
  let items = [];
  if (!trimmed) return { items, errors: ['الملف فاضي'] };

  const looksJson = hint === 'json' || (hint === 'auto' && /^[[{]/.test(trimmed));
  if (looksJson) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.songs) ? parsed.songs : null;
      if (!list) return { items, errors: ['الـ JSON لازم يكون قايمة أغاني'] };
      items = list.map((o) => cleanSongInput(o ?? {}));
    } catch {
      return { items, errors: ['الـ JSON مش سليم'] };
    }
  } else {
    const rows = parseCSV(trimmed);
    if (rows.length < 2) return { items, errors: ['الـ CSV لازم يبقى فيه صف عناوين وصف أغنية على الأقل'] };
    const keys = rows[0].map(mapHeader);
    if (!keys.includes('title')) return { items, errors: ['مفيش عمود title (العنوان) في الصف الأول'] };
    items = rows.slice(1).map((cells) => {
      const o = {};
      keys.forEach((k, i) => {
        if (k) o[k] = cells[i] ?? '';
      });
      return cleanSongInput(o);
    });
  }

  const valid = [];
  items.forEach((it, i) => {
    if (!it.title) errors.push(`صف ${i + 1}: مفيش عنوان، اتخطى`);
    else valid.push(it);
  });
  return { items: valid, errors };
}

export function songKey(song) {
  return `${normalizeText(song.title)}|${normalizeText(song.artist)}`;
}

/** بيفصل الجديد عن المكرر (مقارنة بالموجود وبنفسه). */
export function dedupe(newItems, existing) {
  const seen = new Set(existing.map(songKey));
  const fresh = [];
  let duplicates = 0;
  for (const it of newItems) {
    const k = songKey(it);
    if (seen.has(k)) duplicates += 1;
    else {
      seen.add(k);
      fresh.push(it);
    }
  }
  return { fresh, duplicates };
}

export function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function songsToCSV(songs) {
  const lines = [CSV_HEADERS.join(',')];
  for (const s of songs) lines.push(CSV_HEADERS.map((h) => csvEscape(s[h] ?? '')).join(','));
  return '\uFEFF' + lines.join('\n');
}

/** بيحاول يطابق اسم ملف صوت مع أغنية في الكتالوج. */
export function matchFileToSong(fileName, songs) {
  const base = fileName.replace(/\.[^.]+$/, '');
  const n = normalizeText(base);
  if (!n) return null;
  const byId = songs.find((s) => normalizeText(s.id) === n);
  if (byId) return byId;
  const both = songs.find((s) => {
    const t = normalizeText(s.title);
    const a = normalizeText(s.artist);
    return t && a && (n === `${a} ${t}` || n === `${t} ${a}`);
  });
  if (both) return both;
  const titleEq = songs.filter((s) => normalizeText(s.title) === n);
  if (titleEq.length === 1) return titleEq[0];
  const contains = songs.filter((s) => {
    const t = normalizeText(s.title);
    return t.length >= 4 && ` ${n} `.includes(` ${t} `);
  });
  if (contains.length === 1) return contains[0];
  return null;
}

/** اسم الملف -> {title, artist} للأغاني الجديدة ("مطرب - عنوان" لو موجود). */
export function guessFromFileName(fileName) {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
  const m = base.split(/\s[-–—]\s/);
  if (m.length >= 2) return { artist: m[0].trim(), title: m.slice(1).join(' - ').trim() };
  return { title: base, artist: '' };
}
