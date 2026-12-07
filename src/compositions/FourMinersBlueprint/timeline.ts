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
  act1End: 288, // 4.8s — All 4 Lanes establishing
  act2Start: 288,
  act2End: 576, // 9.6s — Focus Lane 4 (TALENT settles at 22m)
  act3AStart: 576,
  act3AEnd: 816, // 13.6s — Focus Lane 2 (MOTIVATION quits at 72m)
  act3BStart: 816,
  act3BEnd: 1056, // 17.6s — Focus Lane 3 (OBSESSION collapses at 84m)
  act4Start: 1056,
  act4End: 1392, // 23.2s — Focus Lane 1 (DISCIPLINE steady beams 52m -> 95m)
  act5Start: 1392,
  act5End: 1656, // 27.6s — Focus Lane 1 Breakthrough 100m + Stamp
  act6Start: 1656,
  act6End: 1920, // 32.0s — Wide 4-Lane Comparison Payoff (NO Punchline!)
  act7Start: 1920,
  act7End: 2160, // 36.0s — Late Punchline (88.9%) + Clean Dark Loop

  // Key physical beats
  openingSwingFrame: 120,
  talentGemPopFrame: 360,
  talentShovelRestFrame: 432,
  motivationSprintFrame: 636,
  motivationExhaustFrame: 720,
  motivationShovelDropFrame: 744,
  obsessionFuryFrame: 876,
  obsessionCollapseFrame: 972,
  disciplineDigBeatFrame: 1140,
  disciplineBeamLockFrame: 1212,
  diamondBreakthroughFrame: 1440,
  firstToFinishStampFrame: 1536,

  // Late Punchline & Clean Dark Loop (0% ghosting at f=2109)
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

export type MinerId = "discipline" | "motivation" | "obsession" | "talent";

export interface LaneMetrics {
  id: MinerId;
  label: string;
  cardTopY: number;
  cardBottomY: number;
  ceilingY: number;
  groundY: number;
  hudLabelY: number;
  seatY?: number;
}

/**
 * Cinematic 4-Card Dark Underground Mine Layout matching reference proportions:
 *  - 4 large rounded rocky-soil cards stacked cleanly from y=250..1535
 *  - Generous tunnel interior height = 224px -> big dramatic glowing white miners (scale = 0.88)!
 *  - Diamond cluster embedded directly in dark rocky soil on the right (x: 685..1005)
 */
export const BLUEPRINT_LAYOUT = {
  hookHeaderY: 146,
  cardLeftX: 44,
  cardRightX: 1036,
  xStart: 64, // 0m left start of tunnel
  xDiamondWall: 690, // 100m diamond vein entry
  diamondVaultLeftX: 695,
  diamondVaultRightX: 1015,
  rulerY: 1554,
  characterScale: 0.88,
  talentCrateX: 228,
  talentSeatY: 1456,
  lanes: {
    discipline: {
      id: "discipline",
      label: "DISCIPLINE",
      cardTopY: 256,
      cardBottomY: 562,
      ceilingY: 326,
      groundY: 544,
      hudLabelY: 284,
    },
    motivation: {
      id: "motivation",
      label: "MOTIVATION",
      cardTopY: 580,
      cardBottomY: 886,
      ceilingY: 650,
      groundY: 868,
      hudLabelY: 608,
    },
    obsession: {
      id: "obsession",
      label: "OBSESSION",
      cardTopY: 904,
      cardBottomY: 1210,
      ceilingY: 974,
      groundY: 1192,
      hudLabelY: 932,
    },
    talent: {
      id: "talent",
      label: "TALENT",
      cardTopY: 1228,
      cardBottomY: 1534,
      ceilingY: 1298,
      groundY: 1516,
      hudLabelY: 1256,
      seatY: 1456,
    },
  } satisfies Record<MinerId, LaneMetrics>,
} as const;

export const LANE_ORDER: readonly MinerId[] = [
  "discipline",
  "motivation",
  "obsession",
  "talent",
];

/** Converts physical excavation depth (0..100m) to horizontal SVG coordinate (120..690px). */
export const metersToX = (meters: number): number => {
  const m = Math.max(0, Math.min(115, meters));
  return 130 + (m / 100) * (BLUEPRINT_LAYOUT.xDiamondWall - 130);
};

/**
 * Global opacity envelopes:
 *  - Frame 0 Active Hook: 100% visible immediately on Frame 0 (zero blank start!)
 *  - Act 7 Punchline silhouettes (1920..2076) -> uniform exit (2076..2100)
 *  - Pure dark canvas rest (2100..2118, 0% ghosting at f2109) -> smooth loop fade-in (2118..2160)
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

export const FOUR_MINERS_PHYSICAL_SFX: SfxEvent[] = [
  { frame: 120, type: "stoneHit", volume: 0.5, playbackRate: 1.0 },
  { frame: 360, type: "coinCompound", volume: 0.46, playbackRate: 1.16 },
  { frame: 432, type: "toolDrop", volume: 0.42, playbackRate: 1.04 },
  { frame: 636, type: "stoneHit", volume: 0.48, playbackRate: 1.12 },
  { frame: 744, type: "toolDrop", volume: 0.46, playbackRate: 0.94 },
  { frame: 876, type: "crackSnap", volume: 0.52, playbackRate: 1.02 },
  { frame: 972, type: "sfx_avalanche_hit", volume: 0.6, playbackRate: 0.92 },
  { frame: 1140, type: "stoneHit", volume: 0.46, playbackRate: 0.98 },
  { frame: 1212, type: "stoneStack", volume: 0.48, playbackRate: 1.04 },
  { frame: 1440, type: "goldenShimmerRise", volume: 0.58, playbackRate: 1.08 },
  { frame: 1536, type: "sfx_stamp_slam", volume: 0.44, playbackRate: 1.04 },
];
