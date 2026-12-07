import { Easing, interpolate } from "remotion";
import { TIMELINE } from "./timeline";

export interface CreditCardCameraState {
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
 * Smooth 7-Act CameraRig Choreography for CreditCardDebtShort (fixed 50/50 horizontal_split):
 *  - Act 1 (0..300):    Smooth settle zoom 1.03 -> 1.00, panY = 0
 *  - Act 2 (300..600):  Focus Panel B (Full Payoff), zoom -> 1.06, panY -> -38px
 *  - Act 3 (600..1140): Focus Panel A (Min Pay APR), zoom -> 1.07, panY -> +38px + arrow recoils
 *  - Act 4 (1140..1410): Focus Panel B ($0 Shatter), zoom -> 1.05, panY -> -38px
 *  - Act 5 (1410..1650): Focus Panel A (Pinned + TRAPPED), zoom -> 1.07, panY -> +36px
 *  - Act 6 (1650..1920): Wide 50/50 Pull-Out zoom 1.07 -> 1.00, panY -> 0
 *  - Act 7 (1920..2160): Steady 1.00 framing with zero jitter
 */
export const computeCreditCardCamera = (
  frame: number
): CreditCardCameraState => {
  const easeInOut = Easing.inOut(Easing.cubic);
  const easeOutQuart = Easing.out(Easing.poly(4));

  let zoom = 1.0;
  let panY = 0;
  let driftAmplitude = 1.5;

  if (frame < TIMELINE.act2Start) {
    zoom = interpolate(frame, [0, 90], [1.03, 1.0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
    panY = 0;
  } else if (frame < TIMELINE.act3Start) {
    const t = interpolate(frame, [300, 360], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.0 + t * 0.06;
    panY = -38 * t;
  } else if (frame < TIMELINE.act4Start) {
    const t = interpolate(frame, [600, 660], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.06 + t * 0.01;
    panY = -38 + 76 * t;
  } else if (frame < TIMELINE.act5Start) {
    const t = interpolate(frame, [1140, 1200], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.07 - t * 0.02;
    panY = 38 - 76 * t;
  } else if (frame < TIMELINE.act6Start) {
    const t = interpolate(frame, [1410, 1460], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.05 + t * 0.02;
    panY = -38 + 74 * t;
  } else if (frame < TIMELINE.act7Start) {
    const t = interpolate(frame, [1650, 1710], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
    zoom = 1.07 - t * 0.07;
    panY = 36 * (1 - t);
    driftAmplitude = 1.1;
  } else {
    zoom = 1.0;
    panY = 0;
    driftAmplitude = 0;
  }

  // Crisp 4-5f damped micro-recoils on $500 hits, +24% APR arrow slams & TRAPPED stamp
  const rFull1 = dampedRecoil(frame, TIMELINE.fullPayHit1Frame, 3.2, 2.2, 4);
  const rApr1 = dampedRecoil(frame, TIMELINE.aprArrowHit1Frame, -4.0, 2.5, 4);
  const rApr2 = dampedRecoil(frame, TIMELINE.aprArrowHit2Frame, -4.5, 2.8, 4);
  const rApr3 = dampedRecoil(frame, TIMELINE.aprArrowHit3Frame, -5.5, 3.4, 5);
  const rFinal = dampedRecoil(frame, TIMELINE.fullPayFinalHitFrame, 3.4, 2.0, 4);
  const rStamp = dampedRecoil(frame, TIMELINE.trappedStampFrame, 2.0, 4.5, 5);

  return {
    zoom,
    panX: 0,
    panY,
    recoilX: rFull1.x + rApr1.x + rApr2.x + rApr3.x + rFinal.x + rStamp.x,
    recoilY: rFull1.y + rApr1.y + rApr2.y + rApr3.y + rFinal.y + rStamp.y,
    driftAmplitude,
  };
};
