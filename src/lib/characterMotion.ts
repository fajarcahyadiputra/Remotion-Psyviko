import {
  clampAnatomicalPose,
  computeWalkCyclePose,
  interpolatePose,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
} from "../components/stickman/StickmanRig";
import { easing, lerp } from "./timing";

/**
 * Reusable Expressive Character Motion & Mood Engine (`characterMotion.ts`)
 * -------------------------------------------------------------------------
 * Provides deterministic, 60fps biomechanical motion craft for ALL Remotion episodes:
 *  - Overlapping Action (forearms trail upper arms by ~0.55 rad; head trails torso)
 *  - Organic Breathing & Standing Weight-Shift (subtle knee flex + hip weight sway)
 *  - Anticipation -> Action -> Follow-Through / Overshoot pose transitions
 *  - Syllabic Speaking Cadence (lip-sync intensity 0..1 + conversational head/hand rhythm)
 *  - High-level Character Mood Presets bundling expression + headIcon + gesture + energy
 *
 * Strictly deterministic: zero Math.random(), zero CSS transitions, 100% frame-driven.
 */

export type GestureStyle =
  | "none"
  | "talk_enthusiastic"
  | "talk_calm"
  | "talk_frantic"
  | "point_emphasize"
  | "listen_attentive"
  | "listen_skeptical"
  | "listen_overwhelmed"
  | "wheeze_exhausted"
  | "fidget_impatient"
  | "admire_nod"
  | "calm_present";

export type CharacterMood =
  | "confident_pitch"
  | "smug_mock"
  | "frantic_chaos"
  | "exhausted_defeat"
  | "calm_observe"
  | "deep_focus"
  | "skeptical_watch"
  | "overwhelmed_lost"
  | "eureka_insight"
  | "shocked_stunned"
  | "warm_awe"
  | "quiet_triumph";

export interface CharacterMoodPreset {
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  gesture: GestureStyle;
  energy: number;
}

export const CHARACTER_MOOD_PRESETS: Record<CharacterMood, CharacterMoodPreset> = {
  confident_pitch: {
    expression: "excited",
    headIcon: "none",
    gesture: "talk_enthusiastic",
    energy: 1.25,
  },
  smug_mock: {
    expression: "smug",
    headIcon: "none",
    gesture: "point_emphasize",
    energy: 1.05,
  },
  frantic_chaos: {
    expression: "strained",
    headIcon: "sweat",
    gesture: "talk_frantic",
    energy: 1.45,
  },
  exhausted_defeat: {
    expression: "tired",
    headIcon: "sigh",
    gesture: "wheeze_exhausted",
    energy: 0.55,
  },
  calm_observe: {
    expression: "warm",
    headIcon: "none",
    gesture: "listen_attentive",
    energy: 0.72,
  },
  deep_focus: {
    expression: "focused",
    headIcon: "none",
    gesture: "listen_attentive",
    energy: 0.75,
  },
  skeptical_watch: {
    expression: "skeptical",
    headIcon: "none",
    gesture: "listen_skeptical",
    energy: 0.78,
  },
  overwhelmed_lost: {
    expression: "confused",
    headIcon: "question",
    gesture: "listen_overwhelmed",
    energy: 0.9,
  },
  eureka_insight: {
    expression: "proud",
    headIcon: "spark",
    gesture: "talk_calm",
    energy: 0.92,
  },
  shocked_stunned: {
    expression: "shocked",
    headIcon: "exclamation",
    gesture: "none",
    energy: 1.15,
  },
  warm_awe: {
    expression: "awe",
    headIcon: "none",
    gesture: "admire_nod",
    energy: 0.95,
  },
  quiet_triumph: {
    expression: "proud",
    headIcon: "spark",
    gesture: "calm_present",
    energy: 0.8,
  },
};

export const resolveMoodPreset = (mood: CharacterMood): CharacterMoodPreset =>
  CHARACTER_MOOD_PRESETS[mood];

const clamp = (v: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, v));

export interface CharacterLifeOptions {
  /** Current timeline frame */
  frame: number;
  /** Frames per second (default 60) */
  fps?: number;
  /** Deterministic phase offset per character so characters never move in lockstep */
  seed?: number;
  /** High-level gesture choreography preset */
  gesture?: GestureStyle;
  /** Multiplier for gesture amplitude (0..1.5, default 1) */
  gestureIntensity?: number;
  /** Speaking cadence intensity 0..1 (adds conversational arm/head emphasis) */
  speakingIntensity?: number;
  /** Set true when character is seated (preserves thighs/shins flush on chair/floor) */
  seated?: boolean;
  /** Speed/vitality multiplier (0.4 = sluggish/tired, 1.0 = normal, 1.5 = frantic) */
  energy?: number;
  /** Standing weight-shift amplitude between front & back legs (0..1, default 0.7) */
  weightShift?: number;
  /** Freeze front arm motion when holding a precision prop (default false) */
  lockFrontArm?: boolean;
}

/**
 * Layers organic secondary motion onto ANY base StickmanPose:
 *  - Breathing chest swell + trailing elbow follow-through
 *  - Subtle standing leg weight-shift (knee flex & hip distribution)
 *  - Expressive gesture choreography with true upper-arm -> forearm phase lag
 *  - Speaking articulation boosts
 */
export const applyCharacterLife = (
  basePose: StickmanPose,
  opts: CharacterLifeOptions
): StickmanPose => {
  const {
    frame,
    fps = 60,
    seed = 0,
    gesture = "none",
    gestureIntensity = 1,
    speakingIntensity = 0,
    seated = false,
    energy = 1,
    weightShift = 0.7,
    lockFrontArm = false,
  } = opts;

  const t = (frame + seed * 19) / Math.max(1, fps);
  const gAmp = clamp(gestureIntensity, 0, 1.6);
  const speak = clamp(speakingIntensity, 0, 1);
  const spd = clamp(energy, 0.35, 1.8);

  // 1. Base organic breathing & subtle posture cycle (with forearm follow-through lag!)
  const breathRad = t * (2.15 * spd);
  const breath = Math.sin(breathRad);
  const breathLag = Math.sin(breathRad - 0.55); // forearm trails chest/shoulder

  let hipOffsetY = breath * 0.9;
  let torsoLean = breath * 1.15;
  let headTilt = -Math.sin(breathRad - 0.35) * 1.1; // head counter-stabilizes slightly
  let backUpperArm = breath * 1.4;
  let backForearm = breathLag * 1.8;
  let frontUpperArm = breath * 1.6;
  let frontForearm = breathLag * 2.0;
  let backThigh = 0;
  let backShin = 0;
  let frontThigh = 0;
  let frontShin = 0;

  // 2. Standing weight-shift (grounded subtle knee flex + hip distribution so legs feel alive!)
  if (!seated && weightShift > 0.01) {
    const swayPhase = t * (0.95 * Math.sqrt(spd)) + seed * 1.3;
    const sway = Math.sin(swayPhase) * weightShift;
    const kneeFlex = (0.5 + 0.5 * Math.sin(swayPhase * 2 - 0.4)) * weightShift;
    hipOffsetY += kneeFlex * 1.5;
    frontThigh += sway * 2.4;
    backThigh -= sway * 2.0;
    frontShin -= Math.max(0, sway) * 3.8 + kneeFlex * 1.8;
    backShin -= Math.max(0, -sway) * 3.8 + kneeFlex * 1.4;
  }

  // 3. Expressive Gesture Choreography (Overlapping Action: forearm lags upper arm!)
  const talkBoost = 1 + speak * 0.45;
  switch (gesture) {
    case "talk_enthusiastic": {
      const p = t * (6.2 * spd);
      const pLag = p - 0.62;
      const pAlt = p + Math.PI * 0.85;
      const amp = gAmp * talkBoost;
      torsoLean += Math.sin(p * 0.5) * 4.5 * amp;
      headTilt += Math.sin(p - 0.3) * 4.2 * amp;
      frontUpperArm += Math.sin(p) * 22 * amp;
      frontForearm += Math.sin(pLag) * 18 * amp + 8 * amp;
      backUpperArm += Math.sin(pAlt) * 15 * amp;
      backForearm += Math.sin(pAlt - 0.6) * 14 * amp + 6 * amp;
      if (!seated) {
        // Energetic bounce in knees while pitching
        const bounce = Math.abs(Math.sin(p * 0.5)) * 4.2 * amp;
        hipOffsetY += bounce;
        frontShin -= bounce * 1.5;
        backShin -= bounce * 1.1;
        frontThigh += Math.sin(p * 0.5) * 3.5 * amp;
      }
      break;
    }

    case "talk_calm": {
      const p = t * (3.1 * spd);
      const pLag = p - 0.68;
      const amp = gAmp * (0.75 + speak * 0.5);
      torsoLean += Math.sin(p * 0.5) * 1.8 * amp;
      headTilt += Math.sin(p - 0.35) * 2.8 * amp;
      frontUpperArm += Math.sin(p) * 10 * amp + 4 * amp;
      frontForearm += Math.sin(pLag) * 11 * amp + 6 * amp;
      backUpperArm += Math.sin(p + 1.2) * 4.5 * amp;
      backForearm += Math.sin(p + 0.6) * 5.5 * amp;
      break;
    }

    case "talk_frantic": {
      const p = t * (9.2 * spd);
      const pLag = p - 0.52;
      const pAlt = p + Math.PI * 0.7;
      const amp = gAmp * talkBoost;
      torsoLean += Math.sin(p * 0.5) * 6.5 * amp + 3 * amp;
      headTilt += Math.cos(p * 0.75) * 5.5 * amp;
      frontUpperArm += Math.sin(p) * 30 * amp;
      frontForearm += Math.sin(pLag) * 24 * amp + 10 * amp;
      backUpperArm += Math.sin(pAlt) * 24 * amp;
      backForearm += Math.sin(pAlt - 0.55) * 20 * amp + 8 * amp;
      if (!seated) {
        // Restless pacing/stepping weight bounce
        const stomp = Math.abs(Math.sin(p * 0.5)) * 5.8 * amp;
        hipOffsetY += stomp;
        frontThigh += Math.sin(p * 0.5) * 5.5 * amp;
        backThigh -= Math.sin(p * 0.5) * 4.5 * amp;
        frontShin -= stomp * 1.8;
        backShin -= stomp * 1.5;
      }
      break;
    }

    case "point_emphasize": {
      const p = t * (4.8 * spd);
      const jab = Math.pow(Math.max(0, Math.sin(p)), 2); // crisp punctuated jab!
      const jabLag = Math.pow(Math.max(0, Math.sin(p - 0.45)), 2);
      const amp = gAmp * (0.8 + speak * 0.45);
      torsoLean += jab * 3.5 * amp - 1.5 * amp;
      headTilt += -2 * amp + jabLag * 4.2 * amp;
      frontUpperArm += jab * 9.5 * amp;
      frontForearm += -jab * 5 * amp + jabLag * 8 * amp;
      backUpperArm += -Math.sin(p * 0.5) * 4 * amp;
      backForearm += Math.sin(p * 0.5 - 0.5) * 5 * amp;
      if (!seated) {
        frontThigh += jab * 2.5 * amp;
        frontShin -= jab * 3.2 * amp;
      }
      break;
    }

    case "listen_attentive": {
      const p = t * (1.8 * spd);
      // Occasional calm understanding nod
      const nodPulse = Math.pow(Math.max(0, Math.sin(p * 0.75)), 4);
      torsoLean += Math.sin(p * 0.5) * 1.2 * gAmp;
      headTilt += nodPulse * 5.2 * gAmp;
      frontUpperArm += Math.sin(p * 0.6) * 2.2 * gAmp;
      frontForearm += Math.sin(p * 0.6 - 0.6) * 2.8 * gAmp;
      break;
    }

    case "listen_skeptical": {
      const p = t * (1.4 * spd);
      torsoLean += -2.2 * gAmp + Math.sin(p * 0.5) * 1.0 * gAmp;
      headTilt += -3.0 * gAmp + Math.sin(p * 0.7) * 2.2 * gAmp;
      frontUpperArm += Math.sin(p * 0.5) * 2.0 * gAmp;
      frontForearm += Math.sin(p * 0.5 - 0.55) * 2.6 * gAmp;
      break;
    }

    case "listen_overwhelmed": {
      const p = t * (3.4 * spd);
      const recoil = Math.sin(p * 0.5);
      torsoLean += -2.5 * gAmp + recoil * 2.8 * gAmp;
      headTilt += 3.5 * gAmp + Math.sin(p) * 3.4 * gAmp;
      frontUpperArm += Math.sin(p * 0.8) * 4.5 * gAmp;
      frontForearm += Math.sin(p * 0.8 - 0.5) * 6.5 * gAmp;
      backUpperArm += Math.sin(p * 0.8 + 1.1) * 3.5 * gAmp;
      break;
    }

    case "wheeze_exhausted": {
      // Heavy slow panting chest heave + lagging heavy head & limp arms
      const p = t * (3.2 * spd);
      const heave = Math.sin(p);
      const heaveLag = Math.sin(p - 0.55);
      hipOffsetY += heave * 1.8 * gAmp;
      torsoLean += heave * 3.6 * gAmp;
      headTilt += heaveLag * 5.2 * gAmp + 3.0 * gAmp;
      frontUpperArm += heaveLag * 3.2 * gAmp;
      frontForearm += Math.sin(p - 1.0) * 3.8 * gAmp;
      backUpperArm += heaveLag * 2.8 * gAmp;
      break;
    }

    case "fidget_impatient": {
      const p = t * (7.5 * spd);
      torsoLean += Math.sin(p * 0.25) * 2.4 * gAmp;
      headTilt += Math.sin(p * 0.5) * 2.2 * gAmp;
      frontUpperArm += Math.sin(p * 0.5) * 5.0 * gAmp;
      frontForearm += Math.sin(p * 0.5 - 0.5) * 6.5 * gAmp;
      if (seated) {
        // Subtle impatient foot tap via shin micro-oscillation
        frontShin += Math.sin(p) * 2.6 * gAmp;
      } else {
        hipOffsetY += Math.abs(Math.sin(p * 0.5)) * 2.2 * gAmp;
        frontShin -= Math.abs(Math.sin(p * 0.5)) * 3.0 * gAmp;
      }
      break;
    }

    case "admire_nod": {
      const p = t * (2.6 * spd);
      const nod = Math.sin(p);
      torsoLean += -1.5 * gAmp + nod * 1.6 * gAmp;
      headTilt += nod * 5.4 * gAmp - 1.5 * gAmp;
      frontUpperArm += Math.sin(p * 0.5) * 3.2 * gAmp;
      frontForearm += Math.sin(p * 0.5 - 0.6) * 4.0 * gAmp;
      break;
    }

    case "calm_present": {
      const p = t * (1.9 * spd);
      torsoLean += -1.2 * gAmp + Math.sin(p * 0.5) * 1.0 * gAmp;
      headTilt += Math.sin(p * 0.5 - 0.4) * 1.8 * gAmp;
      frontUpperArm += 5.0 * gAmp + Math.sin(p * 0.65) * 3.8 * gAmp;
      frontForearm += 6.0 * gAmp + Math.sin(p * 0.65 - 0.6) * 4.2 * gAmp;
      break;
    }

    case "none":
    default:
      break;
  }

  // 4. Universal Speaking Accent (so ANY character visibly animates hands/head when speaking!)
  if (speak > 0.05 && gesture === "none") {
    const sp = t * 5.4;
    headTilt += Math.sin(sp) * 3.6 * speak;
    frontUpperArm += Math.sin(sp * 0.8) * 11 * speak;
    frontForearm += Math.sin(sp * 0.8 - 0.55) * 12 * speak;
  }

  // 5. Head-Clearance Gesture Guard for Conversational Gestures:
  // Keeps animated talking arms sweeping cleanly IN FRONT of torso/face (never poking behind head!)
  const isTalkingGesture =
    gesture === "talk_enthusiastic" ||
    gesture === "talk_frantic" ||
    gesture === "talk_calm" ||
    gesture === "point_emphasize";

  let finalFrontUpper = basePose.frontUpperArm + (lockFrontArm ? 0 : frontUpperArm);
  let finalFrontForearm = basePose.frontForearm + (lockFrontArm ? 0 : frontForearm);
  let finalBackUpper = basePose.backUpperArm + backUpperArm;
  let finalBackForearm = basePose.backForearm + backForearm;

  if (isTalkingGesture && !lockFrontArm) {
    finalFrontUpper = clamp(finalFrontUpper, -10, 108);
    finalFrontForearm = clamp(
      finalFrontForearm,
      6,
      Math.max(12, 146 - finalFrontUpper)
    );
    finalBackUpper = clamp(finalBackUpper, -10, 104);
    finalBackForearm = clamp(
      finalBackForearm,
      6,
      Math.max(12, 142 - finalBackUpper)
    );
  }

  return clampAnatomicalPose({
    hipOffsetY: basePose.hipOffsetY + hipOffsetY,
    torsoLean: basePose.torsoLean + torsoLean,
    headTilt: basePose.headTilt + headTilt,
    backUpperArm: finalBackUpper,
    backForearm: finalBackForearm,
    frontUpperArm: finalFrontUpper,
    frontForearm: finalFrontForearm,
    backThigh: basePose.backThigh + backThigh,
    backShin: basePose.backShin + backShin,
    frontThigh: basePose.frontThigh + frontThigh,
    frontShin: basePose.frontShin + frontShin,
  });
};

/**
 * Disney-grade Pose Transition with optional Anticipation & Overshoot/Follow-Through.
 * Arms & head naturally settle slightly after torso reaches target!
 */
export const transitionPoseWithCraft = (
  fromPose: StickmanPose,
  toPose: StickmanPose,
  rawT: number,
  options: {
    anticipation?: number; // 0..0.22 (brief counter-pull at start, default 0.08)
    overshoot?: number; // 0..0.18 (slight follow-through past target, default 0.06)
    armLag?: number; // 0..0.18 (arms/head arrive slightly behind torso, default 0.08)
  } = {}
): StickmanPose => {
  const t = clamp(rawT, 0, 1);
  if (t <= 0) return fromPose;
  if (t >= 1) return toPose;

  const { anticipation = 0.08, overshoot = 0.06, armLag = 0.08 } = options;

  const evalCurve = (u: number, ov: number, ant: number): number => {
    const base = easing.easeInOutCubic(clamp(u, 0, 1));
    // Subtle counter-pull near u ~ 0.12
    const antDip =
      ant > 0 ? -Math.sin(clamp(u / 0.28, 0, 1) * Math.PI) * ant : 0;
    // Subtle overshoot bump near u ~ 0.82 that settles cleanly to 1 at u = 1
    const ovBump =
      ov > 0 ? Math.sin(clamp((u - 0.55) / 0.45, 0, 1) * Math.PI) * ov : 0;
    return base + antDip + ovBump;
  };

  const bodyK = evalCurve(t, overshoot * 0.6, anticipation);
  const limbU = clamp((t - armLag * 0.5) / Math.max(0.2, 1 - armLag * 0.5), 0, 1);
  const armK = evalCurve(limbU, overshoot * 1.15, anticipation * 0.8);
  const legK = easing.easeInOutCubic(t); // Legs stay clean & grounded (zero ground slip!)

  return clampAnatomicalPose({
    hipOffsetY: lerp(fromPose.hipOffsetY, toPose.hipOffsetY, legK),
    torsoLean: lerp(fromPose.torsoLean, toPose.torsoLean, bodyK),
    headTilt: lerp(fromPose.headTilt, toPose.headTilt, armK),
    backUpperArm: lerp(fromPose.backUpperArm, toPose.backUpperArm, armK),
    backForearm: lerp(fromPose.backForearm, toPose.backForearm, armK),
    frontUpperArm: lerp(fromPose.frontUpperArm, toPose.frontUpperArm, armK),
    frontForearm: lerp(fromPose.frontForearm, toPose.frontForearm, armK),
    backThigh: lerp(fromPose.backThigh, toPose.backThigh, legK),
    backShin: lerp(fromPose.backShin, toPose.backShin, legK),
    frontThigh: lerp(fromPose.frontThigh, toPose.frontThigh, legK),
    frontShin: lerp(fromPose.frontShin, toPose.frontShin, legK),
  });
};

/**
 * Complete 3-Phase Impact Choreography (Wind-up Anticipation -> Snap Impact -> Follow-Through Recoil).
 * Ideal for table slams, prop drops, high-fives, punches, or decisive placement!
 */
export const computeImpactActionPose = (params: {
  frame: number;
  impactFrame: number;
  readyPose: StickmanPose;
  impactPose: StickmanPose;
  windupFrames?: number;
  recoilFrames?: number;
}): { pose: StickmanPose; actionPulse: number } => {
  const {
    frame,
    impactFrame,
    readyPose,
    impactPose,
    windupFrames = 14,
    recoilFrames = 16,
  } = params;

  const rel = frame - impactFrame;
  const windStart = -windupFrames;

  if (rel < windStart) {
    return { pose: readyPose, actionPulse: 0 };
  }

  // Phase 1: Anticipation wind-up (pull back, raise arm, coil knees)
  if (rel < -4) {
    const u = clamp((rel - windStart) / Math.max(1, windupFrames - 4), 0, 1);
    const windCurve = easing.easeOutCubic(u);
    const windupPose: StickmanPose = clampAnatomicalPose({
      ...readyPose,
      hipOffsetY: readyPose.hipOffsetY - 4 * windCurve,
      torsoLean: readyPose.torsoLean - 12 * windCurve,
      headTilt: readyPose.headTilt - 6 * windCurve,
      frontUpperArm: Math.min(165, readyPose.frontUpperArm + 42 * windCurve),
      frontForearm: Math.min(120, readyPose.frontForearm + 28 * windCurve),
      backUpperArm: readyPose.backUpperArm + 14 * windCurve,
      frontShin: readyPose.frontShin - 6 * windCurve,
    });
    return { pose: windupPose, actionPulse: 0 };
  }

  // Phase 2: Explosive snap into impact (4 frames fast!)
  if (rel <= 0) {
    const u = clamp((rel + 4) / 4, 0, 1);
    const windPeak: StickmanPose = clampAnatomicalPose({
      ...readyPose,
      hipOffsetY: readyPose.hipOffsetY - 4,
      torsoLean: readyPose.torsoLean - 12,
      headTilt: readyPose.headTilt - 6,
      frontUpperArm: Math.min(165, readyPose.frontUpperArm + 42),
      frontForearm: Math.min(120, readyPose.frontForearm + 28),
      backUpperArm: readyPose.backUpperArm + 14,
      frontShin: readyPose.frontShin - 6,
    });
    return {
      pose: interpolatePose(windPeak, impactPose, easing.easeInCubic(u)),
      actionPulse: u * 0.85,
    };
  }

  // Phase 3: Follow-through squash + damped vibration rebound
  if (rel <= recoilFrames) {
    const u = clamp(rel / recoilFrames, 0, 1);
    const decay = Math.exp(-u * 4.2);
    const vib = Math.sin(u * Math.PI * 3) * decay;
    const pose: StickmanPose = clampAnatomicalPose({
      ...impactPose,
      hipOffsetY: impactPose.hipOffsetY + decay * 5.5,
      torsoLean: impactPose.torsoLean + vib * 5.2,
      headTilt: impactPose.headTilt + Math.sin(u * Math.PI * 2.5 - 0.5) * decay * 6.0,
      frontUpperArm: impactPose.frontUpperArm - vib * 6.5,
      frontForearm: impactPose.frontForearm + vib * 8.0,
    });
    return {
      pose,
      actionPulse: clamp(decay * 0.95, 0, 1),
    };
  }

  return { pose: impactPose, actionPulse: 0 };
};

/**
 * Deterministic Syllabic Speaking Cadence for active SpeechBubbles.
 * Returns mouth openness (0..1), natural head nod, and entry pop impulse.
 */
export const computeSpeakingCadence = (params: {
  frame: number;
  startFrame: number;
  endFrame: number;
  seed?: number;
  pace?: "calm" | "normal" | "fast";
}): {
  speakingIntensity: number;
  entryPulse: number;
  headNodDeg: number;
} => {
  const { frame, startFrame, endFrame, seed = 0, pace = "normal" } = params;
  if (frame < startFrame || frame > endFrame) {
    return { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };
  }

  const local = frame - startFrame;
  const dur = Math.max(12, endFrame - startFrame);
  // Smooth fade-in (6f) and fade-out (10f) so mouth closes cleanly before bubble exits
  const envIn = clamp(local / 6, 0, 1);
  const envOut = clamp((endFrame - frame) / 10, 0, 1);
  const env = Math.min(envIn, envOut);

  const speed = pace === "fast" ? 0.44 : pace === "calm" ? 0.25 : 0.34;
  const t = local * speed + seed * 2.1;

  // Layered inharmonic syllable wave with natural brief word-boundary pauses
  const rawSyllable =
    0.52 + 0.38 * Math.sin(t) + 0.24 * Math.sin(t * 2.17 + 0.9);
  const wordPause = 0.55 + 0.45 * Math.cos(t * 0.43 + 0.4);
  const speakingIntensity = clamp(
    Math.max(0, rawSyllable * wordPause) * env,
    0,
    1
  );

  const entryPulse =
    local >= 0 && local <= 10 ? Math.sin((local / 10) * Math.PI) * 0.55 : 0;

  const nodFreq = pace === "fast" ? 0.32 : pace === "calm" ? 0.16 : 0.23;
  const headNodDeg =
    Math.sin(local * nodFreq + seed) *
    (pace === "fast" ? 4.4 : pace === "calm" ? 2.4 : 3.2) *
    env *
    (dur > 20 ? 1 : 0.7);

  return { speakingIntensity, entryPulse, headNodDeg };
};

/**
 * Upgraded Zero-Slip Expressive Walk Cycle with natural arm-elbow lag & subtle head stabilization.
 */
export const computeExpressiveWalk = (
  distancePx: number,
  options: {
    stepLengthPx?: number;
    style?: "tired" | "normal" | "confident" | "carry";
    amp?: number;
  } = {}
): StickmanPose => {
  const { stepLengthPx = 76, style = "normal", amp = 1 } = options;
  const phase = (Math.abs(distancePx) / Math.max(40, stepLengthPx)) * Math.PI;
  const base = computeWalkCyclePose(phase, { style, amp });

  // Add subtle forearm overlapping follow-through & expressive chest carriage
  const forearmLag = Math.sin(phase - 0.55) * 6.5 * clamp(amp, 0, 1);
  return clampAnatomicalPose({
    ...base,
    frontForearm:
      style === "carry" ? base.frontForearm : base.frontForearm + Math.max(0, forearmLag),
    backForearm:
      style === "carry" ? base.backForearm : base.backForearm + Math.max(0, -forearmLag),
    headTilt: base.headTilt - Math.sin(2 * phase - 0.65) * 1.4 * clamp(amp, 0, 1),
  });
};
