import { Easing, interpolate } from "remotion";

/**
 * Convert a musical beat index (0-based or fractional) to an exact frame number.
 * Example: beatToFrame(24, 120, 60) -> 720 (12.0s)
 */
export const beatToFrame = (beat: number, bpm: number, fps: number): number => {
  const secondsPerBeat = 60 / bpm;
  return Math.round(beat * secondsPerBeat * fps);
};

/**
 * Convert seconds to exact integer frames.
 */
export const secondsToFrame = (seconds: number, fps: number): number => {
  return Math.round(seconds * fps);
};

/**
 * Shorthand alias for secondsToFrame.
 */
export const sec = secondsToFrame;

/**
 * Convert frames to seconds.
 */
export const frameToSeconds = (frame: number, fps: number): number => {
  return frame / fps;
};

/**
 * Clamp value to [0, 1].
 */
export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/**
 * Linear interpolation between two numbers.
 */
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Organic easing presets tailored for minimalist motion graphics.
 */
export const easing = {
  linear: Easing.linear,
  easeOutCubic: Easing.out(Easing.cubic),
  easeInCubic: Easing.in(Easing.cubic),
  easeInOutCubic: Easing.inOut(Easing.cubic),
  easeOutExpo: Easing.out(Easing.exp),
  easeInExpo: Easing.in(Easing.exp),
  easeInOutQuart: Easing.inOut(Easing.poly(4)),
  easeOutBack: Easing.out(Easing.back(1.4)),
  easeOutQuint: Easing.out(Easing.poly(5)),
  heavySlam: Easing.bezier(0.16, 1, 0.3, 1),
} as const;

/**
 * Spring config presets for Remotion spring().
 */
export const springPresets = {
  snappy: { damping: 18, stiffness: 260, mass: 0.8 },
  heavy: { damping: 22, stiffness: 180, mass: 1.4 },
  punchline: { damping: 15, stiffness: 240, mass: 1.1 },
  organic: { damping: 20, stiffness: 120, mass: 1.0 },
  smooth: { damping: 200, stiffness: 120, mass: 1.0 },
} as const;

/**
 * Deterministic PRNG returning a value in [0, 1) for any numeric seed.
 * Safe for frame-accurate Remotion rendering (never use Math.random()).
 */
export const seededRandom = (seed: number): number => {
  let a = (Math.floor(seed) + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Deterministic random float within [min, max].
 */
export const seededRange = (seed: number, min: number, max: number): number => {
  return min + seededRandom(seed) * (max - min);
};

/**
 * Smooth deterministic 1D value noise driven by frame.
 */
export const frameNoise = (
  frame: number,
  seed: number,
  stepFrames = 6
): number => {
  const idx = Math.floor(frame / stepFrames);
  const frac = (frame - idx * stepFrames) / stepFrames;
  const smooth = frac * frac * (3 - 2 * frac);
  const v0 = seededRandom(idx * 137 + seed * 997) * 2 - 1;
  const v1 = seededRandom((idx + 1) * 137 + seed * 997) * 2 - 1;
  return lerp(v0, v1, smooth);
};

/**
 * Damped procedural camera shake triggered at a specific frame.
 */
export const computeCameraShake = (
  frame: number,
  triggerFrame: number,
  options?: {
    intensity?: number;
    durationFrames?: number;
    seed?: number;
  }
): { x: number; y: number; rotateDeg: number } => {
  const intensity = options?.intensity ?? 9;
  const duration = options?.durationFrames ?? 20;
  const seed = options?.seed ?? 42;

  const rel = frame - triggerFrame;
  if (rel < 0 || rel > duration) {
    return { x: 0, y: 0, rotateDeg: 0 };
  }

  const decay = interpolate(rel, [0, duration], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });

  const nx = (seededRandom(rel * 17 + seed) * 2 - 1) * intensity * decay;
  const ny = (seededRandom(rel * 31 + seed + 100) * 2 - 1) * intensity * decay;
  const rot = (seededRandom(rel * 53 + seed + 200) * 2 - 1) * (intensity * 0.08) * decay;

  return { x: nx, y: ny, rotateDeg: rot };
};
