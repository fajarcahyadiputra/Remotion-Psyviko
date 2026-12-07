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
  act1End: 300, // 5.0s — Hero alone vs steep hill (Frame 0 active hook!)
  act2Start: 300,
  act2End: 600, // 10.0s — Slip & near defeat near cottage
  act3Start: 600,
  act3End: 1110, // 18.5s — Allies 1-3 arrive in diagonal ink-blue rain
  act4Start: 1110,
  act4End: 1410, // 23.5s — Sunrise clears storm as Hope & Courage join
  act5Start: 1410,
  act5End: 1680, // 28.0s — Summit arrival, boulder rolls away, 5 allies merge into Hero
  act6Start: 1680,
  act6End: 1950, // 32.5s — Wide Panorama Pull-Out Payoff (NO Punchline!)
  act7Start: 1950,
  act7End: 2160, // 36.0s — Late Punchline + Clean Paper Rest + Seamless Loop Fade-In

  // Key physical beats
  stoneGrindFrame: 90,
  slipRecoilFrame: 360,
  cottageDoorOpenFrame: 565,
  disciplineJoinFrame: 655,
  rainStartFrame: 740,
  consistencyJoinFrame: 825,
  resilienceJoinFrame: 995,
  rainClearFrame: 1160,
  hopeJoinFrame: 1165,
  courageJoinFrame: 1295,
  boulderSummitClearFrame: 1455,
  mergeStartFrame: 1515,
  mergeSwellFrame: 1545,
  mergeEndFrame: 1605,
  unbreakableStampFrame: 1620,

  // Late Punchline & Clean Warm Paper Loop (Frame 0 = 100% active, f2124 = 0% ghosting!)
  bgmDuckStart: 1932,
  hudFadeOutStart: 1940,
  hudFadeOutEnd: 1950,
  punchlineStart: 1950,
  punchlineFadeOutStart: 2094,
  punchlineFadeOutEnd: 2114,
  cleanCanvasStart: 2114,
  cleanCanvasEnd: 2130,
  loopFadeInStart: 2130,
  loopFadeInEnd: 2160,
} as const;

export type AllyId =
  | "discipline"
  | "consistency"
  | "resilience"
  | "hope"
  | "courage";

export const ALLY_ORDER: readonly AllyId[] = [
  "discipline",
  "consistency",
  "resilience",
  "hope",
  "courage",
];

export const ALLY_META: Record<
  AllyId,
  {
    label: string;
    spawnFrame: number;
    joinFrame: number;
    mergeStartFrame: number;
    mergeEndFrame: number;
    tone: "info" | "success" | "warm";
  }
> = {
  discipline: {
    label: "DISCIPLINE",
    spawnFrame: 585,
    joinFrame: TIMELINE.disciplineJoinFrame, // 655
    mergeStartFrame: 1515,
    mergeEndFrame: 1545,
    tone: "info",
  },
  consistency: {
    label: "CONSISTENCY",
    spawnFrame: 755,
    joinFrame: TIMELINE.consistencyJoinFrame, // 825
    mergeStartFrame: 1528,
    mergeEndFrame: 1558,
    tone: "info",
  },
  resilience: {
    label: "RESILIENCE",
    spawnFrame: 925,
    joinFrame: TIMELINE.resilienceJoinFrame, // 995
    mergeStartFrame: 1542,
    mergeEndFrame: 1572,
    tone: "success",
  },
  hope: {
    label: "HOPE",
    spawnFrame: 1100,
    joinFrame: TIMELINE.hopeJoinFrame, // 1165
    mergeStartFrame: 1556,
    mergeEndFrame: 1586,
    tone: "success",
  },
  courage: {
    label: "COURAGE",
    spawnFrame: 1230,
    joinFrame: TIMELINE.courageJoinFrame, // 1295
    mergeStartFrame: 1570,
    mergeEndFrame: 1600,
    tone: "warm",
  },
};

/**
 * Dramatic Editorial Hill Proportions (1080x1920, Safe Zone x: 80..900, y: 230..1600):
 *  - Dramatic 410px vertical climb (baseGroundY=1460 -> summitGroundY=1050) filling the mid-stage!
 *  - Generous flat summit plateau (x >= 725) so Hero + Allies stand upright & embrace cleanly!
 *  - Larger Hero (0.94), Allies (0.88), and LIFE boulder (94px) for commanding mobile readability.
 */
export const HILL_LAYOUT = {
  safeLeftX: 80,
  safeRightX: 900,
  baseGroundY: 1420,
  summitGroundY: 1125,
  slopeStartX: 192,
  slopeEndX: 755,
  filletRadius: 44,
  boulderRadius: 90,
  cottageX: 86,
  summitHomeX: 936,
  heroScale: 0.9,
  allyScale: 0.85,
} as const;

/**
 * Exact C1-Continuous Terrain Elevation Y(x) with quadratic smooth fillets (radius 42px)
 * at x=195 and x=725 — strictly monotonic from baseGroundY (1460) -> summitGroundY (1050).
 */
export const getTerrainY = (x: number): number => {
  const { baseGroundY, summitGroundY, slopeStartX, slopeEndX, filletRadius } =
    HILL_LAYOUT;
  const slopeSpan = slopeEndX - slopeStartX;
  const slopePerPx = (summitGroundY - baseGroundY) / slopeSpan;
  const r = filletRadius;

  if (x <= slopeStartX - r) return baseGroundY;
  if (x < slopeStartX + r) {
    const u = (x - (slopeStartX - r)) / (2 * r);
    return baseGroundY + slopePerPx * r * u * u;
  }
  if (x <= slopeEndX - r) {
    return baseGroundY + (x - slopeStartX) * slopePerPx;
  }
  if (x < slopeEndX + r) {
    const v = (slopeEndX + r - x) / (2 * r);
    return summitGroundY - slopePerPx * r * v * v;
  }
  return summitGroundY;
};

/** Exact terrain tangent angle in degrees at horizontal coordinate x */
export const getTerrainAngleDeg = (x: number): number => {
  const dx = 3;
  const dy = getTerrainY(x + dx) - getTerrainY(x - dx);
  return (Math.atan2(dy, dx * 2) * 180) / Math.PI;
};

/** Continuous climb progress (0..100%) reflecting real boulder position & Act 2 slipback */
export const getClimbProgress = (storyFrame: number): number => {
  if (storyFrame < TIMELINE.act1End) {
    return interpolate(storyFrame, [0, TIMELINE.act1End], [6, 18], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  }
  if (storyFrame < TIMELINE.act2End) {
    return interpolate(storyFrame, [TIMELINE.act2Start, 520], [18, 6], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });
  }
  if (storyFrame < TIMELINE.disciplineJoinFrame) {
    return 6;
  }
  if (storyFrame < TIMELINE.act3End) {
    return interpolate(
      storyFrame,
      [TIMELINE.disciplineJoinFrame, TIMELINE.act3End],
      [6, 54],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
  }
  if (storyFrame < TIMELINE.act4End) {
    return interpolate(
      storyFrame,
      [TIMELINE.act4Start, TIMELINE.act4End],
      [54, 95],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
  }
  if (storyFrame < TIMELINE.boulderSummitClearFrame) {
    return interpolate(
      storyFrame,
      [TIMELINE.act5Start, TIMELINE.boulderSummitClearFrame],
      [95, 100],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      }
    );
  }
  return 100;
};

/**
 * Global opacity envelopes:
 *  - Frame 0 Active Hook: 100% visible immediately on Frame 0 (ZERO blank start!)
 *  - Act 7 Punchline silhouettes (1950..2094) -> uniform exit (2094..2114)
 *  - Pure editorial paper rest (2114..2130, 0% ghosting at f=2122!) -> smooth loop fade-in (2130..2160)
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
      [1, 0.18],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (
    frame >= TIMELINE.punchlineFadeOutStart &&
    frame < TIMELINE.cleanCanvasStart
  ) {
    stageOpacity = interpolate(
      frame,
      [TIMELINE.punchlineFadeOutStart, TIMELINE.punchlineFadeOutEnd],
      [0.18, 0],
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

/** Exact 11 clean, minimal physical SFX events synced to TAHAP 5 (gain 0.44..0.55) */
export const WEIGHT_OF_LIFE_PHYSICAL_SFX: SfxEvent[] = [
  { frame: 90, type: "sfx_sub_rumble_soft", volume: 0.45, playbackRate: 0.94 },
  { frame: 360, type: "slipWarning", volume: 0.5, playbackRate: 0.96 },
  { frame: 565, type: "sfx_pebble_tap", volume: 0.44, playbackRate: 0.92 },
  { frame: 655, type: "sfx_boulder_thud", volume: 0.55, playbackRate: 1.02 },
  { frame: 825, type: "coinCompound", volume: 0.46, playbackRate: 0.98 },
  { frame: 995, type: "coinCompound", volume: 0.48, playbackRate: 1.06 },
  { frame: 1165, type: "coinCompound", volume: 0.48, playbackRate: 1.12 },
  { frame: 1295, type: "stoneStack", volume: 0.52, playbackRate: 1.08 },
  { frame: 1455, type: "dustPuff", volume: 0.46, playbackRate: 0.95 },
  { frame: 1545, type: "goldenShimmerRise", volume: 0.54, playbackRate: 1.04 },
  { frame: 1620, type: "sfx_stamp_slam", volume: 0.5, playbackRate: 1.0 },
];
