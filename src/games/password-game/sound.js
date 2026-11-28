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
  type: () => tone(660, 0, 0.03, 'sine', 0.03),
  pass: () => { tone(523, 0, 0.1, 'triangle'); tone(784, 0.09, 0.16, 'triangle'); },
  fail: () => { tone(220, 0, 0.16, 'sawtooth', 0.06); tone(165, 0.12, 0.22, 'sawtooth', 0.06); },
  unlock: () => tone(880, 0, 0.09, 'sine', 0.06),
  win: () => { tone(523, 0, 0.12); tone(659, 0.1, 0.12); tone(784, 0.2, 0.12); tone(1047, 0.3, 0.3); },
};
