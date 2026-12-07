import { Easing, interpolate } from "remotion";
import { TIMELINE } from "./timeline";

export interface VaultCameraState {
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
  duration = 4
): { x: number; y: number } => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return { x: 0, y: 0 };
  const p = rel / duration;
  const decay = (1 - p) * Math.sin(p * Math.PI * 1.5);
  return { x: decay * ampX, y: decay * ampY };
};

/**
 * Smooth 7-Act CameraRig Choreography across the 3 Glass Vault Stations:
 *  - Disciplined zoom (1.00 -> 1.065) & safe pan bounds (|panX| <= 58, panY in [-24, 0])
 *    guarantee zero edge leaks and zero overlap with FixedHudLayer!
 *  - Act 1 (0..288):     Wide establishing zoom 1.00, pan (0, 0)
 *  - Act 2 (288..576):   Push-in Station 3 (Investor): zoom -> 1.055, pan (-56, -20)
 *  - Act 3A (576..816):  Pan left Station 1 (Spender): zoom 1.055, pan (+56, -20)
 *  - Act 3B (816..1056): Pan center Station 2 (Cash Saver): zoom 1.055, pan (0, -20)
 *  - Act 4 (1056..1392): Glide right Station 3 (Investor Surge): zoom -> 1.062, pan (-58, -16)
 *  - Act 5 (1392..1656): Hold Station 3 Burst ($152K): zoom 1.065, pan (-58, -8) + recoil @ f1440
 *  - Act 6 (1656..1920): Smooth Wide Pull-Out 48f -> zoom 1.00, pan (0, 0)
 *  - Act 7 (1920..2160): Steady 1.00 framing with zero jitter
 */
export const computeVaultCamera = (frame: number): VaultCameraState => {
  const easeInOut = Easing.inOut(Easing.cubic);

  let zoom = 1.0;
  let panX = 0;
  let panY = 0;
  let driftAmplitude = 1.4;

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
    zoom = 1.0 + 0.055 * t;
    panX = -56 * t;
    panY = -20 * t;
  } else if (frame < TIMELINE.act3BStart) {
    const t = interpolate(frame, [576, 618], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.055;
    panX = -56 + 112 * t; // -56 -> +56
    panY = -20;
  } else if (frame < TIMELINE.act4Start) {
    const t = interpolate(frame, [816, 858], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.055;
    panX = 56 * (1 - t); // +56 -> 0
    panY = -20;
  } else if (frame < TIMELINE.act5Start) {
    const t = interpolate(frame, [1056, 1104], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.055 + 0.007 * t;
    panX = -58 * t; // 0 -> -58
    panY = -20 + 4 * t; // -20 -> -16
  } else if (frame < TIMELINE.act6Start) {
    const t = interpolate(frame, [1392, 1434], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.062 + 0.003 * t;
    panX = -58;
    panY = -16 + 8 * t; // -16 -> -8
  } else if (frame < TIMELINE.act7Start) {
    const t = interpolate(frame, [1656, 1704], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.065 - 0.065 * t;
    panX = -58 * (1 - t);
    panY = -8 * (1 - t);
    driftAmplitude = 0.9;
  } else {
    zoom = 1.0;
    panX = 0;
    panY = 0;
    driftAmplitude = 0;
  }

  const rBurst = dampedRecoil(
    frame,
    TIMELINE.vaultBurstFrame,
    2.5,
    6.0,
    4
  );

  return {
    zoom,
    panX,
    panY,
    recoilX: rBurst.x,
    recoilY: rBurst.y,
    driftAmplitude,
  };
};
