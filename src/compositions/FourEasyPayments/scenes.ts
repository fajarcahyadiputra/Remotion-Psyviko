import { interpolate } from "remotion";
import type {
  StickmanExpression,
  StickmanHeadIcon,
  StickmanPose,
  StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { computeCameraShake, easing, lerp } from "../../lib/timing";
import { evaluateLoopEnvelope } from "./cues";
import type { StoreItemKind } from "./PropsRegistry";
import { LAYOUT, TIMELINE } from "./timeline";

export interface CharacterFrameState {
  x: number;
  y: number;
  facing: "left" | "right";
  pose: StickmanPoseName;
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
  glowOpacity: number;
  debtAmount: number; // 0, 400, 800, 1200, 1600
  isDueNow: boolean;
  storeItem: StoreItemKind | null;
  kioskOpacity: number;
  kioskPressed: boolean;
  carriedItems: StoreItemKind[];
  itemsDropped: boolean;
  itemsDropProgress: number;
  ballCount: number; // 0..4
  fuseProgress: number; // 0..1
  tugPullPx: number;
}

export interface PanelBFrameState {
  char: CharacterFrameState;
  opacity: number;
  glowOpacity: number;
  savedAmount: number; // 0, 100, 200, 300, 400
  paidInFull: boolean;
  storeItem: StoreItemKind | null;
  paidCashOnCounter: boolean;
  jarVisible: boolean;
  carriedCashVisible: boolean;
  coinVisible: boolean;
  coinX: number;
  coinY: number;
  paidBoxCarried: boolean;
}

export interface CameraFrameState {
  scale: number;
  translateY: number;
  shakeX: number;
  shakeY: number;
  shakeRotDeg: number;
  punchlineDim: number;
}

export interface FourEasyPaymentsFrameState {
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
    frontThigh: s * 16 * amp,
    backThigh: -s * 16 * amp,
    frontShin: -Math.max(0, -s) * 12 * amp,
    backShin: -Math.max(0, s) * 12 * amp,
    frontUpperArm: -s * 10 * amp,
    backUpperArm: s * 10 * amp,
  };
};

const carryWalkOffset = (phase: number, heavyLean = 0): Partial<StickmanPose> => {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  return {
    hipOffsetY: Math.abs(c) * 4 + heavyLean * 0.4,
    torsoLean: heavyLean,
    frontThigh: s * 15,
    backThigh: -s * 15,
    frontShin: -Math.max(0, -s) * 10,
    backShin: -Math.max(0, s) * 10,
  };
};

function evaluatePanelA(frame: number): PanelAFrameState {
  const env = evaluateLoopEnvelope(frame);

  // Seamless loop reset preview (matches Act 1 opening frame)
  if (env.isLoopReset) {
    return {
      char: {
        x: 470,
        y: LAYOUT.GROUND_Y_A,
        facing: "right",
        pose: "idle",
        expression: "neutral",
        headIcon: "none",
        strainLevel: 0,
        actionPulse: 0,
        headLookTarget: 8,
      },
      opacity: env.loopResetOpacity,
      glowOpacity: 0.1 * env.loopResetOpacity,
      debtAmount: 0,
      isDueNow: false,
      storeItem: "sneakers",
      kioskOpacity: 1,
      kioskPressed: false,
      carriedItems: [],
      itemsDropped: false,
      itemsDropProgress: 0,
      ballCount: 0,
      fuseProgress: 0,
      tugPullPx: 0,
    };
  }

  // Clear one-at-a-time focus dimming (eliminates split-attention visual overload!)
  let panelDim = 1.0;
  if (frame >= 290 && frame < 305) {
    panelDim = clampInterp(frame, [290, 305], [1, 0.42]);
  } else if (frame >= 305 && frame < 555) {
    panelDim = 0.42; // Act 2: Panel B spotlight
  } else if (frame >= 555 && frame < 570) {
    panelDim = clampInterp(frame, [555, 570], [0.42, 1]);
  } else if (frame >= 1095 && frame < 1110) {
    panelDim = clampInterp(frame, [1095, 1110], [1, 0.42]);
  } else if (frame >= 1110 && frame < 1365) {
    panelDim = 0.42; // Act 4: Panel B spotlight
  } else if (frame >= 1365 && frame < 1380) {
    panelDim = clampInterp(frame, [1365, 1380], [0.42, 1]);
  } else if (frame >= 1910 && frame < 1922) {
    panelDim = clampInterp(frame, [1910, 1922], [1, 0.35]);
  } else if (frame >= 1922) {
    panelDim = 0.35;
  }

  const opacity = panelDim * env.endStateExitOpacity;
  const glowOpacity =
    (frame >= 570 && frame < 1110) || (frame >= 1380 && frame < 1650)
      ? 0.14 * env.endStateExitOpacity
      : 0.08 * opacity;

  // Concrete Debt Counter & Chain Balls
  const ballCount =
    frame < TIMELINE.A_CHAIN_1
      ? 0
      : frame < TIMELINE.A_CHAIN_2
        ? 1
        : frame < TIMELINE.A_CHAIN_3
          ? 2
          : frame < TIMELINE.A_CHAIN_4
            ? 3
            : 4;
  const debtAmount = ballCount * 400;
  const isDueNow = frame >= TIMELINE.DUE_SLAM;

  // Storefront current item (changes cleanly after each purchase)
  let storeItem: StoreItemKind | null = "sneakers";
  if (frame < TIMELINE.A_TAP_1 + 12) {
    storeItem = "sneakers";
  } else if (frame < TIMELINE.ACT3_START) {
    storeItem = null; // empty shelf briefly after grabbing sneakers
  } else if (frame < TIMELINE.A_TAP_2 + 12) {
    storeItem = "jacket";
  } else if (frame < TIMELINE.A_TAP_3 + 12) {
    storeItem = "watch";
  } else if (frame < TIMELINE.A_TAP_4 + 12) {
    storeItem = "phone";
  } else {
    storeItem = null;
  }

  // Carried items stack
  const carriedItems: StoreItemKind[] = [];
  if (frame >= TIMELINE.A_TAP_1 + 12) carriedItems.push("sneakers");
  if (frame >= TIMELINE.A_TAP_2 + 12) carriedItems.push("jacket");
  if (frame >= TIMELINE.A_TAP_3 + 12) carriedItems.push("watch");
  if (frame >= TIMELINE.A_TAP_4 + 12) carriedItems.push("phone");

  const itemsDropped = frame >= TIMELINE.DUE_SLAM;
  const itemsDropProgress = itemsDropped
    ? clampInterp(frame, [TIMELINE.DUE_SLAM, TIMELINE.DUE_SLAM + 22], [0, 1], easing.easeOutCubic)
    : 0;

  // Kiosk fades out cleanly at start of Act 5 so Due Date climax has full stage space
  const kioskOpacity =
    frame < TIMELINE.ACT5_START
      ? 1
      : clampInterp(frame, [TIMELINE.ACT5_START, TIMELINE.ACT5_START + 20], [1, 0]);

  const tapFrames = [
    TIMELINE.A_TAP_1,
    TIMELINE.A_TAP_2,
    TIMELINE.A_TAP_3,
    TIMELINE.A_TAP_4,
  ];
  const kioskPressed = tapFrames.some((tf) => frame >= tf - 2 && frame <= tf + 12);

  // Chain fusion progress in Act 5
  const fuseProgress =
    frame < TIMELINE.FUSE_START
      ? 0
      : clampInterp(frame, [TIMELINE.FUSE_START, TIMELINE.DUE_SLAM], [0, 1], easing.easeInCubic);

  // Character A choreography
  let x = 470;
  let facing: "left" | "right" = "right";
  let pose: StickmanPoseName = "idle";
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "neutral";
  let headIcon: StickmanHeadIcon = "none";
  let strainLevel = 0;
  let actionPulse = 0;
  let headLookTarget = 0;
  let tugPullPx = 0;

  // ACT 1 (f0-f300): Sees $400 Sneakers -> taps 4x -> gets box + 1st chain ball
  if (frame < TIMELINE.ACT2_START) {
    if (frame < 55) {
      x = 470;
      pose = "idle";
      expression = "neutral";
      headLookTarget = 10;
    } else if (frame < 108) {
      x = clampInterp(frame, [55, 108], [470, 534], easing.easeInOutCubic);
      pose = "walkStride";
      poseOffset = walkOffset((frame - 55) * 0.22);
      expression = "smug";
    } else if (frame < 145) {
      x = 534;
      pose = "buttonPress";
      const press =
        frame >= TIMELINE.A_TAP_1 - 4 && frame <= TIMELINE.A_TAP_1 + 12
          ? Math.sin(((frame - (TIMELINE.A_TAP_1 - 4)) / 16) * Math.PI)
          : 0;
      poseOffset = { frontUpperArm: press * 10, torsoLean: press * 4 };
      actionPulse = press * 0.7;
      expression = "smug";
      headIcon = frame < 135 ? "spark" : "none";
    } else {
      x = clampInterp(frame, [145, 240], [534, 465], easing.easeInOutCubic);
      facing = "right";
      pose = "proudCarryWalk";
      poseOffset =
        frame < 240
          ? carryWalkOffset((frame - 145) * 0.2, 0)
          : { torsoLean: Math.sin(frame * 0.1) * 2 };
      expression = "smug";
    }
  }
  // ACT 2 (f300-f570): Dimmed softly while Panel B has focus — calm smug idle sway
  else if (frame < TIMELINE.ACT3_START) {
    const local = frame - TIMELINE.ACT2_START;
    x = 465 + Math.sin(local * 0.05) * 16;
    facing = "right";
    pose = "proudCarryWalk";
    poseOffset = { torsoLean: -2 + Math.sin(local * 0.08) * 2 };
    expression = "smug";
  }
  // ACT 3 (f570-f1110): Clear 1-by-1 4x Spree (Jacket -> Watch -> Phone -> 4 balls)
  else if (frame < TIMELINE.ACT4_START) {
    if (frame < 625) {
      x = clampInterp(frame, [570, 625], [470, 534], easing.easeInOutCubic);
      pose = "proudCarryWalk";
      poseOffset = carryWalkOffset((frame - 570) * 0.22, 4);
      expression = "smug";
    } else if (frame < 670) {
      x = 534;
      pose = "buttonPress";
      const p =
        frame >= TIMELINE.A_TAP_2 - 4 && frame <= TIMELINE.A_TAP_2 + 12
          ? Math.sin(((frame - (TIMELINE.A_TAP_2 - 4)) / 16) * Math.PI)
          : 0;
      poseOffset = { frontUpperArm: p * 10, torsoLean: 4 + p * 4 };
      actionPulse = p * 0.7;
      expression = "smug";
      headIcon = "spark";
    } else if (frame < 785) {
      x = clampInterp(frame, [670, 740, 785], [534, 478, 534], easing.easeInOutCubic);
      pose = "proudCarryWalk";
      poseOffset = carryWalkOffset((frame - 670) * 0.2, 8);
      expression = "smug";
    } else if (frame < 850) {
      x = 534;
      pose = "buttonPress";
      const p =
        frame >= TIMELINE.A_TAP_3 - 4 && frame <= TIMELINE.A_TAP_3 + 12
          ? Math.sin(((frame - (TIMELINE.A_TAP_3 - 4)) / 16) * Math.PI)
          : 0;
      poseOffset = { frontUpperArm: p * 10, torsoLean: 8 + p * 4 };
      actionPulse = p * 0.7;
      expression = "smug";
    } else if (frame < 970) {
      x = clampInterp(frame, [850, 920, 970], [534, 488, 534], easing.easeInOutCubic);
      pose = "proudCarryWalk";
      poseOffset = carryWalkOffset((frame - 850) * 0.18, 12);
      expression = "smug";
    } else if (frame < 1030) {
      x = 534;
      pose = "buttonPress";
      const p =
        frame >= TIMELINE.A_TAP_4 - 4 && frame <= TIMELINE.A_TAP_4 + 12
          ? Math.sin(((frame - (TIMELINE.A_TAP_4 - 4)) / 16) * Math.PI)
          : 0;
      poseOffset = { frontUpperArm: p * 10, torsoLean: 12 + p * 4 };
      actionPulse = p * 0.7;
      expression = "neutral";
    } else {
      x = clampInterp(frame, [1030, 1110], [534, 495], easing.easeInOutCubic);
      pose = "proudCarryWalk";
      poseOffset = carryWalkOffset((frame - 1030) * 0.16, 16);
      expression = "tired";
      strainLevel = 0.35;
    }
  }
  // ACT 4 (f1110-f1380): Dimmed softly dragging 4 heavy balls while Panel B finishes saving
  else if (frame < TIMELINE.ACT5_START) {
    const local = frame - TIMELINE.ACT4_START;
    x = 495 + Math.sin(local * 0.06) * 14;
    facing = "right";
    pose = "proudCarryWalk";
    poseOffset = { torsoLean: 18 + Math.sin(local * 0.12) * 3, hipOffsetY: 6 };
    expression = "tired";
    headIcon = "sweat";
    strainLevel = 0.45;
  }
  // ACT 5-7 (f1380-f2076): Month 2 Due Date — Chains fuse into -$1,600 DUE anchor, yanking A down!
  else {
    if (frame < TIMELINE.DUE_SLAM) {
      // Feeling the chains rattle & fuse behind him
      x = clampInterp(frame, [TIMELINE.ACT5_START, TIMELINE.DUE_SLAM], [500, 520]);
      facing = frame >= 1425 ? "left" : "right";
      pose = frame >= 1425 ? "slipStumble" : "proudCarryWalk";
      expression = frame >= 1425 ? "panicked" : "tired";
      headIcon = "sweat";
      strainLevel = 0.65;
    } else {
      // Yanked & trapped by the giant -$1,600 DUE anchor! Continuous 60f live pulling loop!
      const local = frame - TIMELINE.DUE_SLAM;
      const cycleF = local % 60;
      const pullWave =
        cycleF < 26
          ? Math.sin((cycleF / 26) * (Math.PI / 2))
          : cycleF < 38
            ? 1 - ((cycleF - 26) / 12) ** 2
            : 0;
      tugPullPx = pullWave * 10;
      x = 472 + tugPullPx * 1.4;
      facing = "right";
      pose = "chainHunch";
      poseOffset = {
        hipOffsetY: 4 - pullWave * 6,
        torsoLean: 4 + pullWave * 8,
        frontUpperArm: 22 + pullWave * 16,
        backUpperArm: 14 + pullWave * 12,
      };
      expression = cycleF < 28 ? "strained" : "pain";
      headIcon = "sweat";
      strainLevel = 0.92;
      actionPulse = local < 14 ? clampInterp(local, [0, 14], [0.95, 0]) : 0;
    }
  }

  return {
    char: {
      x,
      y: LAYOUT.GROUND_Y_A,
      facing,
      pose,
      poseOffset,
      expression,
      headIcon,
      strainLevel,
      actionPulse,
      headLookTarget,
    },
    opacity,
    glowOpacity,
    debtAmount,
    isDueNow,
    storeItem,
    kioskOpacity,
    kioskPressed,
    carriedItems,
    itemsDropped,
    itemsDropProgress,
    ballCount,
    fuseProgress,
    tugPullPx,
  };
}

function evaluatePanelB(frame: number): PanelBFrameState {
  const env = evaluateLoopEnvelope(frame);

  if (env.isLoopReset) {
    return {
      char: {
        x: 470,
        y: LAYOUT.GROUND_Y_B,
        facing: "right",
        pose: "idle",
        expression: "focused",
        headIcon: "none",
        strainLevel: 0,
        actionPulse: 0,
        headLookTarget: 8,
      },
      opacity: env.loopResetOpacity,
      glowOpacity: 0.1 * env.loopResetOpacity,
      savedAmount: 0,
      paidInFull: false,
      storeItem: "sneakers",
      paidCashOnCounter: false,
      jarVisible: true,
      carriedCashVisible: false,
      coinVisible: false,
      coinX: LAYOUT.JAR_B_X,
      coinY: 1380,
      paidBoxCarried: false,
    };
  }

  // Clear one-at-a-time focus dimming
  let panelDim = 1.0;
  if (frame >= 555 && frame < 570) {
    panelDim = clampInterp(frame, [555, 570], [1, 0.42]);
  } else if (frame >= 570 && frame < 1095) {
    panelDim = 0.42; // Act 3: Panel A spotlight
  } else if (frame >= 1095 && frame < 1110) {
    panelDim = clampInterp(frame, [1095, 1110], [0.42, 1]);
  } else if (frame >= 1365 && frame < 1380) {
    panelDim = clampInterp(frame, [1365, 1380], [1, 0.42]);
  } else if (frame >= 1380 && frame < 1635) {
    panelDim = 0.42; // Act 5: Panel A Due Date spotlight
  } else if (frame >= 1635 && frame < 1650) {
    panelDim = clampInterp(frame, [1635, 1650], [0.42, 1]);
  } else if (frame >= 1910 && frame < 1922) {
    panelDim = clampInterp(frame, [1910, 1922], [1, 0.35]);
  } else if (frame >= 1922) {
    panelDim = 0.35;
  }

  const opacity = panelDim * env.endStateExitOpacity;
  const glowOpacity =
    (frame >= 300 && frame < 570) ||
    (frame >= 1110 && frame < 1380) ||
    (frame >= 1650 && frame < 1920)
      ? 0.15 * env.endStateExitOpacity
      : 0.08 * opacity;

  // Honest Savings Counter ($0 -> $100 -> $200 -> $300 -> $400)
  const savedAmount =
    frame < TIMELINE.B_DROP_1
      ? 0
      : frame < TIMELINE.B_DROP_2
        ? 100
        : frame < TIMELINE.B_DROP_3
          ? 200
          : frame < TIMELINE.B_DROP_4
            ? 300
            : 400;

  const paidInFull = frame >= TIMELINE.B_PAY_HANDOFF;
  const storeItem: StoreItemKind | null =
    frame < TIMELINE.B_PAY_HANDOFF ? "sneakers" : null;
  const paidCashOnCounter = frame >= TIMELINE.B_PAY_HANDOFF;
  const jarVisible = frame < TIMELINE.B_PAY_START;
  const carriedCashVisible =
    frame >= TIMELINE.B_PAY_START && frame < TIMELINE.B_PAY_HANDOFF;
  const paidBoxCarried = frame >= TIMELINE.B_PAY_HANDOFF + 10;

  // Dropping $100 bill into CashBankJar (4 crisp clear drops)
  const dropFrames = [
    TIMELINE.B_DROP_1,
    TIMELINE.B_DROP_2,
    TIMELINE.B_DROP_3,
    TIMELINE.B_DROP_4,
  ];
  let coinVisible = false;
  let coinX: number = LAYOUT.JAR_B_X;
  let coinY = 1380;
  for (const df of dropFrames) {
    if (frame >= df - 22 && frame <= df + 8) {
      coinVisible = true;
      if (frame < df) {
        const p = (frame - (df - 22)) / 22;
        coinX = lerp(LAYOUT.JAR_B_X + 42, LAYOUT.JAR_B_X, p);
        coinY = lerp(1360, 1386, p) - Math.sin(p * Math.PI) * 16;
      } else {
        const p = (frame - df) / 8;
        coinX = LAYOUT.JAR_B_X;
        coinY = lerp(1386, 1445, p);
      }
      break;
    }
  }

  // Character B choreography (calm, literal, zero clutter)
  let x = 470;
  let facing: "left" | "right" = "right";
  let pose: StickmanPoseName = "idle";
  let poseOffset: Partial<StickmanPose> | undefined;
  let expression: StickmanExpression = "focused";
  let headIcon: StickmanHeadIcon = "none";
  let actionPulse = 0;
  let headLookTarget = 0;

  // ACT 1 (f0-f300): Looks at $400 Sneakers, decides calmly to walk to Cash Jar
  if (frame < TIMELINE.ACT2_START) {
    if (frame < 185) {
      x = 470;
      facing = "right";
      pose = "idle";
      expression = "focused";
      headLookTarget = 8;
    } else {
      x = clampInterp(frame, [185, 290], [470, 250], easing.easeInOutCubic);
      facing = "left";
      pose = frame < 290 ? "walkStride" : "idle";
      poseOffset = frame < 290 ? walkOffset((frame - 185) * 0.2) : undefined;
      expression = "focused";
    }
  }
  // ACT 2 (f300-f570): Drops 1st $100 bill into Jar ($100 / $400)
  else if (frame < TIMELINE.ACT3_START) {
    x = 250;
    if (frame < 448) {
      facing = "left";
      pose = "coinDrop";
      const p =
        frame >= TIMELINE.B_DROP_1 - 18 && frame <= TIMELINE.B_DROP_1 + 12
          ? Math.sin(((frame - (TIMELINE.B_DROP_1 - 18)) / 30) * Math.PI)
          : 0;
      poseOffset = { frontUpperArm: p * 16, torsoLean: p * 4 };
      expression = "calm";
    } else {
      facing = "right";
      pose = "idle";
      expression = "focused";
      headLookTarget = 8;
    }
  }
  // ACT 3 (f570-f1110): Calmly saves $200 (f740) and $300 (f960) while dimmed
  else if (frame < TIMELINE.ACT4_START) {
    x = 250;
    facing = "left";
    const nearDrop2 = Math.abs(frame - TIMELINE.B_DROP_2) < 24;
    const nearDrop3 = Math.abs(frame - TIMELINE.B_DROP_3) < 24;
    if (nearDrop2 || nearDrop3) {
      pose = "coinDrop";
      poseOffset = { frontUpperArm: Math.sin(frame * 0.25) * 12 };
    } else {
      pose = "idle";
      poseOffset = { torsoLean: Math.sin(frame * 0.08) * 2 };
    }
    expression = "focused";
  }
  // ACT 4 (f1110-f1380): Full focus — drops final $100 -> $400 CASH READY!
  else if (frame < TIMELINE.ACT5_START) {
    x = 250;
    facing = "left";
    if (frame < 1280) {
      pose = "coinDrop";
      const p =
        frame >= TIMELINE.B_DROP_4 - 18 && frame <= TIMELINE.B_DROP_4 + 12
          ? Math.sin(((frame - (TIMELINE.B_DROP_4 - 18)) / 30) * Math.PI)
          : 0;
      poseOffset = { frontUpperArm: p * 18, torsoLean: p * 4 };
      actionPulse =
        frame >= TIMELINE.B_DROP_4 && frame <= TIMELINE.B_DROP_4 + 12
          ? clampInterp(frame, [TIMELINE.B_DROP_4, TIMELINE.B_DROP_4 + 12], [0.7, 0])
          : 0;
      expression = "calm";
      headIcon = frame >= TIMELINE.B_DROP_4 ? "spark" : "none";
    } else {
      facing = "right";
      pose = "standTriumph";
      expression = "calm";
      headIcon = "spark";
    }
  }
  // ACT 5 (f1380-f1650): Dimmed calmly waiting next to full glowing $400 jar
  else if (frame < TIMELINE.ACT6_START) {
    x = 250;
    facing = "right";
    pose = "idle";
    poseOffset = { torsoLean: Math.sin(frame * 0.08) * 2 };
    expression = "calm";
  }
  // ACT 6 (f1650-f1920): Wide Payoff — Walks with $400 cash, pays counter cleanly, walks FREE!
  else if (frame < TIMELINE.ACT7_START) {
    if (frame < TIMELINE.B_PAY_HANDOFF) {
      x = clampInterp(
        frame,
        [TIMELINE.B_PAY_START, TIMELINE.B_PAY_HANDOFF],
        [250, 625],
        easing.easeInOutCubic
      );
      facing = "right";
      pose = "proudCarryWalk";
      poseOffset = carryWalkOffset((frame - TIMELINE.B_PAY_START) * 0.24, 0);
      expression = "calm";
    } else if (frame < TIMELINE.B_WALK_FREE) {
      // Unmistakable 35f (0.6s) payment handoff at Storefront counter!
      x = 625;
      facing = "right";
      pose = "holding";
      actionPulse =
        frame < TIMELINE.B_PAY_HANDOFF + 12
          ? clampInterp(frame, [TIMELINE.B_PAY_HANDOFF, TIMELINE.B_PAY_HANDOFF + 12], [0.6, 0])
          : 0;
      expression = "calm";
      headIcon = "spark";
    } else {
      // Walks freely leftward across clean open floor with ZERO ankle chain!
      x = clampInterp(
        frame,
        [TIMELINE.B_WALK_FREE, TIMELINE.ACT7_START],
        [625, 390],
        easing.easeInOutCubic
      );
      facing = "left";
      pose = "proudCarryWalk";
      poseOffset = carryWalkOffset((frame - TIMELINE.B_WALK_FREE) * 0.2, 0);
      expression = "calm";
    }
  }
  // ACT 7 (f1920-f2076): Live unburdened silhouette walk behind Late Punchline
  else {
    x = clampInterp(
      frame,
      [TIMELINE.ACT7_START, TIMELINE.LOOP_FADEOUT_START],
      [390, 315],
      easing.linear
    );
    facing = "left";
    pose = "proudCarryWalk";
    poseOffset = carryWalkOffset((frame - TIMELINE.ACT7_START) * 0.16, 0);
    expression = "calm";
  }

  return {
    char: {
      x,
      y: LAYOUT.GROUND_Y_B,
      facing,
      pose,
      poseOffset,
      expression,
      headIcon,
      strainLevel: 0,
      actionPulse,
      headLookTarget,
    },
    opacity,
    glowOpacity,
    savedAmount,
    paidInFull,
    storeItem,
    paidCashOnCounter,
    jarVisible,
    carriedCashVisible,
    coinVisible,
    coinX,
    coinY,
    paidBoxCarried,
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

  // Gentle, steady editorial focus framing (never jarring!)
  if (frame >= 300 && frame < 570) {
    scale = clampInterp(frame, [300, 320, 550, 570], [1, 1.03, 1.03, 1]);
    translateY = clampInterp(frame, [300, 320, 550, 570], [0, -10, -10, 0]);
  } else if (frame >= 570 && frame < 1110) {
    scale = clampInterp(frame, [570, 590, 1090, 1110], [1, 1.03, 1.03, 1]);
    translateY = clampInterp(frame, [570, 590, 1090, 1110], [0, 10, 10, 0]);
  } else if (frame >= 1110 && frame < 1380) {
    scale = clampInterp(frame, [1110, 1130, 1360, 1380], [1, 1.03, 1.03, 1]);
    translateY = clampInterp(frame, [1110, 1130, 1360, 1380], [0, -10, -10, 0]);
  } else if (frame >= 1380 && frame < 1650) {
    scale = clampInterp(frame, [1380, 1405, 1630, 1650], [1, 1.04, 1.04, 1]);
    translateY = clampInterp(frame, [1380, 1405, 1630, 1650], [0, 12, 12, 0]);
  }

  const shakeDue = computeCameraShake(frame, TIMELINE.DUE_SLAM, {
    intensity: 9,
    durationFrames: 14,
    seed: 148,
  });
  const shakeStamp = computeCameraShake(frame, TIMELINE.TRAPPED_STAMP, {
    intensity: 6,
    durationFrames: 10,
    seed: 156,
  });

  const punchlineDim =
    frame < TIMELINE.PUNCHLINE_TRIGGER - 12
      ? 0
      : clampInterp(
          frame,
          [TIMELINE.PUNCHLINE_TRIGGER - 12, TIMELINE.PUNCHLINE_TRIGGER],
          [0, 0.65],
          easing.easeOutCubic
        ) * env.endStateExitOpacity;

  return {
    scale,
    translateY,
    shakeX: shakeDue.x + shakeStamp.x,
    shakeY: shakeDue.y + shakeStamp.y,
    shakeRotDeg: shakeDue.rotateDeg + shakeStamp.rotateDeg,
    punchlineDim,
  };
}

export function evaluateFourEasyPaymentsFrame(
  frame: number
): FourEasyPaymentsFrameState {
  return {
    panelA: evaluatePanelA(frame),
    panelB: evaluatePanelB(frame),
    camera: evaluateCamera(frame),
  };
}
