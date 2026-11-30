const fs = require('fs');
const path = require('path');

const sampleRate = 44100;
const audioDir = path.join(__dirname, 'public', 'audio');
fs.mkdirSync(audioDir, { recursive: true });

function normalize(samples, targetPeak) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const scale = peak > 0 ? targetPeak / peak : 1;
  return samples.map(value => Math.max(-0.98, Math.min(0.98, value * scale)));
}

function createWavBuffer(samples) {
  const dataSize = samples.length * 2;
  const out = Buffer.alloc(44 + dataSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i] < 0 ? samples[i] * 0x8000 : samples[i] * 0x7fff;
    out.writeInt16LE(Math.round(v), 44 + i * 2);
  }
  return out;
}

function save(name, samples, peak) {
  const normalized = normalize(samples, peak);
  fs.writeFileSync(path.join(audioDir, name), createWavBuffer(normalized));
  console.log('Generated', name, 'peak', peak);
}

// 1) Rubber-stamp impact: a crisp slap over a short, warm desk resonance.
{
  const duration = 0.38;
  const count = Math.floor(sampleRate * duration);
  const data = new Array(count);
  let phase = 0;
  for (let i = 0; i < count; i++) {
    const t = i / sampleRate;
    const frequency = 45 + 72 * Math.exp(-t * 24);
    phase += 2 * Math.PI * frequency / sampleRate;
    const body = Math.sin(phase) * Math.exp(-t * 13);
    const knock = (Math.random() * 2 - 1) * Math.exp(-t * 78) * 0.48;
    const click = Math.sin(2 * Math.PI * 260 * t) * Math.exp(-t * 95) * 0.22;
    data[i] = body * 0.62 + knock + click;
  }
  save('stamp-impact.wav', data, 0.82);
}

// 2) Paper opening: audible layered paper friction with two light unfolding swells.
{
  const duration = 0.52;
  const count = Math.floor(sampleRate * duration);
  const data = new Array(count);
  let previous = 0;
  for (let i = 0; i < count; i++) {
    const t = i / sampleRate;
    const n = Math.random() * 2 - 1;
    const highPass = n - previous * 0.82;
    previous = n;
    const envelope = (0.66 * Math.exp(-Math.pow((t - 0.13) / 0.09, 2)) + 0.58 * Math.exp(-Math.pow((t - 0.34) / 0.12, 2)));
    const flutter = 0.82 + 0.18 * Math.sin(2 * Math.PI * 17 * t);
    const lowPaper = Math.sin(2 * Math.PI * (145 + 55 * t) * t) * Math.exp(-t * 5) * 0.08;
    data[i] = highPass * envelope * flutter * 0.48 + lowPaper;
  }
  save('paper-open.wav', data, 0.52);
}

// 3) Paper closing: short, distinct double-fold/tuck with a lower paper thud.
{
  const duration = 0.36;
  const count = Math.floor(sampleRate * duration);
  const data = new Array(count);
  let previous = 0;
  for (let i = 0; i < count; i++) {
    const t = i / sampleRate;
    const n = Math.random() * 2 - 1;
    const highPass = n - previous * 0.72;
    previous = n;
    const firstFold = 0.82 * Math.exp(-Math.pow((t - 0.055) / 0.035, 2));
    const secondFold = 0.58 * Math.exp(-Math.pow((t - 0.19) / 0.055, 2));
    const tuck = Math.sin(2 * Math.PI * 110 * t) * Math.exp(-t * 14) * 0.16;
    data[i] = highPass * (firstFold + secondFold) * 0.52 + tuck;
  }
  save('paper-close.wav', data, 0.42);
}

// 4) Light sweep: a restrained airy whoosh for the Enter/Inspect transition.
{
  const duration = 0.42;
  const count = Math.floor(sampleRate * duration);
  const data = new Array(count);
  let low = 0;
  for (let i = 0; i < count; i++) {
    const t = i / count;
    const n = Math.random() * 2 - 1;
    low += 0.09 * (n - low);
    const envelope = Math.pow(Math.sin(Math.PI * t), 1.35);
    const shimmer = Math.sin(2 * Math.PI * (280 + 900 * t) * (i / sampleRate)) * 0.08;
    data[i] = (low * 0.82 + shimmer) * envelope;
  }
  save('light-sweep.wav', data, 0.28);
}
