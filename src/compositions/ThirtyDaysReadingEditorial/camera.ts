import { Easing, interpolate } from "remotion";
import { TIMELINE } from "./timeline";

export interface ReadingCameraState {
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
 * Smooth 7-Act CameraRig Choreography across the 3 Editorial Reading Desks:
 *  - Disciplined zoom (1.00 -> 1.065) and smooth safe pan bounds so zero edge leaks
 *    or HUD collisions occur while spotlighting Motivation (L), Discipline (C), & Obsession (R).
 *  - Act 1 (0..288):     Wide establishing zoom 1.00, pan (0, 0)
 *  - Act 2 (288..576):   Push-in Desk 2 (Discipline): zoom -> 1.06, pan (0, -24)
 *  - Act 3A (576..816):  Pan left Desk 1 (Motivation): zoom 1.06, pan (+62, -24)
 *  - Act 3B (816..1056): Pan right Desk 3 (Obsession): zoom -> 1.065, pan (-62, -28)
 *  - Act 4 (1056..1392): Glide center Desk 2 (Discipline): zoom -> 1.06, pan (0, -24)
 *  - Act 5 (1392..1656): Pan right Desk 3 (Book 9 Climax): zoom -> 1.065, pan (-62, -16) + recoil @ f1440
 *  - Act 6 (1656..1920): Smooth Wide Pull-Out 48f -> zoom 1.00, pan (0, 0)
 *  - Act 7 (1920..2160): Steady 1.00 framing with zero jitter
 */
export const computeReadingCamera = (frame: number): ReadingCameraState => {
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
    zoom = 1.0 + 0.06 * t;
    panX = 0;
    panY = -24 * t;
  } else if (frame < TIMELINE.act3BStart) {
    const t = interpolate(frame, [576, 618], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.06;
    panX = 62 * t;
    panY = -24;
  } else if (frame < TIMELINE.act4Start) {
    const t = interpolate(frame, [816, 858], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.06 + 0.005 * t;
    panX = 62 - 124 * t; // +62 -> -62
    panY = -24 - 4 * t; // -24 -> -28
  } else if (frame < TIMELINE.act5Start) {
    const t = interpolate(frame, [1056, 1104], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.065 - 0.005 * t;
    panX = -62 + 62 * t; // -62 -> 0
    panY = -28 + 4 * t; // -28 -> -24
  } else if (frame < TIMELINE.act6Start) {
    // Act 5: First pan right to see Obsession drop Book #9 (1392..1494), then glide BACK CENTER to spotlight Discipline's 94% mastery!
    if (frame < 1494) {
      const t = interpolate(frame, [1392, 1434], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOut,
      });
      zoom = 1.06 + 0.005 * t;
      panX = -62 * t; // 0 -> -62
      panY = -24 + 8 * t; // -24 -> -16
    } else {
      const t = interpolate(frame, [1494, 1536], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easeInOut,
      });
      zoom = 1.065 + 0.005 * t;
      panX = -62 * (1 - t); // -62 -> 0 (back to center Discipline hero!)
      panY = -16 - 10 * t; // -16 -> -26
    }
  } else if (frame < TIMELINE.act7Start) {
    const t = interpolate(frame, [1656, 1704], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOut,
    });
    zoom = 1.07 - 0.07 * t;
    panX = 0;
    panY = -26 * (1 - t);
    driftAmplitude = 0.9;
  } else {
    zoom = 1.0;
    panX = 0;
    panY = 0;
    driftAmplitude = 0;
  }

  const rBook9 = dampedRecoil(
    frame,
    TIMELINE.obsessionBook9LandFrame,
    1.5,
    5.0,
    4
  );

  return {
    zoom,
    panX,
    panY,
    recoilX: rBook9.x,
    recoilY: rBook9.y,
    driftAmplitude,
  };
};
