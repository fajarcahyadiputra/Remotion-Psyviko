import { Easing, interpolate, spring } from "remotion";
import { lerp } from "../../lib/timing";
import { EPISODE_FPS, TIMELINE } from "./timeline";

export interface CameraKeyframeState {
  zoom: number;
  panX: number;
  panY: number;
  recoilX: number;
  recoilY: number;
  driftAmplitude: number;
}

/**
 * Brief 3-frame damped micro-recoil for sharp emotional/physical accents
 * (heavy battery drop at f480, DRAINED stamp slam at f930).
 */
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
  const wave = Math.sin(rel * 2.2);
  return {
    x: wave * ampX * decay,
    y: Math.cos(rel * 1.8) * ampY * decay,
  };
};

/**
 * Smooth cinematic single-stage camera choreography (`CameraRig` handles edge-leak clamping).
 */
export const computeIntrovertCamera = (frame: number): CameraKeyframeState => {
  // Clean loop reset back to neutral wide Act 1 framing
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
  let driftAmplitude = 0;

  if (frame < 75) {
    // Act 1 opening wide establish (f0..f75)
    zoom = 1.0;
    panX = 0;
    panY = 0;
  } else if (frame < TIMELINE.act1End) {
    // Act 1 smooth push-in to standing zone (f75..f300)
    const t = interpolate(frame, [75, TIMELINE.act1End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.0, 1.05, t);
    panX = lerp(0, 27, t);
    panY = lerp(0, -15, t);
  } else if (frame < TIMELINE.act2End) {
    // Act 2 pressure push-in (f300..f480) + subtle organic drift ±1.5px
    const t = interpolate(frame, [TIMELINE.act2Start, 480], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.05, 1.08, t);
    panX = lerp(27, 35, t);
    panY = lerp(-15, -22, t);
    driftAmplitude = 1.5;
  } else if (frame < TIMELINE.act3End) {
    // Act 3 smooth horizontal tracking to LoungeBench (f660..f750) then steady hold
    const t = interpolate(frame, [TIMELINE.act3Start, 750], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.08, 1.06, t);
    panX = lerp(35, -32, t);
    panY = lerp(-22, -30, t);
    driftAmplitude = lerp(1.5, 0, t);
  } else if (frame < TIMELINE.act4End) {
    // Act 4 gentle spring reframe opening room for Deep Listener on bench right
    const s = spring({
      frame: frame - TIMELINE.act4Start,
      fps: EPISODE_FPS,
      config: { damping: 200, stiffness: 80, mass: 1 },
    });
    zoom = lerp(1.06, 1.05, s);
    panX = lerp(-32, -24, s);
    panY = lerp(-30, -25, s);
  } else if (frame < TIMELINE.act5End) {
    // Act 5 warm slow push-in framing both speakers + WallClockDial & Window
    const t = interpolate(frame, [TIMELINE.act5Start, TIMELINE.act5End], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    zoom = lerp(1.05, 1.07, t);
    panX = lerp(-24, -34, t);
    panY = lerp(-25, -10, t);
  } else if (frame < TIMELINE.act6End) {
    // Act 6 smooth wide pull-out (f1650..f1710) + majestic 3.5s full-room midnight hold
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
    panX = lerp(-34, 0, t);
    panY = lerp(-10, 0, t);
  } else {
    // Act 7 calm wide framing beneath late punchline
    zoom = 1.0;
    panX = 0;
    panY = 0;
  }

  // Momentary 3f damped micro-recoil at f480 (battery plummet) & f930 (DRAINED stamp)
  const r1 = dampedMicroRecoil(frame, TIMELINE.drain2Frame, 3.2, 2.6);
  const r2 = dampedMicroRecoil(frame, TIMELINE.drainedStampFrame + 6, 3.6, 3.0);

  return {
    zoom,
    panX,
    panY,
    recoilX: r1.x + r2.x,
    recoilY: r1.y + r2.y,
    driftAmplitude,
  };
};
