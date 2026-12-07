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

const b = (beat: number): number => beatToFrame(beat, EPISODE_BPM, EPISODE_FPS);

/**
 * Beat-aligned timeline markers (120 BPM @ 60fps -> 30 frames per beat).
 */
export const TIMELINE = {
  // Act boundaries
  act1Start: b(0), // f0
  act1End: b(10), // f300
  act2Start: b(10), // f300
  act2End: b(20), // f600
  act3Start: b(20), // f600
  act3End: b(37), // f1110
  act4Start: b(37), // f1110
  act4End: b(46), // f1380
  act5Start: b(46), // f1380
  act5End: b(55), // f1650
  act6Start: b(55), // f1650
  act6End: b(64), // f1920
  act7Start: b(64), // f1920 (88.9% -> Late Punchline Law)
  act7End: b(72), // f2160

  // Act 1 physical beats
  maskSnapFrame: 120,
  loudBubbleStart: 135,
  loudBubbleEnd: 237,
  crowdClapFrame: 210,
  clapsDeltaFrame: 245,

  // Act 2 physical beats
  woodSetDownFrame: 390,
  myselfBubbleStart: 405,
  myselfBubbleEnd: 507,
  bottomSitFrame: 510,

  // Act 3 stone escalation beats
  stone40Frame: 660,
  energyDrop1DeltaFrame: 670,
  stone80Frame: 820,
  keepSmilingStart: 825,
  keepSmilingEnd: 927,
  stone120Frame: 1000,
  energyDrop2DeltaFrame: 1005,

  // Act 4 quiet respect beats
  mugClinkFrame: 1160,
  realTalkBubbleStart: 1170,
  realTalkBubbleEnd: 1272,
  bondsDeltaFrame: 1285,
  breathRingFrame: 1300,

  // Act 5 behind closed doors beats
  doorLockFrame: 1430,
  stoneDropFrame: 1465,
  burnedOutStampFrame: 1540,

  // Act 6 pull-out hold
  pullOutStart: 1650,
  pullOutEnd: 1710,

  // Act 7 late punchline & clean theme-canvas loop
  bgmDuckStart: 1890,
  bgmDuckEnd: 1920,
  hudFadeOutStart: 1912,
  hudFadeOutEnd: 1920,
  punchlineStart: 1920,
  punchlineFadeOutStart: 2076,
  punchlineFadeOutEnd: 2097,
  cleanCanvasStart: 2097,
  cleanCanvasEnd: 2115,
  loopFadeInStart: 2115,
  loopFadeInEnd: 2160,
} as const;

export const SPLIT_METRICS = {
  topSafeOffset: 320,
  usableBottom: 1632,
  usableHeight: 1312,
  characterScale: 1.12,
  /** Exact pelvis-to-floor drop for sitCalmChat/relaxChair at scale 1.12 */
  seatHeightAboveGround: 99,
} as const;

/**
 * Computes dynamic weighted_split geometry from continuous topRatio (0.42..0.58).
 */
export const computeSplitGeometry = (topRatio: number) => {
  const clamped = Math.max(0.42, Math.min(0.58, topRatio));
  const splitY = Math.round(
    SPLIT_METRICS.topSafeOffset + SPLIT_METRICS.usableHeight * clamped
  );
  // Top panel groundY sits comfortably above divider seam
  const topGroundY = splitY - (clamped >= 0.54 ? 76 : clamped <= 0.46 ? 52 : 68);
  // Bottom panel groundY stays strictly inside y <= 1560 (global) with generous room below bottom strip
  const bottomGroundYLocal = Math.min(585, Math.max(465, 1556 - splitY));

  return {
    topRatio: clamped,
    splitY,
    topHeight: splitY,
    bottomHeight: 1920 - splitY,
    topGroundY,
    bottomGroundYLocal,
    focusPanel: (clamped > 0.502
      ? "top"
      : clamped < 0.498
        ? "bottom"
        : "none") as "top" | "bottom" | "none",
    focusRatio: clamped >= 0.5 ? clamped : 1 - clamped,
  };
};

/**
 * Computes global opacity envelopes for HUD, split panels, punchline silhouette, and clean theme-canvas loop.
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
      [TIMELINE.punchlineStart, TIMELINE.punchlineStart + 14],
      [1, 0.52],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (
    frame >= TIMELINE.punchlineFadeOutStart &&
    frame < TIMELINE.cleanCanvasStart
  ) {
    stageOpacity = interpolate(
      frame,
      [TIMELINE.punchlineFadeOutStart, TIMELINE.punchlineFadeOutEnd],
      [0.52, 0],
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
            [TIMELINE.loopFadeInStart, TIMELINE.loopFadeInStart + 24],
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
 * 11 clean physical & emotional SFX events (vol: 0.44..0.60, zero spam).
 * Per-bubble dialogue pops are added automatically via buildDialogueSfxEvents() in cues.ts.
 */
export const STOP_FAKING_PHYSICAL_SFX: SfxEvent[] = [
  // Act 1: mask_snap + crowd_clap
  { frame: TIMELINE.maskSnapFrame, type: "headTurnPop", volume: 0.48, playbackRate: 0.94 },
  { frame: TIMELINE.crowdClapFrame, type: "deltaPop", volume: 0.46, playbackRate: 1.05 },
  // Act 2: wood_setdown
  { frame: TIMELINE.woodSetDownFrame, type: "dustPuff", volume: 0.45, playbackRate: 0.96 },
  // Act 3: stone_thud + stone_heavy
  { frame: TIMELINE.stone40Frame, type: "stoneHit", volume: 0.5, playbackRate: 0.98 },
  { frame: TIMELINE.stone120Frame, type: "sfx_boulder_thud", volume: 0.56, playbackRate: 0.94 },
  // Act 4: mug_clink + warm_chime
  { frame: TIMELINE.mugClinkFrame, type: "plateClank", volume: 0.44, playbackRate: 1.38 },
  { frame: TIMELINE.breathRingFrame, type: "recoveryBreath", volume: 0.48, playbackRate: 1.0 },
  // Act 5: door_lock + stone_drop + stamp_slam
  { frame: TIMELINE.doorLockFrame, type: "chainLock", volume: 0.48, playbackRate: 1.06 },
  { frame: TIMELINE.stoneDropFrame, type: "barbellCrash", volume: 0.56, playbackRate: 0.92 },
  { frame: TIMELINE.burnedOutStampFrame, type: "sfx_stamp_slam", volume: 0.58, playbackRate: 1.0 },
  // Act 7: punchline_hit
  { frame: TIMELINE.punchlineStart, type: "sfx_punchline_drop", volume: 0.6, playbackRate: 1.0 },
];
