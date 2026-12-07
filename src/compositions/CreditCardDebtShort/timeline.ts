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

export const DEBT_CONSTANTS = {
  startingDebt: 5000,
  minPayment: 50,
  fullPayment: 500,
  aprPercent: 24,
  finalMinPayDebt: 6400,
  finalFullPayDebt: 0,
} as const;

export const TIMELINE = {
  // Act boundaries (exact spec frames)
  act1Start: 0,
  act1End: 300, // 5.0s — Both 50/50 setup ($5,000 vs $5,000)
  act2Start: 300,
  act2End: 600, // 10.0s — Panel B Full Payoff ($500 strike -> $4,600)
  act3Start: 600,
  act3End: 1140, // 19.0s — Panel A Min Pay Escalation (+24% APR -> $6,400 pinned)
  act4Start: 1140,
  act4End: 1410, // 23.5s — Panel B Final $500 Shatter -> $0 DEBT
  act5Start: 1410,
  act5End: 1650, // 27.5s — Panel A Consequence + TRAPPED Stamp
  act6Start: 1650,
  act6End: 1920, // 32.0s — Full 50/50 Wide Payoff Pull-Out + DEBT FREE Stamp
  act7Start: 1920,
  act7End: 2160, // 36.0s — Late Punchline (89%) + Clean Editorial Paper Loop

  // Key physical action beats
  fullPayHit1Frame: 465,
  minPayHit1Frame: 690,
  aprArrowHit1Frame: 725,
  minPayHit2Frame: 815,
  aprArrowHit2Frame: 885,
  minPayHit3Frame: 990,
  aprArrowHit3Frame: 1055,
  fullPayFinalHitFrame: 1295,
  debtShatterFrame: 1320,
  trappedStampFrame: 1578,
  debtFreeStampFrame: 1710,

  // Late Punchline & Clean Theme-Canvas Loop (pure editorial_paper canvasBg — zero ghosting!)
  bgmDuckStart: 1902,
  bgmDuckEnd: 1920,
  hudFadeOutStart: 1910,
  hudFadeOutEnd: 1920,
  punchlineStart: 1920,
  punchlineFadeOutStart: 2100,
  punchlineFadeOutEnd: 2124,
  cleanCanvasStart: 2124,
  cleanCanvasEnd: 2142,
  loopFadeInStart: 2142,
  loopFadeInEnd: 2160,
} as const;

/**
 * Fixed Balanced 50/50 Horizontal Split Geometry (aligned with SplitLayout usableBottom = 1632).
 * topSafeOffset = 200 -> splitY = 916 (spec: 915)
 * Panel A: groundY = 835, seatY = 768, surfaceY = 720
 * Panel B (panel-local): groundYLocal = 614 (global 1530), seatYLocal = 547 (1463), surfaceYLocal = 499 (1415)
 */
export const DEBT_LAYOUT = {
  topSafeOffset: 200,
  splitY: 916,
  topHeight: 916,
  bottomHeight: 1920 - 916,
  characterScale: 1.1,
  // Panel A (top)
  topGroundY: 835,
  topSeatY: 768,
  topSurfaceY: 720,
  // Panel B (panel-local inside bottom panel starting at y=916)
  bottomGroundYLocal: 614, // 916 + 614 = 1530 global
  bottomSeatYLocal: 547, // 916 + 547 = 1463 global
  bottomSurfaceYLocal: 499, // 916 + 499 = 1415 global
  // Shared horizontal anchors (strictly inside Safe Zone x: 80..900px)
  deskCenterX: 165,
  chairX: 210,
  windowX: 325,
  charStartX: 340,
  charPinnedX: 224,
  charBAdvanceX: 420,
  blockStartCenterX: 652, // w=185 -> left edge ~560, right edge ~744
  blockStartWidth: 185,
  blockStartHeight: 158,
} as const;

/**
 * Global opacity envelopes:
 *  - Frame 0 Active Hook: 100% visible immediately on Frame 0 (zero blank frame!)
 *  - Act 7 Punchline silhouettes (1920..2100) -> uniform exit (2100..2124)
 *  - Pure editorial paper rest (2124..2142, 0% ghosting) -> smooth loop fade-in (2142..2160) into Frame 0!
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

/**
 * Exact 9 clean minimal physical SFX events from Tahap 5 (vol 0.44..0.60, zero spam).
 * Automatic pleasant dialogue bubble pops are merged from cues.ts.
 */
export const CREDIT_CARD_PHYSICAL_SFX: SfxEvent[] = [
  // Act 2: $500 coin strike + stone crack
  { frame: 465, type: "crackSnap", volume: 0.52, playbackRate: 1.04 },
  // Act 3: Weak $50 scrape + 3 escalating +24% APR rebound slams
  { frame: 690, type: "sfx_pebble_tap", volume: 0.44, playbackRate: 0.96 },
  { frame: 725, type: "sfx_boulder_thud", volume: 0.56, playbackRate: 1.02 },
  { frame: 885, type: "sfx_boulder_thud", volume: 0.58, playbackRate: 0.94 },
  { frame: 1055, type: "sfx_avalanche_hit", volume: 0.6, playbackRate: 0.92 },
  // Act 4: Final $500 strike + clean stone shatter
  { frame: 1295, type: "coinCompound", volume: 0.52, playbackRate: 1.08 },
  { frame: 1320, type: "glassShatter", volume: 0.54, playbackRate: 1.02 },
  // Act 5: Earned TRAPPED ink stamp
  { frame: 1578, type: "sfx_stamp_slam", volume: 0.6, playbackRate: 0.96 },
  // Act 6: Earned DEBT FREE emerald chime
  { frame: 1710, type: "goldenShimmerRise", volume: 0.5, playbackRate: 1.12 },
];
