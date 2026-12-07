import { Easing, interpolate, spring } from "remotion";
import { lerp } from "../../lib/timing";
import { EPISODE_FPS, TIMELINE } from "./timeline";

export interface StopFakingCameraState {
  zoom: number;
  panX: number;
  panY: number;
  recoilX: number;
  recoilY: number;
  driftAmplitude: number;
  /** Smooth weighted_split top ratio (0.42..0.58) */
  topRatio: number;
}

const dampedMicroRecoil = (
  frame: number,
  triggerFrame: number,
  ampX: number,
  ampY: number
): { x: number; y: number } => {
  const rel = frame - triggerFrame;
  if (rel < 0 || rel > 6) return { x: 0, y: 0 };
  const decay = interpolate(rel, [0, 3, 6], [1, 0.35, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return {
    x: Math.sin(rel * 2.3) * ampX * decay,
    y: Math.cos(rel * 1.9) * ampY * decay,
  };
};

/**
 * Smooth camera choreography + weighted_split choreography (50/50 <-> 58/42).
 * CameraRig applies automatic edge-leak clamping so canvas edges never leak.
 */
export const computeStopFakingCamera = (
  frame: number
): StopFakingCameraState => {
  if (frame >= TIMELINE.cleanCanvasStart) {
    return {
      zoom: 1.0,
      panX: 0,
      panY: 0,
      recoilX: 0,
      recoilY: 0,
      driftAmplitude: 0,
      topRatio: 0.5,
    };
  }

  let zoom = 1.0;
  let panX = 0;
  let panY = 0;
  let driftAmplitude = 0;
  let topRatio = 0.5;

  if (frame < 90) {
    // Act 1 opening parity (f0..f90): balanced 50/50, zoom 1.00
    zoom = 1.0;
    panX = 0;
    panY = 0;
    topRatio = 0.5;
  } else if (frame < TIMELINE.act1End) {
    // Act 1 (f90..f300): push softly to Panel A Top as split widens to 58/42
    const t = interpolate(frame, [90, 210], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.0, 1.05, t);
    panX = lerp(0, -12, t);
    panY = lerp(0, 28, t);
    topRatio = lerp(0.5, 0.58, t);
  } else if (frame < TIMELINE.act2End) {
    // Act 2 (f300..f600): glide smoothly down to Panel B Bottom, split 42/58
    const t = interpolate(frame, [300, 390], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.05, 1.06, t);
    panX = lerp(-12, 10, t);
    panY = lerp(28, -32, t);
    topRatio = lerp(0.58, 0.42, t);
  } else if (frame < TIMELINE.act3End) {
    // Act 3 (f600..f1110): rise back to Panel A Top (58/42), push to 1.08 + organic drift
    const t = interpolate(frame, [600, 690], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.06, 1.08, t);
    panX = lerp(10, -15, t);
    panY = lerp(-32, 34, t);
    topRatio = lerp(0.42, 0.58, t);
    driftAmplitude = 1.5;
  } else if (frame < TIMELINE.act4End) {
    // Act 4 (f1110..f1380): gentle spring settle down to Panel B Bottom (42/58)
    const s = spring({
      frame: frame - TIMELINE.act4Start,
      fps: EPISODE_FPS,
      config: { damping: 200, stiffness: 80, mass: 1 },
    });
    zoom = lerp(1.08, 1.05, s);
    panX = lerp(-15, -22, s);
    panY = lerp(34, -30, s);
    topRatio = lerp(0.58, 0.42, s);
  } else if (frame < TIMELINE.act5End) {
    // Act 5 (f1380..f1650): pan smoothly to Top right bedroom (58/42)
    const t = interpolate(frame, [1380, 1450], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.05, 1.07, t);
    panX = lerp(-22, -36, t);
    panY = lerp(-30, 32, t);
    topRatio = lerp(0.42, 0.58, t);
  } else if (frame < TIMELINE.act6End) {
    // Act 6 (f1650..f1920): smooth wide pull-out to 1.00 + exact 50/50 over 60f, then 3.5s hold
    const t = interpolate(
      frame,
      [TIMELINE.pullOutStart, TIMELINE.pullOutEnd],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.poly(4)),
      }
    );
    zoom = lerp(1.07, 1.0, t);
    panX = lerp(-36, 0, t);
    panY = lerp(32, 0, t);
    topRatio = lerp(0.58, 0.5, t);
  } else {
    // Act 7: calm centered wide framing beneath late punchline
    zoom = 1.0;
    panX = 0;
    panY = 0;
    topRatio = 0.5;
  }

  // Momentary 3f damped micro-recoils on stone impacts & stamp slam
  const r1 = dampedMicroRecoil(frame, TIMELINE.stone40Frame, 3.0, 2.5);
  const r2 = dampedMicroRecoil(frame, TIMELINE.stone120Frame, 3.8, 3.2);
  const r3 = dampedMicroRecoil(frame, TIMELINE.stoneDropFrame, 4.0, 3.5);
  const r4 = dampedMicroRecoil(frame, TIMELINE.burnedOutStampFrame + 6, 3.4, 2.8);

  return {
    zoom,
    panX,
    panY,
    recoilX: r1.x + r2.x + r3.x + r4.x,
    recoilY: r1.y + r2.y + r3.y + r4.y,
    driftAmplitude,
    topRatio,
  };
};
