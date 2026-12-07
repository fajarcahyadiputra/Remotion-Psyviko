import { interpolate } from "remotion";
import type { SfxEvent } from "../../components/audio/SoundEngine";
import { beatToFrame, easing } from "../../lib/timing";

export const EPISODE_FPS = 60;
export const EPISODE_BPM = 120;
export const EPISODE_TOTAL_BEATS = 70;
export const EPISODE_TOTAL_FRAMES = beatToFrame(
  EPISODE_TOTAL_BEATS,
  EPISODE_BPM,
  EPISODE_FPS
); // 2100 frames (35.0s exact)

export const TIMELINE = {
  // 7 Continuous Acts (Frame 0 -> 2100)
  act1Start: 0,
  act1End: 294, // 0.0s - 4.9s: All 4 Climbers — Spotlight Motivation hype surge
  act2Start: 294,
  act2End: 588, // 4.9s - 9.8s: Storm hits Day 7 — Motivation quits at 380 FT
  act3Start: 588,
  act3Mid: 840, // 9.8s - 14.0s: Cycle 3A — Anger burns out at 610 FT (Day 21)
  act3End: 1092, // 14.0s - 18.2s: Cycle 3B — Obsession snaps rock hold at 860 FT (Day 45)
  act4Start: 1092,
  act4End: 1356, // 18.2s - 22.6s: Discipline climbs alone calmly (Day 60 -> Day 82)
  act5Start: 1356,
  act5End: 1632, // 22.6s - 27.2s: Discipline tops 1,000 FT, touches flag & earns stamp
  act6Start: 1632,
  act6End: 1902, // 27.2s - 31.7s: Wide Panorama Pull-Out with 3 Fall Markers (NO Punchline)
  act7Start: 1902,
  act7End: 2100, // 31.7s - 35.0s: Late Punchline (90.6%) + Clean Dark Blueprint Loop

  // Key physical beats
  firstGripFrame: 48,
  motivationSurgeFrame: 142,
  rainStartFrame: 306,
  motivationSlipFrame: 462,
  motivationDropFrame: 474,
  angerFuelEmptyFrame: 786,
  angerDropFrame: 798,
  obsessionCrackFrame: 1020,
  obsessionSnapFrame: 1036,
  obsessionDropFrame: 1048,
  disciplineCalmGrip1: 1150,
  disciplineCalmGrip2: 1296,
  disciplinePullOverStart: 1372,
  disciplineStandSummit: 1424,
  flagTouchFrame: 1442,
  summitStampFrame: 1524,

  // Late Punchline & Clean Dark Blueprint Loop (0% ghosting at f=2082..2094, incl. f=2090)
  bgmDuckStart: 1884,
  bgmDuckEnd: 2100,
  hudFadeOutStart: 1892,
  hudFadeOutEnd: 1902,
  punchlineStart: 1902,
  punchlineFadeOutStart: 2048,
  punchlineFadeOutEnd: 2072,
  cleanCanvasStart: 2072,
  cleanCanvasEnd: 2094,
  loopFadeInStart: 2094,
  loopFadeInEnd: 2100,
} as const;

export type ClimberId = "discipline" | "obsession" | "anger" | "motivation";

export interface CliffLaneDef {
  id: ClimberId;
  label: string;
  /** Left climbable rock face X where hands & feet lock 0px flush */
  wallX: number;
  /** Width of the cliff pillar column */
  pillarWidth: number;
  /** Semantic accessory for instant silhouette differentiation */
  accessory: "cap" | "glasses" | "scarf" | "none";
  /** Altitude where this climber quits/falls (undefined for winner) */
  fallFeet?: number;
}

/**
 * Multi-Surface Blueprint Cliff Coordinate Map (1080x1920 Safe Zone Compliant)
 * - Left Vertical Elevation Gauge: x = 92 (y: 470..1490)
 * - 4 Parallel Cliff Columns: wallX = 278, 468, 658, 848 (pitch = 190px, right edge = 904 <= 920!)
 * - Vertical World Space: baseGroundY = 1980 (0 FT) -> summitLedgeY = 620 (1,000 FT)
 *   Scale = 1.36 px / FT -> Allows FULL Act 6 Panorama (1,000 FT down to 380 FT) inside y: 480..1540!
 */
export const CLIFF_LAYOUT = {
  hookHeaderY: 144,
  dayPillY: 242,
  gaugeX: 92,
  gaugeTopY: 468,
  gaugeBottomY: 1488,
  baseGroundY: 1980,
  summitLedgeY: 620,
  verticalSpanPx: 1360, // 1980 - 620 = 1360px -> 1.36 px/FT
  holdSpacingY: 44,
  characterScale: 0.68,
  summitCharX: 332,
  summitFlagX: 392,
  lanes: {
    discipline: {
      id: "discipline",
      label: "DISCIPLINE",
      wallX: 278,
      pillarWidth: 60,
      accessory: "cap",
    },
    obsession: {
      id: "obsession",
      label: "OBSESSION",
      wallX: 468,
      pillarWidth: 56,
      accessory: "glasses",
      fallFeet: 860,
    },
    anger: {
      id: "anger",
      label: "ANGER",
      wallX: 658,
      pillarWidth: 56,
      accessory: "scarf",
      fallFeet: 610,
    },
    motivation: {
      id: "motivation",
      label: "MOTIVATION",
      wallX: 848,
      pillarWidth: 56,
      accessory: "none",
      fallFeet: 380,
    },
  } satisfies Record<ClimberId, CliffLaneDef>,
} as const;

export const CLIMBER_ORDER: readonly ClimberId[] = [
  "discipline",
  "obsession",
  "anger",
  "motivation",
];

/** Converts elevation (0..1,000 FT) to World SVG Y (1980 -> 620). */
export const feetToWorldY = (feet: number): number => {
  const clamped = Math.max(-250, Math.min(1050, feet));
  return (
    CLIFF_LAYOUT.baseGroundY -
    (clamped / 1000) * CLIFF_LAYOUT.verticalSpanPx
  );
};

/** Maps elevation (0..1,000 FT) to Fixed Left Elevation Gauge screen Y (1488 -> 468). */
export const feetToGaugeY = (feet: number): number => {
  const clamped = Math.max(0, Math.min(1000, feet));
  return (
    CLIFF_LAYOUT.gaugeBottomY -
    (clamped / 1000) * (CLIFF_LAYOUT.gaugeBottomY - CLIFF_LAYOUT.gaugeTopY)
  );
};

/**
 * Global opacity envelopes:
 *  - Frame 0 Active Hook: 100% visible & opaque immediately at f=0 (zero blank start!)
 *  - Act 7 Punchline over dimmed summit silhouettes (1902..2048) -> uniform exit (2048..2072)
 *  - Pure theme.canvasBg deep blueprint navy rest (2072..2094, 0% ghosting at f=2090!)
 *  - Tail loop fade-in (2094..2100) bridging cleanly back into Frame 0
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

/** 10 clean studio physical SFX synced to exact narrative beats (0.44 - 0.58 headroom-safe). */
export const WHO_DOESNT_LET_GO_PHYSICAL_SFX: SfxEvent[] = [
  { frame: 48, type: "stepSteady", volume: 0.44, playbackRate: 0.96 },
  { frame: 142, type: "whoosh", volume: 0.48, playbackRate: 1.06 },
  { frame: 306, type: "weatherShift", volume: 0.45, playbackRate: 0.94 },
  { frame: 474, type: "whooshDrop", volume: 0.54, playbackRate: 0.92 },
  { frame: 786, type: "breathExhale", volume: 0.48, playbackRate: 0.95 },
  { frame: 1036, type: "crackSnap", volume: 0.6, playbackRate: 1.02 },
  { frame: 1048, type: "slipWarning", volume: 0.52, playbackRate: 0.94 },
  { frame: 1150, type: "stepSteady", volume: 0.46, playbackRate: 1.0 },
  { frame: 1442, type: "goldenShimmerRise", volume: 0.58, playbackRate: 1.04 },
  { frame: 1524, type: "sfx_stamp_slam", volume: 0.52, playbackRate: 1.0 },
];
