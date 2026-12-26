// Umumiy AudioContext va kichik ovoz effektlari
let ctx = null;

export function audioContext() {
  const Ctx = window.AudioContext ?? window.webkitAudioContext;
  if (!ctx && Ctx) ctx = new Ctx();
  return ctx;
}

/** Brauzer ovozga faqat foydalanuvchi bosganidan keyin ruxsat beradi */
export function unlockAudio() {
  const c = audioContext();
  if (c?.state === 'suspended') c.resume().catch(() => {});
}

function tone(freq, at, length, { type = 'sine', gain = 0.06, to } = {}) {
  const c = audioContext();
  if (!c || c.state !== 'running') return;
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const vol = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + length);
  vol.gain.setValueAtTime(0.0001, t);
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(vol).connect(c.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

// Dutor torini eslatuvchi pentatonik ohanglar
export const sfx = {
  tap: () => tone(520, 0, 0.07, { type: 'triangle', gain: 0.03 }),
  correct: () => [587, 740, 880, 1175].forEach((f, i) => tone(f, i * 0.075, 0.35, { type: 'triangle' })),
  wrong: () => tone(220, 0, 0.35, { type: 'sawtooth', gain: 0.03, to: 130 }),
  record: () => tone(440, 0, 0.12, { to: 880 }),
  level: () => [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, i * 0.11, 0.7, { type: 'triangle', gain: 0.07 })),
};
