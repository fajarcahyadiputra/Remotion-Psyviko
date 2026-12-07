import { Easing, interpolate, spring } from "remotion";
import { EPISODE_FPS, TIMELINE } from "./timeline";

export interface CliffCameraState {
  /** Camera zoom passed to CameraRig (>= 1.0 for automatic edge-leak protection) */
  zoom: number;
  /** Subtle horizontal pan passed to CameraRig (clamped cleanly by zoom) */
  panX: number;
  /** Vertical world translation applied to cliff SVG & world-anchored overlays */
  worldOffsetY: number;
  /** Micro-recoil shake X on Obsession rock snap */
  recoilX: number;
  /** Micro-recoil shake Y on Obsession rock snap */
  recoilY: number;
  /** Subtle organic handheld drift amplitude */
  driftAmplitude: number;
}

const easeInOutCubic = Easing.inOut(Easing.cubic);
const easeOutQuart = Easing.out(Easing.poly(4));

/**
 * Smooth 7-Act Vertical Ascent & Panorama Camera Choreography.
 * Uses worldOffsetY inside StageCamera so the 1,360px cliff scrolls seamlessly
 * while CameraRig handles edge-safe zoom, horizontal focus panX, recoil & drift.
 */
export const computeCliffCamera = (frame: number): CliffCameraState => {
  // Tail loop bridge previews Frame 0 camera cleanly
  const f = frame >= TIMELINE.loopFadeInStart ? 0 : frame;

  // 1. Zoom progression across Acts 1..7
  let zoom = 1.0;
  if (f < TIMELINE.act2Start) {
    zoom = 1.0;
  } else if (f < TIMELINE.act3Start) {
    zoom = interpolate(f, [TIMELINE.act2Start, TIMELINE.act2End], [1.0, 1.04], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act4Start) {
    zoom = interpolate(f, [TIMELINE.act3Start, TIMELINE.act3End], [1.04, 1.06], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act5Start) {
    const sp = spring({
      frame: f - TIMELINE.act4Start,
      fps: EPISODE_FPS,
      config: { damping: 200, stiffness: 80 },
    });
    zoom = interpolate(sp, [0, 1], [1.06, 1.08]);
  } else if (f < TIMELINE.act6Start) {
    zoom = interpolate(f, [TIMELINE.act5Start, TIMELINE.act5End], [1.08, 1.06], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
  } else if (f < TIMELINE.act7Start) {
    // Act 6: Smooth Wide Panorama Pull-Out (1.06 -> 1.00)
    zoom = interpolate(
      f,
      [TIMELINE.act6Start, TIMELINE.act6Start + 120],
      [1.06, 1.0],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else {
    zoom = 1.0;
  }

  // 2. Subtle Horizontal Pan (focusing active lane inside edge-safe zoom envelope)
  let panX = 0;
  if (f < TIMELINE.act2Start) {
    panX = 0;
  } else if (f < TIMELINE.act3Start) {
    // Lean gently right toward Lane 4 (Motivation)
    panX = interpolate(f, [TIMELINE.act2Start, TIMELINE.act2End], [0, -20], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act3Mid) {
    // Shift gently toward Lane 3 (Anger)
    panX = interpolate(f, [TIMELINE.act3Start, TIMELINE.act3Mid], [-20, -10], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act4Start) {
    // Shift gently toward Lane 2 (Obsession)
    panX = interpolate(f, [TIMELINE.act3Mid, TIMELINE.act3End], [-10, 14], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    });
  } else if (f < TIMELINE.act5Start) {
    // Focus Push-In onto Lane 1 (Discipline)
    const sp = spring({
      frame: f - TIMELINE.act4Start,
      fps: EPISODE_FPS,
      config: { damping: 200, stiffness: 80 },
    });
    panX = interpolate(sp, [0, 1], [14, 38]);
  } else if (f < TIMELINE.act6Start) {
    // Center slightly as Discipline steps onto summit plateau & touches flag
    panX = interpolate(f, [TIMELINE.act5Start, TIMELINE.act5End], [38, 12], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeOutQuart,
    });
  } else if (f < TIMELINE.act7Start) {
    // Wide Panorama re-center to 0
    panX = interpolate(
      f,
      [TIMELINE.act6Start, TIMELINE.act6Start + 120],
      [12, 0],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else {
    panX = 0;
  }

  // 3. Vertical World Scroll (worldOffsetY shifts cliff downward as camera climbs upward)
  // f=0..730: summit stays cleanly above the top HUD clip (y=388) for zero HUD overlap
  // Act 3B..5: summit emerges dramatically into upper sky -> Act 6 reveals full 1,000..380 FT panorama
  let worldOffsetY = -480;
  if (f < TIMELINE.act2Start) {
    worldOffsetY = interpolate(
      f,
      [TIMELINE.act1Start, TIMELINE.act1End],
      [-480, -405],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else if (f < TIMELINE.act3Start) {
    worldOffsetY = interpolate(
      f,
      [TIMELINE.act2Start, TIMELINE.act2End],
      [-405, -335],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else if (f < TIMELINE.act3Mid) {
    worldOffsetY = interpolate(
      f,
      [TIMELINE.act3Start, TIMELINE.act3Mid],
      [-335, -180],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else if (f < TIMELINE.act4Start) {
    worldOffsetY = interpolate(
      f,
      [TIMELINE.act3Mid, TIMELINE.act3End],
      [-180, 120],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else if (f < TIMELINE.act5Start) {
    worldOffsetY = interpolate(
      f,
      [TIMELINE.act4Start, TIMELINE.act4End],
      [120, 235],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else if (f < TIMELINE.act6Start) {
    worldOffsetY = interpolate(
      f,
      [TIMELINE.act5Start, TIMELINE.act5End],
      [235, 250],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeOutQuart,
      }
    );
  } else if (f < TIMELINE.act7Start) {
    // Pull out gently to reveal summit + all 3 fall markers (860 FT, 610 FT, 380 FT) cleanly!
    worldOffsetY = interpolate(
      f,
      [TIMELINE.act6Start, TIMELINE.act6Start + 120],
      [250, 72],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOutCubic,
      }
    );
  } else {
    worldOffsetY = 72;
  }

  // 4. Damped Micro-Recoil (4f, ±4px) on Obsession rock handhold snap (f=1036..1046)
  let recoilX = 0;
  let recoilY = 0;
  if (f >= TIMELINE.obsessionSnapFrame && f <= TIMELINE.obsessionSnapFrame + 10) {
    const dt = f - TIMELINE.obsessionSnapFrame;
    const decay = Math.max(0, 1 - dt / 10);
    recoilX = Math.sin(dt * 2.4) * 4.2 * decay;
    recoilY = Math.cos(dt * 2.9) * 3.2 * decay;
  }

  const driftAmplitude = f >= TIMELINE.act7Start ? 0.7 : 1.4;

  return {
    zoom,
    panX,
    worldOffsetY,
    recoilX,
    recoilY,
    driftAmplitude,
  };
};
