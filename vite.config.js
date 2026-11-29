import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// PLAYROOM بيشتغل على جهازك. الاستثناء الوحيد: بروكسي محلي لمقاطع المعاينة الرسمية من Apple
// (اللعبة "الأغنية بالمقلوب") عشان سيرفرهم مابيدّيش CORS. مفيش حاجة بتتخزّن ولا بتتنزّل.
const previewProxy = {
  '/itunes-audio': {
    target: 'https://audio-ssl.itunes.apple.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/itunes-audio/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // يسمح للموبايل على نفس الواي فاي يفتح اللعبة
    port: 5173,
    open: false,
    proxy: previewProxy,
  },
  preview: {
    host: true,
    port: 4173,
    proxy: previewProxy,
  },
});
