import { interpolate } from "remotion";
import { easing } from "../../lib/timing";
import { TIMELINE } from "./timeline";

export interface RailCameraState {
  zoom: number;
  panX: number;
  panY: number;
  recoilX: number;
  recoilY: number;
  driftAmplitude: number;
}

/**
 * Smooth Restrained Camera Choreography (100% clamped, zero edge leaks):
 *  - Act 1 (0..300): Wide establish all 4 lanes launching together (1.00 -> 1.02)
 *  - Act 2 (300..580): Soft focus push-in toward Lane 4 MOTIVATION (1.02 -> 1.07, panY -44)
 *  - Act 3A (580..820): Smooth glide to Lane 3 OVERTHINKING whiteboard (1.07 -> 1.08, panX +28, panY -18)
 *  - Act 3B (820..1110): Smooth lift to Lane 1 OBSESSION overheat + 4f damped recoil at f=1005
 *  - Act 4 (1110..1410): Calm tracking on Lane 2 DISCIPLINE steady climb (1.08 -> 1.07)
 *  - Act 5 (1410..1680): Clean push-in on Lane 2 100m finish & WINNER stamp
 *  - Act 6 (1680..1944): Smooth wide pull-out payoff (1.08 -> 1.00, pan -> 0) — ALL 4 LANES FULL!
 *  - Act 7 (1944..2160): Locked calm 1.00 frame for punchline & seamless loop
 */
export const getCameraState = (rawFrame: number): RailCameraState => {
  const frame =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  // Damped 4-frame micro-recoil exactly at Obsession axle jam (f=1005)
  let recoilX = 0;
  let recoilY = 0;
  if (
    frame >= TIMELINE.obsessionCrashFrame &&
    frame <= TIMELINE.obsessionCrashFrame + 14
  ) {
    const dt = frame - TIMELINE.obsessionCrashFrame;
    const decay = Math.exp(-dt * 0.34);
    recoilX = Math.sin(dt * 2.1) * 5.2 * decay;
    recoilY = Math.cos(dt * 1.7) * 3.8 * decay;
  }

  if (frame < TIMELINE.act1End) {
    return {
      zoom: interpolate(frame, [0, TIMELINE.act1End], [1.0, 1.012], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }),
      panX: 0,
      panY: 0,
      recoilX,
      recoilY,
      driftAmplitude: 0.8,
    };
  }

  if (frame < TIMELINE.act2End) {
    const t = interpolate(frame, [TIMELINE.act2Start, TIMELINE.act2Start + 70], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });
    return {
      zoom: 1.012 + 0.012 * t,
      panX: 4 * t,
      panY: -8 * t,
      recoilX,
      recoilY,
      driftAmplitude: 0.9,
    };
  }

  if (frame < TIMELINE.act3AEnd) {
    const t = interpolate(
      frame,
      [TIMELINE.act3AStart, TIMELINE.act3AStart + 65],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
    return {
      zoom: 1.024,
      panX: 4 + 8 * t,
      panY: -8 + 4 * t,
      recoilX,
      recoilY,
      driftAmplitude: 0.9,
    };
  }

  if (frame < TIMELINE.act3BEnd) {
    const t = interpolate(
      frame,
      [TIMELINE.act3BStart, TIMELINE.act3BStart + 75],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
    return {
      zoom: 1.024,
      panX: 12 - 22 * t,
      panY: -4 + 14 * t,
      recoilX,
      recoilY,
      driftAmplitude: 1.0,
    };
  }

  if (frame < TIMELINE.act4End) {
    const t = interpolate(
      frame,
      [TIMELINE.act4Start, TIMELINE.act4Start + 75],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
    const track = interpolate(
      frame,
      [TIMELINE.act4Start, TIMELINE.act4End],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
    return {
      zoom: 1.024 - 0.004 * t,
      panX: -10 - 6 * track,
      panY: 10 - 6 * t,
      recoilX,
      recoilY,
      driftAmplitude: 0.9,
    };
  }

  if (frame < TIMELINE.act5End) {
    const t = interpolate(
      frame,
      [TIMELINE.act5Start, TIMELINE.act5Start + 65],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      }
    );
    return {
      zoom: 1.02 + 0.006 * t,
      panX: -16 - 2 * t,
      panY: 4,
      recoilX,
      recoilY,
      driftAmplitude: 0.7,
    };
  }

  if (frame < TIMELINE.act6End) {
    // Wide Pull-Out Payoff: 4.4s smooth reveal of all 4 completed lanes!
    const t = interpolate(
      frame,
      [TIMELINE.act6Start, TIMELINE.act6Start + 140],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
    return {
      zoom: 1.026 - 0.026 * t,
      panX: -18 * (1 - t),
      panY: 4 * (1 - t),
      recoilX: 0,
      recoilY: 0,
      driftAmplitude: 0.4 * (1 - t),
    };
  }

  return {
    zoom: 1.0,
    panX: 0,
    panY: 0,
    recoilX: 0,
    recoilY: 0,
    driftAmplitude: 0,
  };
};
