// Tiny WebAudio synth: no files, every sound is an oscillator envelope.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is a garnish, never a blocker */ }
}

export const sfx = {
  deal: () => tone(520, 0.08, "triangle", 0.06, 760),
  play: () => { tone(392, 0.12, "triangle", 0.1); tone(587, 0.16, "triangle", 0.1, null, 0.07); },
  hit: () => tone(160, 0.22, "sawtooth", 0.14, 60),
  shield: () => tone(300, 0.2, "sine", 0.1, 520),
  heal: () => { tone(523, 0.18, "sine", 0.09); tone(784, 0.24, "sine", 0.09, null, 0.1); },
  combo: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.1, null, i * 0.07)),
  denied: () => tone(140, 0.15, "square", 0.06, 110),
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.12, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, "sine", 0.11, null, i * 0.16)),
};
