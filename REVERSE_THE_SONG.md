# الأغنية بالمقلوب

- الكتالوج: 500 أغنية متأكد منها من iTunes Search API (country=eg) في src/games/reverse-the-song/catalogSeed.js.
- الصوت: (1) ملفاتك المرفوعة (IndexedDB)، (2) مقاطع معاينة Apple الرسمية 30 ثانية وقت اللعب عن طريق بروكسي vite
  (/itunes-audio)، بتتقفل من config.js (ENABLE_APPLE_PREVIEWS=false)، (3) SoundCloud لو حطيت VITE_SOUNDCLOUD_CLIENT_ID
  في .env.local وحطيت soundcloudUrl للأغنية (غير متجرب).
- مفيش صوت بيتنزل أو بيتضمن في المشروع. شغّل بـ npm run dev أو npm run preview (البروكسي شغال فيهم).
- اختبار منطق: الملفات في src/games/reverse-the-song (normalize, scoring, session, importer, reverse) دوال نقية.
