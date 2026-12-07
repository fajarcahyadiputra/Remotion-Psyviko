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
  // 7 Continuous Act Boundaries (60fps, 120 BPM)
  act1Start: 0,
  act1End: 300, // 5.0s — 4 Lanes Launch (Frame 0 = 100% active!)
  act2Start: 300,
  act2End: 580, // 9.67s — Lane 4 MOTIVATION Hype Crash at 42m
  act3AStart: 580,
  act3AEnd: 820, // 13.67s — Lane 3 OVERTHINKING Whiteboard at 0.0m
  act3BStart: 820,
  act3BEnd: 1110, // 18.5s — Lane 1 OBSESSION Surge & Overheat Crash at 78m
  act4Start: 1110,
  act4End: 1410, // 23.5s — Lane 2 DISCIPLINE Metronomic Quiet Progress
  act5Start: 1410,
  act5End: 1680, // 28.0s — Lane 2 Crosses 100m Finish & Earns WINNER Stamp
  act6Start: 1680,
  act6End: 1944, // 32.4s — Wide Pull-Out Payoff (All 4 Lanes 100%, NO Punchline!)
  act7Start: 1944,
  act7End: 2160, // 36.0s — Late 2-Line Punchline + Pure Canvas Clean Loop Rest

  // Key Physical Story Beats
  motivationQuitFrame: 435,
  obsessionCrashFrame: 1005,
  disciplineFinishFrame: 1470,
  winnerStampFrame: 1545,

  // Late Punchline & Seamless Blueprint Navy Loop (0% ghosting at f2152!)
  bgmDuckStart: 1926,
  hudFadeOutStart: 1934,
  hudFadeOutEnd: 1944,
  punchlineStart: 1944,
  punchlineFadeOutStart: 2102,
  punchlineFadeOutEnd: 2120,
  cleanCanvasStart: 2120,
  cleanCanvasEnd: 2154,
  loopFadeInStart: 2154,
  loopFadeInEnd: 2160,
} as const;

export type LaneId = "obsession" | "discipline" | "overthinking" | "motivation";

export interface RailLaneMetrics {
  id: LaneId;
  label: string;
  cardTopY: number;
  cardBottomY: number;
  railGroundY: number;
  hudLabelY: number;
  accessory: "none" | "glasses" | "cap" | "scarf";
}

export const LANE_ORDER: readonly LaneId[] = [
  "obsession",
  "discipline",
  "overthinking",
  "motivation",
];

/**
 * Locked FourMinersBlueprint 4-Card Stacked Proportions (1080x1920, 9:16):
 *  - Hook header centered at y=146 (WHO REACHES THE END?)
 *  - 4 large rounded blueprint navy cards (y: 256..1534, 306px tall each)
 *  - Track span: cart center 254 (0.0m) -> 784 (100m), Finish Gate at x=838 (safely inside <= 900)
 *  - Bottom engineering depth/distance ruler at y=1556 + centered P S Y V I K O watermark at y=1596
 */
export const RAIL_LAYOUT = {
  hookHeaderY: 146,
  cardLeftX: 44,
  cardRightX: 1036,
  trackStartX: 286, // Generous left margin inside card so back feet NEVER touch cardLeftX=44 on Frame 0!
  trackFinishCartCenterX: 784, // Cart center X at 100m (cart front bumper touches Finish Gate at 838!)
  finishGateX: 838,
  cartHalfWidth: 54,
  cartWheelRadius: 16,
  whiteboardX: 130, // Lane 3 Rolling Whiteboard cleanly left of Overthinking
  overthinkingCartIdleX: 342, // Clean 55px separation behind Overthinking's heel (ZERO leg overlap!)
  rulerY: 1556,
  characterScale: 0.84,
  lanes: {
    obsession: {
      id: "obsession",
      label: "OBSESSION",
      cardTopY: 256,
      cardBottomY: 562,
      railGroundY: 536,
      hudLabelY: 286,
      accessory: "scarf",
    },
    discipline: {
      id: "discipline",
      label: "DISCIPLINE",
      cardTopY: 580,
      cardBottomY: 886,
      railGroundY: 860,
      hudLabelY: 610,
      accessory: "none",
    },
    overthinking: {
      id: "overthinking",
      label: "OVERTHINKING",
      cardTopY: 904,
      cardBottomY: 1210,
      railGroundY: 1184,
      hudLabelY: 934,
      accessory: "glasses",
    },
    motivation: {
      id: "motivation",
      label: "MOTIVATION",
      cardTopY: 1228,
      cardBottomY: 1534,
      railGroundY: 1508,
      hudLabelY: 1258,
      accessory: "cap",
    },
  } satisfies Record<LaneId, RailLaneMetrics>,
} as const;

/** Converts physical race distance (0..100m) to cart center X (254..784px). */
export const metersToCartX = (meters: number): number =>
  interpolate(
    meters,
    [0, 100],
    [RAIL_LAYOUT.trackStartX, RAIL_LAYOUT.trackFinishCartCenterX],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

/** Converts ruler tick meters (0..100m) to front-bumper finish alignment X (308..838px). */
export const metersToRulerX = (meters: number): number =>
  metersToCartX(meters) + RAIL_LAYOUT.cartHalfWidth;

/**
 * Pure deterministic distance curves (0.0m -> 100.0m) per lane:
 *  - Motivation: fast start (22m -> 42m), hype hits 0% at f=435 and quits forever.
 *  - Overthinking: stays strictly at 0.0m sketching equations on whiteboard the entire race.
 *  - Obsession: pushes aggressively (18m -> 44m -> 78m), axle jams & burns out at f=1005.
 *  - Discipline: calm metronomic continuous progress 0m -> 100m (finishes cleanly at f=1470).
 */
export const getLaneMeters = (laneId: LaneId, storyFrame: number): number => {
  const f = Math.max(0, storyFrame);

  if (laneId === "overthinking") {
    return 0;
  }

  if (laneId === "motivation") {
    if (f <= TIMELINE.act1End) {
      return interpolate(f, [0, TIMELINE.act1End], [0, 22], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      });
    }
    if (f <= TIMELINE.motivationQuitFrame) {
      return interpolate(
        f,
        [TIMELINE.act1End, TIMELINE.motivationQuitFrame],
        [22, 42],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        }
      );
    }
    return 42;
  }

  if (laneId === "obsession") {
    if (f <= TIMELINE.act1End) {
      return interpolate(f, [0, TIMELINE.act1End], [0, 18], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
    if (f <= TIMELINE.act3BStart) {
      return interpolate(f, [TIMELINE.act1End, TIMELINE.act3BStart], [18, 44], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
    if (f <= TIMELINE.obsessionCrashFrame) {
      return interpolate(
        f,
        [TIMELINE.act3BStart, TIMELINE.obsessionCrashFrame],
        [44, 78],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        }
      );
    }
    return 78;
  }

  // Discipline: smooth unbroken metronomic curve 0m -> 100m (never stalls!)
  if (f <= TIMELINE.act1End) {
    return interpolate(f, [0, TIMELINE.act1End], [0, 11], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (f <= TIMELINE.act2End) {
    return interpolate(f, [TIMELINE.act1End, TIMELINE.act2End], [11, 24], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (f <= TIMELINE.act3BEnd) {
    return interpolate(f, [TIMELINE.act2End, TIMELINE.act3BEnd], [24, 52], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (f <= TIMELINE.act4End) {
    return interpolate(f, [TIMELINE.act3BEnd, TIMELINE.act4End], [52, 91], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }
  if (f <= TIMELINE.disciplineFinishFrame) {
    return interpolate(
      f,
      [TIMELINE.act4End, TIMELINE.disciplineFinishFrame],
      [91, 100],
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
 * Global opacity envelopes (AGENTS.md Frame 0 Active Hook + Pure Blueprint Navy Clean Rest):
 *  - Frame 0 is 100% active & visible (ZERO blank frame 0!)
 *  - Act 7 Punchline silhouettes (1944..2102) -> uniform fade-out (2102..2120)
 *  - Pure theme.canvasBg clean rest window (2120..2154 -> 0% ghosting at f=2152!) -> loop fade-in (2154..2160)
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
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );

  let stageOpacity = 1;
  if (
    frame >= TIMELINE.punchlineStart &&
    frame < TIMELINE.punchlineFadeOutStart
  ) {
    stageOpacity = interpolate(
      frame,
      [TIMELINE.punchlineStart, TIMELINE.punchlineStart + 18],
      [1, 0.24],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (
    frame >= TIMELINE.punchlineFadeOutStart &&
    frame < TIMELINE.cleanCanvasStart
  ) {
    stageOpacity = interpolate(
      frame,
      [TIMELINE.punchlineFadeOutStart, TIMELINE.punchlineFadeOutEnd],
      [0.24, 0],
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
    frame >= TIMELINE.punchlineFadeOutStart && frame < TIMELINE.loopFadeInStart
      ? interpolate(
          frame,
          [TIMELINE.punchlineFadeOutStart, TIMELINE.punchlineFadeOutEnd],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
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

/** Exactly 10 clean studio-balanced physical SFX events mapped to built-in assets */
export const RAIL_RACE_PHYSICAL_SFX: SfxEvent[] = [
  { frame: 20, type: "tick", volume: 0.48, playbackRate: 1.12 },
  { frame: 180, type: "whoosh", volume: 0.44, playbackRate: 1.04 },
  { frame: 445, type: "engineStall", volume: 0.48, playbackRate: 0.94 },
  { frame: 620, type: "markerScribble", volume: 0.44, playbackRate: 1.0 },
  { frame: 900, type: "strainCreak", volume: 0.46, playbackRate: 1.06 },
  { frame: 1005, type: "chainClank", volume: 0.56, playbackRate: 0.92 },
  { frame: 1170, type: "stepSteady", volume: 0.44, playbackRate: 1.0 },
  { frame: 1320, type: "coinCompound", volume: 0.48, playbackRate: 1.05 },
  { frame: 1470, type: "goldenShimmerRise", volume: 0.55, playbackRate: 1.08 },
  { frame: 1545, type: "stamp", volume: 0.5, playbackRate: 1.02 },
];
