/* eslint-env node */
// Renders the opening's start-up sound to a WAV file. Run by hand:
//   node scripts/make-boot-sound.js
// The notes are copied from aura-web/lib/boot.js (soundPlan).
const fs = require('fs');
const path = require('path');

const RATE = 22050;
const MASTER = 0.7;
const note = (frequency, at, length, volume, type = 'sine', slideTo) =>
  ({ frequency, at, length, volume, type, slideTo });

const scale = [220, 261.6, 329.6, 392, 440, 523.3, 659.3];
const notes = [
  note(55, 0, 13, 0.25),
  note(82.4, 2, 11, 0.12, 'triangle'),
  note(120, 0, 2.2, 0.08, 'sawtooth', 900),
  ...[2.2, 2.8, 3.4, 4, 9.4, 9.9, 10.4, 10.9].map((at, i) =>
    note(440 + i * 70, at, 0.25, 0.12, 'square', 220)),
  ...Array.from({ length: 30 }, (_, i) =>
    note(scale[i % 7] * (i > 20 ? 2 : 1), 4 + i * 0.25, 0.35, 0.07, 'triangle')),
  ...Array.from({ length: 14 }, (_, i) => note(90, 4.5 + i * 0.5, 0.22, 0.25, 'sine', 40)),
  ...[220, 277.2, 329.6, 440, 659.3].map(f => note(f, 11.6, 3.2, 0.09, 'triangle')),
];

const waves = {
  sine: p => Math.sin(2 * Math.PI * p),
  square: p => (p < 0.5 ? 1 : -1),
  sawtooth: p => 2 * ((p + 0.5) % 1) - 1,
  triangle: p => 1 - 4 * Math.abs(((p + 0.25) % 1) - 0.5),
};
// Exponential ramp from `a` to `b`, `u` from 0 to 1.
const ramp = (a, b, u) => a * Math.pow(b / a, u);

const seconds = Math.max(...notes.map(n => n.at + n.length)) + 0.05;
const samples = new Float64Array(Math.ceil(seconds * RATE));
for (const { frequency, at, length, volume, type, slideTo } of notes) {
  const attack = Math.min(0.4, length / 4);
  let phase = 0;
  for (let i = 0; i < length * RATE; i++) {
    const t = i / RATE;
    const gain = t < attack
      ? ramp(0.0001, volume, t / attack)
      : ramp(volume, 0.0001, (t - attack) / (length - attack));
    phase = (phase + (slideTo ? ramp(frequency, slideTo, t / length) : frequency) / RATE) % 1;
    samples[Math.floor(at * RATE) + i] += waves[type](phase) * gain * MASTER;
  }
}

const data = Buffer.alloc(samples.length * 2);
samples.forEach((s, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2));
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);
const out = path.join(__dirname, '../android/app/src/main/res/raw/aura_boot.wav');
fs.writeFileSync(out, Buffer.concat([header, data]));
console.log(`${out}: ${seconds.toFixed(2)} s, ${data.length + 44} bytes`);
