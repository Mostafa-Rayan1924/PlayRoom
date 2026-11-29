# الأغنية بالمقلوب

- الكتالوج: 500 أغنية متأكد منها من iTunes Search API (country=eg) في src/games/reverse-the-song/catalogSeed.js.
- الصوت: (1) ملفاتك المرفوعة (IndexedDB)، (2) مقاطع معاينة Apple الرسمية 30 ثانية وقت اللعب مباشرة من audio-ssl.itunes.apple.com (CORS مفتوح، من غير بروكسي، شغّال على Vercel/static)، بتتقفل من config.js (ENABLE_APPLE_PREVIEWS=false)، (3) SoundCloud لو حطيت VITE_SOUNDCLOUD_CLIENT_ID
  في .env.local وحطيت soundcloudUrl للأغنية (غير متجرب).
- مفيش صوت بيتنزل أو بيتضمن في المشروع. شغّل بـ npm run dev أو npm run preview (البروكسي شغال فيهم).
- اختبار منطق: الملفات في src/games/reverse-the-song (normalize, scoring, session, importer, reverse) دوال نقية.

- موبايل: الصوت بيتشغّل في audio element دائم بيتفتح بأول ضغطة. تشغيل على نفس الواي فاي: npm run dev ثم افتح http://<IP الجهاز>:5173 على الموبايل. نشر: npm run build وارفع dist (Vercel بيعملها لوحده من git).
