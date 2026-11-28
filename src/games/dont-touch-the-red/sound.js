let ctx;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, start, dur, type = 'sine', vol = 0.09) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.02);
}

export const sfx = {
  click: () => tone(520, 0, 0.06, 'triangle'),
  /** صح — الطبقة بتطلع مع الكومبو */
  correct: (combo = 1) => {
    const f = 440 + Math.min(combo, 20) * 22;
    tone(f, 0, 0.1, 'triangle', 0.1);
    tone(f * 1.5, 0.05, 0.12, 'triangle', 0.07);
  },
  /** أول دستة في قاعدة "مرتين" */
  half: () => tone(392, 0, 0.09, 'triangle', 0.08),
  combo: () => { tone(659, 0, 0.1); tone(880, 0.08, 0.14); tone(1109, 0.16, 0.18); },
  wrong: () => { tone(196, 0, 0.2, 'sawtooth', 0.09); tone(131, 0.14, 0.38, 'sawtooth', 0.09); },
  rule: () => { tone(523, 0, 0.08, 'square', 0.05); tone(659, 0.07, 0.1, 'square', 0.05); },
  tick: () => tone(440, 0, 0.09, 'square', 0.07),
  go: () => { tone(523, 0, 0.1); tone(784, 0.09, 0.2); },
  over: () => { tone(392, 0, 0.18); tone(330, 0.16, 0.18); tone(262, 0.32, 0.34); },
  record: () => { tone(523, 0, 0.12); tone(659, 0.1, 0.12); tone(784, 0.2, 0.12); tone(1047, 0.3, 0.26); },
};
