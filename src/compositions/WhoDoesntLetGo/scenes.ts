import { Easing, interpolate } from "remotion";
import {
  computeStickmanJoints,
  interpolatePose,
  STICKMAN_POSES,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
} from "../../components/stickman/StickmanRig";
import {
  applyCharacterLife,
  computeSpeakingCadence,
  transitionPoseWithCraft,
} from "../../lib/characterMotion";
import { SPEECH_BUBBLES } from "./cues";
import {
  CLIFF_LAYOUT,
  CLIMBER_ORDER,
  EPISODE_FPS,
  feetToWorldY,
  TIMELINE,
  type CliffLaneDef,
  type ClimberId,
} from "./timeline";

export type ClimberMode = "climbing" | "slipping" | "falling" | "summit" | "gone";

export interface ClimberSceneState {
  id: ClimberId;
  feet: number;
  displayFeet: number;
  mode: ClimberMode;
  visible: boolean;
  /** World SVG position passed to StickmanRig */
  charX: number;
  charY: number;
  /** Exact world head position solved via FK for SpeechBubble & FloatingDelta anchoring */
  headX: number;
  headY: number;
  /** Exact gripping hand world position for chalk TapRipple FX */
  gripHandX: number;
  gripHandY: number;
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  strainLevel: number;
  actionPulse: number;
  speakingIntensity: number;
  headLookTarget: number;
  laneOpacity: number;
  statusTag: string | null;
}

export interface WhoDoesntLetGoScene {
  /** Current timeline day (1..90) */
  dayNumber: number;
  /** Active milestone progress dots (1..6) */
  activeDots: number;
  /** Weather & sky mood: 0 = crisp dawn, 1 = full storm */
  rainIntensity: number;
  /** Golden summit sunrise warmth (0..1 across Acts 4..6) */
  goldenDawnProgress: number;
  /** Anger lane heat/fuel gauge (0..1 -> drains to 0 at f=786) */
  angerFuel: number;
  /** Obsession rock handhold crack progress (0..1) and shatter progress (0..1) */
  obsessionCrackProgress: number;
  obsessionBreakProgress: number;
  /** Act 6 Dotted Fall Markers reveal opacity (0..1) */
  fallMarkersOpacity: number;
  /** Summit flag wave glow pulse when touched (0..1) */
  flagTouchPulse: number;
  /** Exact FK-solved X coordinate of Summit Flagpole so Discipline's palm contacts 0px flush */
  summitFlagPoleX: number;
  /** Per-climber deterministic state */
  climbers: Record<ClimberId, ClimberSceneState>;
}

const easeOutCubic = Easing.out(Easing.cubic);
const easeInOutCubic = Easing.inOut(Easing.cubic);

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

// Pre-compute exact flagpole X from FK so flag_touch hand rests 0px flush on the pole
const FLAG_TOUCH_JOINTS = computeStickmanJoints({
  pose: STICKMAN_POSES.flag_touch,
  x: CLIFF_LAYOUT.summitCharX,
  y: CLIFF_LAYOUT.summitLedgeY,
  scale: CLIFF_LAYOUT.characterScale,
  facing: "right",
  anchorMode: "ground",
});
export const EXACT_SUMMIT_FLAG_POLE_X = Math.round(
  FLAG_TOUCH_JOINTS.world.frontHand.x
);

/** Computes deterministic elevation curve (0..1,000 FT) for each climber. */
const computeClimberFeet = (id: ClimberId, f: number): number => {
  if (id === "discipline") {
    // Calm, unwavering steady rhythm from Day 1 (55 FT) -> Day 90 (1,000 FT at f=1418)
    return interpolate(
      f,
      [0, 150, 294, 588, 840, 1092, 1356, 1418],
      [55, 82, 115, 240, 480, 660, 930, 1000],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }

  if (id === "obsession") {
    // Tight frantic climb up to 860 FT, then hold snaps at f=1036 and drops!
    if (f <= TIMELINE.obsessionSnapFrame) {
      return interpolate(
        f,
        [0, 150, 294, 588, 840, 960, TIMELINE.obsessionSnapFrame],
        [70, 155, 210, 340, 680, 825, 860],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
    }
    const dt = (f - TIMELINE.obsessionSnapFrame) / EPISODE_FPS;
    return 860 - dt * dt * 620;
  }

  if (id === "anger") {
    // Aggressive bursts up to 610 FT, fuel runs empty at f=786, drops at f=798!
    if (f <= TIMELINE.angerDropFrame) {
      return interpolate(
        f,
        [0, 150, 294, 588, 720, TIMELINE.angerFuelEmptyFrame, TIMELINE.angerDropFrame],
        [80, 200, 255, 420, 585, 610, 610],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
    }
    const dt = (f - TIMELINE.angerDropFrame) / EPISODE_FPS;
    return 610 - dt * dt * 580;
  }

  // Motivation: massive Day 1 hype surge to 380 FT, stalls in rain, lets go at f=474!
  if (f <= TIMELINE.motivationDropFrame) {
    return interpolate(
      f,
      [0, 150, 240, 294, 380, TIMELINE.motivationDropFrame],
      [95, 255, 320, 350, 380, 380],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  const dt = (f - TIMELINE.motivationDropFrame) / EPISODE_FPS;
  return 380 - dt * dt * 560;
};

/** Evaluates active speaking cadence for any climber with a live SpeechBubble. */
const computeClimberSpeaking = (id: ClimberId, f: number) => {
  for (const b of SPEECH_BUBBLES) {
    if (b.speaker === id && f >= b.startFrame && f <= b.endFrame) {
      return computeSpeakingCadence({
        frame: f,
        startFrame: b.startFrame,
        endFrame: b.endFrame,
        seed: id.length * 13,
        pace: id === "discipline" ? "calm" : id === "anger" ? "fast" : "normal",
      });
    }
  }
  return { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };
};

export const computeWhoDoesntLetGoScene = (
  rawFrame: number
): WhoDoesntLetGoScene => {
  // Tail loop bridge smoothly displays Frame 0 state so the loop connects seamlessly
  const f = rawFrame >= TIMELINE.loopFadeInStart ? 0 : rawFrame;

  // 1. Timeline Day progression (DAY 1 -> DAY 90) & 6 milestone progress dots
  const dayNumber = Math.round(
    interpolate(
      f,
      [0, 294, 588, 840, 1092, 1356, 1442],
      [1, 3, 7, 21, 45, 82, 90],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    )
  );

  const activeDots =
    f >= TIMELINE.flagTouchFrame
      ? 6
      : f >= TIMELINE.act4Start
        ? 5
        : f >= TIMELINE.act3Mid
          ? 4
          : f >= TIMELINE.act3Start
            ? 3
            : f >= TIMELINE.act2Start
              ? 2
              : 1;

  // 2. Weather cycle: Clear blueprint dawn -> diagonal rainstorm -> clearing golden sunrise
  const rainIntensity =
    f < TIMELINE.rainStartFrame
      ? 0
      : f < TIMELINE.act4Start
        ? interpolate(
            f,
            [TIMELINE.rainStartFrame, TIMELINE.rainStartFrame + 54],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : interpolate(f, [TIMELINE.act4Start, TIMELINE.act4End - 24], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

  const goldenDawnProgress = interpolate(
    f,
    [TIMELINE.act4Start + 90, TIMELINE.act5Start + 90],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easeInOutCubic,
    }
  );

  // 3. Hero Prop States
  const angerFuel =
    f < TIMELINE.act3Start
      ? interpolate(f, [0, TIMELINE.act3Start], [0.85, 0.72], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : interpolate(
          f,
          [TIMELINE.act3Start, TIMELINE.angerFuelEmptyFrame - 48, TIMELINE.angerFuelEmptyFrame],
          [0.72, 0.22, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );

  const obsessionCrackProgress = interpolate(
    f,
    [TIMELINE.obsessionCrackFrame - 45, TIMELINE.obsessionSnapFrame],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const obsessionBreakProgress = interpolate(
    f,
    [TIMELINE.obsessionSnapFrame, TIMELINE.obsessionSnapFrame + 44],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const fallMarkersOpacity = interpolate(
    f,
    [TIMELINE.act6Start + 24, TIMELINE.act6Start + 72],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const flagTouchPulse =
    f >= TIMELINE.flagTouchFrame
      ? interpolate(
          f,
          [TIMELINE.flagTouchFrame, TIMELINE.flagTouchFrame + 36],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

  // 4. Per-Climber State Solver
  const climbers = {} as Record<ClimberId, ClimberSceneState>;

  CLIMBER_ORDER.forEach((id, idx) => {
    const lane: CliffLaneDef = CLIFF_LAYOUT.lanes[id];
    const feet = computeClimberFeet(id, f);
    const speak = computeClimberSpeaking(id, f);

    // Determine mode & visibility
    let mode: ClimberMode = "climbing";
    if (id === "discipline") {
      mode = f >= TIMELINE.disciplinePullOverStart ? "summit" : "climbing";
    } else if (id === "motivation") {
      if (f >= TIMELINE.motivationDropFrame) mode = "falling";
      else if (f >= TIMELINE.motivationSlipFrame) mode = "slipping";
    } else if (id === "anger") {
      if (f >= TIMELINE.angerDropFrame) mode = "falling";
      else if (f >= TIMELINE.angerFuelEmptyFrame - 18) mode = "slipping";
    } else if (id === "obsession") {
      if (f >= TIMELINE.obsessionDropFrame) mode = "falling";
      else if (f >= TIMELINE.obsessionSnapFrame - 12) mode = "slipping";
    }

    const displayFeet =
      id === "discipline"
        ? Math.min(1000, Math.round(feet))
        : lane.fallFeet !== undefined && mode === "falling"
          ? lane.fallFeet
          : Math.max(0, Math.round(feet));

    // Lane spotlight dimming during Act 4 solo Discipline push-in (returns to 1.0 in Act 6 panorama)
    let laneOpacity = 1;
    if (id !== "discipline" && f >= TIMELINE.act4Start && f < TIMELINE.act6Start) {
      const dimIn = interpolate(
        f,
        [TIMELINE.act4Start, TIMELINE.act4Start + 36],
        [1, 0.44],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
      laneOpacity = dimIn;
    } else if (id !== "discipline" && f >= TIMELINE.act6Start) {
      laneOpacity = interpolate(
        f,
        [TIMELINE.act6Start, TIMELINE.act6Start + 42],
        [0.44, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
    }

    // Status tag for HUD badge
    let statusTag: string | null = null;
    if (id === "motivation" && f >= TIMELINE.motivationDropFrame) {
      statusTag = "QUIT";
    } else if (id === "anger" && f >= TIMELINE.angerDropFrame) {
      statusTag = "EMPTY";
    } else if (id === "obsession" && f >= TIMELINE.obsessionDropFrame) {
      statusTag = "SNAPPED";
    } else if (id === "discipline" && f >= TIMELINE.flagTouchFrame) {
      statusTag = "SUMMIT";
    }

    // Expressions, HeadIcons, Strain & Pose
    let expression: StickmanExpression = "focused";
    let headIcon: StickmanHeadIcon = "none";
    let strainLevel = 0;
    let actionPulse = speak.entryPulse * 0.55;
    let headLookTarget = 0;

    // Climbing cycle phase driven strictly by elevation traveled (zero slipping!)
    const stepFeet = id === "motivation" ? 30 : id === "anger" ? 28 : 26;
    const climbPhase = (Math.max(0, feet) / stepFeet) * Math.PI + idx * 0.9;
    const cycleMix = 0.5 + 0.5 * Math.sin(climbPhase);

    let basePose: StickmanPose = interpolatePose(
      STICKMAN_POSES.climbing_reach,
      STICKMAN_POSES.climbing_pull,
      cycleMix
    );

    if (id === "discipline") {
      if (f < TIMELINE.act4Start) {
        expression = "calm";
      } else if (f < TIMELINE.disciplineStandSummit) {
        expression = "focused";
      } else {
        expression = "proud";
        if (f >= TIMELINE.flagTouchFrame && f < TIMELINE.flagTouchFrame + 90) {
          headIcon = "spark";
        }
      }
      // Subtle chalk-grip action pulse on key steady holds
      if (
        Math.abs(f - TIMELINE.disciplineCalmGrip1) < 8 ||
        Math.abs(f - TIMELINE.disciplineCalmGrip2) < 8
      ) {
        actionPulse = Math.max(actionPulse, 0.5);
      }

      if (f >= TIMELINE.disciplinePullOverStart && f < TIMELINE.disciplineStandSummit) {
        const t = interpolate(
          f,
          [TIMELINE.disciplinePullOverStart, TIMELINE.disciplineStandSummit],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        basePose = transitionPoseWithCraft(
          STICKMAN_POSES.climbing_pull,
          STICKMAN_POSES.summit_stand,
          t,
          { anticipation: 0.08, overshoot: 0.05 }
        );
      } else if (f >= TIMELINE.disciplineStandSummit && f < TIMELINE.flagTouchFrame + 42) {
        const reachT = interpolate(
          f,
          [TIMELINE.disciplineStandSummit + 4, TIMELINE.flagTouchFrame],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOutCubic }
        );
        const relaxT = interpolate(
          f,
          [TIMELINE.flagTouchFrame + 22, TIMELINE.flagTouchFrame + 42],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOutCubic }
        );
        const reachPose = interpolatePose(
          STICKMAN_POSES.summit_stand,
          STICKMAN_POSES.flag_touch,
          reachT
        );
        basePose = interpolatePose(reachPose, STICKMAN_POSES.summit_stand, relaxT);
        if (Math.abs(f - TIMELINE.flagTouchFrame) < 10) {
          actionPulse = 0.65;
        }
      } else if (f >= TIMELINE.flagTouchFrame + 42) {
        basePose = STICKMAN_POSES.summit_stand;
      }
    } else if (id === "motivation") {
      if (f < TIMELINE.rainStartFrame) {
        expression = "excited";
        headIcon = f >= 75 && f < 260 ? "spark" : "none";
        if (f >= 165 && f < 275) {
          // Glances smugly downward at slower climbers
          headLookTarget = 16;
        }
      } else if (mode === "climbing") {
        // Instantly discouraged & shivering when rainstorm begins
        expression = "sad";
        headIcon = "sweat";
        strainLevel = 0.35;
        basePose = {
          ...basePose,
          torsoLean: 4,
          headTilt: 14,
          backUpperArm: 84,
          frontUpperArm: 96,
        };
      } else if (mode === "slipping") {
        expression = "tired";
        headIcon = "sigh";
        strainLevel = 0.45;
        basePose = STICKMAN_POSES.climbing_slip;
      } else {
        expression = "sad";
        headIcon = "none";
        basePose = STICKMAN_POSES.climbing_falling;
      }
    } else if (id === "anger") {
      if (f < TIMELINE.angerFuelEmptyFrame - 48) {
        expression = "angry";
        headIcon = f >= 120 && f < 740 ? "anger_vein" : "none";
        strainLevel = f >= TIMELINE.act3Start ? 0.38 : 0.16;
        // Aggressive jerking climb cadence
        const jerk = Math.sin(f * 0.24) * 8;
        basePose = {
          ...basePose,
          frontUpperArm: basePose.frontUpperArm + jerk,
          torsoLean: basePose.torsoLean + 4,
        };
      } else if (mode === "slipping" || mode === "climbing") {
        expression = "tired";
        headIcon = "sigh";
        strainLevel = 0.65;
        basePose = interpolatePose(basePose, STICKMAN_POSES.climbing_slip, 0.7);
      } else {
        expression = "tired";
        headIcon = "none";
        basePose = STICKMAN_POSES.climbing_falling;
      }
    } else if (id === "obsession") {
      if (f < 720) {
        expression = "focused";
        strainLevel = 0.12;
      } else if (f < TIMELINE.obsessionSnapFrame) {
        expression = "strained";
        headIcon = "sweat";
        strainLevel = interpolate(
          f,
          [720, TIMELINE.obsessionSnapFrame],
          [0.35, 0.96],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        // Tight white-knuckle cling close to cliff face
        basePose = {
          ...basePose,
          torsoLean: basePose.torsoLean + 6,
        };
      } else if (mode === "slipping") {
        expression = "shocked";
        headIcon = "exclamation";
        strainLevel = 1.0;
        basePose = STICKMAN_POSES.climbing_slip;
      } else {
        expression = "shocked";
        headIcon = "exclamation";
        basePose = STICKMAN_POSES.climbing_falling;
      }
    }

    // Apply organic breathing & micro-life via reusable characterMotion engine
    const isSummitStanding = id === "discipline" && f >= TIMELINE.disciplineStandSummit;
    const isTouchingFlag =
      id === "discipline" &&
      f >= TIMELINE.disciplineStandSummit + 4 &&
      f < TIMELINE.flagTouchFrame + 32;

    const finalPose = applyCharacterLife(basePose, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 17 + idx * 23,
      gesture: isSummitStanding ? "calm_present" : "none",
      gestureIntensity: isSummitStanding ? 0.55 : 0.22,
      speakingIntensity: speak.speakingIntensity,
      seated: !isSummitStanding, // preserves exact climbing leg contact on holds
      lockFrontArm: isTouchingFlag || mode === "climbing",
      energy: id === "anger" ? 1.25 : id === "discipline" ? 0.78 : 1.0,
      weightShift: isSummitStanding ? 0.6 : 0,
    });

    // Solve EXACT 0px hand-to-wall & foot-to-ledge world coordinates via FK!
    const { local } = computeStickmanJoints({
      pose: finalPose,
      x: 0,
      y: 0,
      scale: CLIFF_LAYOUT.characterScale,
      facing: "right",
      anchorMode: "ground",
    });

    let charX: number;
    let charY: number;

    if (id === "discipline" && f >= TIMELINE.disciplinePullOverStart) {
      // Smooth pull-over from climbing face onto flat summit plateau (y = summitLedgeY = 620)
      const pullT = interpolate(
        f,
        [TIMELINE.disciplinePullOverStart, TIMELINE.disciplineStandSummit],
        [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOutCubic }
      );
      const maxHandX = Math.max(local.frontHand.x, local.backHand.x) * CLIFF_LAYOUT.characterScale;
      const climbX = lane.wallX - maxHandX + 1;
      const climbY = feetToWorldY(feet);
      charX = interpolate(pullT, [0, 1], [climbX, CLIFF_LAYOUT.summitCharX]);
      // Slight upward arc over the cliff lip, landing 0px flush on summitLedgeY
      const arcLift = Math.sin(pullT * Math.PI) * 18;
      charY = interpolate(pullT, [0, 1], [climbY, CLIFF_LAYOUT.summitLedgeY]) - arcLift;
    } else if (mode === "falling") {
      const dropStart =
        id === "motivation"
          ? TIMELINE.motivationDropFrame
          : id === "anger"
            ? TIMELINE.angerDropFrame
            : TIMELINE.obsessionDropFrame;
      const fallSec = Math.max(0, (f - dropStart) / EPISODE_FPS);
      const maxHandX = Math.max(local.frontHand.x, local.backHand.x) * CLIFF_LAYOUT.characterScale;
      const baseClimbX = lane.wallX - maxHandX + 1;
      charX = baseClimbX - Math.min(48, fallSec * 36);
      charY = feetToWorldY(feet);
    } else {
      // Climbing / Slipping: lock outermost gripping palm 0px flush to lane.wallX
      const maxHandX = Math.max(local.frontHand.x, local.backHand.x) * CLIFF_LAYOUT.characterScale;
      const slipBack = mode === "slipping" ? 8 : 0;
      charX = lane.wallX - maxHandX + 1 - slipBack;
      charY = feetToWorldY(feet);
    }

    const { world } = computeStickmanJoints({
      pose: finalPose,
      x: charX,
      y: charY,
      scale: CLIFF_LAYOUT.characterScale,
      facing: "right",
      anchorMode: "ground",
    });

    const gripHand =
      world.frontHand.y <= world.backHand.y ? world.frontHand : world.backHand;

    // Hide fallen climber cleanly once well below cliff base
    const visible = mode !== "falling" || feet > -160;

    climbers[id] = {
      id,
      feet,
      displayFeet,
      mode: visible ? mode : "gone",
      visible,
      charX,
      charY,
      headX: world.head.x,
      headY: world.head.y,
      gripHandX: gripHand.x,
      gripHandY: gripHand.y,
      pose: finalPose,
      expression,
      headIcon,
      strainLevel: clamp01(strainLevel),
      actionPulse: clamp01(actionPulse),
      speakingIntensity: speak.speakingIntensity,
      headLookTarget,
      laneOpacity,
      statusTag,
    };
  });

  return {
    dayNumber,
    activeDots,
    rainIntensity,
    goldenDawnProgress,
    angerFuel,
    obsessionCrackProgress,
    obsessionBreakProgress,
    fallMarkersOpacity,
    flagTouchPulse,
    summitFlagPoleX: EXACT_SUMMIT_FLAG_POLE_X,
    climbers,
  };
};
