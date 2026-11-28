// أعلام محلية (SVG من مكتبة flag-icons، رخصة MIT — الرخصة في flags/LICENSE-flag-icons.txt).
// مفيش أي طلب خارجي وقت اللعب.
const files = import.meta.glob('./flags/*.svg', { eager: true, query: '?url', import: 'default' });

export const FLAG_URL = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.match(/\/([a-z]{2})\.svg$/)[1], url]),
);

export const flagUrl = (code) => FLAG_URL[code] ?? '';
