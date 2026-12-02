// audio.js — tiny synthesized WebAudio sounds. No audio files, no network.
let ctx = null;

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gainValue, slideTo) {
  const ac = audioContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t = ac.currentTime;
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(gainValue || 0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseSplash(dur) {
  const ac = audioContext();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const gain = ac.createGain();
  gain.gain.value = 0.12;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export function playSound(state, kind) {
  if (state.muted) return;
  try {
    if (kind === 'plant') { tone(420, 0.12, 'triangle', 0.09, 640); }
    else if (kind === 'till') { tone(180, 0.1, 'square', 0.05, 120); }
    else if (kind === 'water') { noiseSplash(0.35); tone(520, 0.2, 'sine', 0.04, 300); }
    else if (kind === 'harvest') { tone(660, 0.12, 'triangle', 0.09); setTimeout(() => tone(880, 0.16, 'triangle', 0.09), 70); }
    else if (kind === 'harvest-perfect') { tone(784, 0.12, 'triangle', 0.09); setTimeout(() => tone(1046, 0.14, 'triangle', 0.09), 70); setTimeout(() => tone(1318, 0.2, 'triangle', 0.09), 150); }
    else if (kind === 'compost') { tone(240, 0.14, 'triangle', 0.07, 180); }
    else if (kind === 'sell') { tone(784, 0.1, 'sine', 0.08); setTimeout(() => tone(1046, 0.18, 'sine', 0.08), 80); }
    else if (kind === 'buy') { tone(587, 0.1, 'sine', 0.07); }
    else if (kind === 'deny') { tone(160, 0.14, 'sawtooth', 0.045, 110); }
    else if (kind === 'day') { tone(523, 0.2, 'triangle', 0.07); setTimeout(() => tone(659, 0.24, 'triangle', 0.07), 120); }
    else if (kind === 'click') { tone(700, 0.05, 'sine', 0.04); }
  } catch (err) {
    // Sound is decoration; a blocked AudioContext must never break play.
  }
}
