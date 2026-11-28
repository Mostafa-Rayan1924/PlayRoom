import { getAudio } from './db.js';
import { buildReversedBuffer, pickClipRange } from './reverse.js';
import {
  ENABLE_APPLE_PREVIEWS,
  PREVIEW_PROXY_PREFIX,
  SOUNDCLOUD_CLIENT_ID,
  SOUNDCLOUD_RESOLVE_ENDPOINT,
} from './config.js';

let ctx = null;
let gainNode = null;
let currentSource = null;

/** لازم تتنده من ضغطة زرار (تفاعل مستخدم) عشان المتصفح يسمح بالصوت. */
export function ensureContext() {
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) throw new Error('المتصفح مش بيدعم Web Audio API');
    ctx = new Ctor();
    gainNode = ctx.createGain();
    gainNode.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setVolume(v, muted) {
  if (!gainNode) return;
  gainNode.gain.value = muted ? 0 : Math.max(0, Math.min(1, v));
}

export function stopPlayback() {
  if (currentSource) {
    try {
      currentSource.onended = null;
      currentSource.stop();
    } catch {
      /* already stopped */
    }
    currentSource.disconnect();
    currentSource = null;
  }
}

export function hasPreview(song) {
  return Boolean(ENABLE_APPLE_PREVIEWS && song.previewPath);
}

async function fetchArrayBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.arrayBuffer();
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
    return { bytes: await fetchArrayBuffer(`${PREVIEW_PROXY_PREFIX}/${song.previewPath}`), origin: 'preview' };
  }
  throw new Error('مفيش مصدر صوت');
}

/** بيفك التشفير، بياخد مقطع، وبيعكسه. بيرجع AudioBuffer جاهز للتشغيل. */
export async function prepareReversedClip(song) {
  const c = ensureContext();
  const { bytes, origin } = await fetchSongBytes(song);
  const decoded = await c.decodeAudioData(bytes.slice(0));
  const range = pickClipRange(decoded.duration);
  return { buffer: buildReversedBuffer(c, decoded, range), origin, duration: range.end - range.start };
}

export function playBuffer(buffer, onEnded) {
  const c = ensureContext();
  stopPlayback();
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.connect(gainNode);
  src.onended = () => {
    if (currentSource === src) currentSource = null;
    onEnded?.();
  };
  src.start();
  currentSource = src;
}

/** تشغيل عادي (مش معكوس) لمعاينة في المكتبة. */
export async function previewUploaded(song) {
  const c = ensureContext();
  const { bytes } = await fetchSongBytes(song);
  const buf = await c.decodeAudioData(bytes.slice(0));
  playBuffer(buf);
}
