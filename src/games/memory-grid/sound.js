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

/** نغمة مختلفة لكل مربع — السلم بيطلع مع رقم المربع */
export const tileFreq = (idx) => 261.63 * 2 ** ((idx % 12) / 12);

export const sfx = {
  tile: (idx) => tone(tileFreq(idx), 0, 0.28, 'triangle', 0.1),
  press: (idx) => tone(tileFreq(idx), 0, 0.18, 'triangle', 0.08),
  click: () => tone(520, 0, 0.06, 'triangle'),
  levelup: () => { tone(523, 0, 0.12); tone(659, 0.09, 0.12); tone(784, 0.18, 0.16); tone(1047, 0.27, 0.22); },
  wrong: () => { tone(196, 0, 0.22, 'sawtooth', 0.08); tone(131, 0.16, 0.4, 'sawtooth', 0.08); },
  start: () => { tone(392, 0, 0.1); tone(523, 0.1, 0.14); },
};
