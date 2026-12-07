import { interpolate } from "remotion";
import type { SfxEvent } from "../../components/audio/SoundEngine";
import { beatToFrame, easing } from "../../lib/timing";

export const EPISODE_FPS = 60;
export const EPISODE_BPM = 120;
export const EPISODE_TOTAL_BEATS = 68;
export const EPISODE_TOTAL_FRAMES = beatToFrame(
  EPISODE_TOTAL_BEATS,
  EPISODE_BPM,
  EPISODE_FPS
); // 2040 frames (34.0s)

export const BUDGET_CONSTANTS = {
  startingCash: 600,
  deliveryMealCost: 30,
  homeMealCost: 6,
  totalWeekdayDinners: 20,
  finalDeliveryCash: 0, // 600 - 20 * 30
  finalCookingCash: 480, // 600 - 20 * 6
} as const;

export const TIMELINE = {
  // Act boundaries (exact spec frames)
  act1Start: 0,
  act1End: 270, // 4.5s — Both 50/50 setup ($600 vs $600)
  act2Start: 270,
  act2End: 570, // 9.5s — Panel B Cooking Focus (42/58)
  act3Start: 570,
  act3End: 1080, // 18.0s — Panel A Delivery Escalation (58/42)
  act4Start: 1080,
  act4End: 1320, // 22.0s — Panel B Week 4 Calm Focus (42/58)
  act5Start: 1320,
  act5End: 1560, // 26.0s — Panel A Consequence + BROKE Stamp (58/42)
  act6Start: 1560,
  act6End: 1815, // 30.25s — Full 50/50 Wide Payoff Pull-Out + SAVED Stamp
  act7Start: 1815,
  act7End: 2040, // 34.0s — Late Punchline (89%) + Clean Theme-Canvas Loop

  // Key physical action beats
  burnerClickFrame: 285,
  panFlipFrame: 448,
  panChime1Frame: 450,
  phoneTap1Frame: 700,
  boxLand1Frame: 718,
  phoneTap2Frame: 810,
  boxLand2Frame: 814,
  phoneTap3Frame: 875,
  boxLand3Frame: 880,
  boxLand4Frame: 984,
  panChime2Frame: 1250,
  brokeStampFrame: 1512,
  savedStampFrame: 1620,

  // Late Punchline & Clean Theme-Canvas Loop (#EFE9DC — zero ghosting!)
  bgmDuckStart: 1797,
  bgmDuckEnd: 1815,
  hudFadeOutStart: 1805,
  hudFadeOutEnd: 1815,
  punchlineStart: 1815,
  punchlineFadeOutStart: 1986,
  punchlineFadeOutEnd: 2010,
  cleanCanvasStart: 2010,
  cleanCanvasEnd: 2028,
  loopFadeInStart: 2028,
  loopFadeInEnd: 2040,
} as const;

/**
 * Multi-surface coordinate constants aligned with SplitLayout (usableBottom = 1632).
 * At topSafeOffset = 200, usableHeight = 1432:
 *   50/50 -> splitY = 916  (spec: 915)
 *   58/42 -> splitY = 1031 (spec: 1025)
 *   42/58 -> splitY = 801  (spec: 805)
 */
export const SPLIT_METRICS = {
  topSafeOffset: 200,
  usableBottom: 1632,
  usableHeight: 1432,
  characterScale: 1.1,
  // Panel-relative grounding offsets (spec exact)
  couchSeatOffsetAboveGround: 72,
  coffeeTableOffsetAboveGround: 62,
  kitchenCounterOffsetAboveGround: 135,
  // Horizontal anchors strictly inside Safe Zone (x: 80..900px)
  charACouchX: 300,
  coffeeTableX: 530,
  charBStartX: 340,
  charBStoveX: 410,
  stoveX: 520,
  meterX: 805,
  windowX: 185,
} as const;

export interface DeliverySplitGeometry {
  topRatio: number;
  focusPanel: "top" | "bottom" | "none";
  focusRatio: number;
  splitY: number;
  topHeight: number;
  bottomHeight: number;
  topGroundY: number;
  topSeatY: number;
  topSurfaceY: number;
  bottomGroundYLocal: number;
  bottomSurfaceYLocal: number;
}

/**
 * Resolves exact panel-relative grounding surfaces dynamically for weighted_split (0.42..0.58)
 * so characters, couch cushions, coffee table boxes, and kitchen stove NEVER drift!
 */
export const computeSplitGeometry = (
  topRatio: number,
  layoutMode: "weighted_split" | "horizontal_split" = "weighted_split"
): DeliverySplitGeometry => {
  const effectiveRatio =
    layoutMode === "horizontal_split"
      ? 0.5
      : Math.max(0.42, Math.min(0.58, topRatio));

  const splitY = Math.round(
    SPLIT_METRICS.topSafeOffset + SPLIT_METRICS.usableHeight * effectiveRatio
  );

  // Panel A (Top): groundY = panelA.bottom - 75 (slightly tighter when compressed at 42%)
  const topGroundY =
    splitY - (effectiveRatio <= 0.45 ? 58 : effectiveRatio >= 0.55 ? 78 : 75);
  const topSeatY = topGroundY - SPLIT_METRICS.couchSeatOffsetAboveGround;
  const topSurfaceY = topGroundY - SPLIT_METRICS.coffeeTableOffsetAboveGround;

  // Panel B (Bottom): keeps global groundY neatly inside Safe Zone (~1538..1554, <= 1600)
  const targetGlobalBottomGround =
    effectiveRatio >= 0.55 ? 1554 : effectiveRatio <= 0.45 ? 1534 : 1542;
  const bottomGroundYLocal = Math.max(460, targetGlobalBottomGround - splitY);
  const bottomSurfaceYLocal =
    bottomGroundYLocal - SPLIT_METRICS.kitchenCounterOffsetAboveGround;

  const focusPanel: "top" | "bottom" | "none" =
    Math.abs(effectiveRatio - 0.5) < 0.002
      ? "none"
      : effectiveRatio > 0.5
        ? "top"
        : "bottom";
  const focusRatio = Math.max(0.5, Math.max(effectiveRatio, 1 - effectiveRatio));

  return {
    topRatio: effectiveRatio,
    focusPanel,
    focusRatio,
    splitY,
    topHeight: splitY,
    bottomHeight: 1920 - splitY,
    topGroundY,
    topSeatY,
    topSurfaceY,
    bottomGroundYLocal,
    bottomSurfaceYLocal,
  };
};

/**
 * Global opacity envelopes:
 *  - Frame 0 Active Hook: 100% visible immediately on Frame 0 (zero blank start!)
 *  - Late Punchline silhouette dim (1815..1986) -> uniform exit (1986..2010)
 *  - 100% clean #EFE9DC theme-canvas rest (2010..2028) -> smooth fade-in (2028..2040) seamlessly looping into Frame 0!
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
 * Clean minimal 10 physical SFX events from Tahap 5 (vol 0.44..0.60, zero spam).
 * Automatic pleasant dialogue bubble pops are merged from cues.ts.
 */
export const DELIVERY_TRAP_PHYSICAL_SFX: SfxEvent[] = [
  // Act 2: Stove burner click + crisp pan flip chime
  { frame: 285, type: "sfx_ui_tick", volume: 0.44, playbackRate: 1.05 },
  { frame: 450, type: "coinCompound", volume: 0.46, playbackRate: 1.08 },
  // Act 3: Phone tap + escalating delivery box drop thuds
  { frame: 700, type: "sfx_ui_tick", volume: 0.48, playbackRate: 1.18 },
  { frame: 718, type: "sfx_boulder_thud", volume: 0.54, playbackRate: 1.06 },
  { frame: 812, type: "stoneHit", volume: 0.52, playbackRate: 1.02 },
  { frame: 878, type: "sfx_boulder_thud", volume: 0.56, playbackRate: 0.96 },
  { frame: 982, type: "sfx_avalanche_hit", volume: 0.58, playbackRate: 0.94 },
  // Act 4: Clean Week 4 pan chime
  { frame: 1250, type: "coinCompound", volume: 0.46, playbackRate: 1.12 },
  // Act 5: Dry risograph BROKE stamp slam
  { frame: 1512, type: "sfx_stamp_slam", volume: 0.6, playbackRate: 0.96 },
  // Act 6: Positive SAVED stamp chime
  { frame: 1620, type: "goldenShimmerRise", volume: 0.5, playbackRate: 1.12 },
];
