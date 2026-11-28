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
  flip: () => tone(440, 0, 0.05, 'sine', 0.05),
  click: () => tone(520, 0, 0.06, 'triangle'),
  correct: () => { tone(523, 0, 0.1, 'triangle'); tone(659, 0.08, 0.1, 'triangle'); tone(784, 0.16, 0.2, 'triangle'); },
  wrong: () => { tone(220, 0, 0.18, 'sawtooth', 0.07); tone(165, 0.13, 0.28, 'sawtooth', 0.07); },
  hint: () => tone(700, 0, 0.12, 'sine', 0.07),
  reveal: () => { tone(392, 0, 0.12); tone(330, 0.1, 0.18); },
  clue: () => { tone(600, 0, 0.07, 'sine', 0.07); tone(800, 0.06, 0.1, 'sine', 0.07); },
  tick: () => tone(880, 0, 0.05, 'square', 0.04),
  over: () => { tone(392, 0, 0.18); tone(330, 0.16, 0.18); tone(262, 0.32, 0.34); },
  record: () => { tone(523, 0, 0.12); tone(659, 0.1, 0.12); tone(784, 0.2, 0.12); tone(1047, 0.3, 0.26); },
};
