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
function tone(freq, start, dur, type = 'sine', vol = 0.08) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.02);
}
export const sfx = {
  click: () => tone(520, 0, 0.06, 'triangle'),
  tick: () => tone(900, 0, 0.04, 'square', 0.03),
  roll: () => tone(300 + Math.random() * 300, 0, 0.04, 'triangle', 0.03),
  correct: () => { tone(523, 0, 0.12); tone(659, 0.1, 0.12); tone(784, 0.2, 0.2); },
  wrong: () => { tone(220, 0, 0.2, 'sawtooth', 0.07); tone(150, 0.18, 0.35, 'sawtooth', 0.07); },
  special: () => { [440, 554, 659, 880].forEach((f, i) => tone(f, i * 0.07, 0.12, 'triangle')); },
  shield: () => { tone(660, 0, 0.15, 'sine'); tone(990, 0.12, 0.25, 'sine'); },
};
