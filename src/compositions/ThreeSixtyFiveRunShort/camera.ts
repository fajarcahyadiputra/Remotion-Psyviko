import { Easing, interpolate, spring } from "remotion";
import { EPISODE_FPS, TIMELINE } from "./timeline";

export interface RunCameraState {
  zoom: number;
  panX: number;
  panY: number;
  recoilX: number;
  recoilY: number;
  driftAmplitude: number;
}

const easeInOutCubic = Easing.inOut(Easing.cubic);
const easeOutQuart = Easing.out(Easing.poly(4));

const computeMicroRecoil = (
  f: number,
  trigger: number,
  ampX: number,
  ampY: number,
  dur = 7
): { x: number; y: number } => {
  if (f < trigger || f > trigger + dur) return { x: 0, y: 0 };
  const dt = f - trigger;
  const decay = Math.max(0, 1 - dt / dur);
  return {
    x: Math.sin(dt * 2.5) * ampX * decay,
    y: Math.cos(dt * 2.9) * ampY * decay,
  };
};

/**
 * Smooth 7-Act Telemetry Camera Choreography.
 * Calibrated so all 3 wide 382px city cards stay 100% unclipped below Top HUD (y=266) at all zooms!
 */
export const getCameraState = (rawFrame: number): RunCameraState => {
  const f = rawFrame >= TIMELINE.loopFadeInStart ? 0 : rawFrame;

  // 1. Zoom progression
  let zoom = 1.0;
  if (f < TIMELINE.act2Start) {
    zoom = interpolate(f, [TIMELINE.act1Start, TIMELINE.act1End], [1.0, 1.02], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act3Start) {
    zoom = interpolate(f, [TIMELINE.act2Start, TIMELINE.act2End], [1.02, 1.035], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act4Start) {
    zoom = interpolate(f, [TIMELINE.act3Start, TIMELINE.act3Mid], [1.035, 1.045], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act5Start) {
    zoom = interpolate(f, [TIMELINE.act4Start, TIMELINE.act4End], [1.045, 1.055], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
  } else if (f < TIMELINE.act6Start) {
    const sp = spring({
      frame: f - TIMELINE.act5Start,
      fps: EPISODE_FPS,
      config: { damping: 200, stiffness: 80 },
    });
    zoom = interpolate(sp, [0, 1], [1.055, 1.038]);
  } else if (f < TIMELINE.act7Start) {
    zoom = interpolate(
      f,
      [TIMELINE.act6Start, TIMELINE.act6Start + 110],
      [1.038, 1.0],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else {
    zoom = 1.0;
  }

  // 2. Subtle Horizontal Pan
  let panX = 0;
  if (f >= TIMELINE.act4Start && f < TIMELINE.act5Start) {
    panX = interpolate(f, [TIMELINE.act4Start, TIMELINE.act4End], [0, -8], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
  } else if (f >= TIMELINE.act5Start && f < TIMELINE.act6Start) {
    const sp = spring({
      frame: f - TIMELINE.act5Start,
      fps: EPISODE_FPS,
      config: { damping: 200, stiffness: 80 },
    });
    panX = interpolate(sp, [0, 1], [-8, 0]);
  }

  // 3. Vertical Focus Pan (guarantees Track 1 cardTopY=312 stays > 270 at peak zoom 1.055!)
  let panY = 0;
  if (f < TIMELINE.act2Start) {
    panY = 0;
  } else if (f < TIMELINE.act2Mid) {
    panY = interpolate(f, [TIMELINE.act2Start, TIMELINE.act2Mid], [0, 10], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act3Start) {
    panY = interpolate(f, [TIMELINE.act2Mid, TIMELINE.act3Start], [10, 2], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act4Start) {
    panY = interpolate(f, [TIMELINE.act3Start, TIMELINE.act3Start + 110], [2, -6], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act5Start) {
    panY = interpolate(f, [TIMELINE.act4Start, TIMELINE.act4End], [-6, -10], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
  } else if (f < TIMELINE.act6Start) {
    const sp = spring({
      frame: f - TIMELINE.act5Start,
      fps: EPISODE_FPS,
      config: { damping: 200, stiffness: 80 },
    });
    panY = interpolate(sp, [0, 1], [-10, -6]);
  } else if (f < TIMELINE.act7Start) {
    panY = interpolate(
      f,
      [TIMELINE.act6Start, TIMELINE.act6Start + 110],
      [-6, 0],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else {
    panY = 0;
  }

  // 4. Damped Micro-Recoils on physical impacts
  const r1 = computeMicroRecoil(f, TIMELINE.obsessionDay30StumbleFrame, 4.5, 3.5, 7);
  const r2 = computeMicroRecoil(f, TIMELINE.obsessionDay100FallFrame, 5.0, 4.0, 7);
  const r3 = computeMicroRecoil(f, TIMELINE.boatHoistLockFrame, 2.8, 5.2, 7);

  const driftAmplitude = f >= TIMELINE.act7Start ? 0 : 1.1;

  return {
    zoom,
    panX,
    panY,
    recoilX: r1.x + r2.x + r3.x,
    recoilY: r1.y + r2.y + r3.y,
    driftAmplitude,
  };
};
