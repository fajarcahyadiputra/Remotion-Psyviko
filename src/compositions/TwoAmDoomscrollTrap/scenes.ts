import { interpolate } from "remotion";
import type {
  StickmanExpression,
  StickmanHeadIcon,
  StickmanPose,
  StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { computeCameraShake, easing, lerp } from "../../lib/timing";
import { evaluateEndingFade } from "./cues";
import { LAYOUT, TIMELINE } from "./timeline";

export interface CharacterFrameState {
  x: number;
  y: number;
  anchorMode: "ground" | "pelvis";
  facing: "left" | "right";
  pose: StickmanPoseName;
  blendToPose?: StickmanPoseName;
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
  glowColor: "blue" | "crimson" | "white";
  glowOpacity: number;
  /** Atmospheric color shift: 0 = dark neutral -> 1 = deep nocturnal blue-light haze */
  nightBlueAtmosphere: number;
  /** Atmospheric color shift: 0..1 bleak crimson morning tension */
  bleakMorningAtmosphere: number;
  timeText: string;
  clockMode: "neutral" | "bluePulse" | "alarmCrimson";
  clockFlipCanonicalFrame?: number;
  energyPercent: number;
  batteryPopCanonicalFrame?: number;
  batteryX: number;
  batteryY: number;
  blinkCritical: boolean;
  phoneVisible: boolean;
  phoneMode: "activeScroll" | "droppedChest" | "droppedFloor";
  phoneX: number;
  phoneY: number;
  phoneRotDeg: number;
  siphonActive: boolean;
}

export interface PanelBFrameState {
  char: CharacterFrameState;
  opacity: number;
  glowOpacity: number;
  /** Atmospheric color shift: 0 = dark night -> 1 = warm golden sunrise horizon */
  sunriseAtmosphere: number;
  timeText: string;
  clockMode: "neutral" | "morningAmber";
  clockFlipCanonicalFrame?: number;
  energyPercent: number;
  batteryPopCanonicalFrame?: number;
  charging: boolean;
  batteryX: number;
  batteryY: number;
  phoneVisible: boolean;
  phoneMode: "activeScroll" | "faceDownSleep";
  phoneX: number;
  phoneY: number;
  phoneRotDeg: number;
}

export interface CameraFrameState {
  scale: number;
  translateY: number;
  shakeX: number;
  shakeY: number;
  shakeRotDeg: number;
  punchlineDim: number;
}

export interface TwoAmDoomscrollFrameState {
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

const walkOffset = (phase: number, amp = 1): Partial<StickmanPose> => {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return {
    hipOffsetY: Math.abs(c) * 4 * amp,
    frontThigh: s * 17 * amp,
    backThigh: -s * 17 * amp,
    frontShin: -Math.max(0, -s) * 12 * amp,
    backShin: -Math.max(0, s) * 12 * amp,
    frontUpperArm: -s * 12 * amp,
    backUpperArm: s * 12 * amp,
  };
};

const STAND_HIP_Y_A = LAYOUT.GROUND_Y_A - 96; // 739
const STAND_HIP_Y_B = LAYOUT.GROUND_Y_B - 96; // 1399

function evaluatePanelA(frame: number): PanelAFrameState {
  const endFade = evaluateEndingFade(frame);

  // Smooth One-Focus-At-A-Time Panel Dimming
  let panelDim = 1.0;
  if (frame >= 210 && frame < 228) {
    panelDim = clampInterp(frame, [210, 228], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 228 && frame < 434) {
    panelDim = 0.4; // Act 2: Panel B focus
  } else if (frame >= 434 && frame < 452) {
    panelDim = clampInterp(frame, [434, 452], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 822 && frame < 842) {
    panelDim = clampInterp(frame, [822, 842], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 842 && frame < 1062) {
    panelDim = 0.4; // Act 4: Panel B focus
  } else if (frame >= 1062 && frame < 1082) {
    panelDim = clampInterp(frame, [1062, 1082], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1484 && frame < 1502) {
    panelDim = clampInterp(frame, [1484, 1502], [1, 0.35], easing.easeOutCubic);
  } else if (frame >= 1502) {
    panelDim = 0.35;
  }

  const opacity = panelDim * endFade;

  // Atmospheric Color Shift (#5): deepens into cold nocturnal blue light during 11 PM - 2 AM, bleak crimson at 7 AM
  const nightBlueAtmosphere =
    frame < TIMELINE.A_PHONE_UNLOCK
      ? 0
      : frame < TIMELINE.ACT5_START
        ? clampInterp(frame, [TIMELINE.A_PHONE_UNLOCK, TIMELINE.CLOCK_2AM], [0.22, 1.0])
        : clampInterp(frame, [TIMELINE.ACT5_START, TIMELINE.ACT5_START + 30], [0.6, 0.15]);

  const bleakMorningAtmosphere =
    frame < TIMELINE.ALARM_7AM_A
      ? 0
      : clampInterp(frame, [TIMELINE.ALARM_7AM_A, TIMELINE.A_COLLAPSE_HIT], [0.25, 0.85]);

  // Synchronized Accelerando Digital Clock + Spring Flip Triggers
  let timeText = "10:00 PM";
  let clockMode: "neutral" | "bluePulse" | "alarmCrimson" = "neutral";
  let clockFlipCanonicalFrame: number | undefined;

  if (frame >= TIMELINE.ACT6_START + 60) {
    timeText = "8:00 AM";
    clockMode = "alarmCrimson";
    clockFlipCanonicalFrame = TIMELINE.ACT6_START + 60;
  } else if (frame >= TIMELINE.CLOCK_7AM_B) {
    timeText = "7:00 AM";
    clockMode = frame >= TIMELINE.ALARM_7AM_A ? "alarmCrimson" : "neutral";
    clockFlipCanonicalFrame =
      frame >= TIMELINE.ALARM_7AM_A ? TIMELINE.ALARM_7AM_A : TIMELINE.CLOCK_7AM_B;
  } else if (frame >= 910) {
    timeText = "5:00 AM";
    clockFlipCanonicalFrame = 910;
  } else if (frame >= TIMELINE.CLOCK_2AM) {
    timeText = "2:00 AM";
    clockMode = frame < TIMELINE.ACT4_START ? "alarmCrimson" : "neutral";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_2AM;
  } else if (frame >= TIMELINE.CLOCK_1AM) {
    timeText = "1:00 AM";
    clockMode = "bluePulse";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_1AM;
  } else if (frame >= TIMELINE.CLOCK_12AM) {
    timeText = "12:00 AM";
    clockMode = "bluePulse";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_12AM;
  } else if (frame >= TIMELINE.CLOCK_11PM) {
    timeText = "11:00 PM";
    clockMode = "bluePulse";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_11PM;
  } else if (frame >= TIMELINE.A_PHONE_UNLOCK) {
    clockMode = "bluePulse";
  }

  // Honest Real-World Battery Drain + Spring Pop Triggers
  let energyPercent = 20;
  let batteryPopCanonicalFrame: number | undefined;
  if (frame >= TIMELINE.CLOCK_2AM) {
    energyPercent = 15;
    batteryPopCanonicalFrame = TIMELINE.CLOCK_2AM;
  } else if (frame >= TIMELINE.CLOCK_1AM) {
    energyPercent = 16;
    batteryPopCanonicalFrame = TIMELINE.CLOCK_1AM;
  } else if (frame >= TIMELINE.CLOCK_12AM) {
    energyPercent = 18;
    batteryPopCanonicalFrame = TIMELINE.CLOCK_12AM;
  }

  let x = 475;
  let y: number = LAYOUT.GROUND_Y_A;
  let anchorMode: "ground" | "pelvis" = "ground";
  let facing: "left" | "right" = "left";
  let pose: StickmanPoseName = "idle";
  let blendToPose: StickmanPoseName | undefined;
  let blendFactor: number | undefined;
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "tired";
  let headIcon: StickmanHeadIcon = "none";
  let strainLevel = 0;
  let actionPulse = 0;
  let headLookTarget = 0;

  let glowColor: "blue" | "crimson" | "white" = "white";
  let glowOpacity = 0.08 * opacity;
  let batteryX = 310;
  let batteryY = 620;
  let blinkCritical = false;

  let phoneVisible = false;
  let phoneMode: "activeScroll" | "droppedChest" | "droppedFloor" = "activeScroll";
  let phoneX = 316;
  let phoneY = LAYOUT.BED_Y_A - 68;
  let phoneRotDeg = -18;
  let siphonActive = false;

  // ACT 1 (f0-f225): Fast Hook Start -> smooth sit -> smooth recline into phone scroll by 1.4s!
  if (frame < TIMELINE.ACT2_START) {
    if (frame < TIMELINE.WALK_TO_BED_END) {
      x = clampInterp(frame, [0, TIMELINE.WALK_TO_BED_END], [510, 475], easing.easeOutCubic);
      y = LAYOUT.GROUND_Y_A;
      anchorMode = "ground";
      facing = "left";
      pose = "walkStride";
      const stopBlend = clampInterp(frame, [20, TIMELINE.WALK_TO_BED_END], [0, 1], easing.easeOutCubic);
      blendToPose = "idle";
      blendFactor = stopBlend;
      poseOffset = walkOffset(frame * 0.22, 0.65 * (1 - stopBlend));
      expression = "tired";
      // Head looks toward bed 5 frames ahead (lead-in follow-through)
      headLookTarget = clampInterp(frame, [18, TIMELINE.WALK_TO_BED_END], [0, 12]);
      batteryX = x;
      batteryY = LAYOUT.GROUND_Y_A - 288;
    } else if (frame < TIMELINE.SIT_ON_BED_END) {
      const p = clampInterp(
        frame,
        [TIMELINE.WALK_TO_BED_END, TIMELINE.SIT_ON_BED_END],
        [0, 1],
        easing.easeInOutCubic
      );
      x = lerp(475, 392, p);
      y = lerp(STAND_HIP_Y_A, LAYOUT.BED_Y_A - 8, p);
      anchorMode = "pelvis";
      facing = "right";
      pose = "idle";
      blendToPose = "phoneFlipDown";
      blendFactor = p;
      expression = "smug";
      batteryX = lerp(475, 360, p);
      batteryY = lerp(LAYOUT.GROUND_Y_A - 288, LAYOUT.BED_Y_A - 175, p);
    } else if (frame < TIMELINE.A_RECLINE_END) {
      const p = clampInterp(
        frame,
        [TIMELINE.SIT_ON_BED_END, TIMELINE.A_RECLINE_END],
        [0, 1],
        easing.easeOutBack
      );
      const clampedP = Math.max(0, Math.min(1, p));
      x = lerp(392, 312, clampedP);
      y = lerp(LAYOUT.BED_Y_A - 8, LAYOUT.BED_Y_A - 12, clampedP);
      anchorMode = "pelvis";
      facing = "right";
      pose = "phoneFlipDown";
      blendToPose = "lieScrollPhone";
      blendFactor = clampedP;
      expression = "smug";
      batteryX = lerp(360, 295, clampedP);
      batteryY = lerp(LAYOUT.BED_Y_A - 175, LAYOUT.BED_Y_A - 162, clampedP);
    } else {
      x = 312;
      y = LAYOUT.BED_Y_A - 12;
      anchorMode = "pelvis";
      facing = "right";
      pose = "lieScrollPhone";
      const thumbFlick = Math.sin(((frame - TIMELINE.A_RECLINE_END) % 22) / 22 * Math.PI * 2);
      poseOffset = { frontForearm: thumbFlick * 5 };
      expression = "smug";
      glowColor = "blue";
      glowOpacity = 0.14;
      phoneVisible = true;
      phoneMode = "activeScroll";
      phoneX = 316;
      phoneY = LAYOUT.BED_Y_A - 68;
      phoneRotDeg = -18;
      batteryX = 295;
      batteryY = LAYOUT.BED_Y_A - 162;
    }
  }
  // ACT 2 (f225-f450): Calm ambient scrolling while Panel B has focus
  else if (frame < TIMELINE.ACT3_START) {
    x = 312;
    y = LAYOUT.BED_Y_A - 12;
    anchorMode = "pelvis";
    facing = "right";
    pose = "lieScrollPhone";
    const calmFlick = Math.sin(((frame - TIMELINE.ACT2_START) % 36) / 36 * Math.PI * 2);
    poseOffset = { frontForearm: calmFlick * 4 };
    expression = "neutral";
    glowColor = "blue";
    glowOpacity = 0.07;
    phoneVisible = true;
    phoneMode = "activeScroll";
    phoneX = 316;
    phoneY = LAYOUT.BED_Y_A - 68;
    phoneRotDeg = -18;
    batteryX = 295;
    batteryY = LAYOUT.BED_Y_A - 162;
  }
  // ACT 3 (f450-f840): Accelerando 11 PM -> 12 AM -> 1 AM -> 2 AM Drain!
  else if (frame < TIMELINE.ACT4_START) {
    x = 312;
    y = LAYOUT.BED_Y_A - 12;
    anchorMode = "pelvis";
    facing = "right";
    batteryX = 295;
    batteryY = LAYOUT.BED_Y_A - 162;

    if (frame < TIMELINE.A_PHONE_DROP_CHEST) {
      pose = "lieScrollPhone";
      const hesitate =
        frame >= TIMELINE.A_HESITATE_LOWER && frame <= TIMELINE.A_PULL_BACK
          ? Math.sin(
              ((frame - TIMELINE.A_HESITATE_LOWER) /
                (TIMELINE.A_PULL_BACK - TIMELINE.A_HESITATE_LOWER)) *
                Math.PI
            )
          : 0;
      const thumbFlick = Math.sin(((frame - TIMELINE.ACT3_START) % 20) / 20 * Math.PI * 2);
      poseOffset = {
        frontForearm: thumbFlick * 5.5 - hesitate * 28,
        backForearm: -hesitate * 24,
        headTilt: frame >= TIMELINE.CLOCK_1AM ? 6 : 0,
      };
      expression = frame < TIMELINE.CLOCK_1AM ? "neutral" : "tired";
      glowColor = "blue";
      glowOpacity = 0.14;
      phoneVisible = true;
      phoneMode = "activeScroll";
      phoneX = 316;
      phoneY = LAYOUT.BED_Y_A - 68 + hesitate * 24;
      phoneRotDeg = -18 - hesitate * 22;
      siphonActive = hesitate < 0.35;
      blinkCritical = frame >= TIMELINE.CLOCK_2AM;
    } else {
      const dropP = clampInterp(
        frame,
        [TIMELINE.A_PHONE_DROP_CHEST, TIMELINE.A_PHONE_DROP_CHEST + 22],
        [0, 1],
        easing.easeInOutCubic
      );
      pose = "lieScrollPhone";
      blendToPose = "peacefulSleep";
      blendFactor = dropP;
      expression = "pain";
      headIcon = "sweat";
      glowColor = "crimson";
      glowOpacity = 0.12;
      phoneVisible = true;
      phoneMode = "droppedChest";
      phoneX = lerp(316, 285, dropP);
      phoneY = lerp(LAYOUT.BED_Y_A - 68, LAYOUT.BED_Y_A - 28, dropP);
      phoneRotDeg = lerp(-18, 76, dropP);
      blinkCritical = true;
    }
  }
  // ACT 4 (f840-f1080): Dimmed restless breathing under 15% crimson
  else if (frame < TIMELINE.ACT5_START) {
    x = 312;
    y = LAYOUT.BED_Y_A - 12;
    anchorMode = "pelvis";
    facing = "right";
    pose = "peacefulSleep";
    poseOffset = { headTilt: 14, torsoLean: Math.sin((frame - TIMELINE.ACT4_START) * 0.08) * 2 };
    expression = "tired";
    headIcon = "sweat";
    glowColor = "crimson";
    glowOpacity = 0.06;
    phoneVisible = true;
    phoneMode = "droppedChest";
    phoneX = 285;
    phoneY = LAYOUT.BED_Y_A - 28;
    phoneRotDeg = 76;
    batteryX = 295;
    batteryY = LAYOUT.BED_Y_A - 162;
    blinkCritical = true;
  }
  // ACT 5-7 (f1080-f1680): Anticipation Jolt -> Stumble -> 0.45s Tension Pause -> Collapse!
  else {
    glowColor = "crimson";
    blinkCritical = true;

    if (frame < TIMELINE.A_SITUP_START) {
      // 8-frame anticipation tension recoil into pillow right when 7:00 AM alarm fires!
      const antic =
        frame >= TIMELINE.A_ANTICIPATION_START
          ? clampInterp(frame, [TIMELINE.A_ANTICIPATION_START, TIMELINE.A_SITUP_START], [0, 1])
          : 0;
      x = 312 - antic * 4;
      y = LAYOUT.BED_Y_A - 12 + antic * 3;
      anchorMode = "pelvis";
      facing = "right";
      pose = "peacefulSleep";
      poseOffset = { headTilt: 14 - antic * 22 }; // Head jolts up first (lead-in!)
      expression = "panicked";
      headIcon = "sweat";
      glowOpacity = 0.12;
      phoneVisible = true;
      phoneMode = "droppedChest";
      phoneX = 285;
      phoneY = LAYOUT.BED_Y_A - 28;
      phoneRotDeg = 76;
      batteryX = 295;
      batteryY = LAYOUT.BED_Y_A - 162;
    } else if (frame < TIMELINE.A_SITUP_END) {
      const p = clampInterp(
        frame,
        [TIMELINE.A_SITUP_START, TIMELINE.A_SITUP_END],
        [0, 1],
        easing.easeOutCubic
      );
      x = lerp(312, 400, p);
      y = lerp(LAYOUT.BED_Y_A - 12, LAYOUT.BED_Y_A - 8, p);
      anchorMode = "pelvis";
      facing = "right";
      pose = "peacefulSleep";
      blendToPose = "phoneFlipDown";
      blendFactor = p;
      expression = "panicked";
      headIcon = "sweat";
      glowOpacity = 0.13;
      phoneVisible = true;
      phoneMode = "droppedFloor";
      phoneX = lerp(285, 438, p);
      phoneY = lerp(LAYOUT.BED_Y_A - 28, LAYOUT.GROUND_Y_A - 14, p);
      phoneRotDeg = 82;
      batteryX = lerp(295, 410, p);
      batteryY = lerp(LAYOUT.BED_Y_A - 162, LAYOUT.BED_Y_A - 185, p);
    } else if (frame < TIMELINE.A_STAND_END) {
      const p = clampInterp(
        frame,
        [TIMELINE.A_SITUP_END, TIMELINE.A_STAND_END],
        [0, 1],
        easing.easeInOutCubic
      );
      x = lerp(400, 488, p);
      y = lerp(LAYOUT.BED_Y_A - 8, STAND_HIP_Y_A, p);
      anchorMode = "pelvis";
      facing = "right";
      pose = "phoneFlipDown";
      blendToPose = "joltWakeStumble";
      blendFactor = p;
      expression = "pain";
      headIcon = "sweat";
      strainLevel = 0.55;
      glowOpacity = 0.14;
      phoneVisible = true;
      phoneMode = "droppedFloor";
      phoneX = 438;
      phoneY = LAYOUT.GROUND_Y_A - 14;
      phoneRotDeg = 82;
      batteryX = lerp(410, 488, p);
      batteryY = lerp(LAYOUT.BED_Y_A - 185, LAYOUT.GROUND_Y_A - 248, p);
    } else if (frame < TIMELINE.A_PAUSE_START) {
      // Heavy stumble forward to x: 615
      x = clampInterp(
        frame,
        [TIMELINE.A_STAND_END, TIMELINE.A_PAUSE_START],
        [488, 615],
        easing.easeOutCubic
      );
      y = LAYOUT.GROUND_Y_A;
      anchorMode = "ground";
      facing = "right";
      pose = "joltWakeStumble";
      poseOffset = walkOffset((frame - TIMELINE.A_STAND_END) * 0.25, 0.78);
      expression = "pain";
      headIcon = "sweat";
      strainLevel = 0.72;
      glowOpacity = 0.14;
      phoneVisible = true;
      phoneMode = "droppedFloor";
      phoneX = 438;
      phoneY = LAYOUT.GROUND_Y_A - 14;
      phoneRotDeg = 82;
      batteryX = x;
      batteryY = LAYOUT.GROUND_Y_A - 248;
    } else if (frame < TIMELINE.A_COLLAPSE_START) {
      // 0.45s dramatic beat pause + slight backward stagger anticipation right before knees buckle!
      const p = clampInterp(
        frame,
        [TIMELINE.A_PAUSE_START, TIMELINE.A_COLLAPSE_START],
        [0, 1],
        easing.easeInOutCubic
      );
      x = 615 - Math.sin(p * Math.PI) * 7;
      y = LAYOUT.GROUND_Y_A;
      anchorMode = "ground";
      facing = "right";
      pose = "joltWakeStumble";
      poseOffset = {
        torsoLean: -Math.sin(p * Math.PI) * 10,
        hipOffsetY: -Math.sin(p * Math.PI) * 4,
      };
      expression = "pain";
      headIcon = "sweat";
      strainLevel = 0.9;
      glowOpacity = 0.14;
      phoneVisible = true;
      phoneMode = "droppedFloor";
      phoneX = 438;
      phoneY = LAYOUT.GROUND_Y_A - 14;
      phoneRotDeg = 82;
      batteryX = x;
      batteryY = LAYOUT.GROUND_Y_A - 248;
    } else if (frame < TIMELINE.A_COLLAPSE_HIT) {
      const p = clampInterp(
        frame,
        [TIMELINE.A_COLLAPSE_START, TIMELINE.A_COLLAPSE_HIT],
        [0, 1],
        easing.easeInCubic
      );
      x = 615;
      y = LAYOUT.GROUND_Y_A;
      anchorMode = "ground";
      facing = "right";
      pose = "joltWakeStumble";
      blendToPose = "exhaustedKneeCollapse";
      blendFactor = p;
      expression = "pain";
      headIcon = "sweat";
      strainLevel = 0.9;
      glowOpacity = 0.14;
      phoneVisible = true;
      phoneMode = "droppedFloor";
      phoneX = 438;
      phoneY = LAYOUT.GROUND_Y_A - 14;
      phoneRotDeg = 82;
      batteryX = 615;
      batteryY = lerp(LAYOUT.GROUND_Y_A - 248, LAYOUT.GROUND_Y_A - 178, p);
    } else {
      // Grounded collapse with tactile landing follow-through bounce + 60f heaving loop
      const local = frame - TIMELINE.A_COLLAPSE_HIT;
      const landingBounce = local < 14 ? Math.sin((local / 14) * Math.PI) * 6 : 0;
      const heave = Math.sin(((local % 60) / 60) * Math.PI * 2);
      x = 615;
      y = LAYOUT.GROUND_Y_A;
      anchorMode = "ground";
      facing = "right";
      pose = "exhaustedKneeCollapse";
      poseOffset = {
        hipOffsetY: heave * 3.5 + landingBounce,
        torsoLean: heave * 3.5 + landingBounce * 0.8,
        headTilt: heave * 4,
      };
      expression = local % 60 < 30 ? "strained" : "pain";
      headIcon = "sweat";
      strainLevel = 0.85;
      actionPulse = local < 12 ? clampInterp(local, [0, 12], [0.9, 0]) : 0;
      glowOpacity = 0.13 * opacity;
      phoneVisible = true;
      phoneMode = "droppedFloor";
      phoneX = 438;
      phoneY = LAYOUT.GROUND_Y_A - 14;
      phoneRotDeg = 82;
      batteryX = 615;
      batteryY = LAYOUT.GROUND_Y_A - 178;
    }
  }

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
    glowColor,
    glowOpacity,
    nightBlueAtmosphere,
    bleakMorningAtmosphere,
    timeText,
    clockMode,
    clockFlipCanonicalFrame,
    energyPercent,
    batteryPopCanonicalFrame,
    batteryX,
    batteryY,
    blinkCritical,
    phoneVisible,
    phoneMode,
    phoneX,
    phoneY,
    phoneRotDeg,
    siphonActive,
  };
}

function evaluatePanelB(frame: number): PanelBFrameState {
  const endFade = evaluateEndingFade(frame);

  // Smooth One-Focus-At-A-Time Panel Dimming
  let panelDim = 1.0;
  if (frame >= 72 && frame < 90) {
    panelDim = clampInterp(frame, [72, 90], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 90 && frame < 210) {
    panelDim = 0.4; // Act 1b: Panel A focus
  } else if (frame >= 210 && frame < 228) {
    panelDim = clampInterp(frame, [210, 228], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 434 && frame < 452) {
    panelDim = clampInterp(frame, [434, 452], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 452 && frame < 822) {
    panelDim = 0.4; // Act 3: Panel A focus
  } else if (frame >= 822 && frame < 842) {
    panelDim = clampInterp(frame, [822, 842], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1062 && frame < 1082) {
    panelDim = clampInterp(frame, [1062, 1082], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 1082 && frame < 1302) {
    panelDim = 0.4; // Act 5: Panel A focus
  } else if (frame >= 1302 && frame < 1322) {
    panelDim = clampInterp(frame, [1302, 1322], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1484 && frame < 1502) {
    panelDim = clampInterp(frame, [1484, 1502], [1, 0.35], easing.easeOutCubic);
  } else if (frame >= 1502) {
    panelDim = 0.35;
  }

  const opacity = panelDim * endFade;

  // Atmospheric Color Shift (#5): Warm golden morning sunrise rises cleanly from 5 AM -> 8 AM!
  const sunriseAtmosphere =
    frame < TIMELINE.SUNRISE_START
      ? 0
      : clampInterp(
          frame,
          [TIMELINE.SUNRISE_START, TIMELINE.ACT6_START + 60],
          [0, 1],
          easing.easeInOutCubic
        );

  // Synchronized Digital Clock + Flip Pop
  let timeText = "10:00 PM";
  let clockMode: "neutral" | "morningAmber" = "neutral";
  let clockFlipCanonicalFrame: number | undefined;

  if (frame >= TIMELINE.ACT6_START + 60) {
    timeText = "8:00 AM";
    clockMode = "morningAmber";
    clockFlipCanonicalFrame = TIMELINE.ACT6_START + 60;
  } else if (frame >= TIMELINE.CLOCK_7AM_B) {
    timeText = "7:00 AM";
    clockMode = "morningAmber";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_7AM_B;
  } else if (frame >= 945) {
    timeText = "6:30 AM";
    clockFlipCanonicalFrame = 945;
  } else if (frame >= 905) {
    timeText = "5:00 AM";
    clockFlipCanonicalFrame = 905;
  } else if (frame >= TIMELINE.CLOCK_2AM) {
    timeText = "2:00 AM";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_2AM;
  } else if (frame >= TIMELINE.CLOCK_1AM) {
    timeText = "1:00 AM";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_1AM;
  } else if (frame >= TIMELINE.CLOCK_12AM) {
    timeText = "12:00 AM";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_12AM;
  } else if (frame >= TIMELINE.CLOCK_11PM) {
    timeText = "11:00 PM";
    clockFlipCanonicalFrame = TIMELINE.CLOCK_11PM;
  }

  // Smooth Honest Battery Recharge + Tactile 100% Overshoot Bounce
  let energyPercent = 20;
  let batteryPopCanonicalFrame: number | undefined;
  if (frame >= TIMELINE.CLOCK_7AM_B) {
    energyPercent = 100;
    batteryPopCanonicalFrame = TIMELINE.B_CHARGE_100_BURST;
  } else if (frame >= TIMELINE.ACT4_START) {
    energyPercent = Math.round(
      clampInterp(frame, [TIMELINE.ACT4_START, TIMELINE.CLOCK_7AM_B], [30, 100], easing.easeInOutCubic)
    );
  } else if (frame >= TIMELINE.B_CHARGE_30) {
    energyPercent = 30;
    batteryPopCanonicalFrame = TIMELINE.B_CHARGE_30;
  } else if (frame >= TIMELINE.B_RECLINE_END) {
    energyPercent = Math.round(
      clampInterp(frame, [TIMELINE.B_RECLINE_END, TIMELINE.B_CHARGE_30], [20, 30])
    );
  }

  const charging = frame >= TIMELINE.B_RECLINE_END && frame < TIMELINE.CLOCK_7AM_B;

  let x = 475;
  let y: number = LAYOUT.GROUND_Y_B;
  let anchorMode: "ground" | "pelvis" = "ground";
  let facing: "left" | "right" = "left";
  let pose: StickmanPoseName = "idle";
  let blendToPose: StickmanPoseName | undefined;
  let blendFactor: number | undefined;
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "tired";
  let headIcon: StickmanHeadIcon = "none";
  let actionPulse = 0;
  let headLookTarget = 0;

  let glowOpacity = 0.08 * opacity;
  let batteryX = 475;
  let batteryY = LAYOUT.GROUND_Y_B - 288;

  let phoneVisible = false;
  let phoneMode: "activeScroll" | "faceDownSleep" = "faceDownSleep";
  let phoneX: number = LAYOUT.PHONE_REST_B_X;
  let phoneY: number = LAYOUT.PHONE_REST_B_Y;
  let phoneRotDeg = 0;

  // ACT 1 (f0-f225): Fast walk -> sits calmly on bed edge
  if (frame < TIMELINE.ACT2_START) {
    if (frame < TIMELINE.WALK_TO_BED_END) {
      x = clampInterp(frame, [0, TIMELINE.WALK_TO_BED_END], [510, 475], easing.easeOutCubic);
      y = LAYOUT.GROUND_Y_B;
      anchorMode = "ground";
      facing = "left";
      pose = "walkStride";
      const stopBlend = clampInterp(frame, [20, TIMELINE.WALK_TO_BED_END], [0, 1], easing.easeOutCubic);
      blendToPose = "idle";
      blendFactor = stopBlend;
      poseOffset = walkOffset(frame * 0.22, 0.65 * (1 - stopBlend));
      expression = "tired";
      headLookTarget = clampInterp(frame, [18, TIMELINE.WALK_TO_BED_END], [0, 12]);
      batteryX = x;
      batteryY = LAYOUT.GROUND_Y_B - 288;
    } else if (frame < TIMELINE.SIT_ON_BED_END) {
      const p = clampInterp(
        frame,
        [TIMELINE.WALK_TO_BED_END, TIMELINE.SIT_ON_BED_END],
        [0, 1],
        easing.easeInOutCubic
      );
      x = lerp(475, 392, p);
      y = lerp(STAND_HIP_Y_B, LAYOUT.BED_Y_B - 8, p);
      anchorMode = "pelvis";
      facing = "right";
      pose = "idle";
      blendToPose = "phoneFlipDown";
      blendFactor = p;
      expression = "focused";
      batteryX = lerp(475, 392, p);
      batteryY = lerp(LAYOUT.GROUND_Y_B - 288, LAYOUT.BED_Y_B - 180, p);
    } else {
      x = 392;
      y = LAYOUT.BED_Y_B - 8;
      anchorMode = "pelvis";
      facing = "right";
      pose = "phoneFlipDown";
      poseOffset = { frontUpperArm: -18, frontForearm: 38, torsoLean: -4 };
      expression = "focused";
      phoneVisible = true;
      phoneMode = "activeScroll";
      phoneX = 434;
      phoneY = LAYOUT.BED_Y_B - 48;
      phoneRotDeg = -14;
      batteryX = 392;
      batteryY = LAYOUT.BED_Y_B - 180;
    }
  }
  // ACT 2 (f225-f450): Deliberate phone flip-down + smooth recline to peacefulSleep
  else if (frame < TIMELINE.ACT3_START) {
    if (frame < TIMELINE.B_RECLINE_START) {
      x = 392;
      y = LAYOUT.BED_Y_B - 8;
      anchorMode = "pelvis";
      facing = "right";
      pose = "phoneFlipDown";
      const downP = clampInterp(frame, [242, TIMELINE.B_PHONE_DOWN], [0, 1], easing.easeInOutCubic);
      poseOffset = {
        frontUpperArm: -18 + downP * 24,
        frontForearm: 38 - downP * 20,
        torsoLean: -4 + downP * 8,
      };
      expression = "focused";
      phoneVisible = true;
      phoneMode = frame >= TIMELINE.B_PHONE_DOWN ? "faceDownSleep" : "activeScroll";
      phoneX = LAYOUT.PHONE_REST_B_X;
      phoneY =
        frame >= TIMELINE.B_PHONE_DOWN
          ? LAYOUT.PHONE_REST_B_Y
          : lerp(LAYOUT.BED_Y_B - 48, LAYOUT.PHONE_REST_B_Y, downP);
      phoneRotDeg = frame >= TIMELINE.B_PHONE_DOWN ? 0 : -14 * (1 - downP);
      batteryX = 392;
      batteryY = LAYOUT.BED_Y_B - 180;
    } else if (frame < TIMELINE.B_RECLINE_END) {
      const p = clampInterp(
        frame,
        [TIMELINE.B_RECLINE_START, TIMELINE.B_RECLINE_END],
        [0, 1],
        easing.easeInOutCubic
      );
      x = lerp(392, 305, p);
      y = lerp(LAYOUT.BED_Y_B - 8, LAYOUT.BED_Y_B - 12, p);
      anchorMode = "pelvis";
      facing = "right";
      pose = "phoneFlipDown";
      blendToPose = "peacefulSleep";
      blendFactor = p;
      expression = "calm";
      glowOpacity = 0.12;
      phoneVisible = true;
      phoneMode = "faceDownSleep";
      phoneX = LAYOUT.PHONE_REST_B_X;
      phoneY = LAYOUT.PHONE_REST_B_Y;
      batteryX = lerp(392, 295, p);
      batteryY = lerp(LAYOUT.BED_Y_B - 180, LAYOUT.BED_Y_B - 162, p);
    } else {
      x = 305;
      y = LAYOUT.BED_Y_B - 12;
      anchorMode = "pelvis";
      facing = "right";
      pose = "peacefulSleep";
      const breath = Math.sin(((frame - TIMELINE.B_RECLINE_END) % 72) / 72 * Math.PI * 2);
      poseOffset = { frontForearm: breath * 3, torsoLean: breath * 1.2 };
      expression = "calm";
      headIcon = "zzz";
      glowOpacity = 0.13;
      phoneVisible = true;
      phoneMode = "faceDownSleep";
      phoneX = LAYOUT.PHONE_REST_B_X;
      phoneY = LAYOUT.PHONE_REST_B_Y;
      batteryX = 295;
      batteryY = LAYOUT.BED_Y_B - 162;
    }
  }
  // ACT 3 & ACT 4a (f450-f1002): Peaceful sleep charging 30% -> 100%
  else if (frame < TIMELINE.B_SITUP_START) {
    x = 305;
    y = LAYOUT.BED_Y_B - 12;
    anchorMode = "pelvis";
    facing = "right";
    pose = "peacefulSleep";
    const breath = Math.sin(((frame - TIMELINE.B_RECLINE_END) % 72) / 72 * Math.PI * 2);
    poseOffset = { frontForearm: breath * 3, torsoLean: breath * 1.2 };
    expression = "calm";
    headIcon = frame >= TIMELINE.CLOCK_7AM_B ? "spark" : "zzz";
    glowOpacity = frame >= TIMELINE.ACT4_START ? 0.14 : 0.06;
    phoneVisible = true;
    phoneMode = "faceDownSleep";
    phoneX = LAYOUT.PHONE_REST_B_X;
    phoneY = LAYOUT.PHONE_REST_B_Y;
    batteryX = 295;
    batteryY = LAYOUT.BED_Y_B - 162;
  }
  // ACT 4b (f1002-f1058): Smooth sit-up -> stand-up cleanly clear of bed
  else if (frame < TIMELINE.B_SITUP_END) {
    const p = clampInterp(
      frame,
      [TIMELINE.B_SITUP_START, TIMELINE.B_SITUP_END],
      [0, 1],
      easing.easeInOutCubic
    );
    x = lerp(305, 392, p);
    y = lerp(LAYOUT.BED_Y_B - 12, LAYOUT.BED_Y_B - 8, p);
    anchorMode = "pelvis";
    facing = "right";
    pose = "peacefulSleep";
    blendToPose = "phoneFlipDown";
    blendFactor = p;
    expression = "calm";
    headIcon = "spark";
    glowOpacity = 0.14;
    phoneVisible = true;
    phoneMode = "faceDownSleep";
    phoneX = LAYOUT.PHONE_REST_B_X;
    phoneY = LAYOUT.PHONE_REST_B_Y;
    batteryX = lerp(295, 405, p);
    batteryY = lerp(LAYOUT.BED_Y_B - 162, LAYOUT.BED_Y_B - 185, p);
  } else if (frame < TIMELINE.B_STANDUP_END) {
    const p = clampInterp(
      frame,
      [TIMELINE.B_SITUP_END, TIMELINE.B_STANDUP_END],
      [0, 1],
      easing.easeInOutCubic
    );
    x = lerp(392, 505, p);
    y = lerp(LAYOUT.BED_Y_B - 8, STAND_HIP_Y_B, p);
    anchorMode = "pelvis";
    facing = "right";
    pose = "phoneFlipDown";
    blendToPose = "standTriumph";
    blendFactor = p;
    expression = "calm";
    headIcon = "spark";
    glowOpacity = 0.14;
    phoneVisible = p < 0.7;
    phoneMode = "faceDownSleep";
    phoneX = LAYOUT.PHONE_REST_B_X;
    phoneY = LAYOUT.PHONE_REST_B_Y;
    batteryX = lerp(405, 505, p);
    batteryY = lerp(LAYOUT.BED_Y_B - 185, LAYOUT.GROUND_Y_B - 290, p);
  }
  // ACT 5 (f1058-f1335): Refreshed upright standing beside bed while Panel A crashes
  else if (frame < TIMELINE.B_STRIDE_START) {
    x = 505;
    y = LAYOUT.GROUND_Y_B;
    anchorMode = "ground";
    facing = "right";
    pose = "standTriumph";
    poseOffset = { torsoLean: Math.sin(frame * 0.08) * 1.8 };
    expression = "calm";
    headIcon = frame < TIMELINE.ACT5_START ? "spark" : "none";
    glowOpacity = frame < TIMELINE.ACT5_START || frame >= TIMELINE.ACT6_START ? 0.14 : 0.07;
    phoneVisible = false;
    batteryX = 505;
    batteryY = LAYOUT.GROUND_Y_B - 290;
  }
  // ACT 6 & ACT 7 (f1335-f1680): Smooth continuous energetic morning stride at 100%!
  else {
    const startBlend = clampInterp(
      frame,
      [TIMELINE.B_STRIDE_START, TIMELINE.B_STRIDE_START + 18],
      [0, 1],
      easing.easeOutCubic
    );
    x = clampInterp(
      frame,
      [TIMELINE.B_STRIDE_START, TIMELINE.FINAL_END],
      [505, 815],
      easing.easeInOutCubic
    );
    y = LAYOUT.GROUND_Y_B;
    anchorMode = "ground";
    facing = "right";
    pose = "standTriumph";
    blendToPose = "refreshedMorningStride";
    blendFactor = startBlend;
    poseOffset = walkOffset((frame - TIMELINE.B_STRIDE_START) * 0.19, startBlend);
    expression = "calm";
    glowOpacity = frame < TIMELINE.PUNCHLINE_TRIGGER ? 0.14 : 0.08;
    phoneVisible = false;
    batteryX = x;
    batteryY = LAYOUT.GROUND_Y_B - 290;
  }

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
      strainLevel: 0,
      actionPulse,
      headLookTarget,
    },
    opacity,
    glowOpacity,
    sunriseAtmosphere,
    timeText,
    clockMode,
    clockFlipCanonicalFrame,
    energyPercent,
    batteryPopCanonicalFrame,
    charging,
    batteryX,
    batteryY,
    phoneVisible,
    phoneMode,
    phoneX,
    phoneY,
    phoneRotDeg,
  };
}

function evaluateCamera(frame: number): CameraFrameState {
  const endFade = evaluateEndingFade(frame);

  let scale = 1.0;
  let translateY = 0;

  if (frame >= 72 && frame < 228) {
    scale = clampInterp(frame, [72, 100, 205, 228], [1, 1.04, 1.04, 1], easing.easeInOutCubic);
    translateY = clampInterp(frame, [72, 100, 205, 228], [0, 12, 12, 0], easing.easeInOutCubic);
  } else if (frame >= 228 && frame < 452) {
    scale = clampInterp(frame, [228, 256, 428, 452], [1, 1.04, 1.04, 1], easing.easeInOutCubic);
    translateY = clampInterp(frame, [228, 256, 428, 452], [0, -12, -12, 0], easing.easeInOutCubic);
  } else if (frame >= 452 && frame < 840) {
    scale = clampInterp(frame, [452, 480, 815, 840], [1, 1.05, 1.05, 1], easing.easeInOutCubic);
    translateY = clampInterp(frame, [452, 480, 815, 840], [0, 14, 14, 0], easing.easeInOutCubic);
  } else if (frame >= 840 && frame < 1080) {
    scale = clampInterp(frame, [840, 868, 1055, 1080], [1, 1.04, 1.04, 1], easing.easeInOutCubic);
    translateY = clampInterp(frame, [840, 868, 1055, 1080], [0, -12, -12, 0], easing.easeInOutCubic);
  } else if (frame >= 1080 && frame < 1320) {
    scale = clampInterp(frame, [1080, 1108, 1295, 1320], [1, 1.05, 1.05, 1], easing.easeInOutCubic);
    translateY = clampInterp(frame, [1080, 1108, 1295, 1320], [0, 14, 14, 0], easing.easeInOutCubic);
  }

  const shakeCollapse = computeCameraShake(frame, TIMELINE.A_COLLAPSE_HIT, {
    intensity: 7,
    durationFrames: 14,
    seed: 138,
  });

  const punchlineDim =
    frame < TIMELINE.PUNCHLINE_TRIGGER - 16
      ? 0
      : clampInterp(
          frame,
          [TIMELINE.PUNCHLINE_TRIGGER - 16, TIMELINE.PUNCHLINE_TRIGGER],
          [0, 0.65],
          easing.easeOutCubic
        ) * endFade;

  return {
    scale,
    translateY,
    shakeX: shakeCollapse.x,
    shakeY: shakeCollapse.y,
    shakeRotDeg: shakeCollapse.rotateDeg,
    punchlineDim,
  };
}

export function evaluateTwoAmDoomscrollFrame(
  storyFrame: number
): TwoAmDoomscrollFrameState {
  return {
    panelA: evaluatePanelA(storyFrame),
    panelB: evaluatePanelB(storyFrame),
    camera: evaluateCamera(storyFrame),
  };
}
