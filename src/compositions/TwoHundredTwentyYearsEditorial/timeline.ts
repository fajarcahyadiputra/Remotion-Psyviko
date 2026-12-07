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
  act1End: 288, // 4.8s — Wide All 3 Glass Vaults (YEAR 1 -> YEAR 3)
  act2Start: 288,
  act2End: 576, // 9.6s — Focus Station 3 Investor quiet years (YEAR 3 -> YEAR 5)
  act3AStart: 576,
  act3AEnd: 816, // 13.6s — Focus Station 1 Spender empty vault + boxes (YEAR 5 -> YEAR 12)
  act3BStart: 816,
  act3BEnd: 1056, // 17.6s — Focus Station 2 Cash Saver inflation erosion (YEAR 12 -> YEAR 15)
  act4Start: 1056,
  act4End: 1392, // 23.2s — Focus Station 3 Investor compounding inflection (YEAR 15 -> YEAR 17)
  act5Start: 1392,
  act5End: 1656, // 27.6s — Focus Station 3 Year 20 glass lid burst $152,000 + COMPOUND WIN
  act6Start: 1656,
  act6End: 1920, // 32.0s — Wide 3-Vault Year 20 Payoff ($0 vs $35,700 vs $152,000, NO Punchline!)
  act7Start: 1920,
  act7End: 2160, // 36.0s — Late Punchline (88.9%) + Clean Warm Paper Loop

  // Key physical beats
  firstDepositFrame: 132,
  investorEarlyDropFrame: 336,
  spenderBoxDropFrame: 600,
  spenderEmptyTapFrame: 756,
  saverInflationErodeFrame: 840,
  investorGrowthSurgeFrame: 1140,
  investorGearSpinFrame: 1224,
  vaultBurstFrame: 1440,
  compoundWinStampFrame: 1536,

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

export type VaultPersonId = "spender" | "saver" | "investor";

export interface VaultStationMetrics {
  id: VaultPersonId;
  label: string;
  subtitle: string;
  stationCenterX: number;
  vaultLeftX: number;
  vaultRightX: number;
  vaultCenterX: number;
  charX: number;
}

/**
 * Exact Multi-Surface Financial Gallery Layout (1080x1920, Safe Zone x: 80..900, y: 230..1600):
 *  - 3 side-by-side glass vaults with scale ticks ($50K, $100K, $150K) + grounded characters
 *  - vaultTopY = 865, surfaceY = 1285 (vault interior height = 420px -> 140px per $50K!)
 *  - groundY = 1455 (pedestals, shoes, delivery boxes, ContactShadows all flush!)
 */
export const VAULT_LAYOUT = {
  safeLeftX: 80,
  safeRightX: 900,
  safeCenterX: 490,
  hookHeaderY: 186,
  timelineBarY: 262,
  windowCenterY: 468,
  windowWidth: 148,
  windowHeight: 140,
  stationHudTopY: 572,
  vaultTopY: 865,
  surfaceY: 1285,
  groundY: 1455,
  vaultHeight: 420,
  vaultWidth: 110,
  characterScale: 1.0,
  stations: {
    spender: {
      id: "spender",
      label: "SPENDER",
      subtitle: "SPENDS ALL",
      stationCenterX: 218,
      vaultLeftX: 132,
      vaultRightX: 242,
      vaultCenterX: 187,
      charX: 304,
    },
    saver: {
      id: "saver",
      label: "CASH SAVER",
      subtitle: "-3% INFLATION",
      stationCenterX: 490,
      vaultLeftX: 404,
      vaultRightX: 514,
      vaultCenterX: 459,
      charX: 576,
    },
    investor: {
      id: "investor",
      label: "INVESTOR",
      subtitle: "COMPOUNDS",
      stationCenterX: 762,
      vaultLeftX: 676,
      vaultRightX: 786,
      vaultCenterX: 731,
      charX: 848,
    },
  } satisfies Record<VaultPersonId, VaultStationMetrics>,
} as const;

export const PERSON_ORDER: readonly VaultPersonId[] = [
  "spender",
  "saver",
  "investor",
];

/** Converts dollar value ($0..$165,000) to physical stack height in px (140px per $50K, $150K = 420px) */
export const dollarsToStackHeight = (dollars: number): number => {
  const clamped = Math.max(0, Math.min(165000, dollars));
  return (clamped / 150000) * VAULT_LAYOUT.vaultHeight;
};

/** Continuous clamped Year progression (1.0 -> 20.0) aligned to every story act */
export const computeYearFloat = (storyFrame: number): number => {
  if (storyFrame <= TIMELINE.act1End) {
    return interpolate(storyFrame, [0, TIMELINE.act1End], [1, 3], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (storyFrame <= TIMELINE.act2End) {
    return interpolate(
      storyFrame,
      [TIMELINE.act2Start, TIMELINE.act2End],
      [3, 5],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (storyFrame <= TIMELINE.act3AEnd) {
    return interpolate(
      storyFrame,
      [TIMELINE.act3AStart, TIMELINE.act3AEnd],
      [5, 12],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (storyFrame <= TIMELINE.act3BEnd) {
    return interpolate(
      storyFrame,
      [TIMELINE.act3BStart, TIMELINE.act3BEnd],
      [12, 15],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (storyFrame <= TIMELINE.act4End) {
    return interpolate(
      storyFrame,
      [TIMELINE.act4Start, TIMELINE.act4End],
      [15, 17],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (storyFrame <= TIMELINE.vaultBurstFrame) {
    return interpolate(
      storyFrame,
      [TIMELINE.act5Start, TIMELINE.vaultBurstFrame],
      [17, 20],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  return 20;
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

/** Exact 9 clean, studio-balanced physical SFX events synced to SECTION A (gain 0.42..0.58) */
export const VAULT_PHYSICAL_SFX: SfxEvent[] = [
  { frame: 132, type: "sfx_coin_drop", volume: 0.46, playbackRate: 1.04 },
  { frame: 336, type: "tick", volume: 0.44, playbackRate: 0.96 },
  { frame: 600, type: "stoneStack", volume: 0.48, playbackRate: 0.92 },
  { frame: 756, type: "sfx_pebble_tap", volume: 0.44, playbackRate: 1.15 },
  { frame: 840, type: "sfx_bag_rustle", volume: 0.45, playbackRate: 0.88 },
  { frame: 1140, type: "coinCompound", volume: 0.48, playbackRate: 1.08 },
  { frame: 1224, type: "tick", volume: 0.42, playbackRate: 1.18 },
  { frame: 1440, type: "goldenShimmerRise", volume: 0.58, playbackRate: 1.06 },
  { frame: 1536, type: "sfx_stamp_slam", volume: 0.46, playbackRate: 1.02 },
];
