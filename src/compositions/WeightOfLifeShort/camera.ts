import { Easing, interpolate } from "remotion";
import { TIMELINE } from "./timeline";

export interface HillCameraState {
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
 * Smooth 7-Act CameraRig Choreography tracking the uphill Sisyphus journey:
 *  - Seamless Frame 0 <-> Loop Fade-In parity (f=0 & f>=2130 start at zoom 1.00, pan (28, -12))
 *  - Act 1 (0..300):     Establishing climb tracking: zoom 1.00 -> 1.05, pan (+28 -> +16, -12 -> -8)
 *  - Act 2 (300..600):   Push-in slipback: zoom 1.05 -> 1.09, pan (+16 -> +54, -8 -> -24) + recoil @ f360
 *  - Act 3 (600..1110):  Widen for allies in storm: zoom 1.09 -> 1.04, pan (+54 -> +12, -24 -> -4) + recoil @ f655
 *  - Act 4 (1110..1410): Heroic sunrise climb: zoom 1.04 -> 1.06, pan (+12 -> -40, -4 -> +18)
 *  - Act 5 (1410..1680): Summit embrace & golden merge: zoom 1.06 -> 1.08, pan (-40 -> -52, +18 -> +24)
 *  - Act 6 (1680..1950): Smooth Wide Pull-Out Panorama: zoom 1.08 -> 1.00, pan (-52 -> 0, +24 -> 0)
 *  - Act 7 (1950..2160): Steady 1.00 framing -> loop bridge
 */
export const getCameraState = (rawFrame: number): HillCameraState => {
  const frame =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const easeInOut = Easing.inOut(Easing.cubic);
  const easeOutQuart = Easing.out(Easing.poly(4));

  let zoom = 1.0;
  let panX = 0;
  let panY = 0;
  let driftAmplitude = 1.1;

  if (frame < TIMELINE.act1End) {
    const t = interpolate(frame, [0, TIMELINE.act1End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.0 + 0.05 * t;
    panX = 28 - 12 * t;
    panY = -12 + 4 * t;
  } else if (frame < TIMELINE.act2End) {
    const t = interpolate(frame, [TIMELINE.act2Start, TIMELINE.act2End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
    zoom = 1.05 + 0.04 * t;
    panX = 16 + 38 * t; // +16 -> +54
    panY = -8 - 16 * t; // -8 -> -24
  } else if (frame < TIMELINE.act3End) {
    const t = interpolate(frame, [TIMELINE.act3Start, TIMELINE.act3End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.09 - 0.05 * t;
    panX = 54 - 42 * t; // +54 -> +12
    panY = -24 + 20 * t; // -24 -> -4
  } else if (frame < TIMELINE.act4End) {
    const t = interpolate(frame, [TIMELINE.act4Start, TIMELINE.act4End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.04 + 0.02 * t;
    panX = 12 - 52 * t; // +12 -> -40
    panY = -4 + 22 * t; // -4 -> +18
  } else if (frame < TIMELINE.act5End) {
    const t = interpolate(frame, [TIMELINE.act5Start, TIMELINE.act5End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.06 + 0.02 * t;
    panX = -40 - 12 * t; // -40 -> -52
    panY = 18 + 6 * t; // +18 -> +24
  } else if (frame < TIMELINE.act6End) {
    const t = interpolate(frame, [TIMELINE.act6Start, TIMELINE.act6End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.08 - 0.08 * t;
    panX = -52 * (1 - t);
    panY = 24 * (1 - t);
    driftAmplitude = 0.7;
  } else {
    zoom = 1.0;
    panX = 0;
    panY = 0;
    driftAmplitude = 0;
  }

  const rSlip = dampedRecoil(frame, TIMELINE.slipRecoilFrame, -4.5, 2.5, 4);
  const rBrace = dampedRecoil(frame, TIMELINE.disciplineJoinFrame, 3.0, 2.0, 3);

  return {
    zoom,
    panX,
    panY,
    recoilX: rSlip.x + rBrace.x,
    recoilY: rSlip.y + rBrace.y,
    driftAmplitude,
  };
};
