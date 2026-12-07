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
  act2End: b(22), // f660
  act3Start: b(22), // f660
  act3End: b(34), // f1020
  act4Start: b(34), // f1020
  act4End: b(44), // f1320
  act5Start: b(44), // f1320
  act5End: b(55), // f1650
  act6Start: b(55), // f1650
  act6End: b(64), // f1920
  act7Start: b(64), // f1920 (88.9% -> Late Punchline Law)
  act7End: b(72), // f2160

  // Key physical beats
  guest1BubbleStart: 120,
  guest1BubbleEnd: 222,
  drain1Frame: 210,
  delta1Frame: 225,

  guest2BubbleStart: 390,
  guest2BubbleEnd: 492,
  drain2Frame: 480,
  delta2Frame: 498,

  walkToBenchStart: 660,
  introvertSitFrame: 720,
  leaveBubbleStart: 750,
  leaveBubbleEnd: 852,
  drain3Frame: 840,
  delta3Frame: 858,
  drainedStampFrame: 930,
  drainedStampFadeStart: 1180,
  drainedStampFadeEnd: 1210,

  deepListenerEnterStart: 1020,
  deepListenerSitFrame: 1065,
  deepQuestionStart: 1110,
  deepQuestionEnd: 1218,
  breathRingFrame: 1240,
  warmChimeFrame: 1260,

  cupPlaceFrame: 1345,
  dreamBubbleStart: 1410,
  dreamBubbleEnd: 1512,
  delta4Frame: 1525,
  chargeFullFrame: 1560,

  pullOutStart: 1650,
  pullOutEnd: 1710,

  // Late punchline & Clean Theme-Canvas Loop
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

/**
 * Multi-surface physical coordinate contracts for Single-Stage Lounge Room (1080x1920).
 * All interactive elements stay strictly inside Safe Zone (x: 80..900, y: 230..1600).
 */
export const STAGE_LAYOUT = {
  groundY: 1440,
  exitDoor: { x: 90, width: 95, height: 270, groundY: 1440 },
  cocktailTable: { cx: 265, width: 100, surfaceY: 1170, groundY: 1440 },
  standingZone: {
    introvertX: 382,
    introvertBackX: 360,
    guest1StopX: 552,
    guest2StopX: 542,
  },
  loungeBench: {
    x: 472,
    width: 374,
    seatY: 1300,
    backTopY: 1150,
    groundY: 1440,
    introvertSeatX: 548,
    deepListenerSeatX: 774,
  },
  sideTable: {
    cx: 874,
    width: 56,
    surfaceY: 1280,
    groundY: 1440,
  },
  window: {
    cx: 660,
    cy: 690,
    width: 240,
    height: 268,
  },
  wallClock: {
    cx: 410,
    cy: 630,
    radius: 44,
  },
  pendantLamp: {
    cx: 660,
    y: 476,
    cordTopY: 392,
  },
  characterScale: 1.48,
} as const;

/**
 * Computes global opacity envelopes for HUD, stage silhouettes, and the clean theme-canvas loop reset.
 */
export const computeLoopEnvelopes = (frame: number) => {
  const isLoopReset = frame >= TIMELINE.cleanCanvasStart;

  // FixedHudLayer fades out cleanly 8f prior to punchline, stays 0 during punchline & rest,
  // then fades cleanly back in during f2115..f2160 matching Act 1 initial state.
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

  // Stage opacity: 1.0 during Acts 1-6 -> 0.58 beneath light punchline scrim -> 0 at f2076..f2097
  // -> 0% pure theme.canvasBg rest during f2097..f2115 -> smooth fade-in to Act 1 during f2115..f2160.
  let stageOpacity = 1;
  if (frame >= TIMELINE.punchlineStart && frame < TIMELINE.punchlineFadeOutStart) {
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

  // Strictly 0 during clean rest f2097..f2115 so 0% ghosting ever appears
  const activeOverlayExitOpacity =
    frame >= TIMELINE.punchlineFadeOutStart
      ? interpolate(
          frame,
          [TIMELINE.punchlineFadeOutStart, TIMELINE.punchlineFadeOutEnd],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 1;

  // Texture fades out during clean rest so f2106 is ultra-clean warm sand paper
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
    isLoopReset,
    hudOpacity,
    stageOpacity,
    activeOverlayExitOpacity,
    textureFade,
  };
};

/**
 * Clean physical & emotional SFX cues (vol: 0.42..0.60, zero spam).
 * Per-bubble dialogue pops are auto-synced from cues.ts (DIALOGUE_BUBBLE_SFX_EVENTS).
 */
export const INTROVERT_SFX_EVENTS: SfxEvent[] = [
  // Act 1: Battery drain after small talk volley 1
  { frame: 210, type: "siphonDrain", volume: 0.5, playbackRate: 1.0 },
  // Act 2: Heavy battery drain after small talk volley 2
  { frame: 480, type: "siphonDrain", volume: 0.52, playbackRate: 0.95 },
  // Act 3: Retreat sit + battery low + earned DRAINED stamp
  { frame: 720, type: "couchPlop", volume: 0.45, playbackRate: 0.98 },
  { frame: 840, type: "slipWarning", volume: 0.54, playbackRate: 0.96 },
  { frame: 930, type: "sfx_stamp_slam", volume: 0.58, playbackRate: 1.0 },
  // Act 4: Deep Listener sits + warm turning point chime
  { frame: 1065, type: "couchPlop", volume: 0.42, playbackRate: 1.04 },
  { frame: 1260, type: "recoveryBreath", volume: 0.52, playbackRate: 1.0 },
  // Act 5: Battery hits 100%
  { frame: 1560, type: "goldenShimmerRise", volume: 0.55, playbackRate: 1.02 },
  // Act 7: Late punchline arrival
  { frame: 1920, type: "sfx_punchline_drop", volume: 0.6, playbackRate: 1.0 },
];
