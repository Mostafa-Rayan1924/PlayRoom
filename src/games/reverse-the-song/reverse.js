/** عكس مصفوفات العينات (لكل قناة)، ومنها بيتبني AudioBuffer. نقية وقابلة للاختبار. */
export function reverseChannelData(data) {
  const out = new Float32Array(data.length);
  for (let i = 0, n = data.length; i < n; i += 1) out[i] = data[n - 1 - i];
  return out;
}

export const CLIP_SECONDS = 15;

/** بيختار بداية المقطع جوه الأغنية (بيتجنب أول ثواني الإنترو لو الأغنية طويلة). */
export function pickClipRange(duration, clipSeconds = CLIP_SECONDS, rand = Math.random) {
  if (!(duration > 0)) return { start: 0, end: 0 };
  if (duration <= clipSeconds) return { start: 0, end: duration };
  const minStart = duration > clipSeconds + 20 ? 10 : 0;
  const maxStart = duration - clipSeconds;
  const start = minStart + rand() * Math.max(0, maxStart - minStart);
  return { start, end: start + clipSeconds };
}

/** بيقص ويعكس AudioBuffer بدالة createBuffer من الـ context. */
export function buildReversedBuffer(ctx, buffer, range) {
  const rate = buffer.sampleRate;
  const from = Math.max(0, Math.floor(range.start * rate));
  const to = Math.min(buffer.length, Math.floor(range.end * rate));
  const length = Math.max(1, to - from);
  const out = ctx.createBuffer(buffer.numberOfChannels, length, rate);
  for (let c = 0; c < buffer.numberOfChannels; c += 1) {
    const slice = buffer.getChannelData(c).subarray(from, to);
    out.copyToChannel(reverseChannelData(slice), c, 0);
  }
  return out;
}
