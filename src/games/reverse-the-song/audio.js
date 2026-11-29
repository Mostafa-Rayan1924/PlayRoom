import { getAudio } from './db.js';
import { buildReversedBuffer, pickClipRange } from './reverse.js';
import {
  ENABLE_APPLE_PREVIEWS,
  PREVIEW_DIRECT_BASE,
  PREVIEW_PROXY_PREFIX,
  SOUNDCLOUD_CLIENT_ID,
  SOUNDCLOUD_RESOLVE_ENDPOINT,
} from './config.js';

let ctx = null;
let el = null;
let currentUrl = null;
let volume = 1;
let mutedFlag = false;

// أقصر ملف WAV صامت: بنشغّله في أول ضغطة عشان المتصفح (iOS خصوصاً) يفتح الصوت للـ audio element ده نهائياً.
const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

function getEl() {
  if (!el) {
    el = new Audio();
    window.__rtsAudio = el; // للتشخيص
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    el.volume = volume;
    el.muted = mutedFlag;
  }
  return el;
}

function getCtx() {
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) throw new Error('المتصفح مش بيدعم فك الصوت');
    ctx = new Ctor();
  }
  return ctx;
}

/** لازم تتنده من ضغطة زرار (تفاعل مستخدم): بتفتح الـ audio element الدائم للتشغيل. */
export function ensureContext() {
  const a = getEl();
  if (!a.dataset.unlocked) {
    a.dataset.unlocked = '1';
    a.src = SILENT_WAV;
    const p = a.play();
    if (p && p.catch) p.catch(() => { delete a.dataset.unlocked; });
  }
  try {
    const c = getCtx();
    if (c.state === 'suspended') c.resume().catch(() => {});
  } catch {
    /* هنفشل وقت الفك برسالة واضحة */
  }
  return ctx;
}

export function setVolume(v, muted) {
  volume = Math.max(0, Math.min(1, v));
  mutedFlag = Boolean(muted);
  if (el) {
    el.volume = volume;
    el.muted = mutedFlag;
  }
}

export function stopPlayback() {
  if (!el) return;
  el.onended = null;
  try {
    el.pause();
  } catch {
    /* already stopped */
  }
}

function setSource(url) {
  const a = getEl();
  a.src = url;
  if (currentUrl && currentUrl !== url && currentUrl.startsWith('blob:')) URL.revokeObjectURL(currentUrl);
  currentUrl = url;
  return a;
}

/** بيحوّل AudioBuffer لملف WAV (16-bit) عشان يتشغّل في audio element عادي. */
export function audioBufferToWavBlob(buf) {
  const ch = buf.numberOfChannels;
  const len = buf.length;
  const out = new ArrayBuffer(44 + len * ch * 2);
  const v = new DataView(out);
  const w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + len * ch * 2, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, ch, true);
  v.setUint32(24, buf.sampleRate, true);
  v.setUint32(28, buf.sampleRate * ch * 2, true);
  v.setUint16(32, ch * 2, true);
  v.setUint16(34, 16, true);
  w(36, 'data');
  v.setUint32(40, len * ch * 2, true);
  const data = [];
  for (let c = 0; c < ch; c += 1) data.push(buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i += 1) {
    for (let c = 0; c < ch; c += 1) {
      const x = Math.max(-1, Math.min(1, data[c][i]));
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

export function hasPreview(song) {
  return Boolean(ENABLE_APPLE_PREVIEWS && song.previewPath);
}

async function fetchArrayBuffer(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const res = await fetch(url, { signal: ac.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.arrayBuffer();
  } catch (e) {
    if (e?.name === 'AbortError') throw new Error('الشبكة بطيئة (انتهت المهلة)');
    throw e;
  } finally {
    clearTimeout(t);
  }
}

async function soundcloudStreamUrl(pageUrl) {
  if (!SOUNDCLOUD_CLIENT_ID) throw new Error('مفيش SoundCloud client id');
  const r = await fetch(`${SOUNDCLOUD_RESOLVE_ENDPOINT}?url=${encodeURIComponent(pageUrl)}&client_id=${SOUNDCLOUD_CLIENT_ID}`);
  if (!r.ok) throw new Error(`SoundCloud HTTP ${r.status}`);
  const info = await r.json();
  const t = info?.media?.transcodings?.find((x) => x.format?.protocol === 'progressive');
  if (!t) throw new Error('مفيش stream تدريجي');
  const s = await fetch(`${t.url}?client_id=${SOUNDCLOUD_CLIENT_ID}`);
  if (!s.ok) throw new Error(`SoundCloud stream HTTP ${s.status}`);
  return (await s.json()).url;
}

/** بيجيب بيانات الصوت: ملف المستخدم الأول، وبعدين المصادر الرسمية لو متاحة. */
export async function fetchSongBytes(song) {
  const stored = await getAudio(song.id).catch(() => null);
  if (stored?.blob) return { bytes: await stored.blob.arrayBuffer(), origin: 'upload' };
  if (song.soundcloudUrl) {
    const url = await soundcloudStreamUrl(song.soundcloudUrl);
    return { bytes: await fetchArrayBuffer(url), origin: 'soundcloud' };
  }
  if (hasPreview(song)) {
    // Apple بتسمح بـ CORS (Access-Control-Allow-Origin: *) فبنجيب المعاينة مباشرة من غير أي بروكسي،
    // وبروكسي vite بيبقى احتياطي بس.
    try {
      return { bytes: await fetchArrayBuffer(`${PREVIEW_DIRECT_BASE}/${song.previewPath}`), origin: 'preview' };
    } catch (e) {
      if (!import.meta.env?.DEV) throw e; // في النسخة المنشورة مفيش بروكسي
      return { bytes: await fetchArrayBuffer(`${PREVIEW_PROXY_PREFIX}/${song.previewPath}`), origin: 'preview' };
    }
  }
  throw new Error('مفيش مصدر صوت');
}

/** بيفك التشفير، بياخد مقطع، وبيعكسه. بيرجع ملف WAV (blob) جاهز للتشغيل في الـ audio element. */
export async function prepareReversedClip(song) {
  const c = getCtx();
  const { bytes, origin } = await fetchSongBytes(song);
  let decoded;
  try {
    decoded = await c.decodeAudioData(bytes.slice(0));
  } catch {
    throw new Error('الجهاز ماقدرش يفك الصوت');
  }
  const range = pickClipRange(decoded.duration);
  const reversed = buildReversedBuffer(c, decoded, range);
  const url = URL.createObjectURL(audioBufferToWavBlob(reversed));
  return { buffer: { url }, origin, duration: range.end - range.start };
}

/** بيشغّل مقطع جاهز. بيرجع Promise: false لو المتصفح منع التشغيل (المستخدم يضغط ▶). */
export async function playBuffer(clip, onEnded) {
  const a = setSource(clip.url);
  a.currentTime = 0;
  a.muted = mutedFlag;
  a.volume = volume;
  a.onended = () => onEnded?.();
  try {
    await a.play();
    return true;
  } catch {
    onEnded?.();
    return false;
  }
}

/** تشغيل عادي (مش معكوس) لمعاينة في المكتبة. */
export async function previewUploaded(song) {
  ensureContext();
  const { bytes } = await fetchSongBytes(song);
  const url = URL.createObjectURL(new Blob([bytes]));
  return playBuffer({ url });
}

/** حالة العنصر للاختبار والتشخيص. */
export function audioDebug() {
  return el ? { paused: el.paused, currentTime: el.currentTime, duration: el.duration, src: el.src.slice(0, 20) } : null;
}
