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
  glowColor: "blue" | "crimson" | "white";
  glowOpacity: number;
  crimsonDrainAtmo: number;
  balanceAmount: number;
  popCanonicalFrame?: number;
  deductPopup: { text: string; triggerCanonical: number; accent: "crimson" } | null;
  stackedBoxCount: number; // 0..20
  latestLandCanonicalFrame?: number;
  towerWobbleDeg: number;
  /** Incoming falling/caught box during order moment */
  activeBoxVisible: boolean;
  activeBoxX: number;
  activeBoxBottomY: number;
  activeBoxRotDeg: number;
  /** Smartphone state */
  phoneVisible: boolean;
  phoneMode: "activeOrder" | "tapPulse" | "declined" | "dropped";
  phoneX: number;
  phoneY: number;
  phoneRotDeg: number;
  phoneTapProgress: number;
  phoneVibrateOffset: number;
}

export interface PanelBFrameState {
  char: CharacterFrameState;
  opacity: number;
  glowOpacity: number;
  warmAmberAtmo: number;
  balanceAmount: number;
  savedBadge: boolean;
  popCanonicalFrame?: number;
  deductPopup: { text: string; triggerCanonical: number; accent: "amber" } | null;
  skilletVisible: boolean;
  skilletMode: "cooking" | "resting" | "platedCarry";
  skilletX: number;
  skilletY: number;
  skilletFlipDeg: number;
  skilletFoodToss: number; // 0..1 mid-air food flip arc
  showSkilletPrice: boolean;
  phoneVisible: boolean;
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

export interface DoorDashHabitFrameState {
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

/** Distance-driven zero-slip walk phase (1 full step = stepPx, zero foot-sliding!) */
const distPhase = (x: number, xStart: number, stepPx = 76, phaseOffset = 0): number =>
  (Math.abs(x - xStart) / stepPx) * Math.PI + phaseOffset;

/** Damped impact wobble for the cardboard box tower */
const evalTowerWobble = (frame: number, impactFrames: Array<{ f: number; amp: number }>): number => {
  let wobble = 0;
  for (const imp of impactFrames) {
    const dt = frame - imp.f;
    if (dt >= 0 && dt < 44) {
      wobble += Math.sin(dt * 0.55) * Math.exp(-dt * 0.085) * imp.amp;
    }
  }
  return wobble;
};

/** Evaluates a tactile pan flip + mid-air food toss cycle (anticipation dip -> snap up -> food arc) */
const evalSkilletToss = (
  frame: number,
  startFrame: number,
  period = 46,
  active = true
): { panAngleDeg: number; foodToss: number; armLiftDeg: number; headTrack: number } => {
  if (!active) {
    const gentle = Math.sin((frame - startFrame) * 0.06);
    return { panAngleDeg: gentle * 2.5, foodToss: 0, armLiftDeg: gentle * 3.5, headTrack: 0 };
  }
  const local = (((frame - startFrame) % period) + period) % period;
  // 0..8: anticipation dip down; 8..15: crisp upward wrist-flick; 15..38: mid-air food flip arc; 38..46: catch recoil
  let panAngleDeg = 0;
  let foodToss = 0;
  let armLiftDeg = 0;
  if (local < 8) {
    const p = local / 8;
    panAngleDeg = -7 * Math.sin(p * Math.PI * 0.5);
    armLiftDeg = -8 * p;
  } else if (local < 15) {
    const p = (local - 8) / 7;
    panAngleDeg = lerp(-7, 15, easing.easeOutCubic(p));
    armLiftDeg = lerp(-8, 16, easing.easeOutCubic(p));
  } else if (local < 38) {
    const p = (local - 15) / 23;
    foodToss = p;
    panAngleDeg = lerp(15, 0, easing.easeInOutCubic(Math.min(1, p * 1.4)));
    armLiftDeg = lerp(16, 2, easing.easeInOutCubic(Math.min(1, p * 1.4)));
  } else {
    // Tactile catch dip when sizzling patty lands back in pan!
    const p = (local - 38) / 8;
    panAngleDeg = -5 * Math.sin(p * Math.PI);
    armLiftDeg = -6 * Math.sin(p * Math.PI);
  }
  const headTrack = foodToss > 0 ? -Math.sin(foodToss * Math.PI) * 14 : 0;
  return { panAngleDeg, foodToss, armLiftDeg, headTrack };
};

function evaluatePanelA(frame: number): PanelAFrameState {
  const env = evaluateLoopEnvelope(frame);

  if (env.isLoopReset) {
    const x = clampInterp(frame, [TIMELINE.LOOP_BLACKOUT_END, TIMELINE.LOOP_END], [725, 685]);
    const walkPose = computeWalkCyclePose(distPhase(x, 725, 74, 0.4), { style: "tired", amp: 0.9 });
    return {
      char: {
        x,
        y: LAYOUT.GROUND_Y_A,
        facing: "left",
        pose: walkPose,
        expression: "tired",
        headIcon: "none",
        strainLevel: 0,
        actionPulse: 0,
        headLookTarget: 6,
      },
      opacity: env.loopResetOpacity,
      glowColor: "white",
      glowOpacity: 0.08 * env.loopResetOpacity,
      crimsonDrainAtmo: 0,
      balanceAmount: 600,
      deductPopup: null,
      stackedBoxCount: 0,
      towerWobbleDeg: 0,
      activeBoxVisible: false,
      activeBoxX: 500,
      activeBoxBottomY: 700,
      activeBoxRotDeg: 0,
      phoneVisible: false,
      phoneMode: "activeOrder",
      phoneX: x - 34,
      phoneY: LAYOUT.GROUND_Y_A - 120,
      phoneRotDeg: 0,
      phoneTapProgress: 0,
      phoneVibrateOffset: 0,
    };
  }

  // Smooth One-Focus-At-A-Time Panel Dimming (1.0 focused vs 0.40 calm ambient)
  let panelDim = 1.0;
  if (frame >= 258 && frame < 274) {
    panelDim = clampInterp(frame, [258, 274], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 274 && frame < 524) {
    panelDim = 0.4; // Act 2: Panel B focus
  } else if (frame >= 524 && frame < 540) {
    panelDim = clampInterp(frame, [524, 540], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1004 && frame < 1020) {
    panelDim = clampInterp(frame, [1004, 1020], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 1020 && frame < 1274) {
    panelDim = 0.4; // Act 4: Panel B focus
  } else if (frame >= 1274 && frame < 1290) {
    panelDim = clampInterp(frame, [1274, 1290], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1788 && frame < 1802) {
    panelDim = clampInterp(frame, [1788, 1802], [1, 0.35], easing.easeOutCubic);
  } else if (frame >= 1802) {
    panelDim = 0.35;
  }

  const opacity = panelDim * env.endStateExitOpacity;

  // Honest Real-World Balance & Stack Count (Exact 20 x -$30 = -$600 math!)
  let balanceAmount = 600;
  let stackedBoxCount = 0;
  let popCanonicalFrame: number | undefined;
  let latestLandCanonicalFrame: number | undefined;
  let deductPopup: { text: string; triggerCanonical: number; accent: "crimson" } | null = null;

  if (frame >= TIMELINE.A_FINAL_SLAM) {
    balanceAmount = 0;
    stackedBoxCount = 20;
    popCanonicalFrame = TIMELINE.A_FINAL_SLAM;
    latestLandCanonicalFrame = TIMELINE.A_FINAL_SLAM;
    deductPopup = { text: "-$30", triggerCanonical: TIMELINE.A_FINAL_SLAM, accent: "crimson" };
  } else if (frame >= TIMELINE.A_STACK_W4) {
    balanceAmount = 30;
    stackedBoxCount = 19;
    popCanonicalFrame = TIMELINE.A_STACK_W4;
    latestLandCanonicalFrame = TIMELINE.A_STACK_W4;
    deductPopup = { text: "-$210", triggerCanonical: TIMELINE.A_STACK_W4, accent: "crimson" };
  } else if (frame >= TIMELINE.A_STACK_W3) {
    balanceAmount = 240;
    stackedBoxCount = 13;
    popCanonicalFrame = TIMELINE.A_STACK_W3;
    latestLandCanonicalFrame = TIMELINE.A_STACK_W3;
    deductPopup = { text: "-$180", triggerCanonical: TIMELINE.A_STACK_W3, accent: "crimson" };
  } else if (frame >= TIMELINE.A_STACK_W2) {
    balanceAmount = 420;
    stackedBoxCount = 6;
    popCanonicalFrame = TIMELINE.A_STACK_W2;
    latestLandCanonicalFrame = TIMELINE.A_STACK_W2;
    deductPopup = { text: "-$150", triggerCanonical: TIMELINE.A_STACK_W2, accent: "crimson" };
  } else if (frame >= 236) {
    balanceAmount = 570;
    stackedBoxCount = 1;
    popCanonicalFrame = TIMELINE.A_BOX_1_LAND;
    latestLandCanonicalFrame = 236;
    deductPopup = { text: "-$30", triggerCanonical: TIMELINE.A_BOX_1_LAND, accent: "crimson" };
  } else if (frame >= TIMELINE.A_BOX_1_LAND) {
    balanceAmount = 570;
    stackedBoxCount = 0; // carried physically in hands until placed at f236
    popCanonicalFrame = TIMELINE.A_BOX_1_LAND;
    deductPopup = { text: "-$30", triggerCanonical: TIMELINE.A_BOX_1_LAND, accent: "crimson" };
  }

  const towerWobbleDeg = evalTowerWobble(frame, [
    { f: TIMELINE.A_STACK_W2, amp: 1.5 },
    { f: TIMELINE.A_STACK_W3, amp: 2.3 },
    { f: TIMELINE.A_STACK_W4, amp: 3.1 },
    { f: TIMELINE.A_FINAL_SLAM, amp: 4.8 },
  ]);

  const crimsonDrainAtmo =
    frame < TIMELINE.A_STACK_W3
      ? 0
      : clampInterp(frame, [TIMELINE.A_STACK_W3, TIMELINE.A_FINAL_SLAM], [0.25, 0.9]);

  // Character, Phone, and Active Box Choreography
  let x = 510;
  let facing: "left" | "right" = "left";
  let pose: StickmanPoseName | StickmanPose = "idle";
  let blendToPose: StickmanPoseName | StickmanPose | undefined;
  let blendFactor: number | undefined;
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "tired";
  let headIcon: StickmanHeadIcon = "none";
  let strainLevel = 0;
  let actionPulse = 0;
  let headLookTarget = 0;
  let glowColor: "blue" | "crimson" | "white" = "white";
  let glowOpacity = 0.08 * opacity;

  let activeBoxVisible = false;
  let activeBoxX = 480;
  let activeBoxBottomY = 720;
  let activeBoxRotDeg = 0;

  let phoneVisible = false;
  let phoneMode: "activeOrder" | "tapPulse" | "declined" | "dropped" = "activeOrder";
  let phoneX = 478;
  let phoneY = LAYOUT.GROUND_Y_A - 122;
  let phoneRotDeg = -12;
  let phoneTapProgress = 0;
  let phoneVibrateOffset = 0;

  // ACT 1 (f0-f270): Zero-slip tired walk-in -> taps OrderPhone -> catches Box #1 -> walks & sets it down!
  if (frame < TIMELINE.ACT2_START) {
    if (frame < TIMELINE.WALK_IN_END) {
      x = clampInterp(frame, [0, TIMELINE.WALK_IN_END], [685, 510], easing.easeOutCubic);
      facing = "left";
      const stopB = clampInterp(frame, [62, TIMELINE.WALK_IN_END], [0, 1], easing.easeOutCubic);
      pose = computeWalkCyclePose(distPhase(x, 685, 74, 0.3), {
        style: "tired",
        amp: 1 - stopB * 0.4,
      });
      blendToPose = "idle";
      blendFactor = stopB;
      expression = "tired";
    } else if (frame < TIMELINE.A_BOX_1_DROP) {
      // Pulls out glowing cold-blue OrderPhone & physically lunges thumb to tap ORDER at f145
      x = 510;
      facing = "left";
      const tapBlend = clampInterp(frame, [80, 108], [0, 1], easing.easeInOutCubic);
      pose = "idle";
      blendToPose = "tiredPhoneTap";
      blendFactor = tapBlend;
      const tapP =
        frame >= TIMELINE.A_TAP_1 - 4 && frame <= TIMELINE.A_TAP_1 + 20
          ? (frame - (TIMELINE.A_TAP_1 - 4)) / 24
          : 0;
      const tapLunge = tapP > 0 && tapP < 0.6 ? Math.sin((tapP / 0.6) * Math.PI) : 0;
      poseOffset = {
        frontUpperArm: tapLunge * 8,
        frontForearm: tapLunge * 14,
        torsoLean: tapLunge * 3.5,
      };
      actionPulse = tapLunge * 0.7;
      expression = frame >= TIMELINE.A_TAP_1 ? "smug" : "tired";
      glowColor = frame >= TIMELINE.A_PHONE_OUT ? "blue" : "white";
      glowOpacity = frame >= TIMELINE.A_PHONE_OUT ? 0.14 : 0.08;
      phoneVisible = frame >= TIMELINE.A_PHONE_OUT;
      phoneTapProgress =
        frame >= TIMELINE.A_TAP_1 && frame <= TIMELINE.A_TAP_1 + 26
          ? (frame - TIMELINE.A_TAP_1) / 26
          : 0;
      phoneMode = phoneTapProgress > 0 && phoneTapProgress < 0.85 ? "tapPulse" : "activeOrder";
      phoneX = x - 40;
      phoneY = LAYOUT.GROUND_Y_A - 122 + tapLunge * 3;
      phoneRotDeg = 14 - tapLunge * 6;
    } else if (frame < 200) {
      // Catches incoming -$30 DeliveryBox with genuine knee-bend weight recoil!
      x = 510;
      facing = "left";
      const catchB = clampInterp(
        frame,
        [TIMELINE.A_BOX_1_DROP, TIMELINE.A_BOX_1_LAND],
        [0, 1],
        easing.easeOutCubic
      );
      const recoil =
        frame >= TIMELINE.A_BOX_1_LAND && frame <= TIMELINE.A_BOX_1_LAND + 18
          ? Math.sin(((frame - TIMELINE.A_BOX_1_LAND) / 18) * Math.PI)
          : 0;
      pose = "tiredPhoneTap";
      blendToPose = "boxCatchEat";
      blendFactor = catchB;
      poseOffset = {
        hipOffsetY: recoil * 12,
        torsoLean: recoil * 9,
        frontShin: -recoil * 16,
        backShin: -recoil * 12,
      };
      actionPulse = recoil * 0.75;
      headLookTarget =
        frame < TIMELINE.A_BOX_1_LAND
          ? clampInterp(frame, [TIMELINE.A_BOX_1_DROP, TIMELINE.A_BOX_1_LAND], [-22, 6])
          : 4;
      expression = "smug";
      glowColor = "white";
      glowOpacity = 0.12;
      activeBoxVisible = true;
      if (frame < TIMELINE.A_BOX_1_LAND) {
        const dropP = clampInterp(
          frame,
          [TIMELINE.A_BOX_1_DROP, TIMELINE.A_BOX_1_LAND],
          [0, 1],
          easing.easeInCubic
        );
        activeBoxX = 468;
        activeBoxBottomY = lerp(515, LAYOUT.GROUND_Y_A - 102, dropP);
        activeBoxRotDeg = lerp(-14, 0, dropP);
      } else {
        activeBoxX = 468;
        activeBoxBottomY = LAYOUT.GROUND_Y_A - 102 + recoil * 12;
        activeBoxRotDeg = recoil * -3;
      }
    } else if (frame < 242) {
      // Physically walks right up to stack zone carrying Box #1 (f200-f226) -> bends & sets it directly on floor (f226-f236)!
      facing = "left";
      expression = "smug";
      if (frame < 226) {
        x = clampInterp(frame, [200, 226], [510, 298], easing.easeInOutCubic);
        const ph = distPhase(x, 510, 74, 0.2);
        pose = computeWalkCyclePose(ph, { style: "carry" });
        activeBoxVisible = true;
        activeBoxX = x - 44;
        activeBoxBottomY = LAYOUT.GROUND_Y_A - 104 + Math.abs(Math.cos(ph)) * 5;
        activeBoxRotDeg = Math.sin(ph) * 2.5;
      } else {
        x = 298;
        const bendP = clampInterp(frame, [226, 236], [0, 1], easing.easeInOutCubic);
        const riseP = clampInterp(frame, [236, 242], [0, 1], easing.easeOutCubic);
        const bend = frame < 236 ? bendP : 1 - riseP;
        pose = "boxCatchEat";
        poseOffset = {
          hipOffsetY: bend * 38,
          torsoLean: bend * 38,
          headTilt: bend * 20,
          frontShin: -bend * 44,
          backShin: -bend * 38,
          frontThigh: bend * 22,
          backUpperArm: -bend * 6,
          backForearm: -bend * 62,
          frontUpperArm: -bend * 8,
          frontForearm: -bend * 60,
        };
        if (frame < 236) {
          activeBoxVisible = true;
          activeBoxX = lerp(x - 44, LAYOUT.STACK_COL1_X, bendP);
          activeBoxBottomY = lerp(LAYOUT.GROUND_Y_A - 104, LAYOUT.GROUND_Y_A, bendP);
          activeBoxRotDeg = 0;
        }
      }
    } else {
      // Steps casually back to neutral spot using real zero-slip step-back footwork!
      x = clampInterp(frame, [242, 268], [298, 468], easing.easeInOutCubic);
      facing = "left";
      const endB = clampInterp(frame, [260, 268], [0, 1], easing.easeOutCubic);
      pose = computeWalkCyclePose(-distPhase(x, 298, 74, 0), {
        style: "tired",
        amp: 0.85 * (1 - endB),
      });
      blendToPose = "idle";
      blendFactor = endB;
      expression = "smug";
    }
  }
  // ACT 2 (f270-f540): Calm ambient standing beside first box while Panel B cooks
  else if (frame < TIMELINE.ACT3_START) {
    x = 468;
    facing = "left";
    pose = "idle";
    poseOffset = { torsoLean: Math.sin((frame - 270) * 0.06) * 2 };
    expression = "neutral";
    phoneVisible = true;
    phoneMode = "activeOrder";
    phoneX = x - 26;
    phoneY = LAYOUT.GROUND_Y_A - 105;
    phoneRotDeg = 18;
  }
  // ACT 3 (f540-f1020): 4 Weeks Later — Steps progressively backward as growing box wall pushes him back!
  else if (frame < TIMELINE.ACT4_START) {
    facing = "left";
    // Step back as wall expands: 468 -> 506 (after W2) -> 548 (after W3)
    let isSteppingBack = false;
    let stepOrigin = 468;
    if (frame < TIMELINE.A_STACK_W2 + 4) {
      x = 468;
    } else if (frame < TIMELINE.A_STACK_W2 + 34) {
      x = clampInterp(
        frame,
        [TIMELINE.A_STACK_W2 + 4, TIMELINE.A_STACK_W2 + 34],
        [468, 506],
        easing.easeInOutCubic
      );
      isSteppingBack = true;
      stepOrigin = 468;
    } else if (frame < TIMELINE.A_STACK_W3 + 4) {
      x = 506;
    } else if (frame < TIMELINE.A_STACK_W3 + 36) {
      x = clampInterp(
        frame,
        [TIMELINE.A_STACK_W3 + 4, TIMELINE.A_STACK_W3 + 36],
        [506, 548],
        easing.easeInOutCubic
      );
      isSteppingBack = true;
      stepOrigin = 506;
    } else {
      x = 548;
    }

    const tapTimes = [TIMELINE.A_TAP_W2, TIMELINE.A_TAP_W3, TIMELINE.A_TAP_W4];
    let tapWave = 0;
    for (const tf of tapTimes) {
      if (frame >= tf - 5 && frame <= tf + 18) {
        tapWave = Math.max(tapWave, Math.sin(((frame - (tf - 5)) / 23) * Math.PI));
      }
      if (frame >= tf && frame <= tf + 26) {
        phoneTapProgress = Math.max(phoneTapProgress, (frame - tf) / 26);
      }
    }

    // Reactive flinch & head-track on each stack slam!
    const slamTimes = [TIMELINE.A_STACK_W2, TIMELINE.A_STACK_W3, TIMELINE.A_STACK_W4];
    let slamFlinch = 0;
    for (const sf of slamTimes) {
      if (frame >= sf && frame <= sf + 16) {
        slamFlinch = Math.max(slamFlinch, Math.sin(((frame - sf) / 16) * Math.PI));
      }
    }

    if (isSteppingBack) {
      const stepPose = computeWalkCyclePose(-distPhase(x, stepOrigin, 68, 0.2), {
        style: "tired",
        amp: 0.72,
      });
      // Keep arms up holding phone while feet step backward naturally!
      pose = {
        ...stepPose,
        backUpperArm: 28,
        backForearm: 84,
        frontUpperArm: 36,
        frontForearm: 78,
      };
    } else {
      pose = "tiredPhoneTap";
      poseOffset = {
        frontUpperArm: tapWave * 8,
        frontForearm: tapWave * 14,
        torsoLean: (frame >= TIMELINE.A_STACK_W3 ? 4 : 0) + tapWave * 3 - slamFlinch * 6,
        headTilt: frame >= TIMELINE.A_STACK_W4 + 14 ? -15 : slamFlinch * -10,
      };
    }

    actionPulse = Math.max(tapWave * 0.6, slamFlinch * 0.75);
    expression =
      frame < TIMELINE.A_STACK_W2 + 60
        ? "smug"
        : frame < TIMELINE.A_STACK_W4
          ? "neutral"
          : "tired";
    headIcon = frame >= TIMELINE.A_STACK_W4 ? "sweat" : "none";
    glowColor = frame >= TIMELINE.A_STACK_W4 ? "crimson" : "blue";
    glowOpacity = 0.14;
    phoneVisible = true;
    phoneMode = phoneTapProgress > 0 && phoneTapProgress < 0.85 ? "tapPulse" : "activeOrder";
    phoneX = x - 40;
    phoneY = LAYOUT.GROUND_Y_A - 122 + tapWave * 3;
    phoneRotDeg = 14 - tapWave * 5;

    // Falling batch boxes with eye-line head tracking!
    const drops = [
      { start: TIMELINE.A_STACK_W2 - 22, end: TIMELINE.A_STACK_W2, colX: LAYOUT.STACK_COL2_X, targetY: LAYOUT.GROUND_Y_A - 2 * 28 },
      { start: TIMELINE.A_STACK_W3 - 22, end: TIMELINE.A_STACK_W3, colX: LAYOUT.STACK_COL1_X, targetY: LAYOUT.GROUND_Y_A - 6 * 28 },
      { start: TIMELINE.A_STACK_W4 - 22, end: TIMELINE.A_STACK_W4, colX: LAYOUT.STACK_COL1_X, targetY: LAYOUT.GROUND_Y_A - 9 * 28 },
    ];
    for (const d of drops) {
      if (frame >= d.start && frame < d.end) {
        const p = clampInterp(frame, [d.start, d.end], [0, 1], easing.easeInCubic);
        activeBoxVisible = true;
        activeBoxX = d.colX;
        activeBoxBottomY = lerp(445, d.targetY, p);
        activeBoxRotDeg = lerp(-9, 0, p);
        headLookTarget = lerp(-20, 6, p);
        break;
      }
    }
  }
  // ACT 4 (f1020-f1290): Dimmed standing tired beside 19-box cardboard wall
  else if (frame < TIMELINE.ACT5_START) {
    x = 548;
    facing = "left";
    pose = "idle";
    poseOffset = { torsoLean: 12 + Math.sin((frame - 1020) * 0.07) * 2, headTilt: 10 };
    expression = "tired";
    headIcon = "sweat";
    glowColor = "crimson";
    glowOpacity = 0.06;
  }
  // ACT 5-7 (f1290-f1956): Final $30 order -> $0 DECLINED vibration -> stumble + bouncing phone drop -> emptyPocketsSlump!
  else {
    facing = "left";
    glowColor = "crimson";

    if (frame < TIMELINE.A_FINAL_SLAM) {
      x = 548;
      pose = "tiredPhoneTap";
      const tapP =
        frame >= TIMELINE.A_TAP_FINAL - 4 && frame <= TIMELINE.A_TAP_FINAL + 16
          ? Math.sin(((frame - (TIMELINE.A_TAP_FINAL - 4)) / 20) * Math.PI)
          : 0;
      phoneTapProgress =
        frame >= TIMELINE.A_TAP_FINAL && frame <= TIMELINE.A_TAP_FINAL + 24
          ? (frame - TIMELINE.A_TAP_FINAL) / 24
          : 0;
      poseOffset = { frontUpperArm: tapP * 8, frontForearm: tapP * 14 };
      expression = "tired";
      headIcon = "sweat";
      glowOpacity = 0.13;
      phoneVisible = true;
      phoneMode = phoneTapProgress > 0 && phoneTapProgress < 0.85 ? "tapPulse" : "activeOrder";
      phoneX = x - 40;
      phoneY = LAYOUT.GROUND_Y_A - 122 + tapP * 3;
      phoneRotDeg = 14;

      if (frame >= TIMELINE.A_FINAL_SLAM - 24) {
        const p = clampInterp(
          frame,
          [TIMELINE.A_FINAL_SLAM - 24, TIMELINE.A_FINAL_SLAM],
          [0, 1],
          easing.easeInCubic
        );
        activeBoxVisible = true;
        activeBoxX = LAYOUT.STACK_COL2_X;
        activeBoxBottomY = lerp(440, LAYOUT.GROUND_Y_A - 9 * 28, p);
        activeBoxRotDeg = lerp(11, 0, p);
        headLookTarget = lerp(-22, 4, p);
      }
    } else if (frame < TIMELINE.A_SLUMP_START + 26) {
      // Stumbles back slightly on $0 shock, phone vibrates violently with DECLINED $0, then bounces twice on floor!
      const shockP = clampInterp(frame, [TIMELINE.A_FINAL_SLAM, TIMELINE.A_FINAL_SLAM + 20], [0, 1], easing.easeOutCubic);
      x = lerp(548, 570, shockP);

      const slumpP = clampInterp(
        frame,
        [TIMELINE.A_SLUMP_START, TIMELINE.A_SLUMP_START + 26],
        [0, 1],
        easing.easeInOutCubic
      );
      pose = "tiredPhoneTap";
      blendToPose = "emptyPocketsSlump";
      blendFactor = slumpP;
      actionPulse =
        frame < TIMELINE.A_FINAL_SLAM + 14
          ? clampInterp(frame, [TIMELINE.A_FINAL_SLAM, TIMELINE.A_FINAL_SLAM + 14], [0.9, 0])
          : 0;
      expression = "pain";
      headIcon = "sweat";
      glowOpacity = 0.14;
      phoneVisible = true;

      const isDeclinedFlash = frame < TIMELINE.A_SLUMP_START + 8;
      phoneMode = isDeclinedFlash ? "declined" : "dropped";

      if (isDeclinedFlash) {
        phoneX = x - 54;
        phoneY = LAYOUT.GROUND_Y_A - 122;
        phoneRotDeg = 12;
        phoneVibrateOffset = Math.sin((frame - TIMELINE.A_FINAL_SLAM) * 2.4) * 5.5;
      } else {
        // Real 2-bounce gravity drop onto groundY_A!
        const dropLocal = frame - (TIMELINE.A_SLUMP_START + 8); // 0..18
        const fallT = clampInterp(dropLocal, [0, 9], [0, 1], easing.easeInCubic);
        const bounce1 =
          dropLocal > 9 && dropLocal <= 15
            ? Math.sin(((dropLocal - 9) / 6) * Math.PI) * 26
            : 0;
        const bounce2 =
          dropLocal > 15 && dropLocal <= 18
            ? Math.sin(((dropLocal - 15) / 3) * Math.PI) * 8
            : 0;
        phoneX = lerp(x - 54, x - 66, clampInterp(dropLocal, [0, 15], [0, 1]));
        phoneY = lerp(LAYOUT.GROUND_Y_A - 122, LAYOUT.GROUND_Y_A - 14, fallT) - bounce1 - bounce2;
        phoneRotDeg = lerp(12, 78, clampInterp(dropLocal, [0, 12], [0, 1]));
      }
    } else {
      // Alive defeated loop: breathing sighs + eye-line alternating between $0 balance and towering 20-box wall!
      x = 570;
      const local = frame - (TIMELINE.A_SLUMP_START + 26);
      const sigh = Math.sin(((local % 64) / 64) * Math.PI * 2);
      const glance = Math.sin(((local % 140) / 140) * Math.PI * 2);
      pose = "emptyPocketsSlump";
      poseOffset = {
        hipOffsetY: sigh * 3.5,
        torsoLean: sigh * 3.5,
        headTilt: sigh * 4 + glance * -7,
        frontForearm: sigh * 8,
        backForearm: sigh * 6,
      };
      headLookTarget = glance * -10;
      expression = "sad";
      headIcon = "sweat";
      strainLevel = 0.5;
      glowOpacity = 0.12 * opacity;
      phoneVisible = true;
      phoneMode = "dropped";
      phoneX = x - 66;
      phoneY = LAYOUT.GROUND_Y_A - 14;
      phoneRotDeg = 78;
    }
  }

  return {
    char: {
      x,
      y: LAYOUT.GROUND_Y_A,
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
    crimsonDrainAtmo,
    balanceAmount,
    popCanonicalFrame,
    deductPopup,
    stackedBoxCount,
    latestLandCanonicalFrame,
    towerWobbleDeg,
    activeBoxVisible,
    activeBoxX,
    activeBoxBottomY,
    activeBoxRotDeg,
    phoneVisible,
    phoneMode,
    phoneX,
    phoneY,
    phoneRotDeg,
    phoneTapProgress,
    phoneVibrateOffset,
  };
}

function evaluatePanelB(frame: number): PanelBFrameState {
  const env = evaluateLoopEnvelope(frame);

  if (env.isLoopReset) {
    const x = clampInterp(frame, [TIMELINE.LOOP_BLACKOUT_END, TIMELINE.LOOP_END], [725, 685]);
    const walkPose = computeWalkCyclePose(distPhase(x, 725, 74, 0.4), { style: "tired", amp: 0.9 });
    return {
      char: {
        x,
        y: LAYOUT.GROUND_Y_B,
        facing: "left",
        pose: walkPose,
        expression: "tired",
        headIcon: "none",
        strainLevel: 0,
        actionPulse: 0,
        headLookTarget: 6,
      },
      opacity: env.loopResetOpacity,
      glowOpacity: 0.08 * env.loopResetOpacity,
      warmAmberAtmo: 0,
      balanceAmount: 600,
      savedBadge: false,
      deductPopup: null,
      skilletVisible: true,
      skilletMode: "resting",
      skilletX: LAYOUT.SKILLET_B_X,
      skilletY: LAYOUT.SKILLET_B_Y,
      skilletFlipDeg: 0,
      skilletFoodToss: 0,
      showSkilletPrice: false,
      phoneVisible: false,
      phoneX: x - 34,
      phoneY: LAYOUT.GROUND_Y_B - 120,
      phoneRotDeg: 14,
    };
  }

  // Smooth One-Focus-At-A-Time Panel Dimming
  let panelDim = 1.0;
  if (frame >= 90 && frame < 106) {
    panelDim = clampInterp(frame, [90, 106], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 106 && frame < 254) {
    panelDim = 0.4; // Act 1b: Panel A focus
  } else if (frame >= 254 && frame < 270) {
    panelDim = clampInterp(frame, [254, 270], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 524 && frame < 540) {
    panelDim = clampInterp(frame, [524, 540], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 540 && frame < 1004) {
    panelDim = 0.4; // Act 3: Panel A focus
  } else if (frame >= 1004 && frame < 1020) {
    panelDim = clampInterp(frame, [1004, 1020], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1274 && frame < 1290) {
    panelDim = clampInterp(frame, [1274, 1290], [1, 0.4], easing.easeInOutCubic);
  } else if (frame >= 1290 && frame < 1514) {
    panelDim = 0.4; // Act 5: Panel A focus
  } else if (frame >= 1514 && frame < 1530) {
    panelDim = clampInterp(frame, [1514, 1530], [0.4, 1], easing.easeInOutCubic);
  } else if (frame >= 1788 && frame < 1802) {
    panelDim = clampInterp(frame, [1788, 1802], [1, 0.35], easing.easeOutCubic);
  } else if (frame >= 1802) {
    panelDim = 0.35;
  }

  const opacity = panelDim * env.endStateExitOpacity;

  // Honest Real-World Savings Balance ($600 -> $594 -> $540 -> $480 SAVED)
  let balanceAmount = 600;
  let popCanonicalFrame: number | undefined;
  let deductPopup: { text: string; triggerCanonical: number; accent: "amber" } | null = null;
  if (frame >= 1140) {
    balanceAmount = 480;
    popCanonicalFrame = TIMELINE.B_SAVINGS_CHIME;
  } else if (frame >= 1020) {
    balanceAmount = Math.round(clampInterp(frame, [1020, 1140], [540, 480]));
  } else if (frame >= 740) {
    balanceAmount = 540;
  } else if (frame >= TIMELINE.B_DEDUCT_1) {
    balanceAmount = 594;
    popCanonicalFrame = TIMELINE.B_DEDUCT_1;
    deductPopup = { text: "-$6", triggerCanonical: TIMELINE.B_DEDUCT_1, accent: "amber" };
  }

  const savedBadge = frame >= TIMELINE.B_SAVINGS_CHIME;
  const warmAmberAtmo =
    frame < TIMELINE.ACT4_START
      ? 0
      : clampInterp(frame, [TIMELINE.ACT4_START, TIMELINE.ACT6_START], [0.15, 0.9], easing.easeInOutCubic);

  let x = 510;
  let facing: "left" | "right" = "left";
  let pose: StickmanPoseName | StickmanPose = "idle";
  let blendToPose: StickmanPoseName | StickmanPose | undefined;
  let blendFactor: number | undefined;
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "tired";
  let headIcon: StickmanHeadIcon = "none";
  let actionPulse = 0;
  let headLookTarget = 0;
  let glowOpacity = 0.08 * opacity;

  let skilletVisible = true;
  let skilletMode: "cooking" | "resting" | "platedCarry" = "resting";
  let skilletX: number = LAYOUT.SKILLET_B_X;
  let skilletY: number = LAYOUT.SKILLET_B_Y;
  let skilletFlipDeg = 0;
  let skilletFoodToss = 0;
  let showSkilletPrice = false;
  let phoneVisible = false;
  let phoneX = 472;
  let phoneY = LAYOUT.GROUND_Y_B - 122;
  let phoneRotDeg = 14;

  // ACT 1 (f0-f270): Zero-slip tired walk-in mirroring Panel A -> glances at phone deciding
  if (frame < TIMELINE.ACT2_START) {
    if (frame < TIMELINE.WALK_IN_END) {
      x = clampInterp(frame, [0, TIMELINE.WALK_IN_END], [685, 510], easing.easeOutCubic);
      facing = "left";
      const stopB = clampInterp(frame, [62, TIMELINE.WALK_IN_END], [0, 1], easing.easeOutCubic);
      pose = computeWalkCyclePose(distPhase(x, 685, 74, 0.3), {
        style: "tired",
        amp: 1 - stopB * 0.4,
      });
      blendToPose = "idle";
      blendFactor = stopB;
      expression = "tired";
    } else {
      x = 510;
      facing = "left";
      pose = "idle";
      expression = "focused";
      phoneVisible = frame >= 130;
      phoneX = x - 34;
      phoneY = LAYOUT.GROUND_Y_B - 118;
    }
  }
  // ACT 2 (f270-f540): Decisively pockets phone -> BreathRing -> zero-slip walk to stove -> interactive skillet flips!
  else if (frame < TIMELINE.ACT3_START) {
    if (frame < TIMELINE.B_POCKET_PHONE) {
      x = 510;
      facing = "left";
      const pocketP = clampInterp(frame, [282, TIMELINE.B_POCKET_PHONE], [0, 1], easing.easeInCubic);
      pose = "tiredPhoneTap";
      blendToPose = "idle";
      blendFactor = pocketP;
      poseOffset = { headTilt: Math.sin(pocketP * Math.PI * 2) * 5 }; // subtle "nope" head shake
      expression = "focused";
      phoneVisible = pocketP < 0.85;
      phoneX = lerp(x - 36, x - 8, pocketP);
      phoneY = lerp(LAYOUT.GROUND_Y_B - 120, LAYOUT.GROUND_Y_B - 92, pocketP);
      phoneRotDeg = lerp(14, 48, pocketP);
    } else if (frame < 356) {
      x = 510;
      facing = "left";
      pose = "breathReset";
      const br = Math.sin(
        clampInterp(frame, [TIMELINE.B_BREATH_START, TIMELINE.B_BREATH_END], [0, 1]) * Math.PI
      );
      poseOffset = { torsoLean: -4.5 * br, headTilt: -6 * br, hipOffsetY: -2 * br };
      expression = "calm";
      glowOpacity = 0.12;
    } else if (frame < TIMELINE.B_COOK_START) {
      x = clampInterp(frame, [356, TIMELINE.B_COOK_START], [510, 375], easing.easeInOutCubic);
      facing = "left";
      const startRamp = clampInterp(frame, [356, 364], [0, 1]);
      const stopRamp = clampInterp(frame, [TIMELINE.B_COOK_START - 8, TIMELINE.B_COOK_START], [0, 1]);
      pose = computeWalkCyclePose(distPhase(x, 510, 74, 0.2), {
        style: "normal",
        amp: startRamp * (1 - stopRamp * 0.4),
      });
      blendToPose = "skilletCookFlip";
      blendFactor = stopRamp;
      expression = "focused";
    } else {
      x = 375;
      facing = "left";
      pose = "skilletCookFlip";
      const toss = evalSkilletToss(frame, TIMELINE.B_COOK_START, 46, true);
      poseOffset = {
        frontUpperArm: toss.armLiftDeg * 0.45,
        frontForearm: toss.armLiftDeg,
        torsoLean: toss.armLiftDeg * 0.15,
        headTilt: toss.headTrack * 0.5,
      };
      headLookTarget = toss.headTrack;
      actionPulse = toss.foodToss > 0 && toss.foodToss < 0.2 ? 0.45 : 0;
      expression = "calm";
      glowOpacity = 0.14;
      skilletMode = "cooking";
      skilletFlipDeg = toss.panAngleDeg;
      skilletFoodToss = toss.foodToss;
      showSkilletPrice = true;
    }
  }
  // ACT 3 (f540-f1020): Calm ambient stirring beside steaming skillet while dimmed
  else if (frame < TIMELINE.ACT4_START) {
    x = 375;
    facing = "left";
    pose = "skilletCookFlip";
    const gentle = evalSkilletToss(frame, 540, 46, false);
    poseOffset = { frontForearm: gentle.armLiftDeg };
    expression = "calm";
    skilletMode = "cooking";
    skilletFlipDeg = gentle.panAngleDeg;
    skilletFoodToss = 0;
    showSkilletPrice = true;
  }
  // ACT 4 (f1020-f1290): Month End — Interactive final skillet toss -> plates hot meal -> steps proudly into $480 SAVED!
  else if (frame < TIMELINE.ACT5_START) {
    if (frame < 1172) {
      x = 375;
      facing = "left";
      pose = "skilletCookFlip";
      const toss = evalSkilletToss(frame, 1020, 46, true);
      poseOffset = {
        frontUpperArm: toss.armLiftDeg * 0.45,
        frontForearm: toss.armLiftDeg,
        headTilt: toss.headTrack * 0.5,
      };
      headLookTarget = toss.headTrack;
      expression = "calm";
      glowOpacity = 0.14;
      skilletMode = "cooking";
      skilletFlipDeg = toss.panAngleDeg;
      skilletFoodToss = toss.foodToss;
      showSkilletPrice = true;
    } else {
      // Smooth turn & 1 buoyant zero-slip carry step into proud celebration stance
      const stepP = clampInterp(frame, [1172, 1212], [0, 1], easing.easeInOutCubic);
      x = lerp(375, 425, stepP);
      facing = "right";
      const settleB = clampInterp(frame, [1200, 1214], [0, 1], easing.easeOutCubic);
      if (frame < 1214) {
        pose = computeWalkCyclePose(distPhase(x, 375, 74, 0.3), {
          style: "carry",
          amp: 0.85 * (1 - settleB * 0.5),
        });
        blendToPose = "confidentMoneyWalk";
        blendFactor = settleB;
      } else {
        pose = "confidentMoneyWalk";
        poseOffset = { torsoLean: Math.sin((frame - 1214) * 0.08) * 1.5 };
      }
      actionPulse =
        frame >= TIMELINE.B_SAVINGS_CHIME && frame <= TIMELINE.B_SAVINGS_CHIME + 14
          ? clampInterp(frame, [TIMELINE.B_SAVINGS_CHIME, TIMELINE.B_SAVINGS_CHIME + 14], [0.7, 0])
          : 0;
      expression = "calm";
      headIcon = frame >= TIMELINE.B_SAVINGS_CHIME ? "spark" : "none";
      glowOpacity = 0.14;
      skilletMode = "platedCarry";
      skilletX = x + 46;
      skilletY = LAYOUT.GROUND_Y_B - 134;
      showSkilletPrice = false;
    }
  }
  // ACT 5 (f1290-f1530): Calm upright posture holding warm meal while Panel A crashes
  else if (frame < TIMELINE.ACT6_START) {
    x = 425;
    facing = "right";
    pose = "confidentMoneyWalk";
    poseOffset = { torsoLean: Math.sin((frame - 1290) * 0.08) * 1.5 };
    expression = "calm";
    glowOpacity = 0.07;
    skilletMode = "platedCarry";
    skilletX = x + 46;
    skilletY = LAYOUT.GROUND_Y_B - 134;
  }
  // ACT 6 & ACT 7 (f1530-f1956): Crisp ZERO-SLIP biomechanical carry stride across clean warm floor!
  else {
    const startRamp = clampInterp(frame, [TIMELINE.ACT6_START, TIMELINE.ACT6_START + 18], [0, 1], easing.easeOutCubic);
    x =
      frame < TIMELINE.ACT7_START
        ? clampInterp(frame, [TIMELINE.ACT6_START, TIMELINE.ACT7_START], [425, 760], easing.easeInOutCubic)
        : clampInterp(frame, [TIMELINE.ACT7_START, TIMELINE.LOOP_FADEOUT_START], [760, 825], easing.linear);
    facing = "right";
    const ph = distPhase(x, 425, 80, 0.2);
    pose = computeWalkCyclePose(ph, {
      style: "carry",
      amp: 0.4 + 0.6 * startRamp,
    });
    expression = "calm";
    glowOpacity = frame < TIMELINE.ACT7_START ? 0.14 : 0.08;
    skilletMode = "platedCarry";
    skilletX = x + 46;
    // Subtle natural plate ride synced to double-frequency walk bob
    skilletY = LAYOUT.GROUND_Y_B - 134 + Math.sin(2 * ph) * 2.8;
  }

  return {
    char: {
      x,
      y: LAYOUT.GROUND_Y_B,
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
    warmAmberAtmo,
    balanceAmount,
    savedBadge,
    popCanonicalFrame,
    deductPopup,
    skilletVisible,
    skilletMode,
    skilletX,
    skilletY,
    skilletFlipDeg,
    skilletFoodToss,
    showSkilletPrice,
    phoneVisible,
    phoneX,
    phoneY,
    phoneRotDeg,
  };
}

function evaluateCamera(frame: number): CameraFrameState {
  const env = evaluateLoopEnvelope(frame);
  if (env.isBlackout || env.isLoopReset) {
    return {
      scale: 1,
      translateY: 0,
      shakeX: 0,
      shakeY: 0,
      shakeRotDeg: 0,
      punchlineDim: 0,
    };
  }

  let scale = 1.0;
  let translateY = 0;

  if (frame >= 90 && frame < 270) {
    const p = Math.sin(clampInterp(frame, [90, 270], [0, 1]) * Math.PI);
    scale = 1 + p * 0.024;
    translateY = p * 22;
  } else if (frame >= 270 && frame < 540) {
    const p = Math.sin(clampInterp(frame, [270, 540], [0, 1]) * Math.PI);
    scale = 1 + p * 0.024;
    translateY = -p * 24;
  } else if (frame >= 540 && frame < 1020) {
    const p = Math.sin(clampInterp(frame, [540, 1020], [0, 1]) * Math.PI);
    scale = 1 + p * 0.022;
    translateY = p * 18;
  } else if (frame >= 1020 && frame < 1290) {
    const p = Math.sin(clampInterp(frame, [1020, 1290], [0, 1]) * Math.PI);
    scale = 1 + p * 0.026;
    translateY = -p * 26;
  } else if (frame >= 1290 && frame < 1530) {
    const p = Math.sin(clampInterp(frame, [1290, 1530], [0, 1]) * Math.PI);
    scale = 1 + p * 0.028;
    translateY = p * 24;
  }

  const s1 = computeCameraShake(frame, TIMELINE.A_FINAL_SLAM, { intensity: 7, durationFrames: 14, seed: 31 });
  const s2 = computeCameraShake(frame, TIMELINE.STAMP_BROKE, { intensity: 10, durationFrames: 16, seed: 47 });
  const s3 = computeCameraShake(frame, TIMELINE.PUNCHLINE_TRIGGER, { intensity: 6, durationFrames: 12, seed: 61 });

  const punchlineDim =
    frame >= TIMELINE.PUNCHLINE_TRIGGER - 12
      ? clampInterp(frame, [TIMELINE.PUNCHLINE_TRIGGER - 12, TIMELINE.PUNCHLINE_TRIGGER + 8], [0, 1], easing.easeOutCubic)
      : 0;

  return {
    scale,
    translateY,
    shakeX: s1.x + s2.x + s3.x,
    shakeY: s1.y + s2.y + s3.y,
    shakeRotDeg: s1.rotateDeg + s2.rotateDeg + s3.rotateDeg,
    punchlineDim,
  };
}

export function evaluateDoorDashHabitFrame(frame: number): DoorDashHabitFrameState {
  return {
    panelA: evaluatePanelA(frame),
    panelB: evaluatePanelB(frame),
    camera: evaluateCamera(frame),
  };
}
