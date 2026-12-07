import { interpolate } from "remotion";
import type { SfxEvent } from "../../components/audio/SoundEngine";
import { beatToFrame, easing } from "../../lib/timing";

export const EPISODE_FPS = 60;
export const EPISODE_BPM = 120;
export const EPISODE_TOTAL_BEATS = 74;
export const EPISODE_TOTAL_FRAMES = beatToFrame(
  EPISODE_TOTAL_BEATS,
  EPISODE_BPM,
  EPISODE_FPS
); // 2220 frames (37.0s exact)

export const TIMELINE = {
  // 7 Continuous Acts (Frame 0 -> 2220)
  act1Start: 0,
  act1End: 300, // 0.0s - 5.0s: DAY 1 simultaneous launch + Motivation early hype
  act2Start: 300,
  act2Mid: 486, // Motivation gasses out & quits on bench (12 MI) -> Discipline hits quota
  act2End: 600, // 5.0s - 10.0s: Discipline crosses 15 MI Daily Goal checkpoint cleanly
  act3Start: 600,
  act3Mid: 870, // DAY 30 Concrete Obstacle Stumble -> DAY 100 Rainstorm Collapse & Rise
  act3End: 1140, // 10.0s - 19.0s
  act4Start: 1140,
  act4End: 1440, // 19.0s - 24.0s: DAY 365 Blizzard — Obsession tapes ankles & approaches boat
  act5Start: 1440,
  act5End: 1740, // 24.0s - 29.0s: Ground Pickup -> Overhead Boat Hoist + RELENTLESS Stamp
  act6Start: 1740,
  act6End: 2010, // 29.0s - 33.5s: Smooth Wide Pull-Out "WHICH ONE ARE YOU?" (NO Punchline!)
  act7Start: 2010,
  act7End: 2220, // 33.5s - 37.0s: Late Punchline (90.5%) + Clean Blueprint Loop

  // Key physical beats
  strideStartFrame: 24,
  motivationFadeStart: 235,
  motivationQuitFrame: 320,
  disciplineQuotaDay1Frame: 505,
  day30FlipFrame: 600,
  obsessionDay30StumbleFrame: 690,
  obsessionDay30RecoverFrame: 744,
  day100RainFlipFrame: 870,
  obsessionDay100FallFrame: 995,
  obsessionDay100RiseFrame: 1036,
  day365BlizzardFlipFrame: 1140,
  obsessionSitTapeStart: 1212,
  obsessionTapeSnapFrame: 1295,
  obsessionStandAfterTape: 1390,
  boatAppearFrame: 1405,
  boatGrabFrame: 1448,
  boatHoistLockFrame: 1485,
  relentlessStampFrame: 1668,

  // Late Punchline & Clean Blueprint Loop (0% ghosting at f=2198..2214, incl. f=2210)
  bgmDuckStart: 1992,
  bgmDuckEnd: 2220,
  hudFadeOutStart: 2000,
  hudFadeOutEnd: 2010,
  punchlineStart: 2010,
  punchlineFadeOutStart: 2174,
  punchlineFadeOutEnd: 2198,
  cleanCanvasStart: 2198,
  cleanCanvasEnd: 2214,
  loopFadeInStart: 2214,
  loopFadeInEnd: 2220,
} as const;

export type TrackId = "motivation" | "discipline" | "obsession";

export interface TrackLayoutDef {
  id: TrackId;
  label: string;
  cardTopY: number;
  cardBottomY: number;
  roadGroundY: number;
  benchSeatY: number;
  baseRunnerX: number;
  accessory: "cap" | "none" | "scarf";
}

/**
 * Wide Cinematic Blueprint Telemetry Layout (Matching FourMinersBlueprint Proportions!)
 *  - Cards span x: 48..1032 (984px wide) with 382px tall immersive city stages
 *  - All critical HUD, badges, runners, bubbles, and stamps stay strictly inside mobile safe bounds (x: 74..920)
 *  - Big expressive technical_chalk runners at scale = 0.84 (~190px tall)
 */
export const RUN_LAYOUT = {
  watermarkY: 66,
  phaseHeaderY: 112,
  milestoneBarY: 204,
  stageClipTopY: 266,
  cardLeftX: 48,
  cardRightX: 1032,
  cardWidth: 984,
  characterScale: 0.84,
  tracks: {
    motivation: {
      id: "motivation",
      label: "MOTIVATION",
      cardTopY: 312,
      cardBottomY: 694,
      roadGroundY: 644,
      benchSeatY: 594,
      baseRunnerX: 492,
      accessory: "cap",
    },
    discipline: {
      id: "discipline",
      label: "DISCIPLINE",
      cardTopY: 730,
      cardBottomY: 1112,
      roadGroundY: 1062,
      benchSeatY: 1012,
      baseRunnerX: 492,
      accessory: "none",
    },
    obsession: {
      id: "obsession",
      label: "OBSESSION",
      cardTopY: 1148,
      cardBottomY: 1554,
      roadGroundY: 1502,
      benchSeatY: 1452,
      baseRunnerX: 500,
      accessory: "scarf",
    },
  } satisfies Record<TrackId, TrackLayoutDef>,
} as const;

export const TRACK_ORDER: readonly TrackId[] = [
  "motivation",
  "discipline",
  "obsession",
];

export type DayPhaseId = "day1" | "day30" | "day100" | "day365" | "final";

export interface DayPhaseInfo {
  id: DayPhaseId;
  headerText: string;
  activeStep: number; // 1..4
  progressPct: number; // 0..1 across timeline bar
}

export const getDayPhase = (frame: number): DayPhaseInfo => {
  const f = frame >= TIMELINE.loopFadeInStart ? 0 : frame;
  const progressPct = interpolate(
    f,
    [0, 600, 870, 1140, 1740],
    [0.06, 0.34, 0.66, 0.94, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  if (f < TIMELINE.day30FlipFrame) {
    return { id: "day1", headerText: "DAY 1", activeStep: 1, progressPct };
  }
  if (f < TIMELINE.day100RainFlipFrame) {
    return { id: "day30", headerText: "DAY 30", activeStep: 2, progressPct };
  }
  if (f < TIMELINE.day365BlizzardFlipFrame) {
    return { id: "day100", headerText: "DAY 100", activeStep: 3, progressPct };
  }
  if (f < TIMELINE.act6Start) {
    return { id: "day365", headerText: "DAY 365", activeStep: 4, progressPct };
  }
  return {
    id: "final",
    headerText: "WHICH ONE ARE YOU?",
    activeStep: 4,
    progressPct: 1,
  };
};

/**
 * Honest compounding mileage curves (strictly monotonic, tabular-nums).
 */
export const getMiles = (trackId: TrackId, rawFrame: number): number => {
  const f = rawFrame >= TIMELINE.loopFadeInStart ? 0 : rawFrame;

  if (trackId === "motivation") {
    return Math.round(
      interpolate(f, [0, 140, 260, 320], [1, 9, 12, 12], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  }

  if (trackId === "discipline") {
    if (f < TIMELINE.day30FlipFrame) {
      return Math.round(
        interpolate(f, [0, 300, 505], [1, 11, 15], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      );
    }
    if (f < TIMELINE.day100RainFlipFrame) {
      return Math.round(
        interpolate(f, [600, 790], [440, 450], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      );
    }
    if (f < TIMELINE.day365BlizzardFlipFrame) {
      return Math.round(
        interpolate(f, [870, 1055], [1474, 1500], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      );
    }
    return Math.round(
      interpolate(f, [1140, 1260], [4438, 4450], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  }

  // Obsession: relentless compounding across 365 days
  if (f < TIMELINE.day30FlipFrame) {
    return Math.round(
      interpolate(f, [0, 180, 300, 600], [2, 28, 38, 47], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  }
  if (f < TIMELINE.day100RainFlipFrame) {
    return Math.round(
      interpolate(f, [600, 690, 744, 870], [1361, 1378, 1378, 1396], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  }
  if (f < TIMELINE.day365BlizzardFlipFrame) {
    return Math.round(
      interpolate(f, [870, 995, 1036, 1140], [5663, 5678, 5678, 5696], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  }
  return Math.round(
    interpolate(
      f,
      [1140, 1212, 1390, 1485, 1668, 1740, 2010],
      [22354, 22359, 22360, 22382, 22417, 22417, 22429],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }
    )
  );
};

/**
 * Global opacity envelopes:
 *  - Frame 0 Active Hook: 100% opaque & active immediately on f=0 (zero blank start!)
 *  - Act 7 Punchline over dimmed live tracks (2010..2174) -> uniform exit (2174..2198)
 *  - Pure theme.canvasBg deep blueprint navy rest (2198..2214, 0% ghosting at f=2210!)
 *  - Tail loop fade-in (2214..2220) bridging seamlessly into Frame 0
 */
export const computeLoopEnvelopes = (frame: number) => {
  const isLoopTail = frame >= TIMELINE.loopFadeInStart;

  const hudOpacity =
    frame < TIMELINE.hudFadeOutStart
      ? 1
      : frame < TIMELINE.loopFadeInStart
        ? interpolate(
            frame,
            [TIMELINE.hudFadeOutStart, TIMELINE.hudFadeOutEnd],
            [1, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : interpolate(
            frame,
            [TIMELINE.loopFadeInStart, TIMELINE.loopFadeInEnd],
            [0, 1],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: easing.easeOutCubic,
            }
          );

  let stageOpacity = 1;
  if (
    frame >= TIMELINE.punchlineStart &&
    frame < TIMELINE.punchlineFadeOutStart
  ) {
    stageOpacity = interpolate(
      frame,
      [TIMELINE.punchlineStart, TIMELINE.punchlineStart + 18],
      [1, 0.35],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (
    frame >= TIMELINE.punchlineFadeOutStart &&
    frame < TIMELINE.cleanCanvasStart
  ) {
    stageOpacity = interpolate(
      frame,
      [TIMELINE.punchlineFadeOutStart, TIMELINE.punchlineFadeOutEnd],
      [0.35, 0],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
  } else if (
    frame >= TIMELINE.cleanCanvasStart &&
    frame < TIMELINE.loopFadeInStart
  ) {
    stageOpacity = 0;
  } else if (isLoopTail) {
    stageOpacity = interpolate(
      frame,
      [TIMELINE.loopFadeInStart, TIMELINE.loopFadeInEnd],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      }
    );
  }

  const activeOverlayExitOpacity =
    frame >= TIMELINE.punchlineFadeOutStart
      ? interpolate(
          frame,
          [TIMELINE.punchlineFadeOutStart, TIMELINE.punchlineFadeOutEnd],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 1;

  const textureFade =
    frame >= TIMELINE.punchlineFadeOutStart && frame < TIMELINE.cleanCanvasEnd
      ? activeOverlayExitOpacity
      : isLoopTail
        ? interpolate(
            frame,
            [TIMELINE.loopFadeInStart, TIMELINE.loopFadeInEnd],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : 1;

  return {
    hudOpacity,
    stageOpacity,
    activeOverlayExitOpacity,
    textureFade,
    isLoopTail,
  };
};

/** 11 clean studio physical SFX mapped strictly to existing verified presets (0.44 - 0.58). */
export const THREE_SIXTY_FIVE_PHYSICAL_SFX: SfxEvent[] = [
  { frame: 24, type: "stepSteady", volume: 0.46, playbackRate: 1.0 },
  { frame: 320, type: "slipThud", volume: 0.45, playbackRate: 0.92 },
  { frame: 505, type: "breathExhale", volume: 0.44, playbackRate: 0.98 },
  { frame: 600, type: "dayTick", volume: 0.48, playbackRate: 1.0 },
  { frame: 690, type: "kneeImpact", volume: 0.52, playbackRate: 0.96 },
  { frame: 870, type: "weatherShift", volume: 0.48, playbackRate: 0.94 },
  { frame: 995, type: "bodyCollapse", volume: 0.54, playbackRate: 0.92 },
  { frame: 1140, type: "tensionRiser", volume: 0.46, playbackRate: 0.96 },
  { frame: 1295, type: "crackSnap", volume: 0.52, playbackRate: 1.12 },
  { frame: 1485, type: "heavyLiftRumble", volume: 0.58, playbackRate: 0.94 },
  { frame: 1668, type: "sfx_stamp_slam", volume: 0.54, playbackRate: 1.0 },
];
