import { interpolate } from "remotion";
import {
  computeStickmanJoints,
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
import { easing } from "../../lib/timing";
import { getActiveSpeechBubble } from "./cues";
import {
  EPISODE_FPS,
  getLaneMeters,
  LANE_ORDER,
  metersToCartX,
  RAIL_LAYOUT,
  TIMELINE,
  type LaneId,
} from "./timeline";

export interface LaneRuntimeState {
  id: LaneId;
  meters: number;
  cartCenterX: number;
  cartWheelDeg: number;
  cartTiltDeg: number;
  cartJammed: boolean;
  laneOpacity: number;
  isFocused: boolean;
  statusTag: string | null;
  statusTone: "danger" | "success" | "warm" | "neutral";
  characterX: number;
  characterY: number;
  anchorMode: "ground" | "pelvis";
  facing: "left" | "right";
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  strainLevel: number;
  actionPulse: number;
  speakingIntensity: number;
  headLookTarget: number;
  /** Obsession overheat steam intensity (0..1) */
  overheatIntensity: number;
  /** Motivation hype battery level (1 -> 0) */
  hypeBatteryPct: number;
  /** Overthinking whiteboard scribble progress (0..1) */
  whiteboardProgress: number;
  /** Discipline finish flag spring progress (0..1) */
  finishFlagProgress: number;
  /** Speed motion lines intensity behind pushing character */
  speedLineIntensity: number;
}

export interface MindsetRailRaceSceneState {
  frame: number;
  lanes: Record<LaneId, LaneRuntimeState>;
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

/**
 * Rhythmic cart-pushing walk cycle layered cleanly onto a pushing base pose
 * so every foot step synchronizes deterministically to physical pixel distance traveled!
 */
const makeCartPushPose = (
  basePose: StickmanPose,
  distPx: number,
  frame: number,
  seed: number,
  speakingIntensity: number,
  strideScale: number
): StickmanPose => {
  const phase = (distPx / 42) * Math.PI + seed * 0.27;
  const s = Math.sin(phase);
  const heave = Math.abs(s);

  const cyclingPose: StickmanPose = {
    ...basePose,
    hipOffsetY: basePose.hipOffsetY + heave * 3.2 * strideScale,
    torsoLean: basePose.torsoLean + heave * 2.2 * strideScale,
    frontThigh: basePose.frontThigh + s * 16 * strideScale,
    frontShin: basePose.frontShin - Math.max(0, -s) * 14 * strideScale,
    backThigh: basePose.backThigh - s * 16 * strideScale,
    backShin: basePose.backShin - Math.max(0, s) * 14 * strideScale,
  };

  return applyCharacterLife(cyclingPose, {
    frame,
    fps: EPISODE_FPS,
    seed,
    gesture: speakingIntensity > 0.05 ? "talk_calm" : "none",
    speakingIntensity,
    energy: 0.92,
    lockFrontArm: true,
  });
};

/**
 * Exact FK Palm-to-Cart-Handle Solver (0.0px air gap, 0.0px head penetration):
 * Computes exact character X so the character's outstretched frontHand touches
 * `cartHandleWorldX = cartCenterX - cartHalfWidth` flush!
 */
const solveCartPusherX = (
  cartCenterX: number,
  pose: StickmanPose,
  scale: number
): number => {
  const { world } = computeStickmanJoints({
    pose,
    x: 0,
    y: 0,
    scale,
    facing: "right",
    anchorMode: "ground",
  });
  const handleWorldX = cartCenterX - RAIL_LAYOUT.cartHalfWidth;
  return handleWorldX - world.frontHand.x + 2;
};

/** Smooth lane spotlight dimming (1.0 focused vs 0.42 non-focused; all 1.0 in Act 1, Act 6 & Act 7) */
const computeLaneOpacity = (laneId: LaneId, frame: number): number => {
  const dim = 0.42;
  const blend = 22;

  const isTarget = (target: LaneId) => (laneId === target ? 1 : dim);

  if (frame < TIMELINE.act2Start) return 1;
  if (frame < TIMELINE.act2Start + blend) {
    return interpolate(
      frame,
      [TIMELINE.act2Start, TIMELINE.act2Start + blend],
      [1, isTarget("motivation")],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (frame < TIMELINE.act3AStart) return isTarget("motivation");
  if (frame < TIMELINE.act3AStart + blend) {
    return interpolate(
      frame,
      [TIMELINE.act3AStart, TIMELINE.act3AStart + blend],
      [isTarget("motivation"), isTarget("overthinking")],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (frame < TIMELINE.act3BStart) return isTarget("overthinking");
  if (frame < TIMELINE.act3BStart + blend) {
    return interpolate(
      frame,
      [TIMELINE.act3BStart, TIMELINE.act3BStart + blend],
      [isTarget("overthinking"), isTarget("obsession")],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (frame < TIMELINE.act4Start) return isTarget("obsession");
  if (frame < TIMELINE.act4Start + blend) {
    return interpolate(
      frame,
      [TIMELINE.act4Start, TIMELINE.act4Start + blend],
      [isTarget("obsession"), isTarget("discipline")],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  if (frame < TIMELINE.act6Start) return isTarget("discipline");
  if (frame < TIMELINE.act6Start + 36) {
    return interpolate(
      frame,
      [TIMELINE.act6Start, TIMELINE.act6Start + 36],
      [isTarget("discipline"), 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }
  return 1;
};

export const computeMindsetRailRaceScene = (
  rawFrame: number
): MindsetRailRaceSceneState => {
  const frame =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const activeBubble = getActiveSpeechBubble(frame);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 19,
        pace: activeBubble.speaker === "discipline" ? "calm" : "fast",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const scale = RAIL_LAYOUT.characterScale;
  const lanes = {} as Record<LaneId, LaneRuntimeState>;

  for (let idx = 0; idx < LANE_ORDER.length; idx++) {
    const id = LANE_ORDER[idx];
    const layout = RAIL_LAYOUT.lanes[id];
    const meters = getLaneMeters(id, frame);
    const laneOpacity = computeLaneOpacity(id, frame);
    const isFocused = laneOpacity > 0.85;
    const isSpeaker = activeBubble?.speaker === id;
    const speakingIntensity = isSpeaker ? speakCadence.speakingIntensity : 0;

    // Cart horizontal center & exact rolling wheel rotation (0 slippage!)
    const cartCenterX =
      id === "overthinking"
        ? RAIL_LAYOUT.overthinkingCartIdleX
        : metersToCartX(meters);
    const pxTraveled = Math.max(0, cartCenterX - RAIL_LAYOUT.trackStartX);
    const cartWheelDeg =
      (pxTraveled / RAIL_LAYOUT.cartWheelRadius) * (180 / Math.PI);

    let cartTiltDeg = 0;
    let cartJammed = false;
    let statusTag: string | null = null;
    let statusTone: "danger" | "success" | "warm" | "neutral" = "neutral";
    let characterX = cartCenterX - 120;
    let characterY: number = layout.railGroundY;
    let anchorMode: "ground" | "pelvis" = "ground";
    let facing: "left" | "right" = "right";
    let pose: StickmanPose = STICKMAN_POSES.idle;
    let expression: StickmanExpression = "focused";
    let headIcon: StickmanHeadIcon = "none";
    let strainLevel = 0;
    let actionPulse = isSpeaker ? speakCadence.entryPulse : 0;
    let headLookTarget = 6;
    let overheatIntensity = 0;
    let hypeBatteryPct = 100;
    let whiteboardProgress = 0;
    let finishFlagProgress = 0;
    let speedLineIntensity = 0;

    if (id === "obsession") {
      overheatIntensity =
        frame < 620
          ? 0
          : frame < TIMELINE.obsessionCrashFrame
            ? interpolate(
                frame,
                [620, TIMELINE.obsessionCrashFrame],
                [0.15, 1.0],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              )
            : interpolate(
                frame,
                [TIMELINE.obsessionCrashFrame, TIMELINE.act6End],
                [0.95, 0.35],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              );

      if (frame < TIMELINE.obsessionCrashFrame) {
        pose = makeCartPushPose(
          STICKMAN_POSES.pushOverheat,
          pxTraveled * 1.15,
          frame,
          11,
          speakingIntensity,
          1.05
        );
        characterX = solveCartPusherX(cartCenterX, pose, scale);
        expression = frame >= 820 ? "angry" : "strained";
        headIcon = frame >= 860 ? "anger_vein" : frame >= 700 ? "sweat" : "none";
        strainLevel = interpolate(
          frame,
          [600, TIMELINE.obsessionCrashFrame],
          [0.25, 0.95],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        speedLineIntensity = frame >= 820 ? 0.9 : 0.45;
      } else {
        cartJammed = true;
        const crashT = interpolate(
          frame,
          [TIMELINE.obsessionCrashFrame, TIMELINE.obsessionCrashFrame + 24],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easing.easeOutCubic,
          }
        );
        cartTiltDeg = -3.6 * crashT;
        const base = transitionPoseWithCraft(
          STICKMAN_POSES.pushOverheat,
          STICKMAN_POSES.collapseRail,
          crashT
        );
        pose = applyCharacterLife(base, {
          frame,
          fps: EPISODE_FPS,
          seed: 11,
          gesture: "wheeze_exhausted",
          energy: 0.7,
        });
        // Sit collapsed cleanly behind the jammed cart with zero overlap!
        const pushX = solveCartPusherX(
          cartCenterX,
          STICKMAN_POSES.pushOverheat,
          scale
        );
        characterX = pushX - 26 * crashT;
        expression = "pain";
        headIcon = "sweat";
        strainLevel = 0.25;
        actionPulse = Math.max(
          actionPulse,
          bouncePulse(frame, TIMELINE.obsessionCrashFrame, 14)
        );
        statusTag = "BURNED OUT";
        statusTone = "danger";
      }
    } else if (id === "discipline") {
      finishFlagProgress =
        frame >= TIMELINE.disciplineFinishFrame
          ? interpolate(
              frame,
              [TIMELINE.disciplineFinishFrame, TIMELINE.disciplineFinishFrame + 26],
              [0, 1],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: easing.easeOutBack,
              }
            )
          : 0;

      if (frame < TIMELINE.disciplineFinishFrame) {
        pose = makeCartPushPose(
          STICKMAN_POSES.pushSteady,
          pxTraveled,
          frame,
          23,
          speakingIntensity,
          0.85
        );
        characterX = solveCartPusherX(cartCenterX, pose, scale);
        expression = frame >= TIMELINE.act4Start ? "calm" : "focused";
        headIcon = "none";
        strainLevel = 0;
        speedLineIntensity = frame >= TIMELINE.act4Start ? 0.35 : 0.15;
      } else {
        const cheerT = interpolate(
          frame,
          [TIMELINE.disciplineFinishFrame, TIMELINE.disciplineFinishFrame + 32],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easing.easeOutCubic,
          }
        );
        const base = transitionPoseWithCraft(
          STICKMAN_POSES.pushSteady,
          STICKMAN_POSES.finishCheer,
          cheerT,
          { anticipation: 0.04, overshoot: 0.06 }
        );
        pose = applyCharacterLife(base, {
          frame,
          fps: EPISODE_FPS,
          seed: 23,
          gesture: "calm_present",
          energy: 0.85,
          weightShift: 0.4,
          lockFrontArm: true,
        });
        const finishPushX = solveCartPusherX(
          cartCenterX,
          STICKMAN_POSES.pushSteady,
          scale
        );
        characterX = finishPushX - 18 * cheerT;
        expression = "proud";
        headIcon = frame < TIMELINE.winnerStampFrame ? "spark" : "none";
        actionPulse = Math.max(
          actionPulse,
          bouncePulse(frame, TIMELINE.disciplineFinishFrame, 14)
        );
        statusTag = "WINNER";
        statusTone = "success";
      }
    } else if (id === "overthinking") {
      // Faces LEFT sketching endlessly on RollingWhiteboard while gold cart sits untouched at 0.0m!
      facing = "left";
      whiteboardProgress = interpolate(frame, [0, TIMELINE.act6End], [0.12, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

      // Deterministic oscillating marker-writing arm motion + occasional chin-scratch pause
      const writeWave = Math.sin(frame * 0.24);
      const erasePhase = Math.sin(frame * 0.045);
      const writingPose: StickmanPose = {
        ...STICKMAN_POSES.writeWhiteboard,
        frontUpperArm:
          STICKMAN_POSES.writeWhiteboard.frontUpperArm + writeWave * 9,
        frontForearm:
          STICKMAN_POSES.writeWhiteboard.frontForearm +
          Math.cos(frame * 0.29) * 14,
        headTilt:
          STICKMAN_POSES.writeWhiteboard.headTilt +
          (erasePhase > 0.6 ? 6 : -2),
      };
      pose = applyCharacterLife(writingPose, {
        frame,
        fps: EPISODE_FPS,
        seed: 37,
        gesture: speakingIntensity > 0.05 ? "talk_calm" : "none",
        speakingIntensity,
        energy: 0.88,
        lockFrontArm: true,
      });

      // Exact FK placement so marker tip touches whiteboard right writing edge cleanly!
      const { world: wbLocal } = computeStickmanJoints({
        pose,
        x: 0,
        y: 0,
        scale,
        facing: "left",
        anchorMode: "ground",
      });
      const boardWriteSurfaceX = RAIL_LAYOUT.whiteboardX + 36;
      characterX = boardWriteSurfaceX - wbLocal.frontHand.x;
      expression = frame >= 600 ? "confused" : "skeptical";
      headIcon = frame >= 600 && frame < 840 ? "question" : "none";
      headLookTarget = -8;
      if (frame >= 740) {
        statusTag = "STUCK";
        statusTone = "neutral";
      }
    } else {
      // Lane 4: MOTIVATION — rockets ahead to 42m, battery hits 0% at f=435, slumps down to quit!
      hypeBatteryPct = Math.round(
        interpolate(frame, [0, TIMELINE.motivationQuitFrame], [100, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      );

      if (frame < TIMELINE.motivationQuitFrame) {
        const slowing = interpolate(
          frame,
          [TIMELINE.motivationQuitFrame - 45, TIMELINE.motivationQuitFrame],
          [1, 0.28],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        pose = makeCartPushPose(
          STICKMAN_POSES.pushSprint,
          pxTraveled * 1.18,
          frame,
          51,
          speakingIntensity,
          slowing
        );
        characterX = solveCartPusherX(cartCenterX, pose, scale);
        expression = frame < 395 ? "excited" : "tired";
        headIcon = frame < 380 ? "spark" : "sweat";
        speedLineIntensity = frame < 395 ? 0.95 : 0.2;
      } else {
        const slumpT = interpolate(
          frame,
          [TIMELINE.motivationQuitFrame, TIMELINE.motivationQuitFrame + 32],
          [0, 1],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easing.easeOutCubic,
          }
        );
        const base = transitionPoseWithCraft(
          STICKMAN_POSES.pushSprint,
          STICKMAN_POSES.sitRailSlump,
          slumpT
        );
        pose = applyCharacterLife(base, {
          frame,
          fps: EPISODE_FPS,
          seed: 51,
          gesture: "wheeze_exhausted",
          energy: 0.55,
          seated: true,
        });
        const stopPushX = solveCartPusherX(
          cartCenterX,
          STICKMAN_POSES.pushSprint,
          scale
        );
        characterX = stopPushX - 38 * slumpT;
        // Smoothly drop pelvis right down onto the steel rail (0px invisible air chair!)
        if (slumpT >= 0.45) {
          anchorMode = "pelvis";
          const seatDrop = interpolate(slumpT, [0.45, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easing.easeOutCubic,
          });
          characterY = layout.railGroundY - 38 * (1 - seatDrop) - 6;
        } else {
          characterY = layout.railGroundY;
        }
        expression = "tired";
        headIcon = frame >= 480 ? "sigh" : "sweat";
        actionPulse = Math.max(
          actionPulse,
          bouncePulse(frame, TIMELINE.motivationQuitFrame, 12)
        );
        statusTag = "QUIT";
        statusTone = "warm";
      }
    }

    if (isSpeaker) {
      pose = {
        ...pose,
        headTilt: pose.headTilt + speakCadence.headNodDeg * 0.6,
      };
    }

    lanes[id] = {
      id,
      meters,
      cartCenterX,
      cartWheelDeg,
      cartTiltDeg,
      cartJammed,
      laneOpacity,
      isFocused,
      statusTag,
      statusTone,
      characterX,
      characterY,
      anchorMode,
      facing,
      pose,
      expression,
      headIcon,
      strainLevel,
      actionPulse,
      speakingIntensity,
      headLookTarget,
      overheatIntensity,
      hypeBatteryPct,
      whiteboardProgress,
      finishFlagProgress,
      speedLineIntensity,
    };
  }

  return { frame, lanes };
};
