import { interpolate } from "remotion";
import type { SfxEvent } from "../../components/audio/SoundEngine";
import { beatToFrame, easing } from "../../lib/timing";

export const EPISODE_FPS = 60;
export const EPISODE_BPM = 120;
export const EPISODE_TOTAL_BEATS = 72;
export const EPISODE_TOTAL_FRAMES = beatToFrame(
  EPISODE_TOTAL_BEATS,
  EPISODE_BPM,
  EPISODE_FPS
); // 2160 frames (36.0s)

export const TIMELINE = {
  // 7 Act boundaries
  act1Start: 0,
  act1End: 288, // 4.8s — Wide All 3 Desks (DAY 1 -> DAY 4)
  act2Start: 288,
  act2End: 576, // 9.6s — Focus Desk 2 Discipline (DAY 5 -> DAY 9)
  act3AStart: 576,
  act3AEnd: 816, // 13.6s — Focus Desk 1 Motivation quits (DAY 9: 187/300 STOPPED)
  act3BStart: 816,
  act3BEnd: 1056, // 17.6s — Focus Desk 3 Obsession overdrive (DAY 9 -> DAY 18)
  act4Start: 1056,
  act4End: 1392, // 23.2s — Focus Desk 2 Discipline finishes Book 1 (DAY 18 -> DAY 30)
  act5Start: 1392,
  act5End: 1656, // 27.6s — Focus Desk 3 Obsession lands Book 9 (DAY 30 + UNSTOPPABLE)
  act6Start: 1656,
  act6End: 1920, // 32.0s — Wide 3-Desk Comparison Payoff (0 vs 1 vs 9 BOOKS, NO Punchline!)
  act7Start: 1920,
  act7End: 2160, // 36.0s — Late Punchline (88.9%) + Clean Editorial Paper Loop

  // Key physical beats
  openBooksFrame: 48,
  obsessionBook1Frame: 228,
  disciplineTimerDoneFrame: 336,
  disciplinePageFlipFrame: 456,
  motivationCloseBookFrame: 648,
  motivationStoppedFrame: 768,
  obsessionRapidFlipFrame: 876,
  obsessionStackBurstFrame: 984,
  disciplinePageDeltaFrame: 1164,
  disciplineBook1DoneFrame: 1224,
  obsessionBook9LandFrame: 1440,
  unstoppableStampFrame: 1536,

  // Late Punchline & Clean Warm Paper Loop (0% ghosting at f=2109)
  bgmDuckStart: 1902,
  bgmDuckEnd: 1920,
  hudFadeOutStart: 1910,
  hudFadeOutEnd: 1920,
  punchlineStart: 1920,
  punchlineFadeOutStart: 2076,
  punchlineFadeOutEnd: 2100,
  cleanCanvasStart: 2100,
  cleanCanvasEnd: 2118,
  loopFadeInStart: 2118,
  loopFadeInEnd: 2160,
} as const;

export type ReaderId = "motivation" | "discipline" | "obsession";

export interface DeskStationMetrics {
  id: ReaderId;
  label: string;
  subtitle: string;
  deskCenterX: number;
  deskLeftX: number;
  deskRightX: number;
}

/**
 * Exact Multi-Surface Editorial Study Room Coordinates (1080x1920, Safe Zone x: 80..900, y: 230..1600):
 *  - 3 side-by-side editorial desks centered symmetrically around x = 490 (within x: 105..875)
 *  - Grounding contract: pelvis anchored at seatY (1315), feet touch groundY (1455),
 *    elbows/open book/book stacks/lamps/timer rest flush on surfaceY (1252) so shoulders
 *    and expressive faces sit naturally ABOVE the desk surface!
 */
export const READING_LAYOUT = {
  safeLeftX: 80,
  safeRightX: 900,
  safeCenterX: 490,
  hookHeaderY: 236,
  dayCounterY: 314,
  windowCenterY: 506,
  windowWidth: 146,
  windowHeight: 168,
  stationHudTopY: 640,
  deskWidth: 226,
  surfaceY: 1268,
  seatY: 1298,
  groundY: 1455,
  characterScale: 1.24,
  stations: {
    motivation: {
      id: "motivation",
      label: "MOTIVATION",
      subtitle: "WHEN IN THE MOOD",
      deskCenterX: 218,
      deskLeftX: 105,
      deskRightX: 331,
    },
    discipline: {
      id: "discipline",
      label: "DISCIPLINE",
      subtitle: "30 MIN A DAY",
      deskCenterX: 490,
      deskLeftX: 377,
      deskRightX: 603,
    },
    obsession: {
      id: "obsession",
      label: "OBSESSION",
      subtitle: "ALL DAY",
      deskCenterX: 762,
      deskLeftX: 649,
      deskRightX: 875,
    },
  } satisfies Record<ReaderId, DeskStationMetrics>,
} as const;

export const READER_ORDER: readonly ReaderId[] = [
  "motivation",
  "discipline",
  "obsession",
];

/** Clamped continuous Day progression (1.0 -> 30.0) aligned to every story act */
export const computeDayFloat = (storyFrame: number): number => {
  if (storyFrame <= TIMELINE.act1End) {
    return interpolate(storyFrame, [0, TIMELINE.act1End], [1, 4], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (storyFrame <= TIMELINE.act2End) {
    return interpolate(
      storyFrame,
      [TIMELINE.act2Start, TIMELINE.act2End],
      [4, 9],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (storyFrame <= TIMELINE.act3AEnd) {
    // Iconic Day 9 hold while Motivation quits at 187/300
    return 9;
  }
  if (storyFrame <= TIMELINE.act3BEnd) {
    return interpolate(
      storyFrame,
      [TIMELINE.act3BStart, TIMELINE.act3BEnd],
      [9, 18],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (storyFrame <= TIMELINE.act4End) {
    return interpolate(
      storyFrame,
      [TIMELINE.act4Start, TIMELINE.act4End],
      [18, 30],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  return 30;
};

/**
 * Global opacity envelopes:
 *  - Frame 0 Active Hook: 100% visible immediately on Frame 0 (zero blank start!)
 *  - Act 7 Punchline silhouettes (1920..2076) -> uniform exit (2076..2100)
 *  - Pure warm paper canvas rest (2100..2118, 0% ghosting at f2109) -> smooth loop fade-in (2118..2160)
 */
export const computeLoopEnvelopes = (frame: number) => {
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
  } else if (frame >= TIMELINE.loopFadeInStart) {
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
      : frame >= TIMELINE.loopFadeInStart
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
  };
};

/** Exact 10 clean, tactile physical SFX events synced to SECTION A (gain 0.42..0.56) */
export const READING_PHYSICAL_SFX: SfxEvent[] = [
  { frame: 48, type: "sfx_bag_rustle", volume: 0.46, playbackRate: 1.06 },
  { frame: 228, type: "stoneStack", volume: 0.48, playbackRate: 1.08 },
  { frame: 336, type: "coinCompound", volume: 0.45, playbackRate: 1.14 },
  { frame: 456, type: "sfx_bag_rustle", volume: 0.42, playbackRate: 1.18 },
  { frame: 648, type: "toolDrop", volume: 0.48, playbackRate: 0.92 },
  { frame: 876, type: "sfx_bag_rustle", volume: 0.46, playbackRate: 1.26 },
  { frame: 984, type: "stoneStack", volume: 0.5, playbackRate: 1.04 },
  { frame: 1224, type: "stoneStack", volume: 0.46, playbackRate: 0.98 },
  { frame: 1440, type: "sfx_boulder_thud", volume: 0.56, playbackRate: 1.1 },
  { frame: 1536, type: "sfx_stamp_slam", volume: 0.46, playbackRate: 1.02 },
];
