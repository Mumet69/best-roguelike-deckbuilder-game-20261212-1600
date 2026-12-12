// audio.js — synthesized bell-and-tide sound effects with WebAudio.
// No audio files: every sound is a few oscillators shaped by an envelope,
// so the game stays silent-file-free and works offline.

let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = !!value;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext) audioContext = new Ctor();
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(freq, seconds, type, gain, slideTo) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + seconds);
  amp.gain.setValueAtTime(gain || 0.12, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

function noiseBurst(seconds, gain, filterFreq) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq || 900;
  const amp = ctx.createGain();
  amp.gain.value = gain || 0.15;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start();
}

// A struck bell: fundamental plus two inharmonic partials, long decay.
export function playBell(note) {
  const base = note || 392;
  tone(base, 1.4, "sine", 0.16);
  tone(base * 2.76, 0.7, "sine", 0.05);
  tone(base * 5.4, 0.3, "sine", 0.025);
}

export function playCardSound(cardType) {
  if (cardType === "attack") {
    noiseBurst(0.16, 0.12, 1800);
    tone(660, 0.18, "triangle", 0.08, 330);
  } else if (cardType === "power") {
    playBell(523);
    tone(784, 0.9, "sine", 0.07);
  } else {
    tone(440, 0.25, "sine", 0.09, 587);
    noiseBurst(0.2, 0.05, 700);
  }
}

export function playHitSound(big) {
  noiseBurst(big ? 0.35 : 0.18, big ? 0.28 : 0.16, big ? 500 : 1100);
  tone(big ? 90 : 140, big ? 0.4 : 0.2, "sine", 0.2, 45);
}

export function playBlockSound() {
  tone(880, 0.22, "triangle", 0.1, 660);
  tone(1320, 0.16, "sine", 0.05);
}

export function playHealSound() {
  tone(523, 0.5, "sine", 0.08);
  setTimeout(() => tone(659, 0.6, "sine", 0.08), 110);
  setTimeout(() => tone(784, 0.8, "sine", 0.07), 220);
}

export function playGoldSound() {
  tone(1568, 0.18, "square", 0.035);
  setTimeout(() => tone(2093, 0.3, "square", 0.03), 70);
}

export function playTurnSound() {
  tone(330, 0.3, "sine", 0.08, 262);
}

export function playVictorySound() {
  playBell(392);
  setTimeout(() => playBell(523), 220);
  setTimeout(() => playBell(659), 440);
}

export function playDefeatSound() {
  playBell(196);
  setTimeout(() => playBell(147), 500);
}
