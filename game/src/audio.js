// Tiny WebAudio synth: soft harbour ambience is skipped on purpose (mute by
// default); only short UI blips, created lazily after a user gesture.
let ctx = null;
export let muted = true;
export function setMuted(m) { muted = m; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  const t0 = c.currentTime + when;
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
export const sfx = {
  found(streak) { tone(660 + streak * 60, 0.16, 'sine', 0.09); tone(990 + streak * 60, 0.22, 'sine', 0.07, 0.07); },
  wrong() { tone(160, 0.2, 'triangle', 0.08); },
  hint() { tone(880, 0.12, 'sine', 0.05); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'sine', 0.08, i * 0.12)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, i * 0.15)); },
};
