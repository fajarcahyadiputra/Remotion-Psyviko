import { Easing, interpolate } from "remotion";
import { lerp } from "../../lib/timing";
import { TIMELINE } from "./timeline";

export interface QuietMindsCameraState {
  zoom: number;
  panX: number;
  panY: number;
  recoilX: number;
  recoilY: number;
  driftAmplitude: number;
}

const dampedMicroRecoil = (
  frame: number,
  triggerFrame: number,
  ampX: number,
  ampY: number
): { x: number; y: number } => {
  const rel = frame - triggerFrame;
  if (rel < 0 || rel > 6) return { x: 0, y: 0 };
  const decay = interpolate(rel, [0, 4, 6], [1, 0.3, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return {
    x: Math.sin(rel * 2.2) * ampX * decay,
    y: Math.cos(rel * 1.9) * ampY * decay,
  };
};

/**
 * Smooth cinematic single-stage boardroom camera choreography (`CameraRig` clamps edges safely).
 */
export const computeQuietMindsCamera = (
  frame: number
): QuietMindsCameraState => {
  if (frame >= TIMELINE.cleanCanvasStart) {
    return {
      zoom: 1.0,
      panX: 0,
      panY: 0,
      recoilX: 0,
      recoilY: 0,
      driftAmplitude: 0,
    };
  }

  let zoom = 1.0;
  let panX = 0;
  let panY = 0;
  let driftAmplitude = 1.4;

  if (frame < TIMELINE.act1End) {
    // ACT 1 (f0..f270): zoom 1.00 -> 1.03, panX 0 -> +18
    const t = interpolate(frame, [30, 240], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.0, 1.03, t);
    panX = lerp(0, 16, t);
    panY = 0;
  } else if (frame < TIMELINE.act2End) {
    // ACT 2 (f270..f570): smooth shift right toward Introvert corner (zoom 1.03 -> 1.06, panX +16 -> -32, panY 0 -> +12)
    const t = interpolate(frame, [270, 390], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.03, 1.06, t);
    panX = lerp(16, -32, t);
    panY = lerp(0, 12, t);
  } else if (frame < TIMELINE.act3End) {
    // ACT 3 (f570..f1020): sweep left to Loud One & growing knot (zoom 1.06 -> 1.04, panX -32 -> +22, panY +12 -> -8)
    const t = interpolate(frame, [570, 660], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.06, 1.04, t);
    panX = lerp(-32, 22, t);
    panY = lerp(12, -8, t);
  } else if (frame < TIMELINE.act4End) {
    // ACT 4 (f1020..f1290): calm push-in on Introvert connecting pattern (zoom 1.04 -> 1.08, panX +22 -> -43, panY -8 -> +15)
    const t = interpolate(frame, [1020, 1125], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.04, 1.08, t);
    panX = lerp(22, -43, t);
    panY = lerp(-8, 15, t);
  } else if (frame < TIMELINE.act5End) {
    // ACT 5 (f1290..f1560): return cleanly to center table as solution drops (zoom 1.08 -> 1.05, panX -43 -> 0, panY +15 -> 0)
    const t = interpolate(frame, [1290, 1375], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.poly(4)),
    });
    zoom = lerp(1.08, 1.05, t);
    panX = lerp(-43, 0, t);
    panY = lerp(15, 0, t);
  } else if (frame < TIMELINE.act6End) {
    // ACT 6 (f1560..f1818): smooth wide pull-out to full boardroom zoom 1.00
    const t = interpolate(frame, [1560, 1630], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.05, 1.0, t);
    panX = 0;
    panY = 0;
    driftAmplitude = lerp(1.4, 0.5, t);
  } else {
    // ACT 7 (f1818..f2040): steady calm framing under late punchline
    zoom = 1.0;
    panX = 0;
    panY = 0;
    driftAmplitude = 0;
  }

  // 4-frame damped micro-recoils on table slams & solution click
  const r1 = dampedMicroRecoil(frame, TIMELINE.knotDropFrame, 2.8, 3.2);
  const r2 = dampedMicroRecoil(frame, TIMELINE.loudSlam1Frame, 3.4, 3.0);
  const r3 = dampedMicroRecoil(frame, TIMELINE.loudPeakStrainFrame, 3.2, 2.6);
  const r4 = dampedMicroRecoil(frame, TIMELINE.solutionLandFrame, 2.6, 2.4);
  const r5 = dampedMicroRecoil(frame, TIMELINE.allNoiseStampFrame + 6, 3.0, 2.6);

  return {
    zoom,
    panX,
    panY,
    recoilX: r1.x + r2.x + r3.x + r4.x + r5.x,
    recoilY: r1.y + r2.y + r3.y + r4.y + r5.y,
    driftAmplitude,
  };
};
