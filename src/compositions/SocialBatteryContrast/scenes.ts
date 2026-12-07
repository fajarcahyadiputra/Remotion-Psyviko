import { interpolate } from "remotion";
import {
  computeWalkCyclePose,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
  type StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { computeCameraShake, easing, lerp } from "../../lib/timing";
import { evaluateLoopEnvelope } from "./cues";
import { LAYOUT, TIMELINE } from "./timeline";

export interface CharacterFrameState {
  x: number;
  y: number;
  anchorMode: "ground" | "pelvis";
  facing: "left" | "right";
  pose: StickmanPoseName | StickmanPose;
  blendToPose?: StickmanPoseName | StickmanPose;
  blendFactor?: number;
  poseOffset?: Partial<StickmanPose>;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  strainLevel: number;
  actionPulse: number;
  headLookTarget: number;
}

export interface PanelAFrameState {
  char: CharacterFrameState;
  opacity: number;
  batteryPercent: number;
  batteryMode: "energized" | "charging" | "draining" | "critical" | "neutral";
  batteryX: number;
  batteryY: number;
  batteryPopScale: number;
  crowdBaseX: number;
  crowdNoise: number;
  crowdTransfer: "feedAmber" | "drainBlue" | "silenced" | "idle";
  clinkProgress: number;
  clinkFlash: number;
  holdingCup: boolean;
  warmGlowOpacity: number;
}

export interface PanelBFrameState {
  char: CharacterFrameState;
  opacity: number;
  batteryPercent: number;
  batteryMode: "energized" | "charging" | "draining" | "critical" | "neutral";
  batteryX: number;
  batteryY: number;
  batteryPopScale: number;
  crowdBaseX: number;
  crowdNoise: number;
  crowdTransfer: "feedAmber" | "drainBlue" | "silenced" | "idle";
  crowdOpacity: number;
  holdingPartyCup: boolean;
  extraCupOnTable: boolean;
  mugOnTable: boolean;
  holdingTeaMug: boolean;
  doorCloseProgress: number;
  doorShutFlash: number;
  lampOnProgress: number;
  lampCharging: boolean;
  coldFatigueAtmo: number;
  warmSolitudeAtmo: number;
}

export interface CameraFrameState {
  scale: number;
  translateX: number;
  translateY: number;
  bgParallaxX: number;
  bgParallaxY: number;
  shakeX: number;
  shakeY: number;
  shakeRotDeg: number;
  punchlineDim: number;
}

export interface SocialBatteryFrameState {
  panelA: PanelAFrameState;
  panelB: PanelBFrameState;
  camera: CameraFrameState;
}

const clampInterp = (
  frame: number,
  input: number[],
  output: number[],
  ease?: (t: number) => number
): number =>
  interpolate(frame, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

const distPhase = (x: number, xStart: number, stepPx = 76, offset = 0): number =>
  (Math.abs(x - xStart) / stepPx) * Math.PI + offset;

const popBounce = (frame: number, trigger: number, dur = 18, amp = 0.12): number => {
  const dt = frame - trigger;
  if (dt < 0 || dt > dur) return 1;
  return 1 + Math.sin((dt / dur) * Math.PI) * amp;
};

/** Smooth multi-keyframe ease-in-out curve for cinematic dolly & gimbal tracking */
const evalSmoothKeyframes = (
  frame: number,
  keys: Array<{ f: number; v: number }>
): number => {
  if (frame <= keys[0].f) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const prev = keys[i - 1];
    const curr = keys[i];
    if (frame <= curr.f) {
      const t = (frame - prev.f) / Math.max(1, curr.f - prev.f);
      return lerp(prev.v, curr.v, easing.easeInOutCubic(t));
    }
  }
  return keys[keys.length - 1].v;
};

/** Seat cushion Y of CozyChair (feet sit 100% flush on groundY_B = 1495px when anchorMode="pelvis"!) */
export const COZY_CHAIR_X = 252;
export const COZY_CHAIR_SEAT_Y = LAYOUT.GROUND_Y_B - 64; // 1431px
export const SIDE_TABLE_X = 358;
export const QUIET_LAMP_X = 138;

function evaluatePanelA(frame: number): PanelAFrameState {
  const env = evaluateLoopEnvelope(frame);

  if (env.isLoopReset) {
    const x = clampInterp(frame, [TIMELINE.LOOP_BLACKOUT_END, TIMELINE.LOOP_END], [260, 300]);
    const walkPose = computeWalkCyclePose(distPhase(x, 260, 74, 0.2), {
      style: "confident",
      amp: 0.9,
    });
    return {
      char: {
        x,
        y: LAYOUT.GROUND_Y_A,
        anchorMode: "ground",
        facing: "right",
        pose: walkPose,
        expression: "calm",
        headIcon: "none",
        strainLevel: 0,
        actionPulse: 0,
        headLookTarget: 0,
      },
      opacity: env.loopResetOpacity,
      batteryPercent: 100,
      batteryMode: "energized",
      batteryX: x,
      batteryY: 524,
      batteryPopScale: 1,
      crowdBaseX: LAYOUT.CROWD_A_BASE_X,
      crowdNoise: 0.65,
      crowdTransfer: "feedAmber",
      clinkProgress: 0,
      clinkFlash: 0,
      holdingCup: false,
      warmGlowOpacity: 0.11 * env.loopResetOpacity,
    };
  }

  // Smooth One-Focus-At-A-Time Panel Dimming (1.0 focused vs 0.40 calm ambient)
  let panelDim = 1.0;
  if (frame >= 254 && frame < 270) {
    panelDim = clampInterp(frame, [254, 270], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 270 && frame < 1004) {
    panelDim = 0.4;
  } else if (frame >= 1004 && frame < 1020) {
    panelDim = clampInterp(frame, [1004, 1020], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1274 && frame < 1290) {
    panelDim = clampInterp(frame, [1274, 1290], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 1290 && frame < 1514) {
    panelDim = 0.4;
  } else if (frame >= 1514 && frame < 1530) {
    panelDim = clampInterp(frame, [1514, 1530], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1788 && frame < 1802) {
    panelDim = clampInterp(frame, [1788, 1802], [1, 0.35], easing.easeOutCubic);
  } else if (frame >= 1802) {
    panelDim = 0.35;
  }

  const opacity = panelDim * env.endStateExitOpacity;

  const crowdBaseX =
    frame < TIMELINE.ACT4_START
      ? LAYOUT.CROWD_A_BASE_X
      : frame < TIMELINE.A_CHASE_START
        ? clampInterp(
            frame,
            [TIMELINE.ACT4_START, TIMELINE.A_CHASE_START],
            [LAYOUT.CROWD_A_BASE_X, 765],
            easing.easeInOutCubic
          )
        : 765;

  // Synchronized Cheers Cup-Clink at f155 (Act 1) and f1085 (Act 4)!
  const clink1 =
    frame >= TIMELINE.A_SPARK_CHIME - 18 && frame <= TIMELINE.A_SPARK_CHIME + 24
      ? Math.sin(((frame - (TIMELINE.A_SPARK_CHIME - 18)) / 42) * Math.PI)
      : 0;
  const clink2 =
    frame >= TIMELINE.A_ROUND2_CHIME - 18 && frame <= TIMELINE.A_ROUND2_CHIME + 26
      ? Math.sin(((frame - (TIMELINE.A_ROUND2_CHIME - 18)) / 44) * Math.PI)
      : 0;
  const clinkProgress = Math.max(clink1, clink2);
  const clinkFlash = Math.max(
    frame >= TIMELINE.A_SPARK_CHIME && frame < TIMELINE.A_SPARK_CHIME + 14
      ? clampInterp(frame, [TIMELINE.A_SPARK_CHIME, TIMELINE.A_SPARK_CHIME + 14], [1, 0])
      : 0,
    frame >= TIMELINE.A_ROUND2_CHIME && frame < TIMELINE.A_ROUND2_CHIME + 14
      ? clampInterp(frame, [TIMELINE.A_ROUND2_CHIME, TIMELINE.A_ROUND2_CHIME + 14], [1, 0])
      : 0
  );

  let x: number = LAYOUT.EXTROVERT_CHAT_X;
  const facing: "left" | "right" = "right";
  let pose: StickmanPoseName | StickmanPose = "partyChatBounce";
  let blendToPose: StickmanPoseName | StickmanPose | undefined;
  let blendFactor: number | undefined;
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "smug";
  let headIcon: StickmanHeadIcon = "none";
  let actionPulse = 0;
  const holdingCup = frame >= 84;

  // ACT 1 (f0-f270): Zero-slip walk-in -> clinks party cup cheers with Guest #1!
  if (frame < TIMELINE.WALK_IN_END) {
    x = clampInterp(frame, [0, TIMELINE.WALK_IN_END], [300, LAYOUT.EXTROVERT_CHAT_X], easing.easeOutCubic);
    const stopB = clampInterp(frame, [72, TIMELINE.WALK_IN_END], [0, 1], easing.easeOutCubic);
    pose = computeWalkCyclePose(distPhase(x, 300, 74, 0.2), {
      style: "confident",
      amp: 1 - stopB * 0.4,
    });
    blendToPose = "partyChatBounce";
    blendFactor = stopB;
    expression = "calm";
  } else if (frame < TIMELINE.ACT2_START) {
    x = LAYOUT.EXTROVERT_CHAT_X;
    const bounce = Math.sin(((frame - 90) % 30) / 30 * Math.PI * 2);
    const gesture = Math.sin(((frame - 90) % 44) / 44 * Math.PI * 2);
    pose = "partyChatBounce";
    poseOffset = {
      hipOffsetY: Math.abs(bounce) * 4.5,
      torsoLean: bounce * 2.5 + clinkProgress * 6,
      frontUpperArm: clinkProgress * 44 + gesture * (1 - clinkProgress) * 14,
      frontForearm: -clinkProgress * 22 + gesture * (1 - clinkProgress) * 10,
      backUpperArm: -gesture * 14,
      backForearm: -gesture * 10,
    };
    expression = "smug";
    headIcon = frame >= TIMELINE.A_SPARK_CHIME && frame < TIMELINE.A_SPARK_CHIME + 50 ? "spark" : "none";
    actionPulse = clinkFlash * 0.7;
  }
  // ACTS 2-3 (f270-f1020): Calm ambient upbeat chatting sway in place
  else if (frame < TIMELINE.ACT4_START) {
    x = LAYOUT.EXTROVERT_CHAT_X;
    const sway = Math.sin((frame - 270) * 0.08);
    pose = "partyChatBounce";
    poseOffset = {
      hipOffsetY: Math.abs(sway) * 2.5,
      frontUpperArm: sway * 8,
      backUpperArm: -sway * 8,
      torsoLean: sway * 1.8,
    };
    expression = "smug";
  }
  // ACT 4 (f1020-f1290): Raises cup high in toast -> bounds right chasing the crowd!
  else if (frame < TIMELINE.ACT5_START) {
    if (frame < TIMELINE.A_CHASE_START) {
      x = LAYOUT.EXTROVERT_CHAT_X;
      const sway = Math.sin((frame - 1020) * 0.14);
      pose = "partyChatBounce";
      poseOffset = {
        hipOffsetY: Math.abs(sway) * 3.5,
        frontUpperArm: clinkProgress * 74 + sway * 10,
        frontForearm: -clinkProgress * 32,
        backUpperArm: -sway * 10,
        torsoLean: -clinkProgress * 5,
      };
      expression = "smug";
      headIcon = frame >= TIMELINE.A_ROUND2_CHIME ? "spark" : "none";
      actionPulse = clinkFlash * 0.65;
    } else {
      x = clampInterp(
        frame,
        [TIMELINE.A_CHASE_START, TIMELINE.ACT5_START - 12],
        [LAYOUT.EXTROVERT_CHAT_X, 600],
        easing.easeInOutCubic
      );
      const stopB = clampInterp(frame, [TIMELINE.ACT5_START - 26, TIMELINE.ACT5_START - 10], [0, 1], easing.easeOutCubic);
      const walkBase = computeWalkCyclePose(distPhase(x, LAYOUT.EXTROVERT_CHAT_X, 76, 0.2), {
        style: "confident",
        amp: 1 - stopB * 0.4,
      });
      // Keeps party cup carried steadily in front hand while legs stride naturally!
      pose = {
        ...walkBase,
        frontUpperArm: 34,
        frontForearm: 68,
      };
      blendToPose = "partyChatBounce";
      blendFactor = stopB;
      expression = "calm";
    }
  }
  // ACTS 5-7 (f1290-f1956): Happy upbeat chatting loop at round two
  else {
    x = 600;
    const isFocused = frame >= TIMELINE.ACT6_START && frame < TIMELINE.ACT7_START;
    const speed = isFocused ? 0.16 : 0.08;
    const bounce = Math.sin((frame - 1290) * speed);
    const gesture = Math.sin((frame - 1290) * (speed * 0.72));
    pose = "partyChatBounce";
    poseOffset = {
      hipOffsetY: Math.abs(bounce) * (isFocused ? 4.5 : 2.2),
      frontUpperArm: gesture * (isFocused ? 14 : 6),
      frontForearm: gesture * (isFocused ? 10 : 5),
      backUpperArm: -gesture * (isFocused ? 14 : 6),
      torsoLean: bounce * 2,
    };
    expression = "smug";
  }

  const batteryPopScale = Math.max(
    popBounce(frame, TIMELINE.A_SPARK_CHIME, 20, 0.14),
    popBounce(frame, TIMELINE.A_ROUND2_CHIME, 20, 0.14)
  );

  return {
    char: {
      x,
      y: LAYOUT.GROUND_Y_A,
      anchorMode: "ground",
      facing,
      pose,
      blendToPose,
      blendFactor,
      poseOffset,
      expression,
      headIcon,
      strainLevel: 0,
      actionPulse,
      headLookTarget: 0,
    },
    opacity,
    batteryPercent: 100,
    batteryMode: "energized",
    batteryX: Math.max(150, Math.min(820, x)),
    batteryY: 538,
    batteryPopScale,
    crowdBaseX,
    crowdNoise: 0.72,
    crowdTransfer: "feedAmber",
    clinkProgress,
    clinkFlash,
    holdingCup,
    warmGlowOpacity: 0.12 * opacity,
  };
}

function evaluatePanelB(frame: number): PanelBFrameState {
  const env = evaluateLoopEnvelope(frame);

  if (env.isLoopReset) {
    const x = clampInterp(frame, [TIMELINE.LOOP_BLACKOUT_END, TIMELINE.LOOP_END], [420, 455]);
    const walkPose = computeWalkCyclePose(distPhase(x, 420, 74, 0.2), {
      style: "normal",
      amp: 0.9,
    });
    return {
      char: {
        x,
        y: LAYOUT.GROUND_Y_B,
        anchorMode: "ground",
        facing: "right",
        pose: walkPose,
        expression: "calm",
        headIcon: "none",
        strainLevel: 0,
        actionPulse: 0,
        headLookTarget: 0,
      },
      opacity: env.loopResetOpacity,
      batteryPercent: 100,
      batteryMode: "energized",
      batteryX: x,
      batteryY: 1190,
      batteryPopScale: 1,
      crowdBaseX: LAYOUT.CROWD_B_BASE_X,
      crowdNoise: 0.5,
      crowdTransfer: "idle",
      crowdOpacity: 0.92,
      holdingPartyCup: false,
      extraCupOnTable: false,
      mugOnTable: true,
      holdingTeaMug: false,
      doorCloseProgress: 0,
      doorShutFlash: 0,
      lampOnProgress: 0,
      lampCharging: false,
      coldFatigueAtmo: 0,
      warmSolitudeAtmo: 0,
    };
  }

  let panelDim = 1.0;
  if (frame >= 90 && frame < 106) {
    panelDim = clampInterp(frame, [90, 106], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 106 && frame < 254) {
    panelDim = 0.4;
  } else if (frame >= 254 && frame < 270) {
    panelDim = clampInterp(frame, [254, 270], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1004 && frame < 1020) {
    panelDim = clampInterp(frame, [1004, 1020], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 1020 && frame < 1274) {
    panelDim = 0.4;
  } else if (frame >= 1274 && frame < 1290) {
    panelDim = clampInterp(frame, [1274, 1290], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1788 && frame < 1802) {
    panelDim = clampInterp(frame, [1788, 1802], [1, 0.35], easing.easeOutCubic);
  } else if (frame >= 1802) {
    panelDim = 0.35;
  }

  const opacity = panelDim * env.endStateExitOpacity;

  // Honest Real-World Social Battery Progression: 100% -> 80% -> 50% -> 25% -> 12% -> 100%
  let batteryPercent = 100;
  let batteryMode: "energized" | "charging" | "draining" | "critical" | "neutral" = "energized";
  if (frame >= TIMELINE.B_RECHARGE_100) {
    batteryPercent = 100;
    batteryMode = "energized";
  } else if (frame >= TIMELINE.B_LAMP_ON) {
    batteryPercent = Math.round(
      clampInterp(frame, [TIMELINE.B_LAMP_ON, TIMELINE.B_RECHARGE_100], [12, 100], easing.easeInOutCubic)
    );
    batteryMode = "charging";
  } else if (frame >= TIMELINE.B_CRITICAL_12_SFX) {
    batteryPercent = 12;
    batteryMode = "critical";
  } else if (frame >= TIMELINE.B_WAVE_3_START) {
    batteryPercent = Math.round(
      clampInterp(frame, [TIMELINE.B_WAVE_3_START, TIMELINE.B_CRITICAL_12_SFX], [25, 12], easing.easeInCubic)
    );
    batteryMode = batteryPercent <= 20 ? "critical" : "draining";
  } else if (frame >= TIMELINE.B_WAVE_2_START) {
    batteryPercent = Math.round(
      clampInterp(frame, [TIMELINE.B_WAVE_2_START, TIMELINE.B_WAVE_2_START + 75], [50, 25], easing.easeOutCubic)
    );
    batteryMode = "draining";
  } else if (frame >= TIMELINE.B_DRAIN_2_SFX - 20) {
    batteryPercent = Math.round(
      clampInterp(frame, [TIMELINE.B_DRAIN_2_SFX - 20, TIMELINE.B_DRAIN_2_SFX + 40], [80, 50], easing.easeOutCubic)
    );
    batteryMode = "draining";
  } else if (frame >= TIMELINE.B_DRAIN_1_START) {
    batteryPercent = Math.round(
      clampInterp(frame, [TIMELINE.B_DRAIN_1_START, TIMELINE.B_DRAIN_1_START + 60], [100, 80], easing.easeOutCubic)
    );
    batteryMode = "draining";
  }

  const doorCloseProgress =
    frame < TIMELINE.B_DOOR_SHUT - 12
      ? 0
      : clampInterp(frame, [TIMELINE.B_DOOR_SHUT - 12, TIMELINE.B_DOOR_SHUT], [0, 1], easing.easeOutCubic);
  const doorShutFlash =
    frame >= TIMELINE.B_DOOR_SHUT && frame < TIMELINE.B_DOOR_SHUT + 18
      ? clampInterp(frame, [TIMELINE.B_DOOR_SHUT, TIMELINE.B_DOOR_SHUT + 18], [1, 0])
      : 0;
  const lampOnProgress =
    frame < TIMELINE.B_LAMP_ON
      ? 0
      : clampInterp(frame, [TIMELINE.B_LAMP_ON, TIMELINE.B_LAMP_ON + 14], [0, 1], easing.easeOutCubic);
  const lampCharging = frame >= TIMELINE.B_LAMP_ON && frame < TIMELINE.B_RECHARGE_100 + 20;

  let crowdNoise = 0.55;
  let crowdTransfer: "feedAmber" | "drainBlue" | "silenced" | "idle" = "idle";
  let crowdOpacity = 0.92;
  if (frame >= TIMELINE.B_DOOR_SHUT) {
    crowdNoise = 0;
    crowdTransfer = "silenced";
    crowdOpacity = 0.24;
  } else if (frame >= TIMELINE.B_WAVE_3_START) {
    crowdNoise = 0.96;
    crowdTransfer = "drainBlue";
  } else if (frame >= TIMELINE.B_WAVE_2_START) {
    crowdNoise = 0.84;
    crowdTransfer = "drainBlue";
  } else if (frame >= TIMELINE.ACT3_START) {
    crowdNoise = 0.72;
    crowdTransfer = "drainBlue";
  } else if (frame >= TIMELINE.ACT2_START) {
    crowdNoise = 0.62;
    crowdTransfer = "drainBlue";
  }

  const coldFatigueAtmo =
    frame >= TIMELINE.B_DOOR_SHUT
      ? clampInterp(frame, [TIMELINE.B_DOOR_SHUT, TIMELINE.B_DOOR_SHUT + 16], [0.85, 0])
      : frame >= TIMELINE.ACT2_START
        ? clampInterp(frame, [TIMELINE.ACT2_START, TIMELINE.B_CRITICAL_12_SFX], [0.15, 0.9])
        : 0;
  const warmSolitudeAtmo =
    frame < TIMELINE.B_LAMP_ON
      ? 0
      : clampInterp(frame, [TIMELINE.B_LAMP_ON, TIMELINE.B_RECHARGE_100], [0.25, 1.0], easing.easeOutCubic);

  // Interactive Props: holds awkward party cup -> sets it down on high-top at f730; picks up steaming tea mug in armchair at f1388!
  const holdingPartyCup = frame >= 90 && frame < 730;
  const extraCupOnTable = frame >= 730;
  const holdingTeaMug = frame >= 1388;
  const mugOnTable = !holdingTeaMug;

  let x: number = LAYOUT.INTROVERT_PARTY_X;
  let y: number = LAYOUT.GROUND_Y_B;
  let anchorMode: "ground" | "pelvis" = "ground";
  let facing: "left" | "right" = "right";
  let pose: StickmanPoseName | StickmanPose = "politeSmallTalkStrain";
  let blendToPose: StickmanPoseName | StickmanPose | undefined;
  let blendFactor: number | undefined;
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "calm";
  let headIcon: StickmanHeadIcon = "none";
  let strainLevel = 0;
  let actionPulse = 0;
  let headLookTarget = 0;
  let batteryY = 1190;

  // ACT 1 (f0-f270): Zero-slip walk-in -> stands politely holding cup
  if (frame < TIMELINE.WALK_IN_END) {
    x = clampInterp(frame, [0, TIMELINE.WALK_IN_END], [455, LAYOUT.INTROVERT_PARTY_X], easing.easeOutCubic);
    facing = "right";
    const stopB = clampInterp(frame, [72, TIMELINE.WALK_IN_END], [0, 1], easing.easeOutCubic);
    pose = computeWalkCyclePose(distPhase(x, 455, 74, 0.2), {
      style: "normal",
      amp: 1 - stopB * 0.4,
    });
    blendToPose = "idle";
    blendFactor = stopB;
    expression = "calm";
  } else if (frame < TIMELINE.ACT2_START) {
    x = LAYOUT.INTROVERT_PARTY_X;
    facing = "right";
    pose = "politeSmallTalkStrain";
    poseOffset = { torsoLean: Math.sin((frame - 90) * 0.06) * 1.5 };
    expression = "calm";
  }
  // ACT 2 (f270-f540): Polite small talk nodding with untouched cup -> slips to 80%
  else if (frame < TIMELINE.ACT3_START) {
    x = LAYOUT.INTROVERT_PARTY_X;
    facing = "right";
    const nod = Math.sin((frame - 270) * 0.14);
    pose = "politeSmallTalkStrain";
    poseOffset = {
      headTilt: nod * 6,
      torsoLean: frame >= TIMELINE.B_DRAIN_1_START ? 4 : 0,
    };
    expression = frame >= TIMELINE.B_DRAIN_1_START + 20 ? "tired" : "neutral";
    strainLevel = frame >= TIMELINE.B_DRAIN_1_START ? 0.22 : 0.08;
  }
  // ACT 3 (f540-f1020): Noise peaks -> sets cup down on high-top table (f715-f735) -> flinches at 12%!
  else if (frame < TIMELINE.ACT4_START) {
    x = LAYOUT.INTROVERT_PARTY_X;
    facing = "right";
    if (frame < TIMELINE.B_WAVE_2_START) {
      const tense = clampInterp(frame, [540, 700], [0, 1]);
      pose = "politeSmallTalkStrain";
      poseOffset = {
        torsoLean: 4 + tense * 8,
        headTilt: 4 + Math.sin(frame * 0.12) * 3,
        hipOffsetY: tense * 6,
      };
      expression = "tired";
      strainLevel = 0.3 + tense * 0.25;
    } else if (frame < 742) {
      // Physically leans slightly & reaches downward to set cup cleanly onto high-top cocktail table!
      const placeP = Math.sin(clampInterp(frame, [700, 742], [0, 1]) * Math.PI);
      pose = "politeSmallTalkStrain";
      poseOffset = {
        torsoLean: 10 + placeP * 14,
        frontUpperArm: 14 + placeP * 16,
        frontForearm: -placeP * 48,
      };
      expression = "strained";
      headIcon = "sweat";
      strainLevel = 0.6;
    } else if (frame < TIMELINE.B_WAVE_3_START) {
      const hunchB = clampInterp(frame, [742, 785], [0, 1], easing.easeInOutCubic);
      pose = "politeSmallTalkStrain";
      blendToPose = "drainedSlumpWalk";
      blendFactor = hunchB * 0.6;
      expression = "strained";
      headIcon = "sweat";
      strainLevel = 0.68;
    } else {
      const slumpB = clampInterp(frame, [860, 915], [0.6, 1], easing.easeInOutCubic);
      pose = "politeSmallTalkStrain";
      blendToPose = "drainedSlumpWalk";
      blendFactor = slumpB;
      headLookTarget = frame >= TIMELINE.B_CRITICAL_12_SFX ? -18 : -6;
      actionPulse =
        frame >= TIMELINE.B_CRITICAL_12_SFX && frame < TIMELINE.B_CRITICAL_12_SFX + 14
          ? clampInterp(frame, [TIMELINE.B_CRITICAL_12_SFX, TIMELINE.B_CRITICAL_12_SFX + 14], [0.75, 0])
          : 0;
      expression = "pain";
      headIcon = "sweat";
      strainLevel = 0.85;
    }
  }
  // ACT 4 (f1020-f1290): Dimmed slumped breathing at 12%
  else if (frame < TIMELINE.ACT5_START) {
    x = LAYOUT.INTROVERT_PARTY_X;
    facing = "right";
    const sigh = Math.sin((frame - 1020) * 0.08);
    pose = "drainedSlumpWalk";
    poseOffset = {
      hipOffsetY: sigh * 3,
      torsoLean: sigh * 2.5,
      headTilt: sigh * 3,
    };
    headLookTarget = -14;
    expression = "tired";
    headIcon = "sweat";
    strainLevel = 0.45;
  }
  // ACT 5 (f1290-f1530): Slumped walk home -> shuts RoomDoor -> clicks WarmLamp -> sits in CozyChair -> picks up steaming mug!
  else if (frame < TIMELINE.ACT6_START) {
    if (frame < 1316) {
      x = clampInterp(frame, [1290, 1316], [LAYOUT.INTROVERT_PARTY_X, 356], easing.easeInOutCubic);
      facing = "left";
      const walkBase = computeWalkCyclePose(distPhase(x, LAYOUT.INTROVERT_PARTY_X, 72, 0.2), {
        style: "tired",
        amp: 0.9,
      });
      pose = {
        ...walkBase,
        torsoLean: walkBase.torsoLean + 10,
        frontUpperArm: 46,
        frontForearm: 108,
      };
      expression = "tired";
      headIcon = "sweat";
    } else if (frame < 1334) {
      x = 356;
      facing = "right";
      const pullP = clampInterp(frame, [1316, TIMELINE.B_DOOR_SHUT], [0, 1], easing.easeOutCubic);
      pose = "doorShutClick";
      poseOffset = {
        frontUpperArm: lerp(6, -12, pullP),
        frontForearm: lerp(10, 32, pullP),
        torsoLean: lerp(8, 0, pullP),
      };
      actionPulse =
        frame >= TIMELINE.B_DOOR_SHUT && frame < TIMELINE.B_DOOR_SHUT + 10
          ? clampInterp(frame, [TIMELINE.B_DOOR_SHUT, TIMELINE.B_DOOR_SHUT + 10], [0.65, 0])
          : 0;
      expression = frame >= TIMELINE.B_DOOR_SHUT ? "calm" : "tired";
    } else if (frame < 1358) {
      facing = "left";
      if (frame < 1349) {
        x = clampInterp(frame, [1334, 1349], [356, 206], easing.easeInOutCubic);
        pose = computeWalkCyclePose(distPhase(x, 385, 74, 0.2), {
          style: "normal",
          amp: 0.85,
        });
      } else {
        x = 206;
        const clickP = clampInterp(frame, [1349, TIMELINE.B_LAMP_ON], [0, 1], easing.easeOutCubic);
        pose = "doorShutClick";
        poseOffset = {
          frontUpperArm: lerp(22, 34, clickP),
          frontForearm: lerp(16, 4, clickP),
        };
        actionPulse =
          frame >= TIMELINE.B_LAMP_ON && frame < TIMELINE.B_LAMP_ON + 8
            ? clampInterp(frame, [TIMELINE.B_LAMP_ON, TIMELINE.B_LAMP_ON + 8], [0.5, 0])
            : 0;
      }
      expression = "calm";
    } else if (frame < TIMELINE.B_SIT_SETTLE) {
      // Steps into CozyChair (206 -> 252) & lowers hips onto cushion!
      const sitP = clampInterp(frame, [1358, TIMELINE.B_SIT_SETTLE], [0, 1], easing.easeInOutCubic);
      x = lerp(206, COZY_CHAIR_X, sitP);
      facing = "right";
      pose = "idle";
      blendToPose = "cozyChairSit";
      blendFactor = sitP;
      batteryY = lerp(1190, 1218, sitP);
      expression = "calm";
    } else {
      // Grounded in plush CozyChair (anchorMode="pelvis" flush on cushion at y = 1431px, feet flush on floor 1495px!)
      x = COZY_CHAIR_X;
      y = COZY_CHAIR_SEAT_Y;
      anchorMode = "pelvis";
      facing = "right";
      const br = Math.sin(((frame - TIMELINE.B_SIT_SETTLE) % 72) / 72 * Math.PI * 2);
      const deepInhale =
        frame >= TIMELINE.B_BREATH_START && frame <= TIMELINE.B_BREATH_END
          ? Math.sin(
              clampInterp(frame, [TIMELINE.B_BREATH_START, TIMELINE.B_BREATH_END], [0, 1]) * Math.PI
            )
          : 0;
      // Reaches gently to pick up steaming mug from side table (f1376-f1392), then takes cozy calm sips!
      const reachMug =
        frame >= 1376 && frame <= 1396
          ? Math.sin(((frame - 1376) / 20) * Math.PI)
          : 0;
      const sip =
        frame >= 1420 && frame <= 1465
          ? Math.sin(((frame - 1420) / 45) * Math.PI)
          : 0;
      pose = "cozyChairSit";
      poseOffset = {
        torsoLean: br * 1.6 - deepInhale * 3.5 + reachMug * 16,
        headTilt: br * 2 - deepInhale * 2.5 + sip * 6,
        frontUpperArm: reachMug * 28 + sip * 14,
        frontForearm: -reachMug * 32 + sip * 22,
      };
      batteryY = 1218;
      expression = "calm";
      headIcon = frame >= TIMELINE.B_RECHARGE_100 ? "spark" : "none";
      actionPulse =
        frame >= TIMELINE.B_RECHARGE_100 && frame < TIMELINE.B_RECHARGE_100 + 14
          ? clampInterp(frame, [TIMELINE.B_RECHARGE_100, TIMELINE.B_RECHARGE_100 + 14], [0.65, 0])
          : 0;
    }
  }
  // ACTS 6-7 (f1530-f1956): Peaceful reclined CozyChair sit holding steaming warm mug at 100%!
  else {
    x = COZY_CHAIR_X;
    y = COZY_CHAIR_SEAT_Y;
    anchorMode = "pelvis";
    facing = "right";
    const br = Math.sin(((frame - TIMELINE.B_SIT_SETTLE) % 72) / 72 * Math.PI * 2);
    const gentleSip = Math.max(0, Math.sin(((frame - 1540) % 130) / 130 * Math.PI * 2)) * 0.7;
    pose = "cozyChairSit";
    poseOffset = {
      torsoLean: br * 1.8,
      headTilt: br * 2 + gentleSip * 5,
      frontUpperArm: gentleSip * 12,
      frontForearm: gentleSip * 18,
    };
    batteryY = 1218;
    expression = "calm";
  }

  const batteryPopScale = Math.max(
    popBounce(frame, TIMELINE.B_DRAIN_1_SFX, 16, 0.1),
    popBounce(frame, TIMELINE.B_DRAIN_2_SFX, 16, 0.1),
    popBounce(frame, TIMELINE.B_CRITICAL_12_SFX, 18, 0.14),
    popBounce(frame, TIMELINE.B_RECHARGE_100, 22, 0.18)
  );

  return {
    char: {
      x,
      y,
      anchorMode,
      facing,
      pose,
      blendToPose,
      blendFactor,
      poseOffset,
      expression,
      headIcon,
      strainLevel,
      actionPulse,
      headLookTarget,
    },
    opacity,
    batteryPercent,
    batteryMode,
    batteryX: Math.max(150, Math.min(820, x)),
    batteryY,
    batteryPopScale,
    crowdBaseX: LAYOUT.CROWD_B_BASE_X,
    crowdNoise,
    crowdTransfer,
    crowdOpacity,
    holdingPartyCup,
    extraCupOnTable,
    mugOnTable,
    holdingTeaMug,
    doorCloseProgress,
    doorShutFlash,
    lampOnProgress,
    lampCharging,
    coldFatigueAtmo,
    warmSolitudeAtmo,
  };
}

/**
 * Cinematic Gimbal Tracking Camera following active character movement with smooth ease-in-out
 * transitions and 0.25x background parallax depth (following `shot-composition` principles).
 */
function evaluateCamera(frame: number): CameraFrameState {
  const env = evaluateLoopEnvelope(frame);
  if (env.isBlackout || env.isLoopReset) {
    return {
      scale: 1,
      translateX: 0,
      translateY: 0,
      bgParallaxX: 0,
      bgParallaxY: 0,
      shakeX: 0,
      shakeY: 0,
      shakeRotDeg: 0,
      punchlineDim: 0,
    };
  }

  const scale = evalSmoothKeyframes(frame, [
    { f: 0, v: 1.0 },
    { f: 85, v: 1.03 },
    { f: 165, v: 1.07 },
    { f: 255, v: 1.07 },
    { f: 330, v: 1.05 },
    { f: 930, v: 1.09 },
    { f: 1005, v: 1.09 },
    { f: 1075, v: 1.06 },
    { f: 1275, v: 1.07 },
    { f: 1325, v: 1.07 },
    { f: 1400, v: 1.1 },
    { f: 1515, v: 1.08 },
    { f: 1615, v: 1.0 },
  ]);

  const translateX = evalSmoothKeyframes(frame, [
    { f: 0, v: 18 },
    { f: 85, v: 0 },
    { f: 165, v: -18 },
    { f: 255, v: -18 },
    { f: 330, v: -32 },
    { f: 930, v: -44 },
    { f: 1005, v: -44 },
    { f: 1075, v: -18 },
    { f: 1155, v: -18 },
    { f: 1275, v: -76 }, // smoothly tracks Extrovert walking right!
    { f: 1320, v: 16 }, // glides to follow Introvert stepping through doorway!
    { f: 1395, v: 82 }, // settles snugly on cozy glowing armchair sanctuary!
    { f: 1515, v: 68 },
    { f: 1615, v: 0 }, // wide pull-back reveal!
  ]);

  const translateY = evalSmoothKeyframes(frame, [
    { f: 0, v: 0 },
    { f: 85, v: 0 },
    { f: 165, v: 36 },
    { f: 255, v: 36 },
    { f: 330, v: -30 },
    { f: 930, v: -42 },
    { f: 1005, v: -42 },
    { f: 1075, v: 36 },
    { f: 1275, v: 36 },
    { f: 1325, v: -44 },
    { f: 1400, v: -56 },
    { f: 1515, v: -48 },
    { f: 1615, v: 0 },
  ]);

  const sNoise = computeCameraShake(frame, TIMELINE.B_CRITICAL_12_SFX, {
    intensity: 4,
    durationFrames: 12,
    seed: 71,
  });
  const sPunch = computeCameraShake(frame, TIMELINE.PUNCHLINE_TRIGGER, {
    intensity: 5,
    durationFrames: 12,
    seed: 83,
  });

  const punchlineDim =
    frame >= TIMELINE.PUNCHLINE_TRIGGER - 12
      ? clampInterp(
          frame,
          [TIMELINE.PUNCHLINE_TRIGGER - 12, TIMELINE.PUNCHLINE_TRIGGER + 8],
          [0, 1],
          easing.easeOutCubic
        )
      : 0;

  return {
    scale,
    translateX,
    translateY,
    // Subtle opposite shift inside StageCamera makes background layers move at ~0.25x parallax!
    bgParallaxX: -translateX * 0.35,
    bgParallaxY: -translateY * 0.25,
    shakeX: sNoise.x + sPunch.x,
    shakeY: sNoise.y + sPunch.y,
    shakeRotDeg: sNoise.rotateDeg + sPunch.rotateDeg,
    punchlineDim,
  };
}

export function evaluateSocialBatteryFrame(frame: number): SocialBatteryFrameState {
  return {
    panelA: evaluatePanelA(frame),
    panelB: evaluatePanelB(frame),
    camera: evaluateCamera(frame),
  };
}
