/**
 * إعدادات مصادر الصوت القانونية.
 * - SOUNDCLOUD_CLIENT_ID: لو عندك client id من SoundCloud حطه هنا (أو في ملف .env.local
 *   بالاسم VITE_SOUNDCLOUD_CLIENT_ID). من غيره، الأغاني اللي ليها رابط SoundCloud بتتعلّم "محتاجة صوت".
 * - اللعبة بتحمّل الصوت بـ fetch عشان تعكسه، فلازم المصدر يسمح بـ CORS. لو المصدر رفض،
 *   الأغنية بتتعلّم "محتاجة صوت" وتقدر ترفع ملفها أنت.
 */
export const SOUNDCLOUD_CLIENT_ID = import.meta.env?.VITE_SOUNDCLOUD_CLIENT_ID || '';
export const SOUNDCLOUD_RESOLVE_ENDPOINT = 'https://api-v2.soundcloud.com/resolve';

/**
 * مقاطع المعاينة الرسمية (٣٠ ثانية) اللي Apple بتنشرها للعامة عن طريق iTunes Search API.
 * المتصفح بيجيبها وقت اللعب بس (مفيش تنزيل ولا تخزين ولا تضمين في المشروع).
 * سيرفر Apple بيرجّع CORS مفتوح، فبنجيبها مباشرة (شغّال في أي نسخة static زي Vercel). بروكسي vite احتياطي لوضع التطوير بس. لو عايز تقفلها خالص خلّيها false وهتفضل الأغاني "محتاجة صوت" لحد ما ترفع ملفاتك.
 */
export const ENABLE_APPLE_PREVIEWS = true;
export const PREVIEW_PROXY_PREFIX = '/itunes-audio';

/** المصدر المباشر لمعاينات Apple (بيرجّع CORS مفتوح). البروكسي فوق احتياطي في وضع التطوير. */
export const PREVIEW_DIRECT_BASE = 'https://audio-ssl.itunes.apple.com';
