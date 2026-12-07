import { Easing, interpolate } from "remotion";
import { TIMELINE } from "./timeline";

export interface BlueprintCameraState {
  zoom: number;
  panX: number;
  panY: number;
  recoilX: number;
  recoilY: number;
  driftAmplitude: number;
}

const dampedRecoil = (
  frame: number,
  trigger: number,
  ampX: number,
  ampY: number,
  duration = 5
): { x: number; y: number } => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return { x: 0, y: 0 };
  const p = rel / duration;
  const decay = (1 - p) * Math.sin(p * Math.PI * 1.5);
  return { x: decay * ampX, y: decay * ampY };
};

/**
 * Surgical 7-Act CameraRig Choreography across the 4 Blueprint Excavation Cards:
 *  - Subtle, disciplined zoom (1.00 -> 1.032) & safe pan bounds (|panX| <= 12, panY in [-8, +14])
 *    so ALL 4 cards stay 100% unclipped and never collide with the fixed top title!
 *  - Act 1 (0..288):     Wide establishing zoom 1.00, pan (0, 0)
 *  - Act 2 (288..576):   Focus Lane 4 (Talent): zoom -> 1.028, pan (+12, -8)
 *  - Act 3A (576..816):  Focus Lane 2 (Motivation): zoom 1.028, pan (-8, +6)
 *  - Act 3B (816..1056): Focus Lane 3 (Obsession): zoom -> 1.032, pan (-10, -4) + recoil @ f972
 *  - Act 4 (1056..1392): Focus Lane 1 (Discipline): zoom -> 1.03, pan (-8, +12)
 *  - Act 5 (1392..1656): Push-in Lane 1 100m Vault: zoom -> 1.035, pan (-12, +14) + recoil @ f1440
 *  - Act 6 (1656..1920): Smooth Wide Pull-Out 48f -> zoom 1.00, pan (0, 0)
 *  - Act 7 (1920..2160): Steady 1.00 framing with zero jitter
 */
export const computeBlueprintCamera = (frame: number): BlueprintCameraState => {
  const easeInOut = Easing.inOut(Easing.cubic);

  let zoom = 1.0;
  let panX = 0;
  let panY = 0;
  let driftAmplitude = 1.1;

  if (frame < TIMELINE.act2Start) {
    zoom = 1.0;
    panX = 0;
    panY = 0;
  } else if (frame < TIMELINE.act3AStart) {
    const t = interpolate(frame, [288, 330], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.0 + 0.028 * t;
    panX = 12 * t;
    panY = -8 * t;
  } else if (frame < TIMELINE.act3BStart) {
    const t = interpolate(frame, [576, 618], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.028;
    panX = 12 - 20 * t; // +12 -> -8
    panY = -8 + 14 * t; // -8 -> +6
  } else if (frame < TIMELINE.act4Start) {
    const t = interpolate(frame, [816, 858], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.028 + 0.004 * t;
    panX = -8 - 2 * t; // -8 -> -10
    panY = 6 - 10 * t; // +6 -> -4
  } else if (frame < TIMELINE.act5Start) {
    const t = interpolate(frame, [1056, 1104], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.032 - 0.002 * t;
    panX = -10 + 2 * t; // -10 -> -8
    panY = -4 + 16 * t; // -4 -> +12
  } else if (frame < TIMELINE.act6Start) {
    const t = interpolate(frame, [1392, 1438], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.03 + 0.005 * t;
    panX = -8 - 4 * t; // -8 -> -12
    panY = 12 + 2 * t; // +12 -> +14
  } else if (frame < TIMELINE.act7Start) {
    const t = interpolate(frame, [1656, 1704], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.035 - 0.035 * t;
    panX = -12 * (1 - t);
    panY = 14 * (1 - t);
    driftAmplitude = 0.8;
  } else {
    zoom = 1.0;
    panX = 0;
    panY = 0;
    driftAmplitude = 0;
  }

  const rCollapse = dampedRecoil(
    frame,
    TIMELINE.obsessionCollapseFrame,
    2.0,
    5.5,
    5
  );
  const rBreak = dampedRecoil(
    frame,
    TIMELINE.diamondBreakthroughFrame,
    3.0,
    3.5,
    5
  );

  return {
    zoom,
    panX,
    panY,
    recoilX: rCollapse.x + rBreak.x,
    recoilY: rCollapse.y + rBreak.y,
    driftAmplitude,
  };
};
