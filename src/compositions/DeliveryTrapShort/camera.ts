import { Easing, interpolate } from "remotion";
import { TIMELINE } from "./timeline";

export interface DeliveryTrapCameraState {
  zoom: number;
  panX: number;
  panY: number;
  recoilX: number;
  recoilY: number;
  driftAmplitude: number;
  /** Weighted split top panel share (0.42 = focus bottom, 0.50 = balanced, 0.58 = focus top) */
  topRatio: number;
}

const dampedRecoil = (
  frame: number,
  trigger: number,
  ampY: number,
  ampX = 0,
  duration = 5
): { x: number; y: number } => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return { x: 0, y: 0 };
  const p = rel / duration;
  const decay = (1 - p) * Math.sin(p * Math.PI * 1.5);
  return { x: decay * ampX, y: decay * ampY };
};

/**
 * Smooth 7-Act CameraRig & Weighted-Split Choreography for DeliveryTrapShort:
 *  - Act 1 (0..270):   50/50 balanced, gentle settle zoom 1.03 -> 1.00
 *  - Act 2 (270..570): 42/58 bottom focus, zoom -> 1.06, panY -> -34px
 *  - Act 3 (570..1080): 58/42 top focus, zoom -> 1.07, panY -> +36px + box thud recoils
 *  - Act 4 (1080..1320): 42/58 bottom focus, zoom -> 1.05, panY -> -34px
 *  - Act 5 (1320..1560): 58/42 top focus, zoom -> 1.07, panY -> +34px + BROKE stamp recoil
 *  - Act 6 (1560..1815): Wide 50/50 pull-out zoom 1.07 -> 1.00, panY -> 0
 *  - Act 7 (1815..2040): Steady 1.00 framing with zero jitter
 */
export const computeDeliveryTrapCamera = (
  frame: number
): DeliveryTrapCameraState => {
  const easeInOut = Easing.inOut(Easing.cubic);
  const easeOutQuart = Easing.out(Easing.poly(4));

  let zoom = 1.0;
  let panY = 0;
  let topRatio = 0.5;
  let driftAmplitude = 1.5;

  if (frame < TIMELINE.act2Start) {
    // Act 1: Smooth opening settle 1.03 -> 1.00
    zoom = interpolate(frame, [0, 90], [1.03, 1.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
    panY = 0;
    topRatio = 0.5;
  } else if (frame < TIMELINE.act3Start) {
    // Act 2: Focus Panel B (Cooking — 42/58)
    const t = interpolate(frame, [270, 330], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.0 + t * 0.06;
    panY = -34 * t;
    topRatio = 0.5 - 0.08 * t;
  } else if (frame < TIMELINE.act4Start) {
    // Act 3: Focus Panel A (Delivery — 58/42)
    const t = interpolate(frame, [570, 630], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.06 + t * 0.01;
    panY = -34 + 70 * t;
    topRatio = 0.42 + 0.16 * t;
  } else if (frame < TIMELINE.act5Start) {
    // Act 4: Focus Panel B (Week 4 Clean Kitchen — 42/58)
    const t = interpolate(frame, [1080, 1140], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.07 - t * 0.02;
    panY = 36 - 70 * t;
    topRatio = 0.58 - 0.16 * t;
  } else if (frame < TIMELINE.act6Start) {
    // Act 5: Focus Panel A (Consequence + BROKE Stamp — 58/42)
    const t = interpolate(frame, [1320, 1370], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.05 + t * 0.02;
    panY = -34 + 68 * t;
    topRatio = 0.42 + 0.16 * t;
  } else if (frame < TIMELINE.act7Start) {
    // Act 6: Wide 50/50 Payoff Pull-Out (1.07 -> 1.00)
    const t = interpolate(frame, [1560, 1620], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
    zoom = 1.07 - 0.07 * t;
    panY = 34 * (1 - t);
    topRatio = 0.58 - 0.08 * t;
    driftAmplitude = 1.1;
  } else {
    // Act 7: Steady 1.00 framing with zero jitter
    zoom = 1.0;
    panY = 0;
    topRatio = 0.5;
    driftAmplitude = 0;
  }

  // Crisp 4-5f damped micro-recoils on heavy box landings & BROKE stamp
  const r1 = dampedRecoil(frame, TIMELINE.boxLand1Frame, 3.0, 0.8, 4);
  const r2 = dampedRecoil(frame, TIMELINE.boxLand2Frame, 3.2, -1.0, 4);
  const r3 = dampedRecoil(frame, TIMELINE.boxLand3Frame, 3.5, 1.2, 5);
  const r4 = dampedRecoil(frame, TIMELINE.boxLand4Frame, 4.2, -1.4, 5);
  const rStamp = dampedRecoil(frame, TIMELINE.brokeStampFrame, 4.5, 1.8, 5);

  return {
    zoom,
    panX: 0,
    panY,
    recoilX: r1.x + r2.x + r3.x + r4.x + rStamp.x,
    recoilY: r1.y + r2.y + r3.y + r4.y + rStamp.y,
    driftAmplitude,
    topRatio,
  };
};
