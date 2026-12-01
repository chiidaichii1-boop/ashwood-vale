// Ashwood Vale — sound without files: every effect is a small WebAudio synth
// (a thock, a pluck, a growl), so the game ships no audio assets and never
// reaches the network. Silent until the first click, and M mutes it all.

let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac || ac.state === 'suspended') return;
  try {
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; a failure never stops the game.
  }
}

function noiseBurst(dur, gain, lowFreq) {
  if (muted) return;
  const ac = ensure();
  if (!ac || ac.state === 'suspended') return;
  try {
    const t = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  } catch {
    // See tone(): decoration only.
  }
}

export const sfx = {
  unlock() { const ac = ensure(); if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  chop() { noiseBurst(0.09, 0.25, 900); tone(140, 0.08, 'triangle', 0.18, 70); },
  pickup() { tone(660, 0.12, 'sine', 0.16, 990); },
  craft() { tone(523, 0.14, 'sine', 0.16); setTimeout(() => tone(784, 0.2, 'sine', 0.16), 110); },
  eat() { tone(420, 0.1, 'sine', 0.14, 300); setTimeout(() => tone(520, 0.1, 'sine', 0.12, 380), 90); },
  hurt() { tone(180, 0.22, 'sawtooth', 0.2, 60); noiseBurst(0.12, 0.18, 500); },
  growl() { tone(70, 0.7, 'sawtooth', 0.12, 45); tone(93, 0.6, 'square', 0.05, 55); },
  wolfDown() { tone(320, 0.25, 'triangle', 0.16, 90); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sine', 0.16), i * 140)); },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.16), i * 180)); },
  daybreak() { tone(392, 0.25, 'sine', 0.12, 523); setTimeout(() => tone(523, 0.3, 'sine', 0.12), 160); },
};
