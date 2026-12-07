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

const b = (beat: number): number => beatToFrame(beat, EPISODE_BPM, EPISODE_FPS);

/**
 * Beat-aligned timeline markers (120 BPM @ 60fps -> 30 frames per beat).
 */
export const TIMELINE = {
  // Act boundaries
  act1Start: b(0), // f0
  act1End: b(9), // f270
  act2Start: b(9), // f270
  act2End: b(19), // f570
  act3Start: b(19), // f570
  act3End: b(34), // f1020
  act4Start: b(34), // f1020
  act4End: b(43), // f1290
  act5Start: b(43), // f1290
  act5End: b(52), // f1560
  act6Start: b(52), // f1560
  act6End: 1818, // 30.3s (89.1% -> Late Punchline Law)
  act7Start: 1818,
  act7End: b(68), // f2040

  // Key physical beats
  knotDropFrame: 20,
  loudSlam1Frame: 600,
  loudPeakStrainFrame: 890,
  introvertBreathFrame: 1065,
  solutionLandFrame: 1380,
  solutionMorphEndFrame: 1394,
  allNoiseStampFrame: 1470,

  // Late Punchline & Clean Daylight Theme-Canvas Loop
  bgmDuckStart: 1790,
  bgmDuckEnd: 1818,
  hudFadeOutStart: 1810,
  hudFadeOutEnd: 1818,
  punchlineStart: 1818,
  punchlineFadeOutStart: 1974,
  punchlineFadeOutEnd: 1995,
  cleanCanvasStart: 1995,
  cleanCanvasEnd: 2010,
  loopFadeInStart: 2010,
  loopFadeInEnd: 2040,
} as const;

/**
 * Multi-surface physical coordinate contracts for Swiss Daylight Single-Stage Boardroom.
 * All critical elements stay strictly inside Safe Zone (x: 80..900, y: 230..1600).
 */
export const BOARDROOM_LAYOUT = {
  groundY: 1380,
  seatY: 1230,
  tableSurfaceY: 1150,
  tableLeftX: 268,
  tableRightX: 712,
  tableCenterX: 490,
  loudChairX: 155,
  loudStandX: 222,
  introvertChairX: 815,
  introvertPlaceX: 650,
  introvertStandX: 742,
  colleaguesX: [345, 476, 602] as const,
  colleaguesSeatY: 1170,
  window: {
    cx: 490,
    cy: 680,
    width: 440,
    height: 340,
  },
  wallClock: {
    cx: 815,
    cy: 560,
    radius: 34,
  },
  characterScale: 1.52,
  colleagueScale: 1.26,
} as const;

/**
 * Computes global opacity envelopes for HUD, stage silhouettes, and the clean theme-canvas loop reset.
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
            [TIMELINE.loopFadeInStart, TIMELINE.loopFadeInStart + 20],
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
 * Clean physical & emotional SFX events (vol: 0.42..0.58, zero spam).
 * Per-bubble dialogue pops are auto-generated from cues.ts via buildDialogueSfxEvents().
 */
export const QUIET_MINDS_PHYSICAL_SFX: SfxEvent[] = [
  // Act 1: ProblemKnot lands heavily on conference table
  { frame: TIMELINE.knotDropFrame, type: "sfx_boulder_thud", volume: 0.54, playbackRate: 0.96 },
  // Act 3: Loud One slams table + peak vocal strain
  { frame: TIMELINE.loudSlam1Frame, type: "stoneHit", volume: 0.5, playbackRate: 0.98 },
  { frame: TIMELINE.loudPeakStrainFrame, type: "strainCreak", volume: 0.46, playbackRate: 1.0 },
  // Act 4: Introvert calm inhale
  { frame: TIMELINE.introvertBreathFrame, type: "breathIn", volume: 0.42, playbackRate: 1.0 },
  // Act 5: PrecisionSolution snaps knot into SolvedCube + earned ALL NOISE stamp
  { frame: TIMELINE.solutionLandFrame, type: "goldenShimmerRise", volume: 0.58, playbackRate: 1.08 },
  { frame: TIMELINE.allNoiseStampFrame, type: "sfx_stamp_slam", volume: 0.56, playbackRate: 1.0 },
  // Act 7: Authoritative clean punchline drop
  { frame: TIMELINE.punchlineStart, type: "sfx_punchline_drop", volume: 0.56, playbackRate: 1.0 },
];
