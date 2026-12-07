 ada#!/usr/bin/env node
/**
 * Studio-Quality Procedural Stereo WAV Synthesizer (Pure Node.js, Zero Dependencies)
 * Generates warm, non-fatiguing, cinematic stereo 44.1kHz 16-bit PCM audio assets:
 * - True pink noise (silky, zero harsh hiss)
 * - 2-pole Biquad filters (LPF / HPF / BPF)
 * - Stereo Schroeder algorithmic reverb (cinematic depth & space)
 * - Warm tape soft-clipper & peak normalizer
 */

import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, "public", "audio");
const SFX_DIR = path.join(ROOT, "public", "audio", "sfx");
const BGM_DIR = path.join(ROOT, "public", "audio", "bgm");

fs.mkdirSync(SFX_DIR, { recursive: true });
fs.mkdirSync(BGM_DIR, { recursive: true });

// Deterministic PRNG (Mulberry32)
function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Paul Kellet's refined Pink Noise generator (warm 1/f spectrum)
function createPinkNoise(seed) {
  const rand = createRng(seed);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return () => {
    const white = rand() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    return pink * 0.14;
  };
}

// 2-Pole Biquad Filter (LPF / HPF / BPF)
function createBiquad(type, freq, q = 0.707) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;

  const setParams = (f, quality = q) => {
    const clampedF = Math.max(20, Math.min(SAMPLE_RATE * 0.45, f));
    const w0 = (2 * Math.PI * clampedF) / SAMPLE_RATE;
    const cosW0 = Math.cos(w0);
    const sinW0 = Math.sin(w0);
    const alpha = sinW0 / (2 * Math.max(0.1, quality));

    let rb0, rb1, rb2, ra0, ra1, ra2;
    if (type === "lowpass") {
      rb0 = (1 - cosW0) / 2;
      rb1 = 1 - cosW0;
      rb2 = (1 - cosW0) / 2;
      ra0 = 1 + alpha;
      ra1 = -2 * cosW0;
      ra2 = 1 - alpha;
    } else if (type === "highpass") {
      rb0 = (1 + cosW0) / 2;
      rb1 = -(1 + cosW0);
      rb2 = (1 + cosW0) / 2;
      ra0 = 1 + alpha;
      ra1 = -2 * cosW0;
      ra2 = 1 - alpha;
    } else {
      // bandpass (constant 0 dB peak gain)
      rb0 = alpha;
      rb1 = 0;
      rb2 = -alpha;
      ra0 = 1 + alpha;
      ra1 = -2 * cosW0;
      ra2 = 1 - alpha;
    }
    b0 = rb0 / ra0;
    b1 = rb1 / ra0;
    b2 = rb2 / ra0;
    a1 = ra1 / ra0;
    a2 = ra2 / ra0;
  };

  setParams(freq, q);

  return {
    setParams,
    process(x) {
      const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      return y;
    },
  };
}

// Smooth Stereo Schroeder Reverb with damped high frequencies (warm cinema hall)
function applyStereoReverb(left, right, { wet = 0.25, decay = 0.72, damp = 0.45 } = {}) {
  const len = left.length;
  const combDelaysL = [1116, 1188, 1277, 1356];
  const combDelaysR = [1139, 1211, 1300, 1379]; // slight stereo decorrelation
  const apDelaysL = [225, 556];
  const apDelaysR = [241, 579];

  const runChannel = (input, combDelays, apDelays) => {
    const combs = combDelays.map((d) => ({
      buf: new Float32Array(d),
      idx: 0,
      lp: 0,
    }));
    const aps = apDelays.map((d) => ({
      buf: new Float32Array(d),
      idx: 0,
    }));

    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const x = input[i];
      let sum = 0;
      for (const c of combs) {
        const delayed = c.buf[c.idx];
        c.lp = delayed * (1 - damp) + c.lp * damp;
        c.buf[c.idx] = x + c.lp * decay;
        c.idx = (c.idx + 1) % c.buf.length;
        sum += delayed;
      }
      let y = sum * 0.25;
      for (const ap of aps) {
        const delayed = ap.buf[ap.idx];
        const v = y + delayed * 0.5;
        ap.buf[ap.idx] = v;
        ap.idx = (ap.idx + 1) % ap.buf.length;
        y = delayed - 0.5 * v;
      }
      out[i] = x * (1 - wet * 0.45) + y * wet;
    }
    return out;
  };

  return {
    left: runChannel(left, combDelaysL, apDelaysL),
    right: runChannel(right, combDelaysR, apDelaysR),
  };
}

function softTapeClip(x) {
  return Math.tanh(x * 1.1) / Math.tanh(1.1);
}

function applyEdgeFadesStereo(left, right, fadeInMs = 2, fadeOutMs = 12) {
  const len = left.length;
  const fi = Math.min(len, Math.floor((fadeInMs / 1000) * SAMPLE_RATE));
  const fo = Math.min(len, Math.floor((fadeOutMs / 1000) * SAMPLE_RATE));
  for (let i = 0; i < fi; i++) {
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fi));
    left[i] *= g;
    right[i] *= g;
  }
  for (let i = 0; i < fo; i++) {
    const idx = len - 1 - i;
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fo));
    left[idx] *= g;
    right[idx] *= g;
  }
}

function masterStereo(left, right, targetPeak = 0.86) {
  // Subtle DC blocker / rumble clean at 26Hz
  const hpL = createBiquad("highpass", 26, 0.707);
  const hpR = createBiquad("highpass", 26, 0.707);
  let maxAbs = 0;
  for (let i = 0; i < left.length; i++) {
    left[i] = hpL.process(left[i]);
    right[i] = hpR.process(right[i]);
    const a = Math.max(Math.abs(left[i]), Math.abs(right[i]));
    if (a > maxAbs) maxAbs = a;
  }
  const scale = maxAbs > 0 ? targetPeak / maxAbs : 1;
  for (let i = 0; i < left.length; i++) {
    left[i] = softTapeClip(left[i] * scale) * targetPeak;
    right[i] = softTapeClip(right[i] * scale) * targetPeak;
  }
  return { left, right };
}

function writeStereoWav(filePath, { left, right }) {
  const numFrames = left.length;
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * blockAlign, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buffer.writeInt16LE(l < 0 ? Math.round(l * 32768) : Math.round(l * 32767), offset);
    buffer.writeInt16LE(r < 0 ? Math.round(r * 32768) : Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  fs.writeFileSync(filePath, buffer);
  const kb = (buffer.length / 1024).toFixed(1);
  console.log(`  [generated stereo] ${path.relative(ROOT, filePath)} (${kb} KB)`);
}

// ============================================================================
// 1. tick.wav — Warm Premium Watch / Wooden Taptic Click (180ms with tiny room tail)
// ============================================================================
function generateTick() {
  const dur = 0.18;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(101);
  const bp = createBiquad("bandpass", 1450, 1.4);
  const lp = createBiquad("lowpass", 3400, 0.7);

  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Warm woody resonant knock (820Hz -> 310Hz, pleasant & non-piercing)
    const f1 = 310 + 520 * Math.exp(-t * 90);
    p1 += (2 * Math.PI * f1) / SAMPLE_RATE;
    const body = Math.sin(p1) * Math.exp(-t * 72);

    // Subtle crisp tactile overtone (1650Hz -> 980Hz, ultra-short)
    const f2 = 980 + 680 * Math.exp(-t * 140);
    p2 += (2 * Math.PI * f2) / SAMPLE_RATE;
    const tactile = Math.sin(p2) * Math.exp(-t * 180) * 0.35;

    // Soft filtered felt transient
    const felt = bp.process(pink()) * Math.exp(-t * 190) * 0.9;

    const s = lp.process(body * 0.78 + tactile + felt);
    left[i] = s;
    right[i] = s;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.14, decay: 0.35, damp: 0.6 });
  applyEdgeFadesStereo(rev.left, rev.right, 0.6, 18);
  return masterStereo(rev.left, rev.right, 0.82);
}

// ============================================================================
// 2. whoosh.wav — Silky Cinematic Air-Swell Whoosh with Stereo Sweep (580ms)
// ============================================================================
function generateWhoosh() {
  const dur = 0.58;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(201);
  const pinkR = createPinkNoise(202);
  const bpL = createBiquad("bandpass", 400, 1.0);
  const bpR = createBiquad("bandpass", 400, 1.0);
  const lpL = createBiquad("lowpass", 1800, 0.7);
  const lpR = createBiquad("lowpass", 1800, 0.7);

  let subPhase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur; // 0..1
    // Asymmetric swell: quick rise to 0.38, silky tail fade
    const env =
      p < 0.38
        ? Math.sin((p / 0.38) * (Math.PI / 2)) ** 1.6
        : Math.cos(((p - 0.38) / 0.62) * (Math.PI / 2)) ** 1.8;

    const sweepFreq = 190 + 1150 * env;
    bpL.setParams(sweepFreq, 0.95);
    bpR.setParams(sweepFreq * 1.04, 0.95);

    // Subtle stereo sweep from left to right
    const pan = 0.38 + p * 0.24; // gentle, never disorienting
    const gainL = Math.cos((pan * Math.PI) / 2);
    const gainR = Math.sin((pan * Math.PI) / 2);

    const airL = lpL.process(bpL.process(pinkL())) * 1.6;
    const airR = lpR.process(bpR.process(pinkR())) * 1.6;

    // Warm sub-air chest body (65Hz -> 120Hz -> 55Hz)
    const subF = 55 + 68 * env;
    subPhase += (2 * Math.PI * subF) / SAMPLE_RATE;
    const sub = Math.sin(subPhase) * env * 0.26;

    left[i] = (airL * env * gainL + sub);
    right[i] = (airR * env * gainR + sub);
  }

  const rev = applyStereoReverb(left, right, { wet: 0.24, decay: 0.55, damp: 0.55 });
  applyEdgeFadesStereo(rev.left, rev.right, 10, 45);
  return masterStereo(rev.left, rev.right, 0.8);
}

// ============================================================================
// 3. impact_heavy.wav — Deep Cinematic Sub-Bass Boom (95Hz -> 38Hz over 0.8s, 2.0s tail)
// ============================================================================
function generateImpactHeavy() {
  const dur = 2.0;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(301);
  const pinkR = createPinkNoise(302);
  const lpNoiseL = createBiquad("lowpass", 420, 0.75);
  const lpNoiseR = createBiquad("lowpass", 420, 0.75);
  const lpChord = createBiquad("lowpass", 440, 0.7);

  let subPhase = 0;
  let punchPhase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;

    // 1. Deep cinematic sub-bass boom: controlled 95Hz -> 38Hz sweep over 0.8s
    const sweepP = Math.min(1, t / 0.8);
    const subFreq = 38 + 57 * Math.pow(1 - sweepP, 2.2);
    subPhase += (2 * Math.PI * subFreq) / SAMPLE_RATE;
    const subEnv = Math.min(1, t / 0.004) * Math.exp(-t * 1.55);
    const sub = Math.sin(subPhase) * subEnv * 1.15;

    // 2. Hard chest transient knock (165Hz -> 58Hz)
    const punchFreq = 58 + 107 * Math.exp(-t * 34);
    punchPhase += (2 * Math.PI * punchFreq) / SAMPLE_RATE;
    const punch = Math.sin(punchPhase) * Math.exp(-t * 17) * 0.72;

    // 3. Dark warm D2 + A2 braam undertone
    const chordEnv = Math.min(1, t / 0.035) * Math.exp(-t * 1.4);
    const rawChord =
      (Math.sin(2 * Math.PI * 73.42 * t) * 0.52 +
        Math.sin(2 * Math.PI * 110.0 * t) * 0.36 +
        Math.sin(2 * Math.PI * 146.83 * t) * 0.2) *
      chordEnv;
    const warmChord = lpChord.process(rawChord) * 0.36;

    // 4. Stereo low-end impact air
    const rumbleEnv = Math.min(1, t / 0.01) * Math.exp(-t * 2.4);
    const rL = lpNoiseL.process(pinkL()) * rumbleEnv * 0.72;
    const rR = lpNoiseR.process(pinkR()) * rumbleEnv * 0.72;

    left[i] = sub + punch + warmChord + rL;
    right[i] = sub + punch + warmChord + rR;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.3, decay: 0.74, damp: 0.6 });
  applyEdgeFadesStereo(rev.left, rev.right, 1.5, 110);
  return masterStereo(rev.left, rev.right, 0.88);
}

// ============================================================================
// 4. stamp_out.wav — Brutal Low-Mid Metallic Slam + Sub Thump (80Hz-160Hz, 580ms)
// ============================================================================
function generateStampOut() {
  const dur = 0.58;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(401);
  const pinkR = createPinkNoise(402);
  const bpMetalL = createBiquad("bandpass", 620, 1.8);
  const bpMetalR = createBiquad("bandpass", 740, 1.8);
  const lpOut = createBiquad("lowpass", 2200, 0.75);

  let subPhase = 0;
  let slamPhase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;

    // Heavy sub thump: 160Hz -> 78Hz -> 48Hz
    const fSub = 48 + 112 * Math.exp(-t * 28);
    subPhase += (2 * Math.PI * fSub) / SAMPLE_RATE;
    const subThump = Math.sin(subPhase) * Math.min(1, t / 0.002) * Math.exp(-t * 8.5) * 1.1;

    // Punchy low-mid metallic anvil/gate slam (115Hz + 158Hz + 312Hz)
    const fSlam = 96 + 68 * Math.exp(-t * 42);
    slamPhase += (2 * Math.PI * fSlam) / SAMPLE_RATE;
    const metalBody =
      (Math.sin(slamPhase) * 0.6 +
        Math.sin(2 * Math.PI * 158 * t) * 0.42 +
        Math.sin(2 * Math.PI * 318 * t) * 0.28 +
        Math.sin(2 * Math.PI * 512 * t) * 0.16) *
      Math.exp(-t * 13);

    const crackL = bpMetalL.process(pinkL()) * Math.exp(-t * 46) * 1.15;
    const crackR = bpMetalR.process(pinkR()) * Math.exp(-t * 46) * 1.15;

    left[i] = lpOut.process(subThump + metalBody + crackL);
    right[i] = lpOut.process(subThump + metalBody + crackR);
  }

  const rev = applyStereoReverb(left, right, { wet: 0.22, decay: 0.5, damp: 0.56 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 40);
  return masterStereo(rev.left, rev.right, 0.88);
}

// ============================================================================
// 5. heartbeat.wav — Deep Warm Realistic Lub-Dub (950ms)
// ============================================================================
function generateHeartbeat() {
  const dur = 0.95;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(501);
  const lp = createBiquad("lowpass", 165, 0.85);

  let p1 = 0;
  let p2 = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;

    // "Lub" at 30ms
    if (t >= 0.03) {
      const dt = t - 0.03;
      const f = 38 + 36 * Math.exp(-dt * 22);
      p1 += (2 * Math.PI * f) / SAMPLE_RATE;
      const env = Math.min(1, dt / 0.016) * Math.exp(-dt * 11.5);
      s += (Math.sin(p1) + pink() * 0.25) * env * 0.95;
    }

    // "Dub" at 265ms
    if (t >= 0.265) {
      const dt = t - 0.265;
      const f = 34 + 28 * Math.exp(-dt * 24);
      p2 += (2 * Math.PI * f) / SAMPLE_RATE;
      const env = Math.min(1, dt / 0.014) * Math.exp(-dt * 13.5);
      s += (Math.sin(p2) + pink() * 0.2) * env * 0.74;
    }

    const warm = lp.process(s);
    left[i] = warm;
    right[i] = warm;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.16, decay: 0.45, damp: 0.72 });
  applyEdgeFadesStereo(rev.left, rev.right, 4, 40);
  return masterStereo(rev.left, rev.right, 0.84);
}

// ============================================================================
// 6. breath.wav — Soft Studio Mindfulness Inhale & Exhale (2.6s)
// ============================================================================
function generateBreath() {
  const dur = 2.6;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(601);
  const pinkR = createPinkNoise(602);
  const bpL = createBiquad("bandpass", 520, 0.85);
  const bpR = createBiquad("bandpass", 540, 0.85);
  const lpL = createBiquad("lowpass", 1600, 0.7);
  const lpR = createBiquad("lowpass", 1600, 0.7);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let env = 0;
    let cf = 500;

    if (t < 1.05) {
      // Gentle inhale (0 -> 1.05s)
      const p = t / 1.05;
      env = Math.sin(Math.PI * p) ** 1.5 * 0.78;
      cf = 380 + 520 * p;
    } else if (t >= 1.2 && t < 2.52) {
      // Deep releasing exhale (1.2 -> 2.52s)
      const p = (t - 1.2) / 1.32;
      env = Math.sin(Math.PI * p) ** 1.35 * 0.92;
      cf = 740 - 390 * p;
    }

    bpL.setParams(cf, 0.85);
    bpR.setParams(cf * 1.03, 0.85);

    left[i] = lpL.process(bpL.process(pinkL())) * env * 1.7;
    right[i] = lpR.process(bpR.process(pinkR())) * env * 1.7;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.25, decay: 0.55, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 20, 80);
  return masterStereo(rev.left, rev.right, 0.72);
}

// ============================================================================
// 7. bgm_placeholder.wav — Warm Dark Cinematic Felt-Piano + Deep Sub + Soft Groove
//    20.0s @ 120 BPM (40 beats), Pre-Drop Breath @ 11.25-12.0s, Climax Drop @ 12.0s (Beat 24)
// ============================================================================
function generateBgmPlaceholder() {
  const bpm = 120;
  const beatDur = 60 / bpm; // 0.5s
  const dur = 20.0;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);

  const pinkL = createPinkNoise(701);
  const pinkR = createPinkNoise(702);
  const shakerBpL = createBiquad("bandpass", 4200, 1.4);
  const shakerBpR = createBiquad("bandpass", 4600, 1.4);
  const padLpL = createBiquad("lowpass", 680, 0.7);
  const padLpR = createBiquad("lowpass", 720, 0.7);
  const bassLp = createBiquad("lowpass", 170, 0.8);
  const pianoLpL = createBiquad("lowpass", 2400, 0.7);
  const pianoLpR = createBiquad("lowpass", 2400, 0.7);

  // Emotional D-minor progression (4 bars = 8s, repeats with drop uplift at beat 24 / 12.0s)
  // Bar 0 (0-2s): Dm9   | Bar 1 (2-4s): Bbmaj7 | Bar 2 (4-6s): Fmaj7 | Bar 3 (6-8s): A7sus4 -> A
  const chords = [
    { root: 73.42, sub: 36.71, notes: [293.66, 349.23, 440.0, 523.25, 659.25] }, // Dm9
    { root: 58.27, sub: 58.27, notes: [233.08, 293.66, 349.23, 440.0, 587.33] }, // Bbmaj7
    { root: 87.31, sub: 43.65, notes: [261.63, 349.23, 440.0, 523.25, 659.25] }, // Fmaj7
    { root: 55.0, sub: 55.0, notes: [220.0, 293.66, 329.63, 440.0, 554.37] }, // Asus4/A
  ];

  // Soft Felt Piano note synthesizer (warm fundamental + mellow 2nd/3rd harmonic + hammer thump)
  const feltPiano = (freq, dt) => {
    if (dt < 0 || dt > 2.4) return 0;
    const attack = Math.min(1, dt / 0.012);
    const env = attack * Math.exp(-dt * 2.1);
    const h2 = Math.exp(-dt * 4.5) * 0.24;
    const h3 = Math.exp(-dt * 7.5) * 0.08;
    const hammer = Math.sin(2 * Math.PI * (freq * 0.5) * dt) * Math.exp(-dt * 45) * 0.12;
    return (
      (Math.sin(2 * Math.PI * freq * dt) +
        Math.sin(2 * Math.PI * freq * 2 * dt) * h2 +
        Math.sin(2 * Math.PI * freq * 3 * dt) * h3) *
        env +
      hammer
    );
  };

  // Pre-schedule arpeggio + drop chord notes (start time in sec, freq, velocity, pan -1..1)
  const notes = [];
  const arpOrder = [0, 2, 1, 3, 2, 4, 3, 2]; // flowing melancholic-to-hopeful motif
  for (let beat = 0; beat < 40; beat++) {
    const bar = Math.floor(beat / 4);
    const chord = chords[bar % chords.length];
    const inPreDrop = beat >= 22.5 && beat < 24;
    const isDrop = beat >= 24;

    if (!inPreDrop) {
      // Gentle 8th-note felt piano motif
      for (let sub = 0; sub < 2; sub++) {
        const step = (beat * 2 + sub) % arpOrder.length;
        const tStart = (beat + sub * 0.5) * beatDur;
        if (tStart >= 11.2 && tStart < 12.0) continue;
        const noteIdx = arpOrder[step];
        const freq = chord.notes[noteIdx];
        const pan = ((step % 4) - 1.5) * 0.28;
        notes.push({
          tStart,
          freq,
          vel: isDrop ? 0.28 : 0.21,
          pan,
        });
      }
    }

    // Lush deep piano block chord on every bar downbeat (especially powerful at Beat 24 drop!)
    if (beat % 4 === 0) {
      const tStart = beat * beatDur;
      const boost = beat === 24 ? 1.45 : isDrop ? 1.2 : 0.9;
      chord.notes.slice(0, 4).forEach((f, idx) => {
        notes.push({
          tStart: tStart + idx * 0.018, // subtle natural human strum
          freq: f * (idx === 0 ? 0.5 : 1),
          vel: 0.19 * boost,
          pan: (idx - 1.5) * 0.22,
        });
      });
    }
  }

  // Track active notes efficiently with pointer index
  notes.sort((a, b) => a.tStart - b.tStart);
  let firstActiveIdx = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const beatFloat = t / beatDur;
    const beatIndex = Math.floor(beatFloat);
    const beatPos = beatFloat - beatIndex;
    const barIndex = Math.floor(beatIndex / 4);
    const chord = chords[barIndex % chords.length];

    const isPreDrop = beatFloat >= 22.5 && beatFloat < 24.0; // 11.25s - 12.0s dramatic breath
    const isDrop = beatFloat >= 24.0;

    // 1. Warm Rounded Kick (beat 0 & 2 before drop, every beat or driving 1/2.5/3 after drop)
    let kick = 0;
    let sidechain = 1;
    if (!isPreDrop) {
      const hasKick = isDrop
        ? true
        : beatIndex % 2 === 0; // calm half-time heartbeat pulse before climax
      if (hasKick) {
        const kt = beatPos * beatDur;
        const kFreq = 42 + 86 * Math.exp(-kt * 32);
        const kEnv = Math.min(1, kt / 0.004) * Math.exp(-kt * 10.5);
        const kAmp = beatIndex === 24 ? 0.78 : isDrop ? 0.56 : 0.42;
        kick = Math.sin(2 * Math.PI * kFreq * kt) * kEnv * kAmp;
        sidechain = Math.min(1, 0.35 + beatPos * 2.2);
      }
    }

    // 2. Soft Warm Rimshot / Finger-Snap on beats 2 & 4 (starting beat 4)
    let rim = 0;
    if (!isPreDrop && beatIndex >= 4 && beatIndex % 2 === 1) {
      const rt = beatPos * beatDur;
      if (rt < 0.09) {
        const rimTone =
          Math.sin(2 * Math.PI * (420 + 260 * Math.exp(-rt * 80)) * rt) *
          Math.exp(-rt * 65);
        const rimAir = shakerBpL.process(pinkL()) * Math.exp(-rt * 95) * 0.45;
        rim = (rimTone * 0.24 + rimAir * 0.16) * (isDrop ? 1.15 : 0.75);
      }
    }

    // 3. Silky Soft Brush Shaker (subtle organic 8th-note motion, never sharp hiss)
    let shakerL = 0;
    let shakerR = 0;
    if (!isPreDrop && beatIndex >= 8) {
      const eighthPos = (beatFloat * 2) % 1;
      const shEnv = Math.sin(Math.PI * Math.min(1, eighthPos / 0.22)) * Math.exp(-eighthPos * 14);
      const shGain = isDrop ? 0.075 : 0.042;
      shakerL = shakerBpL.process(pinkL()) * shEnv * shGain;
      shakerR = shakerBpR.process(pinkR()) * shEnv * shGain;
    }

    // 4. Deep Warm Sub-Bass (pure round sine + subtle octave warmth, low-passed at 170Hz)
    let bass = 0;
    if (!isPreDrop) {
      const subF = isDrop ? chord.sub : chord.root;
      const rawBass =
        Math.sin(2 * Math.PI * subF * t) * 0.8 +
        Math.sin(2 * Math.PI * subF * 2 * t) * 0.22;
      const bassAmp = isDrop ? 0.46 : 0.3;
      bass = bassLp.process(rawBass) * bassAmp * sidechain;
    }

    // 5. Lush Warm Stereo String/Synth Pad (slow breathing evolution)
    const padLfo = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.25 * t);
    const padAmp = isPreDrop ? 0.14 : isDrop ? 0.24 : 0.15;
    const padRawL =
      (Math.sin(2 * Math.PI * chord.notes[0] * 0.5 * t) +
        Math.sin(2 * Math.PI * chord.notes[1] * 0.5 * t * 1.002) * 0.75 +
        Math.sin(2 * Math.PI * chord.notes[2] * 0.5 * t * 0.998) * 0.65) *
      0.28;
    const padRawR =
      (Math.sin(2 * Math.PI * chord.notes[0] * 0.5 * t * 0.998) +
        Math.sin(2 * Math.PI * chord.notes[1] * 0.5 * t) * 0.75 +
        Math.sin(2 * Math.PI * chord.notes[2] * 0.5 * t * 1.002) * 0.65) *
      0.28;
    const padL = padLpL.process(padRawL) * padAmp * padLfo * sidechain;
    const padR = padLpR.process(padRawR) * padAmp * padLfo * sidechain;

    // 6. Gentle Cinematic Swell Riser into Beat 24 (10.2s -> 11.95s)
    let riserL = 0;
    let riserR = 0;
    if (beatFloat >= 20.4 && beatFloat < 23.92) {
      const rp = (beatFloat - 20.4) / 3.52;
      const swell = rp * rp * rp;
      const tone = Math.sin(2 * Math.PI * (220 + 220 * rp) * t) * 0.08 * swell;
      riserL = (pinkL() * 0.16 * swell + tone) * 0.8;
      riserR = (pinkR() * 0.16 * swell + tone) * 0.8;
    }

    // 7. Felt Piano Notes
    while (firstActiveIdx < notes.length && t - notes[firstActiveIdx].tStart > 2.45) {
      firstActiveIdx++;
    }
    let pL = 0;
    let pR = 0;
    for (let nIdx = firstActiveIdx; nIdx < notes.length; nIdx++) {
      const n = notes[nIdx];
      if (n.tStart > t) break;
      const sample = feltPiano(n.freq, t - n.tStart) * n.vel;
      pL += sample * (0.5 - n.pan * 0.35);
      pR += sample * (0.5 + n.pan * 0.35);
    }
    pL = pianoLpL.process(pL);
    pR = pianoLpR.process(pR);

    left[i] = kick + bass + rim + shakerL + padL + riserL + pL;
    right[i] = kick + bass + rim + shakerR + padR + riserR + pR;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.24, decay: 0.68, damp: 0.58 });
  applyEdgeFadesStereo(rev.left, rev.right, 35, 600);
  return masterStereo(rev.left, rev.right, 0.82);
}

// ============================================================================
// 8. paycheck_drop.wav — Solid Weighted Crate Thud + Crisp Warm Metallic Chime (480ms)
// ============================================================================
function generatePaycheckDrop() {
  const dur = 0.48;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(801);
  const lpThud = createBiquad("lowpass", 640, 0.8);
  const lpChime = createBiquad("lowpass", 3600, 0.7);

  let pLow = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Weighted crate landing on floor (140Hz -> 52Hz)
    const f = 52 + 90 * Math.exp(-t * 36);
    pLow += (2 * Math.PI * f) / SAMPLE_RATE;
    const thud = Math.sin(pLow) * Math.exp(-t * 14) * 0.88;
    const impactAir = lpThud.process(pink()) * Math.exp(-t * 48) * 0.65;

    // Subtle crisp metallic currency double-ping (warm D5 + A5)
    let chime = 0;
    if (t >= 0.025) {
      const dt = t - 0.025;
      chime =
        (Math.sin(2 * Math.PI * 587.33 * dt) * 0.35 +
          Math.sin(2 * Math.PI * 880.0 * dt) * 0.25 +
          Math.sin(2 * Math.PI * 1174.66 * dt) * 0.14) *
        Math.min(1, dt / 0.004) *
        Math.exp(-dt * 9.5);
    }

    const s = thud + impactAir + lpChime.process(chime) * 0.48;
    left[i] = s;
    right[i] = s;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.18, decay: 0.44, damp: 0.58 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 35);
  return masterStereo(rev.left, rev.right, 0.85);
}

// ============================================================================
// 9. chain_clank.wav — Weighted Iron Link Clank & Ankle Lock (640ms, warm metallic)
// ============================================================================
function generateChainClank() {
  const dur = 0.64;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(901);
  const pinkR = createPinkNoise(902);
  const bpL = createBiquad("bandpass", 1350, 2.2);
  const bpR = createBiquad("bandpass", 1520, 2.2);
  const lpOut = createBiquad("lowpass", 3100, 0.7);

  // Non-harmonic iron modes (low-mid dark metal, zero ear-piercing screech)
  const modes = [
    { f: 285, a: 0.55, d: 14 },
    { f: 468, a: 0.42, d: 17 },
    { f: 742, a: 0.32, d: 22 },
    { f: 1120, a: 0.22, d: 28 },
    { f: 1680, a: 0.12, d: 34 },
  ];
  const strikes = [
    { t0: 0.0, gain: 0.85, pan: -0.15 },
    { t0: 0.055, gain: 0.62, pan: 0.2 },
    { t0: 0.13, gain: 0.95, pan: 0.0 },
    { t0: 0.22, gain: 0.36, pan: -0.1 },
  ];

  let pLow = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Heavy weight drop on 3rd strike (shackle lock)
    let thump = 0;
    if (t >= 0.12) {
      const dt = t - 0.12;
      const f = 46 + 96 * Math.exp(-dt * 34);
      pLow += (2 * Math.PI * f) / SAMPLE_RATE;
      thump = Math.sin(pLow) * Math.exp(-dt * 12) * 0.72;
    }

    let mL = 0;
    let mR = 0;
    for (const st of strikes) {
      if (t < st.t0) continue;
      const dt = t - st.t0;
      let ring = 0;
      for (const m of modes) {
        ring += Math.sin(2 * Math.PI * m.f * dt) * m.a * Math.exp(-dt * m.d);
      }
      const rattleEnv = Math.exp(-dt * 42) * st.gain;
      const sL = (ring * st.gain + bpL.process(pinkL()) * rattleEnv * 0.65);
      const sR = (ring * st.gain + bpR.process(pinkR()) * rattleEnv * 0.65);
      mL += sL * (0.5 - st.pan * 0.4);
      mR += sR * (0.5 + st.pan * 0.4);
    }

    left[i] = lpOut.process(mL) + thump;
    right[i] = lpOut.process(mR) + thump;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.22, decay: 0.52, damp: 0.6 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 50);
  return masterStereo(rev.left, rev.right, 0.84);
}

// ============================================================================
// 10. seed_plant.wav — Soft Earthy Pat + Warm Golden Harmonic Bloom (620ms)
// ============================================================================
function generateSeedPlant() {
  const dur = 0.62;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(1001);
  const lpSoil = createBiquad("lowpass", 720, 0.9);
  const lpBloom = createBiquad("lowpass", 2600, 0.7);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Soft soil placement pat
    const soilEnv = Math.sin(Math.PI * Math.min(1, t / 0.08)) * Math.exp(-t * 16);
    const soil = lpSoil.process(pink()) * soilEnv * 1.15;

    // Gentle warm amber Dmaj9 shimmer (subtle & organic)
    let bloom = 0;
    if (t >= 0.03) {
      const dt = t - 0.03;
      const env = Math.min(1, dt / 0.028) * Math.exp(-dt * 5.2);
      bloom =
        (Math.sin(2 * Math.PI * 440.0 * dt) * 0.42 +
          Math.sin(2 * Math.PI * 587.33 * dt) * 0.36 +
          Math.sin(2 * Math.PI * 659.25 * dt) * 0.22 +
          Math.sin(2 * Math.PI * 880.0 * dt) * 0.14) *
        env;
    }

    const b = lpBloom.process(bloom) * 0.45;
    left[i] = soil + b * 0.96;
    right[i] = soil + b * 1.04;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.26, decay: 0.56, damp: 0.55 });
  applyEdgeFadesStereo(rev.left, rev.right, 3, 60);
  return masterStereo(rev.left, rev.right, 0.8);
}

// ============================================================================
// 11. stair_rise.wav — Ascending Golden Felt-Marimba Step + Airy Lift (480ms)
// ============================================================================
function generateStairRise() {
  const dur = 0.48;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(1101);
  const bpAir = createBiquad("bandpass", 920, 1.1);
  const lpTone = createBiquad("lowpass", 2800, 0.7);

  let pBase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Solid architectural stone/gold step lock + subtle upward interval (D4 -> A4)
    const fStep = 293.66 + 146.34 * Math.min(1, t / 0.07);
    pBase += (2 * Math.PI * fStep) / SAMPLE_RATE;
    const toneEnv = Math.min(1, t / 0.008) * Math.exp(-t * 7.2);
    const tone =
      (Math.sin(pBase) * 0.65 +
        Math.sin(pBase * 2) * 0.22 * Math.exp(-t * 14) +
        Math.sin(2 * Math.PI * 587.33 * t) * 0.24 * Math.exp(-t * 8.5)) *
      toneEnv;

    const air = bpAir.process(pink()) * Math.exp(-t * 28) * 0.55;
    const s = lpTone.process(tone) + air;
    left[i] = s;
    right[i] = s;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.24, decay: 0.52, damp: 0.55 });
  applyEdgeFadesStereo(rev.left, rev.right, 1.5, 45);
  return masterStereo(rev.left, rev.right, 0.82);
}

// ============================================================================
// 12. glass_shatter.wav — Sharp Short High-Frequency Crisp Crackle Burst (0.72s)
// ============================================================================
function generateGlassShatter() {
  const dur = 0.72;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rand = createRng(1201);
  const pinkL = createPinkNoise(1202);
  const pinkR = createPinkNoise(1203);
  const hpCrackL = createBiquad("bandpass", 3600, 1.0);
  const hpCrackR = createBiquad("bandpass", 4100, 1.0);
  const lpMasterL = createBiquad("lowpass", 6800, 0.75);
  const lpMasterR = createBiquad("lowpass", 6800, 0.75);

  const shards = Array.from({ length: 28 }, (_, idx) => ({
    t0: idx < 10 ? idx * 0.004 : 0.03 + rand() * 0.26,
    f1: 2100 + rand() * 3400,
    f2: 2900 + rand() * 3200,
    decay: 22 + rand() * 28,
    gain: idx < 10 ? 0.42 : 0.16 + rand() * 0.22,
    pan: rand() * 2 - 1,
  }));

  let pBreak = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;

    // Crisp tight snap attack
    const fPunch = 95 + 190 * Math.exp(-t * 55);
    pBreak += (2 * Math.PI * fPunch) / SAMPLE_RATE;
    const punch = Math.sin(pBreak) * Math.exp(-t * 24) * 0.58;

    const burstEnv = Math.exp(-t * 26);
    let sL = punch + hpCrackL.process(pinkL()) * burstEnv * 1.25;
    let sR = punch + hpCrackR.process(pinkR()) * burstEnv * 1.25;

    for (const sh of shards) {
      if (t < sh.t0) continue;
      const dt = t - sh.t0;
      if (dt > 0.22) continue;
      const sig =
        (Math.sin(2 * Math.PI * sh.f1 * dt) * 0.65 +
          Math.sin(2 * Math.PI * sh.f2 * dt) * 0.35) *
        Math.exp(-dt * sh.decay) *
        sh.gain;
      sL += sig * (0.5 - sh.pan * 0.45);
      sR += sig * (0.5 + sh.pan * 0.45);
    }

    left[i] = lpMasterL.process(sL);
    right[i] = lpMasterR.process(sR);
  }

  const rev = applyStereoReverb(left, right, { wet: 0.26, decay: 0.58, damp: 0.45 });
  applyEdgeFadesStereo(rev.left, rev.right, 0.8, 65);
  return masterStereo(rev.left, rev.right, 0.86);
}

// ============================================================================
// CarLoanTrap Episode SFX (14 bespoke Swiss-noir stereo effects)
// ============================================================================
function generateChainLock() {
  const dur = 0.42;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 4200, 0.75);
  let pThud = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;
    // Dual staggered metallic FM clank (1.8kHz + 3.4kHz separated by 55ms)
    for (const t0 of [0.0, 0.055]) {
      if (t >= t0) {
        const dt = t - t0;
        const fm = Math.sin(2 * Math.PI * 1800 * dt + Math.sin(2 * Math.PI * 3400 * dt) * 1.4);
        s += fm * Math.exp(-dt * 28) * 0.45;
      }
    }
    const f = 68 + 52 * Math.exp(-t * 36);
    pThud += (2 * Math.PI * f) / SAMPLE_RATE;
    const thud = Math.sin(pThud) * Math.exp(-t * 18) * 0.85;
    const val = lp.process(s) + thud;
    left[i] = val;
    right[i] = val;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.2, decay: 0.45, damp: 0.55 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 30);
  return masterStereo(rev.left, rev.right, 0.86);
}

function generateCrackSnap() {
  const dur = 0.3;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(1301);
  const pinkR = createPinkNoise(1302);
  const bpL = createBiquad("bandpass", 3600, 0.9);
  const bpR = createBiquad("bandpass", 4200, 0.9);
  let pKnock = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 92 + 58 * Math.exp(-t * 45);
    pKnock += (2 * Math.PI * f) / SAMPLE_RATE;
    const knock = Math.sin(pKnock) * Math.exp(-t * 28) * 0.72;
    let burst = 0;
    for (const t0 of [0.0, 0.028, 0.068]) {
      if (t >= t0) burst += Math.exp(-(t - t0) * 65);
    }
    left[i] = knock + bpL.process(pinkL()) * burst * 1.35;
    right[i] = knock + bpR.process(pinkR()) * burst * 1.35;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.16, decay: 0.38, damp: 0.55 });
  applyEdgeFadesStereo(rev.left, rev.right, 0.8, 24);
  return masterStereo(rev.left, rev.right, 0.85);
}

function generateSiphonDrain() {
  const dur = 0.38;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(1401);
  const pinkR = createPinkNoise(1402);
  const bpL = createBiquad("bandpass", 1200, 2.0);
  const bpR = createBiquad("bandpass", 1200, 2.0);
  let pSub = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const cf = 220 + 980 * Math.pow(1 - p, 1.8);
    bpL.setParams(cf, 2.0);
    bpR.setParams(cf * 1.04, 2.0);
    const env = Math.sin(Math.PI * p) ** 1.2;
    pSub += (2 * Math.PI * (140 - 65 * p)) / SAMPLE_RATE;
    const hollow = Math.sin(pSub) * env * 0.32;
    left[i] = bpL.process(pinkL()) * env * 1.6 + hollow;
    right[i] = bpR.process(pinkR()) * env * 1.6 + hollow;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.2, decay: 0.42, damp: 0.6 });
  applyEdgeFadesStereo(rev.left, rev.right, 4, 28);
  return masterStereo(rev.left, rev.right, 0.82);
}

function generateCoinCompound() {
  const dur = 0.36;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 3600, 0.7);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 9.2);
    const s =
      (Math.sin(2 * Math.PI * 880 * t) * 0.58 +
        Math.sin(2 * Math.PI * 1318.5 * t) * 0.36 +
        Math.sin(2 * Math.PI * 1760 * t) * 0.12 * Math.exp(-t * 18)) *
      env;
    const warm = lp.process(s);
    left[i] = warm * 0.96;
    right[i] = warm * 1.04;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.28, decay: 0.56, damp: 0.5 });
  applyEdgeFadesStereo(rev.left, rev.right, 2, 40);
  return masterStereo(rev.left, rev.right, 0.82);
}

function generateGoldenShimmerRise() {
  const dur = 1.65;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lpL = createBiquad("lowpass", 400, 0.75);
  const lpR = createBiquad("lowpass", 400, 0.75);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env =
      p < 0.68
        ? Math.pow(p / 0.68, 1.5)
        : Math.cos(((p - 0.68) / 0.32) * (Math.PI / 2));
    const cutoff = 400 + 2000 * Math.pow(p, 1.4);
    lpL.setParams(cutoff, 0.75);
    lpR.setParams(cutoff * 1.03, 0.75);
    const lRaw =
      Math.sin(2 * Math.PI * 220 * t) * 0.45 +
      Math.sin(2 * Math.PI * 330 * t * 1.001) * 0.35 +
      Math.sin(2 * Math.PI * 440 * t) * 0.25 +
      Math.sin(2 * Math.PI * 660 * t) * 0.14;
    const rRaw =
      Math.sin(2 * Math.PI * 220 * t * 0.999) * 0.45 +
      Math.sin(2 * Math.PI * 330 * t) * 0.35 +
      Math.sin(2 * Math.PI * 440 * t * 1.002) * 0.25 +
      Math.sin(2 * Math.PI * 660 * t * 0.998) * 0.14;
    left[i] = lpL.process(lRaw) * env;
    right[i] = lpR.process(rRaw) * env;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.34, decay: 0.72, damp: 0.52 });
  applyEdgeFadesStereo(rev.left, rev.right, 20, 120);
  return masterStereo(rev.left, rev.right, 0.8);
}

function generateHeadTurnPop() {
  const dur = 0.14;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 300 + 220 * Math.min(1, t / 0.035);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const s = Math.sin(phase) * Math.exp(-t * 36);
    left[i] = s;
    right[i] = s;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.12, decay: 0.3, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 16);
  return masterStereo(rev.left, rev.right, 0.8);
}

function generateCarDoorHeavy() {
  const dur = 0.24;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(1501);
  const lp = createBiquad("lowpass", 420, 0.8);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 52 + 68 * Math.exp(-t * 34);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const thump = Math.sin(phase) * Math.exp(-t * 19);
    const latch = lp.process(pink()) * Math.exp(-t * 48) * 0.7;
    left[i] = thump + latch;
    right[i] = thump + latch;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.15, decay: 0.36, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 22);
  return masterStereo(rev.left, rev.right, 0.86);
}

function generateEngineRevSuv() {
  const dur = 0.68;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 280, 1.1);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const f = p < 0.35 ? 65 + 70 * (p / 0.35) : 135 - 45 * ((p - 0.35) / 0.65);
    phase = (phase + f / SAMPLE_RATE) % 1;
    const saw = 2 * phase - 1;
    const sub = Math.sin(2 * Math.PI * phase);
    const env = Math.min(1, t / 0.04) * Math.exp(-Math.max(0, t - 0.25) * 4.5);
    const s = lp.process(saw * 0.6 + sub * 0.5) * env;
    left[i] = s;
    right[i] = s;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.18, decay: 0.44, damp: 0.68 });
  applyEdgeFadesStereo(rev.left, rev.right, 4, 45);
  return masterStereo(rev.left, rev.right, 0.84);
}

function generateEngineHumOld() {
  const dur = 0.68;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 220, 0.9);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const flutter = 0.72 + 0.28 * Math.sin(2 * Math.PI * 14 * t);
    const tri = (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * 52 * t));
    const env = Math.min(1, t / 0.05) * Math.min(1, (dur - t) / 0.14);
    const s = lp.process(tri) * flutter * env;
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 6, 40);
  return masterStereo(left, right, 0.76);
}

function generateEngineStall() {
  const dur = 0.58;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 240, 1.0);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const f = 95 - 67 * Math.pow(p, 1.3);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const chop = Math.max(0, Math.sin(2 * Math.PI * 9 * t)) ** 0.6;
    const env = (1 - p) * chop;
    const s = lp.process(Math.sin(phase) * 0.7 + Math.sin(phase * 2) * 0.35) * env;
    left[i] = s;
    right[i] = s;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.16, decay: 0.4, damp: 0.7 });
  applyEdgeFadesStereo(rev.left, rev.right, 3, 40);
  return masterStereo(rev.left, rev.right, 0.82);
}

function generateTensionRiser() {
  const dur = 1.0;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(1601);
  const pinkR = createPinkNoise(1602);
  const bpL = createBiquad("bandpass", 180, 1.3);
  const bpR = createBiquad("bandpass", 180, 1.3);
  const cutTime = dur - 0.02;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    if (t >= cutTime) continue;
    const p = t / cutTime;
    const cf = 180 + 720 * p * p;
    bpL.setParams(cf, 1.3);
    bpR.setParams(cf * 1.05, 1.3);
    const env = Math.pow(p, 2.2);
    left[i] = bpL.process(pinkL()) * env * 1.6;
    right[i] = bpR.process(pinkR()) * env * 1.6;
  }
  applyEdgeFadesStereo(left, right, 12, 12);
  return masterStereo(left, right, 0.8);
}

function generateCounterTick() {
  const dur = 0.07;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const s = Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-t * 210);
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 0.4, 8);
  return masterStereo(left, right, 0.78);
}

function generatePunchlineSubTick() {
  const dur = 0.28;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 42 + 30 * Math.exp(-t * 22);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const s = Math.sin(phase) * Math.min(1, t / 0.008) * Math.exp(-t * 11);
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 2, 24);
  return masterStereo(left, right, 0.84);
}

// ============================================================================
// JanuaryGymCrowd Episode SFX (8 bespoke cast-iron, gym, weather & breath SFX)
// ============================================================================
function generatePlateClank() {
  const dur = 0.34;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 4400, 0.75);
  let pLow = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 82 + 64 * Math.exp(-t * 42);
    pLow += (2 * Math.PI * f) / SAMPLE_RATE;
    const iron =
      (Math.sin(2 * Math.PI * 520 * t) * 0.42 +
        Math.sin(2 * Math.PI * 1140 * t) * 0.34 +
        Math.sin(2 * Math.PI * 1980 * t) * 0.22 +
        Math.sin(2 * Math.PI * 3120 * t) * 0.12) *
      Math.exp(-t * 24);
    const thud = Math.sin(pLow) * Math.exp(-t * 20) * 0.68;
    const s = lp.process(iron) + thud;
    left[i] = s;
    right[i] = s;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.2, decay: 0.45, damp: 0.55 });
  applyEdgeFadesStereo(rev.left, rev.right, 0.8, 25);
  return masterStereo(rev.left, rev.right, 0.85);
}

function generatePlateUpgrade() {
  const dur = 0.46;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 3800, 0.7);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const clink =
      (Math.sin(2 * Math.PI * 640 * t) * 0.38 +
        Math.sin(2 * Math.PI * 1420 * t) * 0.28) *
      Math.exp(-t * 32);
    // Warm golden fifth chime (D5 + A5)
    const chime =
      (Math.sin(2 * Math.PI * 587.33 * t) * 0.5 +
        Math.sin(2 * Math.PI * 880.0 * t) * 0.38) *
      Math.min(1, t / 0.01) *
      Math.exp(-t * 7.5);
    const s = lp.process(clink + chime * 0.7);
    left[i] = s * 0.97;
    right[i] = s * 1.03;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.28, decay: 0.56, damp: 0.52 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 40);
  return masterStereo(rev.left, rev.right, 0.84);
}

function generateMarkerScribble() {
  const dur = 0.38;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(1701);
  const bp = createBiquad("bandpass", 1850, 2.2);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const strokeEnv = Math.abs(Math.sin(2 * Math.PI * 7.5 * t)) ** 1.4;
    const env = Math.sin(Math.PI * (t / dur)) * strokeEnv;
    const s = bp.process(pink()) * env * 1.65;
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 6, 20);
  return masterStereo(left, right, 0.78);
}

function generateBackSnap() {
  const dur = 0.32;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(1801);
  const pinkR = createPinkNoise(1802);
  const bpL = createBiquad("bandpass", 3100, 1.1);
  const bpR = createBiquad("bandpass", 3600, 1.1);
  let pLow = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 85 + 50 * Math.exp(-t * 48);
    pLow += (2 * Math.PI * f) / SAMPLE_RATE;
    const thud = Math.sin(pLow) * Math.exp(-t * 24) * 0.82;
    const crack = Math.exp(-t * 75) + (t >= 0.022 ? Math.exp(-(t - 0.022) * 85) * 0.75 : 0);
    left[i] = thud + bpL.process(pinkL()) * crack * 1.5;
    right[i] = thud + bpR.process(pinkR()) * crack * 1.5;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.18, decay: 0.42, damp: 0.55 });
  applyEdgeFadesStereo(rev.left, rev.right, 0.6, 24);
  return masterStereo(rev.left, rev.right, 0.88);
}

function generateBarbellCrash() {
  const dur = 0.65;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(1901);
  const lp = createBiquad("lowpass", 2600, 0.75);
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    // Main heavy 68Hz floor thump
    const f1 = 42 + 48 * Math.exp(-t * 26);
    p1 += (2 * Math.PI * f1) / SAMPLE_RATE;
    let s = Math.sin(p1) * Math.exp(-t * 9.5) * 1.0;
    // Metallic iron ring + rattle
    s +=
      (Math.sin(2 * Math.PI * 340 * t) * 0.35 +
        Math.sin(2 * Math.PI * 785 * t) * 0.24 +
        pink() * 0.55) *
      Math.exp(-t * 15);
    // Secondary bounce at 165ms
    if (t >= 0.165) {
      const dt = t - 0.165;
      p2 += (2 * Math.PI * (48 + 34 * Math.exp(-dt * 32))) / SAMPLE_RATE;
      s += (Math.sin(p2) * 0.5 + Math.sin(2 * Math.PI * 520 * dt) * 0.2) * Math.exp(-dt * 16);
    }
    const out = lp.process(s);
    left[i] = out;
    right[i] = out;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.24, decay: 0.52, damp: 0.58 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 45);
  return masterStereo(rev.left, rev.right, 0.88);
}

function generateDustPoof() {
  const dur = 0.36;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2001);
  const pinkR = createPinkNoise(2002);
  const lpL = createBiquad("lowpass", 620, 0.7);
  const lpR = createBiquad("lowpass", 650, 0.7);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.sin(Math.PI * Math.min(1, t / 0.08)) * Math.exp(-t * 9);
    left[i] = lpL.process(pinkL()) * env * 1.8;
    right[i] = lpR.process(pinkR()) * env * 1.8;
  }
  applyEdgeFadesStereo(left, right, 5, 35);
  return masterStereo(left, right, 0.76);
}

function generateWeatherShift() {
  const dur = 0.66;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2101);
  const pinkR = createPinkNoise(2102);
  const bpL = createBiquad("bandpass", 420, 0.9);
  const bpR = createBiquad("bandpass", 450, 0.9);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) ** 1.4;
    const cf = 260 + 780 * env;
    bpL.setParams(cf, 0.9);
    bpR.setParams(cf * 1.05, 0.9);
    left[i] = bpL.process(pinkL()) * env * 1.7;
    right[i] = bpR.process(pinkR()) * env * 1.7;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.26, decay: 0.56, damp: 0.58 });
  applyEdgeFadesStereo(rev.left, rev.right, 12, 55);
  return masterStereo(rev.left, rev.right, 0.78);
}

function generateBreathExhale() {
  const dur = 0.85;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2201);
  const pinkR = createPinkNoise(2202);
  const bpL = createBiquad("bandpass", 580, 0.85);
  const bpR = createBiquad("bandpass", 610, 0.85);
  const lpL = createBiquad("lowpass", 1500, 0.7);
  const lpR = createBiquad("lowpass", 1500, 0.7);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) ** 1.25;
    const cf = 680 - 340 * p;
    bpL.setParams(cf, 0.85);
    bpR.setParams(cf * 1.04, 0.85);
    left[i] = lpL.process(bpL.process(pinkL())) * env * 1.8;
    right[i] = lpR.process(bpR.process(pinkR())) * env * 1.8;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.25, decay: 0.55, damp: 0.64 });
  applyEdgeFadesStereo(rev.left, rev.right, 14, 65);
  return masterStereo(rev.left, rev.right, 0.76);
}

// ============================================================================
// Interactive Micro-Physics SFX (strain_creak, slip_warning, dust_puff, delta_pop, recovery_breath)
// ============================================================================
function generateStrainCreak() {
  const dur = 0.65;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2301);
  const pinkR = createPinkNoise(2302);
  const bpL = createBiquad("bandpass", 180, 2.4);
  const bpR = createBiquad("bandpass", 195, 2.4);
  let humPhase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const cf = 140 + 240 * p; // 140Hz -> 380Hz rising strain
    bpL.setParams(cf, 2.4);
    bpR.setParams(cf * 1.04, 2.4);
    // Creaking grain modulation + rising low tension hum
    const creakMod = 0.65 + 0.35 * Math.sin(2 * Math.PI * (14 + 18 * p) * t);
    humPhase += (2 * Math.PI * (68 + 26 * p)) / SAMPLE_RATE;
    const hum = (Math.sin(humPhase) * 0.65 + Math.sin(humPhase * 2) * 0.25) * 0.32;
    const env = Math.sin(Math.PI * Math.min(1, p / 0.14)) * (0.45 + 0.55 * p) * Math.min(1, (dur - t) / 0.08);
    left[i] = (bpL.process(pinkL()) * 1.65 * creakMod + hum) * env;
    right[i] = (bpR.process(pinkR()) * 1.65 * creakMod + hum) * env;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.16, decay: 0.4, damp: 0.72 });
  applyEdgeFadesStereo(rev.left, rev.right, 10, 45);
  return masterStereo(rev.left, rev.right, 0.78);
}

function generateSlipWarning() {
  const dur = 0.18;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 1800, 0.8);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const freq = 520 - 180 * Math.pow(p, 0.75); // 520Hz -> 340Hz sharp warning drop
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.006) * Math.exp(-t * 16.5);
    const body = Math.sin(phase) * 0.78 + Math.sin(phase * 1.5) * 0.24 + Math.sin(phase * 2) * 0.14;
    const out = lp.process(body) * env;
    left[i] = out;
    right[i] = out * 0.96;
  }
  applyEdgeFadesStereo(left, right, 2, 18);
  return masterStereo(left, right, 0.8);
}

function generateDustPuff() {
  const dur = 0.16;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2401);
  const pinkR = createPinkNoise(2402);
  const lpL = createBiquad("lowpass", 180, 0.85);
  const lpR = createBiquad("lowpass", 185, 0.85);
  let thumpPhase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const cutoff = 180 - 115 * p; // 180Hz -> 65Hz soft landing
    lpL.setParams(cutoff, 0.85);
    lpR.setParams(cutoff * 1.03, 0.85);
    thumpPhase += (2 * Math.PI * (120 - 60 * p)) / SAMPLE_RATE;
    const thump = Math.sin(thumpPhase) * Math.exp(-t * 28) * 0.55;
    const env = Math.min(1, t / 0.008) * Math.exp(-t * 18);
    left[i] = lpL.process(pinkL()) * env * 2.1 + thump;
    right[i] = lpR.process(pinkR()) * env * 2.1 + thump;
  }
  applyEdgeFadesStereo(left, right, 3, 20);
  return masterStereo(left, right, 0.78);
}

function generateDeltaPop() {
  const dur = 0.1;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let phase = 0;

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const freq = 780 + 340 * Math.pow(p, 0.65); // 780Hz -> 1120Hz crisp elegant pop
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    // Soft sine + subtle triangle overtone
    const tri = (2 / Math.PI) * Math.asin(Math.sin(phase));
    const tone = Math.sin(phase) * 0.72 + tri * 0.28;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 36);
    left[i] = tone * env;
    right[i] = tone * env;
  }
  applyEdgeFadesStereo(left, right, 2, 12);
  return masterStereo(left, right, 0.72);
}

function generateRecoveryBreath() {
  const dur = 0.55;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2501);
  const pinkR = createPinkNoise(2502);
  const bpL = createBiquad("bandpass", 480, 0.9);
  const bpR = createBiquad("bandpass", 505, 0.9);
  const lpL = createBiquad("lowpass", 1550, 0.7);
  const lpR = createBiquad("lowpass", 1550, 0.7);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let env = 0;
    let cf = 480;
    if (t < 0.22) {
      // Quick grounding inhale (0..0.22s)
      const p = t / 0.22;
      env = Math.sin(Math.PI * p) ** 1.4 * 0.72;
      cf = 380 + 420 * p;
    } else if (t >= 0.25) {
      // Steady releasing exhale (0.25..0.55s)
      const p = (t - 0.25) / 0.3;
      env = Math.sin(Math.PI * p) ** 1.3 * 0.95;
      cf = 700 - 340 * p;
    }
    bpL.setParams(cf, 0.9);
    bpR.setParams(cf * 1.04, 0.9);
    left[i] = lpL.process(bpL.process(pinkL())) * env * 1.85;
    right[i] = lpR.process(bpR.process(pinkR())) * env * 1.85;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.22, decay: 0.48, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 10, 42);
  return masterStereo(rev.left, rev.right, 0.76);
}

// ============================================================================
// BuildFromStones Episode-Specific Stereo SFX Recipes
// ============================================================================
function generateFootstepGroup() {
  const dur = 0.36;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2601);
  const lp = createBiquad("lowpass", 240, 0.85);
  const taps = [0.02, 0.08, 0.16, 0.24];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;
    for (const tap of taps) {
      const dt = t - tap;
      if (dt >= 0 && dt < 0.08) {
        const env = Math.min(1, dt / 0.004) * Math.exp(-dt * 42);
        s += (Math.sin(2 * Math.PI * (95 - 40 * dt) * dt) * 0.65 + pink() * 0.45) * env;
      }
    }
    const out = lp.process(s);
    left[i] = out;
    right[i] = out * 0.94;
  }
  applyEdgeFadesStereo(left, right, 3, 25);
  return masterStereo(left, right, 0.74);
}

function generateCrowdScoff() {
  const dur = 0.35;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2611);
  const pinkR = createPinkNoise(2612);
  const bpL = createBiquad("bandpass", 520, 1.3);
  const bpR = createBiquad("bandpass", 590, 1.3);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const pulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * 11 * t);
    const env = Math.sin(Math.PI * (t / dur)) ** 1.1 * (0.45 + 0.55 * pulse);
    left[i] = bpL.process(pinkL()) * env * 1.9;
    right[i] = bpR.process(pinkR()) * env * 1.9;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.2, decay: 0.42, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 6, 30);
  return masterStereo(rev.left, rev.right, 0.76);
}

function generateCrowdMurmurStop() {
  const dur = 0.25;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2621);
  const pinkR = createPinkNoise(2622);
  const bpL = createBiquad("bandpass", 550, 1.1);
  const bpR = createBiquad("bandpass", 530, 1.1);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const cf = 550 - 430 * p;
    bpL.setParams(cf, 1.1);
    bpR.setParams(cf * 1.03, 1.1);
    const env = Math.pow(1 - p, 1.8);
    left[i] = bpL.process(pinkL()) * env * 1.8;
    right[i] = bpR.process(pinkR()) * env * 1.8;
  }
  applyEdgeFadesStereo(left, right, 3, 25);
  return masterStereo(left, right, 0.74);
}

function generateStoneWhoosh() {
  const dur = 0.18;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2631);
  const pinkR = createPinkNoise(2632);
  const bpL = createBiquad("bandpass", 700, 1.6);
  const bpR = createBiquad("bandpass", 720, 1.6);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const cf = 700 - 380 * p;
    bpL.setParams(cf, 1.6);
    bpR.setParams(cf * 1.03, 1.6);
    const env = Math.sin(Math.PI * p) ** 1.2;
    left[i] = bpL.process(pinkL()) * env * 1.9;
    right[i] = bpR.process(pinkR()) * env * 1.9;
  }
  applyEdgeFadesStereo(left, right, 3, 18);
  return masterStereo(left, right, 0.76);
}

function generateStoneHit() {
  const dur = 0.22;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2641);
  const gritBp = createBiquad("bandpass", 2800, 1.1);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 55 + 80 * Math.exp(-t * 36);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const thud = Math.sin(phase) * Math.min(1, t / 0.003) * Math.exp(-t * 22);
    const grit = t < 0.03 ? gritBp.process(pink()) * Math.exp(-t * 110) * 0.65 : 0;
    const s = Math.tanh((thud * 0.92 + grit) * 1.25);
    left[i] = s;
    right[i] = s * 0.96;
  }
  applyEdgeFadesStereo(left, right, 2, 22);
  return masterStereo(left, right, 0.84);
}

function generateStoneStack() {
  const dur = 0.26;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let clickPhase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 95 + 125 * Math.exp(-t * 48);
    clickPhase += (2 * Math.PI * f) / SAMPLE_RATE;
    const click = Math.sin(clickPhase) * Math.min(1, t / 0.003) * Math.exp(-t * 32) * 0.85;
    const chime =
      (Math.sin(2 * Math.PI * 660 * t) * 0.65 + Math.sin(2 * Math.PI * 990 * t) * 0.35) *
      Math.min(1, t / 0.008) *
      Math.exp(-t * 14) *
      0.16;
    left[i] = click + chime;
    right[i] = click * 0.97 + chime * 1.04;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.16, decay: 0.38, damp: 0.68 });
  applyEdgeFadesStereo(rev.left, rev.right, 2, 26);
  return masterStereo(rev.left, rev.right, 0.82);
}

function generateToolDrop() {
  const dur = 0.28;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const hits = [
    { t0: 0.0, amp: 0.9 },
    { t0: 0.075, amp: 0.55 },
  ];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;
    for (const h of hits) {
      const dt = t - h.t0;
      if (dt >= 0) {
        const env = Math.min(1, dt / 0.002) * Math.exp(-dt * 34) * h.amp;
        s += (Math.sin(2 * Math.PI * 1600 * dt) * 0.55 + Math.sin(2 * Math.PI * 2900 * dt) * 0.45) * env;
      }
    }
    left[i] = s;
    right[i] = s * 0.95;
  }
  applyEdgeFadesStereo(left, right, 2, 24);
  return masterStereo(left, right, 0.78);
}

function generateMegaphoneBlast() {
  const dur = 0.38;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const bp = createBiquad("bandpass", 1250, 1.15);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const saw1 = 2 * ((520 * t) % 1) - 1;
    const saw2 = 2 * ((780 * t) % 1) - 1;
    const raw = Math.tanh((saw1 * 0.65 + saw2 * 0.45) * 2.2);
    const env = Math.min(1, t / 0.015) * Math.min(1, (dur - t) / 0.06) * (0.85 + 0.15 * Math.sin(2 * Math.PI * 22 * t));
    const out = bp.process(raw) * env;
    left[i] = out;
    right[i] = out * 0.96;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.14, decay: 0.35, damp: 0.7 });
  applyEdgeFadesStereo(rev.left, rev.right, 4, 28);
  return masterStereo(rev.left, rev.right, 0.8);
}

function generateMegaphoneCrack() {
  const dur = 0.25;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2651);
  const bp = createBiquad("bandpass", 4200, 1.4);
  const spikes = [0.005, 0.032, 0.065];
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let crack = 0;
    for (const st of spikes) {
      const dt = t - st;
      if (dt >= 0 && dt < 0.025) {
        crack += bp.process(pink()) * Math.exp(-dt * 140) * 1.4;
      }
    }
    const ring = Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 16) * 0.45;
    left[i] = Math.tanh(crack + ring);
    right[i] = Math.tanh(crack * 0.95 + ring);
  }
  applyEdgeFadesStereo(left, right, 2, 22);
  return masterStereo(left, right, 0.84);
}

function generateMegaphoneShatter() {
  const dur = 0.55;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2661);
  const pinkR = createPinkNoise(2662);
  const hpL = createBiquad("bandpass", 5200, 1.2);
  const hpR = createBiquad("bandpass", 5800, 1.2);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const thud = Math.sin(2 * Math.PI * (110 - 50 * Math.min(1, t / 0.15)) * t) * Math.exp(-t * 18) * 0.55;
    const grainEnv = Math.exp(-t * 5.8) * (0.45 + 0.55 * Math.abs(Math.sin(2 * Math.PI * 38 * t)));
    left[i] = thud + hpL.process(pinkL()) * grainEnv * 1.3;
    right[i] = thud + hpR.process(pinkR()) * grainEnv * 1.3;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.22, decay: 0.46, damp: 0.62 });
  applyEdgeFadesStereo(rev.left, rev.right, 3, 45);
  return masterStereo(rev.left, rev.right, 0.84);
}

function generateBodyCollapse() {
  const dur = 0.32;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2671);
  const lp = createBiquad("lowpass", 260, 0.8);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 38 + 52 * Math.exp(-t * 24);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const thump = Math.sin(phase) * Math.min(1, t / 0.006) * Math.exp(-t * 13);
    const scrape = lp.process(pink()) * Math.exp(-t * 16) * 0.45;
    left[i] = thump * 0.9 + scrape;
    right[i] = thump * 0.9 + scrape * 0.94;
  }
  applyEdgeFadesStereo(left, right, 3, 30);
  return masterStereo(left, right, 0.84);
}

function generateKneeImpact() {
  const dur = 0.24;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 44 + 61 * Math.exp(-t * 32);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const s = Math.sin(phase) * Math.min(1, t / 0.004) * Math.exp(-t * 18);
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 2, 22);
  return masterStereo(left, right, 0.82);
}

function generateHeavyLiftRumble() {
  const dur = 0.5;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 220, 0.85);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const f = 55 + 33 * p;
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const saw = 2 * ((phase / (2 * Math.PI)) % 1) - 1;
    const env = Math.sin(Math.PI * p) ** 1.15;
    const out = lp.process(saw * 0.5 + Math.sin(phase) * 0.7) * env;
    left[i] = out;
    right[i] = out;
  }
  applyEdgeFadesStereo(left, right, 10, 40);
  return masterStereo(left, right, 0.78);
}

function generateTowerIgnite() {
  const dur = 1.2;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lpL = createBiquad("lowpass", 920, 0.75);
  const lpR = createBiquad("lowpass", 960, 0.75);
  const tri = (f, t) => (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * f * t));
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.18);
    const env = attack * Math.exp(-Math.max(0, t - 0.18) * 2.8);
    const chord = tri(196, t) * 0.45 + tri(294, t) * 0.35 + tri(392, t) * 0.28;
    const sub = Math.sin(2 * Math.PI * 90 * t) * 0.32 * env;
    left[i] = lpL.process(chord) * env + sub;
    right[i] = lpR.process(chord * 0.98 + tri(392.8, t) * 0.08) * env + sub;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.3, decay: 0.65, damp: 0.58 });
  applyEdgeFadesStereo(rev.left, rev.right, 14, 90);
  return masterStereo(rev.left, rev.right, 0.82);
}

// ============================================================================
// StopWaitingForMonday Clean Minimalist SFX Recipes
// ============================================================================
function generateBubblePop() {
  const dur = 0.065;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const freq = 380 + 260 * Math.pow(p, 0.7);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.sin(Math.PI * Math.min(1, p / 0.25)) * Math.exp(-t * 48);
    const s = Math.sin(phase) * env;
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 2, 10);
  return masterStereo(left, right, 0.72);
}

function generateDayTick() {
  const dur = 0.045;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2701);
  const bp = createBiquad("bandpass", 1100, 2.2);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.002) * Math.exp(-t * 95);
    const s = (Math.sin(2 * Math.PI * 1100 * t) * 0.68 + bp.process(pink()) * 0.65) * env;
    left[i] = s;
    right[i] = s * 0.96;
  }
  applyEdgeFadesStereo(left, right, 1, 8);
  return masterStereo(left, right, 0.74);
}

function generateSlipThud() {
  const dur = 0.16;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2711);
  const lp = createBiquad("lowpass", 320, 0.8);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 65 + 75 * Math.exp(-t * 28);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 22);
    const s = (Math.sin(phase) * 0.85 + lp.process(pink()) * 0.5) * env;
    left[i] = s;
    right[i] = s * 0.96;
  }
  applyEdgeFadesStereo(left, right, 2, 18);
  return masterStereo(left, right, 0.84);
}

function generateStampX() {
  const dur = 0.085;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2721);
  const bp = createBiquad("bandpass", 340, 1.5);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 42);
    const buzz = Math.tanh(Math.sin(2 * Math.PI * 220 * t) * 1.8) * 0.55;
    const s = (buzz + bp.process(pink()) * 0.9) * env;
    left[i] = s;
    right[i] = s * 0.95;
  }
  applyEdgeFadesStereo(left, right, 2, 12);
  return masterStereo(left, right, 0.76);
}

function generateBreathIn() {
  const dur = 0.48;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2731);
  const pinkR = createPinkNoise(2732);
  const bpL = createBiquad("bandpass", 420, 0.9);
  const bpR = createBiquad("bandpass", 445, 0.9);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) ** 1.35;
    const cf = 320 + 380 * Math.sin(Math.PI * p);
    bpL.setParams(cf, 0.9);
    bpR.setParams(cf * 1.04, 0.9);
    left[i] = bpL.process(pinkL()) * env * 1.85;
    right[i] = bpR.process(pinkR()) * env * 1.85;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.2, decay: 0.44, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 10, 38);
  return masterStereo(rev.left, rev.right, 0.76);
}

function generateStampSlam() {
  const dur = 0.22;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2741);
  const bp = createBiquad("bandpass", 900, 1.3);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 55 + 45 * Math.exp(-t * 36);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const sub = Math.sin(phase) * Math.min(1, t / 0.003) * Math.exp(-t * 16) * 0.92;
    const slap = bp.process(pink()) * Math.exp(-t * 68) * 1.1;
    const s = Math.tanh((sub + slap) * 1.25);
    left[i] = s;
    right[i] = s * 0.97;
  }
  applyEdgeFadesStereo(left, right, 2, 22);
  return masterStereo(left, right, 0.86);
}

function generateStepSteady() {
  const dur = 0.055;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2751);
  const lp = createBiquad("lowpass", 280, 0.85);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    phase += (2 * Math.PI * (190 - 95 * (t / dur))) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.003) * Math.exp(-t * 78);
    const s = (Math.sin(phase) * 0.72 + lp.process(pink()) * 0.55) * env;
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 1, 10);
  return masterStereo(left, right, 0.72);
}

// Concrete Action SFX (rep_lift, whoosh_drop, dumbbell_drop, couch_plop, swipe_reject, rewind_snap)
function generateRepLift() {
  const dur = 0.2;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2801);
  const bp = createBiquad("bandpass", 420, 1.4);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const f = 180 + 160 * p;
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const env = Math.sin(Math.PI * p) ** 1.25;
    const s = (Math.sin(phase) * 0.45 + bp.process(pink()) * 0.95) * env;
    left[i] = s;
    right[i] = s * 0.97;
  }
  applyEdgeFadesStereo(left, right, 4, 22);
  return masterStereo(left, right, 0.74);
}

function generateWhooshDrop() {
  const dur = 0.2;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2811);
  const pinkR = createPinkNoise(2812);
  const bpL = createBiquad("bandpass", 920, 1.3);
  const bpR = createBiquad("bandpass", 960, 1.3);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const cf = 920 - 640 * p;
    bpL.setParams(cf, 1.3);
    bpR.setParams(cf * 1.03, 1.3);
    const env = Math.sin(Math.PI * p) ** 1.1;
    left[i] = bpL.process(pinkL()) * env * 1.85;
    right[i] = bpR.process(pinkR()) * env * 1.85;
  }
  applyEdgeFadesStereo(left, right, 3, 20);
  return masterStereo(left, right, 0.76);
}

function generateDumbbellDrop() {
  const dur = 0.34;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    let s = 0;
    // Main heavy iron thud + metallic clank
    const f1 = 58 + 72 * Math.exp(-t * 30);
    p1 += (2 * Math.PI * f1) / SAMPLE_RATE;
    s += Math.sin(p1) * Math.min(1, t / 0.003) * Math.exp(-t * 16) * 0.85;
    s += Math.sin(2 * Math.PI * 1240 * t) * Math.exp(-t * 42) * 0.28;
    // Secondary bounce at 110ms
    if (t >= 0.11) {
      const dt = t - 0.11;
      const f2 = 70 + 50 * Math.exp(-dt * 36);
      p2 += (2 * Math.PI * f2) / SAMPLE_RATE;
      s += (Math.sin(p2) * 0.45 + Math.sin(2 * Math.PI * 1380 * dt) * 0.16) * Math.exp(-dt * 26);
    }
    const out = Math.tanh(s * 1.15);
    left[i] = out;
    right[i] = out * 0.96;
  }
  applyEdgeFadesStereo(left, right, 2, 26);
  return masterStereo(left, right, 0.84);
}

function generateCouchPlop() {
  const dur = 0.28;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(2821);
  const lp = createBiquad("lowpass", 190, 0.8);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const f = 46 + 44 * Math.exp(-t * 20);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.015) * Math.exp(-t * 12);
    const s = (Math.sin(phase) * 0.72 + lp.process(pink()) * 0.85) * env;
    left[i] = s;
    right[i] = s * 0.95;
  }
  applyEdgeFadesStereo(left, right, 4, 28);
  return masterStereo(left, right, 0.8);
}

function generateSwipeReject() {
  const dur = 0.22;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(2831);
  const pinkR = createPinkNoise(2832);
  const bpL = createBiquad("bandpass", 520, 1.5);
  const bpR = createBiquad("bandpass", 560, 1.5);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const cf = 420 + 1350 * Math.pow(p, 0.65);
    bpL.setParams(cf, 1.5);
    bpR.setParams(cf * 1.04, 1.5);
    phase += (2 * Math.PI * (340 + 380 * p)) / SAMPLE_RATE;
    const env = Math.sin(Math.PI * p) ** 1.15;
    left[i] = (bpL.process(pinkL()) * 1.55 + Math.sin(phase) * 0.25) * env;
    right[i] = (bpR.process(pinkR()) * 1.55 + Math.sin(phase) * 0.25) * env;
  }
  applyEdgeFadesStereo(left, right, 2, 20);
  return masterStereo(left, right, 0.8);
}

function generateRewindSnap() {
  const dur = 0.32;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    // Fast reverse zip sweep + sharp snap lock at end
    const f = 680 - 440 * Math.pow(p, 0.8);
    phase += (2 * Math.PI * f) / SAMPLE_RATE;
    const zip = Math.sin(phase) * Math.sin(Math.PI * p) * 0.65;
    const snap = t > 0.23 ? Math.sin(2 * Math.PI * 120 * (t - 0.23)) * Math.exp(-(t - 0.23) * 45) * 0.9 : 0;
    left[i] = Math.tanh((zip + snap) * 1.15);
    right[i] = Math.tanh((zip * 0.96 + snap) * 1.15);
  }
  applyEdgeFadesStereo(left, right, 3, 22);
  return masterStereo(left, right, 0.82);
}

// ============================================================================
// FourEasyPayments — Strict Anti-Cartoon Dry Editorial SFX & 120 BPM F-Minor Pulse BGM
// ============================================================================

function createBrownNoise(seed) {
  const rand = createRng(seed);
  let last = 0;
  return () => {
    const white = rand() * 2 - 1;
    last = (last + 0.025 * white) / 1.025;
    return last * 3.4;
  };
}

function generateSfxBoulderThud() {
  // Low-pass filtered brown noise (90Hz cutoff, 65ms decay) + tight 55Hz sine transient (40ms)
  const dur = 0.22;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const brownL = createBrownNoise(3101);
  const brownR = createBrownNoise(3102);
  const lpL = createBiquad("lowpass", 90, 0.75);
  const lpR = createBiquad("lowpass", 92, 0.75);
  const gritBp = createBiquad("bandpass", 280, 1.2);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.002);
    const sub = Math.sin(2 * Math.PI * 55 * t) * Math.exp(-t / 0.04) * attack * 0.95;
    const thudEnv = Math.exp(-t / 0.065) * attack;
    const grit = gritBp.process(brownL()) * Math.exp(-t / 0.025) * 0.25;
    left[i] = sub + lpL.process(brownL()) * thudEnv * 1.45 + grit;
    right[i] = sub + lpR.process(brownR()) * thudEnv * 1.45 + grit * 0.9;
  }
  applyEdgeFadesStereo(left, right, 1, 22);
  return masterStereo(left, right, 0.86);
}

function generateSfxPebbleSplit() {
  // 4 micro-staggered (18ms apart) HPF crisp ceramic clicks (2.8kHz, 25ms decay), zero pitch-up
  const dur = 0.18;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rand = createRng(3111);
  const hp = createBiquad("highpass", 2800, 0.85);
  const bp = createBiquad("bandpass", 3150, 1.8);
  const offsets = [0.0, 0.018, 0.036, 0.054];
  const pans = [-0.22, 0.18, -0.14, 0.24];

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const white = rand() * 2 - 1;
    const filtered = hp.process(white) * 0.6 + bp.process(white) * 0.8;
    let sL = 0;
    let sR = 0;
    for (let k = 0; k < offsets.length; k++) {
      const dt = t - offsets[k];
      if (dt >= 0 && dt < 0.06) {
        const env = Math.min(1, dt / 0.001) * Math.exp(-dt / 0.014);
        const ceramic =
          (Math.sin(2 * Math.PI * (2820 + k * 90) * dt) * 0.42 +
            Math.sin(2 * Math.PI * (4180 - k * 110) * dt) * 0.24 +
            filtered * 0.85) *
          env *
          (1 - k * 0.08);
        const pan = pans[k];
        sL += ceramic * (0.5 - pan * 0.5);
        sR += ceramic * (0.5 + pan * 0.5);
      }
    }
    left[i] = sL;
    right[i] = sR;
  }
  applyEdgeFadesStereo(left, right, 0.5, 16);
  return masterStereo(left, right, 0.8);
}

function generateSfxPebbleTap() {
  const dur = 0.1;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pink = createPinkNoise(3121);
  const bp = createBiquad("bandpass", 2300, 2.0);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.001) * Math.exp(-t / 0.018);
    const s =
      (Math.sin(2 * Math.PI * 1920 * t) * 0.48 +
        Math.sin(2 * Math.PI * 3140 * t) * 0.25 +
        bp.process(pink()) * 1.1) *
      env;
    left[i] = s;
    right[i] = s * 0.96;
  }
  applyEdgeFadesStereo(left, right, 0.5, 12);
  return masterStereo(left, right, 0.78);
}

function generateSfxCoinDrop(isFinal = false) {
  // Clean metallic harmonic ping (3.4kHz + 5.1kHz, 70ms decay; final adds warm fifth 180ms)
  const dur = isFinal ? 0.34 : 0.18;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const lp = createBiquad("lowpass", 6400, 0.7);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.0015);
    const env = attack * Math.exp(-t / (isFinal ? 0.095 : 0.048));
    const ping =
      (Math.sin(2 * Math.PI * 3400 * t) * 0.58 +
        Math.sin(2 * Math.PI * 5100 * t) * 0.34 +
        Math.sin(2 * Math.PI * 1700 * t) * 0.18) *
      env;
    const fifth = isFinal
      ? (Math.sin(2 * Math.PI * 1046.5 * t) * 0.34 +
          Math.sin(2 * Math.PI * 1567.98 * t) * 0.26) *
        Math.min(1, t / 0.006) *
        Math.exp(-t / 0.18)
      : 0;
    const s = lp.process(ping + fifth);
    left[i] = s;
    right[i] = s * (isFinal ? 0.98 : 0.95);
  }
  const rev = applyStereoReverb(left, right, {
    wet: isFinal ? 0.22 : 0.1,
    decay: isFinal ? 0.48 : 0.3,
    damp: 0.5,
  });
  applyEdgeFadesStereo(rev.left, rev.right, 0.5, 22);
  return masterStereo(rev.left, rev.right, 0.82);
}

function generateSfxSwatImpact() {
  // Band-pass white noise (700Hz-2.2kHz, 55ms envelope) + dry tactile palm thump
  const dur = 0.16;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rand = createRng(3141);
  const bp = createBiquad("bandpass", 1350, 0.9);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.003) * Math.exp(-t / 0.042);
    const air = bp.process(rand() * 2 - 1) * env * 1.1;
    const palm = Math.sin(2 * Math.PI * 145 * t) * Math.exp(-t / 0.028) * 0.65;
    left[i] = air + palm;
    right[i] = air * 0.92 + palm;
  }
  applyEdgeFadesStereo(left, right, 1, 18);
  return masterStereo(left, right, 0.82);
}

function generateSfxAirSwish() {
  const dur = 0.22;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rand = createRng(3151);
  const bpL = createBiquad("bandpass", 1200, 1.0);
  const bpR = createBiquad("bandpass", 1280, 1.0);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) ** 1.3;
    const cf = 720 + 1380 * Math.sin(Math.PI * p);
    bpL.setParams(cf, 1.0);
    bpR.setParams(cf * 1.04, 1.0);
    const w = rand() * 2 - 1;
    left[i] = bpL.process(w) * env;
    right[i] = bpR.process(w) * env;
  }
  applyEdgeFadesStereo(left, right, 3, 24);
  return masterStereo(left, right, 0.76);
}

function generateSfxBoulderFuse() {
  // Layered 42Hz sub-bass transient (180ms) + 400Hz BPF stone grit (80ms) + crisp lock
  const dur = 0.36;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(3161);
  const pinkR = createPinkNoise(3162);
  const gritL = createBiquad("bandpass", 400, 1.3);
  const gritR = createBiquad("bandpass", 430, 1.3);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.004);
    const sub = Math.sin(2 * Math.PI * 42 * t) * Math.exp(-t / 0.16) * attack * 1.05;
    const clack = Math.sin(2 * Math.PI * 168 * t) * Math.exp(-t / 0.025) * 0.45;
    const gritEnv = Math.exp(-t / 0.08) * attack;
    left[i] = sub + clack + gritL.process(pinkL()) * gritEnv * 1.3;
    right[i] = sub + clack + gritR.process(pinkR()) * gritEnv * 1.3;
  }
  applyEdgeFadesStereo(left, right, 1.5, 32);
  return masterStereo(left, right, 0.86);
}

function generateSfxAvalancheHit() {
  // Heavy 42Hz sub-bass transient (220ms) + 400Hz stone grit (110ms) + tight matte impact
  const dur = 0.44;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const brownL = createBrownNoise(3171);
  const brownR = createBrownNoise(3172);
  const gritL = createBiquad("bandpass", 400, 1.1);
  const gritR = createBiquad("bandpass", 420, 1.1);
  const lpSub = createBiquad("lowpass", 110, 0.8);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.002);
    const sub = Math.sin(2 * Math.PI * 42 * t) * Math.exp(-t / 0.19) * attack * 1.2;
    const body = Math.sin(2 * Math.PI * 76 * t) * Math.exp(-t / 0.06) * attack * 0.72;
    const rumble = lpSub.process(brownL()) * Math.exp(-t / 0.15) * 1.1;
    const gritEnv = Math.exp(-t / 0.095) * attack;
    left[i] = sub + body + rumble + gritL.process(brownL()) * gritEnv * 1.35;
    right[i] = sub + body + rumble + gritR.process(brownR()) * gritEnv * 1.35;
  }
  const rev = applyStereoReverb(left, right, { wet: 0.16, decay: 0.45, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 1, 40);
  return masterStereo(rev.left, rev.right, 0.88);
}

function generateSfxStampSlamDry() {
  // Crisp punchy low-mid thwack (130Hz, 45ms) + tight paper snap (3.5kHz, 15ms)
  const dur = 0.22;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rand = createRng(3181);
  const hpSnap = createBiquad("bandpass", 3500, 1.5);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.0015);
    const thwack = Math.sin(2 * Math.PI * 130 * t) * Math.exp(-t / 0.045) * attack * 1.0;
    const sub = Math.sin(2 * Math.PI * 62 * t) * Math.exp(-t / 0.055) * attack * 0.72;
    const snap = hpSnap.process(rand() * 2 - 1) * Math.exp(-t / 0.015) * attack * 1.25;
    left[i] = thwack + sub + snap;
    right[i] = thwack + sub + snap * 0.94;
  }
  applyEdgeFadesStereo(left, right, 0.8, 22);
  return masterStereo(left, right, 0.88);
}

function generateSfxPunchlineDrop() {
  // Deep cinematic sub-drop (38Hz, 320ms smooth exponential decay, zero cartoon pitch-slide)
  const dur = 0.52;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const brown = createBrownNoise(3191);
  const lp = createBiquad("lowpass", 120, 0.75);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.005);
    const sub = Math.sin(2 * Math.PI * 38 * t) * Math.exp(-t / 0.26) * attack * 1.15;
    const harm = Math.sin(2 * Math.PI * 76 * t) * Math.exp(-t / 0.14) * attack * 0.35;
    const air = lp.process(brown()) * Math.exp(-t / 0.18) * 0.6;
    left[i] = sub + harm + air;
    right[i] = sub + harm + air * 0.95;
  }
  applyEdgeFadesStereo(left, right, 2, 55);
  return masterStereo(left, right, 0.86);
}

function generateDryClick(freq, seed) {
  // Dry 18ms mechanical wood/metal micro-click (1.6kHz-2.4kHz)
  const dur = 0.08;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const rand = createRng(seed);
  const bp = createBiquad("bandpass", freq, 2.2);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.0008) * Math.exp(-t / 0.014);
    const s =
      (Math.sin(2 * Math.PI * freq * t) * 0.52 +
        Math.sin(2 * Math.PI * (freq * 0.5) * t) * 0.28 +
        bp.process(rand() * 2 - 1) * 0.95) *
      env;
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 0.4, 10);
  return masterStereo(left, right, 0.78);
}

function generateSfxBagRustle() {
  const dur = 0.15;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(3201);
  const pinkR = createPinkNoise(3202);
  const bpL = createBiquad("bandpass", 1900, 1.3);
  const bpR = createBiquad("bandpass", 2150, 1.3);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env =
      Math.min(1, t / 0.008) *
      Math.exp(-t / 0.048) *
      (0.75 + 0.25 * Math.sin(2 * Math.PI * 38 * t));
    left[i] = bpL.process(pinkL()) * env * 1.4;
    right[i] = bpR.process(pinkR()) * env * 1.4;
  }
  applyEdgeFadesStereo(left, right, 2, 20);
  return masterStereo(left, right, 0.76);
}

function generateSfxSubRumbleSoft() {
  const dur = 0.44;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const brown = createBrownNoise(3211);
  const lp = createBiquad("lowpass", 95, 0.8);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) ** 1.4;
    const s = (Math.sin(2 * Math.PI * 48 * t) * 0.7 + lp.process(brown()) * 0.9) * env;
    left[i] = s;
    right[i] = s * 0.96;
  }
  applyEdgeFadesStereo(left, right, 8, 40);
  return masterStereo(left, right, 0.74);
}

function generateSfxBreathCalm() {
  const dur = 0.54;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(3221);
  const pinkR = createPinkNoise(3222);
  const bpL = createBiquad("bandpass", 560, 0.9);
  const bpR = createBiquad("bandpass", 590, 0.9);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.sin(Math.PI * p) ** 1.3;
    const cf = 720 - 320 * p;
    bpL.setParams(cf, 0.9);
    bpR.setParams(cf * 1.03, 0.9);
    left[i] = bpL.process(pinkL()) * env * 1.6;
    right[i] = bpR.process(pinkR()) * env * 1.6;
  }
  applyEdgeFadesStereo(left, right, 10, 45);
  return masterStereo(left, right, 0.72);
}

function generateSfxCleanFootstep() {
  const dur = 0.08;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const brown = createBrownNoise(3231);
  const bp = createBiquad("bandpass", 320, 1.2);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.018);
    const s = (Math.sin(2 * Math.PI * 98 * t) * 0.65 + bp.process(brown()) * 1.2) * env;
    left[i] = s;
    right[i] = s;
  }
  applyEdgeFadesStereo(left, right, 0.5, 12);
  return masterStereo(left, right, 0.76);
}

function generateSfxLoopRiser() {
  const dur = 0.42;
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  const pinkL = createPinkNoise(3241);
  const pinkR = createPinkNoise(3242);
  const bpL = createBiquad("bandpass", 400, 1.1);
  const bpR = createBiquad("bandpass", 420, 1.1);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / dur;
    const env = Math.pow(p, 1.8) * (1 - Math.max(0, (p - 0.92) / 0.08));
    const cf = 360 + 1400 * p;
    bpL.setParams(cf, 1.1);
    bpR.setParams(cf * 1.03, 1.1);
    left[i] = bpL.process(pinkL()) * env * 1.5;
    right[i] = bpR.process(pinkR()) * env * 1.5;
  }
  applyEdgeFadesStereo(left, right, 6, 12);
  return masterStereo(left, right, 0.74);
}

// ============================================================================
// bgm_bnpl_pulse_120bpm.wav — Driving 120 BPM F-Minor Minimal Dark Bass Pulse
// Active from t=0.0s, muffled sub-kick beats 1 & 3, muted rhythmic synth arp, ZERO lo-fi piano
// ============================================================================
function generateBgmBnplPulse() {
  const bpm = 120;
  const beatDur = 60 / bpm; // 0.5s
  const dur = 28.0; // 56 beats = 1680f @ 60fps
  const len = Math.floor(dur * SAMPLE_RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);

  const pinkL = createPinkNoise(3301);
  const pinkR = createPinkNoise(3302);
  const hatHpL = createBiquad("highpass", 5200, 0.9);
  const hatHpR = createBiquad("highpass", 5600, 0.9);
  const bassLp = createBiquad("lowpass", 240, 0.85);
  const arpLpL = createBiquad("lowpass", 1180, 1.1);
  const arpLpR = createBiquad("lowpass", 1240, 1.1);
  const padLp = createBiquad("lowpass", 460, 0.7);

  // F minor dark minimal harmonic cycle (4 bars = 16 beats = 8.0s):
  // Bar 0: Fm (F1=43.65) | Bar 1: Fm | Bar 2: Db (Db2=69.30) | Bar 3: Eb/C (Eb2=77.78 -> C2=65.41)
  const bars = [
    { sub: 43.65, arp: [174.61, 207.65, 261.63, 207.65, 174.61, 261.63, 311.13, 261.63] }, // Fm
    { sub: 43.65, arp: [174.61, 207.65, 261.63, 311.13, 261.63, 207.65, 196.0, 207.65] }, // Fm9
    { sub: 69.3, arp: [138.59, 174.61, 207.65, 261.63, 207.65, 174.61, 261.63, 207.65] }, // Dbmaj7
    { sub: 65.41, arp: [155.56, 196.0, 233.08, 261.63, 196.0, 233.08, 261.63, 196.0] }, // Eb -> Cm
  ];

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const beatFloat = t / beatDur;
    const beatIndex = Math.floor(beatFloat);
    const beatPos = beatFloat - beatIndex;
    const barIndex = Math.floor(beatIndex / 4);
    const bar = bars[barIndex % bars.length];

    // Intensity curve across 28s: active from f0, tighter hats in Scene 6 (19-23s), warm payoff swell 23.75-27s
    const inCrisis = t >= 19.0 && t < 23.0;
    const inPayoff = t >= 23.75 && t < 27.2;

    // 1. Crisp muffled sub-kick on beats 1 & 3 (every even beat; plus subtle 4-on-the-floor drive in crisis/payoff)
    let kick = 0;
    let sidechain = 1;
    const kickHit = inPayoff ? true : beatIndex % 2 === 0;
    if (kickHit) {
      const kt = beatPos * beatDur;
      const kFreq = 40 + 78 * Math.exp(-kt * 36);
      const kEnv = Math.min(1, kt / 0.003) * Math.exp(-kt * 12.5);
      kick = Math.sin(2 * Math.PI * kFreq * kt) * kEnv * (inPayoff ? 0.68 : 0.56);
      sidechain = Math.min(1, 0.42 + beatPos * 2.4);
    }

    // 2. Driving 8th-note dark F-minor bass pulse (constant forward momentum from Frame 0!)
    const eighthFloat = beatFloat * 2;
    const eighthPos = eighthFloat - Math.floor(eighthFloat);
    const pulseEnv = Math.min(1, eighthPos / 0.04) * Math.exp(-eighthPos * 4.4);
    const subFreq = bar.sub;
    const rawBass =
      Math.sin(2 * Math.PI * subFreq * t) * 0.78 +
      Math.sin(2 * Math.PI * subFreq * 2 * t) * 0.34 +
      Math.sin(2 * Math.PI * subFreq * 3 * t) * 0.1;
    const bass = bassLp.process(rawBass) * (0.34 + 0.24 * pulseEnv) * sidechain;

    // 3. Muted rhythmic synth arpeggio (clean plucky 8th-note triangle-sine hybrid, subtle stereo width)
    const arpStep = Math.floor(eighthFloat) % 8;
    const arpFreq = bar.arp[arpStep];
    const arpDt = eighthPos * (beatDur * 0.5);
    const arpEnv = Math.min(1, arpDt / 0.005) * Math.exp(-arpDt * 11.5);
    const arpRaw =
      (Math.sin(2 * Math.PI * arpFreq * t) * 0.72 +
        Math.sin(2 * Math.PI * arpFreq * 2 * t) * 0.18) *
      arpEnv;
    const arpPan = ((arpStep % 4) - 1.5) * 0.22;
    const arpGain = inPayoff ? 0.24 : 0.18;
    const arpL = arpLpL.process(arpRaw * (0.5 - arpPan * 0.45)) * arpGain * sidechain;
    const arpR = arpLpR.process(arpRaw * (0.5 + arpPan * 0.45)) * arpGain * sidechain;

    // 4. Tight muted hi-hat tick (subtle on off-beats, tighter 16ths in Scene 6 crisis)
    const hatRate = inCrisis ? 4 : 2;
    const hatPos = (beatFloat * hatRate) % 1;
    const hatEnv = Math.exp(-hatPos * 26);
    const hatGain = inCrisis ? 0.062 : 0.032;
    const hatL = hatHpL.process(pinkL()) * hatEnv * hatGain;
    const hatR = hatHpR.process(pinkR()) * hatEnv * hatGain;

    // 5. Dark Swiss-Noir atmospheric sub-pad (subtle glue)
    const padRaw =
      (Math.sin(2 * Math.PI * 174.61 * 0.5 * t) * 0.45 +
        Math.sin(2 * Math.PI * 261.63 * 0.5 * t) * 0.32) *
      (inPayoff ? 0.18 : 0.11);
    const pad = padLp.process(padRaw) * sidechain;

    left[i] = kick + bass + arpL + hatL + pad;
    right[i] = kick + bass + arpR + hatR + pad;
  }

  const rev = applyStereoReverb(left, right, { wet: 0.14, decay: 0.48, damp: 0.65 });
  applyEdgeFadesStereo(rev.left, rev.right, 8, 80);
  return masterStereo(rev.left, rev.right, 0.84);
}

console.log("[generate-placeholder-sfx] Synthesizing studio-quality warm stereo audio...");
writeStereoWav(path.join(AUDIO_DIR, "bgm_bnpl_pulse_120bpm.wav"), generateBgmBnplPulse());
writeStereoWav(path.join(SFX_DIR, "sfx_boulder_thud.wav"), generateSfxBoulderThud());
writeStereoWav(path.join(SFX_DIR, "sfx_pebble_split.wav"), generateSfxPebbleSplit());
writeStereoWav(path.join(SFX_DIR, "sfx_pebble_tap.wav"), generateSfxPebbleTap());
writeStereoWav(path.join(SFX_DIR, "sfx_coin_drop.wav"), generateSfxCoinDrop(false));
writeStereoWav(path.join(SFX_DIR, "sfx_coin_final.wav"), generateSfxCoinDrop(true));
writeStereoWav(path.join(SFX_DIR, "sfx_swat_impact.wav"), generateSfxSwatImpact());
writeStereoWav(path.join(SFX_DIR, "sfx_air_swish.wav"), generateSfxAirSwish());
writeStereoWav(path.join(SFX_DIR, "sfx_boulder_fuse.wav"), generateSfxBoulderFuse());
writeStereoWav(path.join(SFX_DIR, "sfx_avalanche_hit.wav"), generateSfxAvalancheHit());
writeStereoWav(path.join(SFX_DIR, "sfx_stamp_slam.wav"), generateSfxStampSlamDry());
writeStereoWav(path.join(SFX_DIR, "sfx_punchline_drop.wav"), generateSfxPunchlineDrop());
writeStereoWav(path.join(SFX_DIR, "sfx_counter_reset.wav"), generateDryClick(1850, 3251));
writeStereoWav(path.join(SFX_DIR, "sfx_ui_tick.wav"), generateDryClick(2250, 3252));
writeStereoWav(path.join(SFX_DIR, "sfx_work_tick.wav"), generateDryClick(1620, 3253));
writeStereoWav(path.join(SFX_DIR, "sfx_bag_rustle.wav"), generateSfxBagRustle());
writeStereoWav(path.join(SFX_DIR, "sfx_sub_rumble_soft.wav"), generateSfxSubRumbleSoft());
writeStereoWav(path.join(SFX_DIR, "sfx_breath_calm.wav"), generateSfxBreathCalm());
writeStereoWav(path.join(SFX_DIR, "sfx_clean_footstep.wav"), generateSfxCleanFootstep());
writeStereoWav(path.join(SFX_DIR, "sfx_loop_riser.wav"), generateSfxLoopRiser());
writeStereoWav(path.join(SFX_DIR, "rep_lift.wav"), generateRepLift());
writeStereoWav(path.join(SFX_DIR, "whoosh_drop.wav"), generateWhooshDrop());
writeStereoWav(path.join(SFX_DIR, "dumbbell_drop.wav"), generateDumbbellDrop());
writeStereoWav(path.join(SFX_DIR, "couch_plop.wav"), generateCouchPlop());
writeStereoWav(path.join(SFX_DIR, "swipe_reject.wav"), generateSwipeReject());
writeStereoWav(path.join(SFX_DIR, "rewind_snap.wav"), generateRewindSnap());
writeStereoWav(path.join(SFX_DIR, "bubble_pop.wav"), generateBubblePop());
writeStereoWav(path.join(SFX_DIR, "day_tick.wav"), generateDayTick());
writeStereoWav(path.join(SFX_DIR, "slip_thud.wav"), generateSlipThud());
writeStereoWav(path.join(SFX_DIR, "stamp_x.wav"), generateStampX());
writeStereoWav(path.join(SFX_DIR, "breath_in.wav"), generateBreathIn());
writeStereoWav(path.join(SFX_DIR, "stamp_slam.wav"), generateStampSlam());
writeStereoWav(path.join(SFX_DIR, "step_steady.wav"), generateStepSteady());
writeStereoWav(path.join(SFX_DIR, "footstep_group.wav"), generateFootstepGroup());
writeStereoWav(path.join(SFX_DIR, "crowd_scoff.wav"), generateCrowdScoff());
writeStereoWav(path.join(SFX_DIR, "crowd_murmur_stop.wav"), generateCrowdMurmurStop());
writeStereoWav(path.join(SFX_DIR, "stone_whoosh.wav"), generateStoneWhoosh());
writeStereoWav(path.join(SFX_DIR, "stone_hit.wav"), generateStoneHit());
writeStereoWav(path.join(SFX_DIR, "stone_stack.wav"), generateStoneStack());
writeStereoWav(path.join(SFX_DIR, "tool_drop.wav"), generateToolDrop());
writeStereoWav(path.join(SFX_DIR, "megaphone_blast.wav"), generateMegaphoneBlast());
writeStereoWav(path.join(SFX_DIR, "megaphone_crack.wav"), generateMegaphoneCrack());
writeStereoWav(path.join(SFX_DIR, "megaphone_shatter.wav"), generateMegaphoneShatter());
writeStereoWav(path.join(SFX_DIR, "body_collapse.wav"), generateBodyCollapse());
writeStereoWav(path.join(SFX_DIR, "knee_impact.wav"), generateKneeImpact());
writeStereoWav(path.join(SFX_DIR, "heavy_lift_rumble.wav"), generateHeavyLiftRumble());
writeStereoWav(path.join(SFX_DIR, "tower_ignite.wav"), generateTowerIgnite());
writeStereoWav(path.join(SFX_DIR, "strain_creak.wav"), generateStrainCreak());
writeStereoWav(path.join(SFX_DIR, "slip_warning.wav"), generateSlipWarning());
writeStereoWav(path.join(SFX_DIR, "dust_puff.wav"), generateDustPuff());
writeStereoWav(path.join(SFX_DIR, "delta_pop.wav"), generateDeltaPop());
writeStereoWav(path.join(SFX_DIR, "recovery_breath.wav"), generateRecoveryBreath());
writeStereoWav(path.join(SFX_DIR, "plate_clank.wav"), generatePlateClank());
writeStereoWav(path.join(SFX_DIR, "plate_upgrade.wav"), generatePlateUpgrade());
writeStereoWav(path.join(SFX_DIR, "marker_scribble.wav"), generateMarkerScribble());
writeStereoWav(path.join(SFX_DIR, "back_snap.wav"), generateBackSnap());
writeStereoWav(path.join(SFX_DIR, "barbell_crash.wav"), generateBarbellCrash());
writeStereoWav(path.join(SFX_DIR, "dust_poof.wav"), generateDustPoof());
writeStereoWav(path.join(SFX_DIR, "weather_shift.wav"), generateWeatherShift());
writeStereoWav(path.join(SFX_DIR, "breath_exhale.wav"), generateBreathExhale());
writeStereoWav(path.join(SFX_DIR, "tick.wav"), generateTick());
writeStereoWav(path.join(SFX_DIR, "whoosh.wav"), generateWhoosh());
writeStereoWav(path.join(SFX_DIR, "whoosh_pass.wav"), generateWhoosh());
writeStereoWav(path.join(SFX_DIR, "impact_heavy.wav"), generateImpactHeavy());
writeStereoWav(path.join(SFX_DIR, "stamp_out.wav"), generateStampOut());
writeStereoWav(path.join(SFX_DIR, "heartbeat.wav"), generateHeartbeat());
writeStereoWav(path.join(SFX_DIR, "breath.wav"), generateBreath());
writeStereoWav(path.join(SFX_DIR, "paycheck_drop.wav"), generatePaycheckDrop());
writeStereoWav(path.join(SFX_DIR, "chain_clank.wav"), generateChainClank());
writeStereoWav(path.join(SFX_DIR, "seed_plant.wav"), generateSeedPlant());
writeStereoWav(path.join(SFX_DIR, "stair_rise.wav"), generateStairRise());
writeStereoWav(path.join(SFX_DIR, "glass_shatter.wav"), generateGlassShatter());
writeStereoWav(path.join(SFX_DIR, "chain_lock.wav"), generateChainLock());
writeStereoWav(path.join(SFX_DIR, "crack_snap.wav"), generateCrackSnap());
writeStereoWav(path.join(SFX_DIR, "siphon_drain.wav"), generateSiphonDrain());
writeStereoWav(path.join(SFX_DIR, "coin_compound.wav"), generateCoinCompound());
writeStereoWav(path.join(SFX_DIR, "golden_shimmer_rise.wav"), generateGoldenShimmerRise());
writeStereoWav(path.join(SFX_DIR, "head_turn_pop.wav"), generateHeadTurnPop());
writeStereoWav(path.join(SFX_DIR, "car_door_heavy.wav"), generateCarDoorHeavy());
writeStereoWav(path.join(SFX_DIR, "engine_rev_suv.wav"), generateEngineRevSuv());
writeStereoWav(path.join(SFX_DIR, "engine_hum_old.wav"), generateEngineHumOld());
writeStereoWav(path.join(SFX_DIR, "engine_stall.wav"), generateEngineStall());
writeStereoWav(path.join(SFX_DIR, "tension_riser.wav"), generateTensionRiser());
writeStereoWav(path.join(SFX_DIR, "counter_tick.wav"), generateCounterTick());
writeStereoWav(path.join(SFX_DIR, "punchline_sub_tick.wav"), generatePunchlineSubTick());
writeStereoWav(path.join(BGM_DIR, "bgm_placeholder.wav"), generateBgmPlaceholder());
console.log("[generate-placeholder-sfx] All warm stereo audio assets generated cleanly.");
