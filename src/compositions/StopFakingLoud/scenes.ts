import { Easing, interpolate, spring } from "remotion";
import {
  computeWalkCyclePose,
  interpolatePose,
  STICKMAN_POSES,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
} from "../../components/stickman/StickmanRig";
import { easing, lerp } from "../../lib/timing";
import { getActiveSpeechBubble } from "./cues";
import { EPISODE_FPS, SPLIT_METRICS, TIMELINE } from "./timeline";

export interface RigFrameState {
  visible: boolean;
  opacity: number;
  x: number;
  /** Y offset relative to panel's groundY (0 = groundY, -seatHeight = seatY) */
  yOffsetFromGround: number;
  anchorMode: "ground" | "pelvis";
  facing: "left" | "right";
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  headLookTarget: number;
  strainLevel: number;
  actionPulse: number;
}

export interface StopFakingSceneState {
  storyFrame: number;
  /** Panel focus dimming (One-Focus-At-A-Time Law: 1.0 active vs 0.42 ambient dimmed) */
  topPanelOpacity: number;
  bottomPanelOpacity: number;
  /** HUD metrics (tabular-nums) */
  topEnergyPct: number;
  topMaskLbs: number;
  bottomEnergyPct: number;
  bottomRealBonds: number;
  timeLabel: string;
  /** Shared TimeOfDayWindow progress (0.12 bright afternoon 2 PM -> 0.55 dusk -> 1.0 night 10 PM) */
  windowProgress: number;
  /** Top panel props */
  topMaskMode: "table" | "wearing" | "dropped";
  topMaskStoneProgress: number; // 0 = bright warm grin, 1 = cracked heavy stone
  topMaskWeightLabel: string;
  topApplauseOpacity: number;
  topCrowdOpacity: number;
  topBedroomOpacity: number;
  topDoorLocked: boolean;
  topDoorLockProgress: number;
  /** Bottom panel props */
  bottomMaskMode: "table" | "lifted";
  bottomMaskLiftY: number;
  bottomCushionComp: number;
  bottomFriend2Opacity: number;
  bottomWarmGlowOpacity: number;
  bottomMugToastProgress: number;
  /** Characters */
  topHero: RigFrameState;
  bottomHero: RigFrameState;
  bottomFriend1: RigFrameState;
  bottomFriend2: RigFrameState;
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

export const computeStopFakingScene = (
  rawFrame: number
): StopFakingSceneState => {
  // Clean reset back to Act 1 initial state during loop fade-in (f2115..f2160)
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const seatOffset = -SPLIT_METRICS.seatHeightAboveGround;

  // =========================================================================
  // 1. ONE-FOCUS-AT-A-TIME PANEL DIMMING (1.0 active vs 0.42 dimmed)
  // =========================================================================
  let topPanelOpacity = 1;
  let bottomPanelOpacity = 1;
  if (f >= 90 && f < TIMELINE.act1End) {
    bottomPanelOpacity = interpolate(f, [90, 130], [1, 0.42], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= TIMELINE.act2Start && f < TIMELINE.act2End) {
    topPanelOpacity = interpolate(f, [300, 340], [1, 0.42], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [300, 340], [0.42, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= TIMELINE.act3Start && f < TIMELINE.act3End) {
    topPanelOpacity = interpolate(f, [600, 640], [0.42, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [600, 640], [1, 0.42], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= TIMELINE.act4Start && f < TIMELINE.act4End) {
    topPanelOpacity = interpolate(f, [1110, 1150], [1, 0.42], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [1110, 1150], [0.42, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= TIMELINE.act5Start && f < TIMELINE.act5End) {
    topPanelOpacity = interpolate(f, [1380, 1420], [0.42, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [1380, 1420], [1, 0.42], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= TIMELINE.act6Start) {
    // Act 6 & 7: BOTH panels full clarity 1.0 for wide side-by-side payoff!
    topPanelOpacity = 1;
    bottomPanelOpacity = interpolate(f, [1650, 1690], [0.42, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  // =========================================================================
  // 2. METRICS, TIME OF DAY & MASK WEIGHT PROGRESSION
  // =========================================================================
  let topEnergyPct = 90;
  if (f < 210) {
    topEnergyPct = 90;
  } else if (f < 660) {
    topEnergyPct = interpolate(f, [210, 320], [90, 75], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 1000) {
    topEnergyPct = interpolate(f, [660, 710], [75, 55], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  } else if (f < 1465) {
    topEnergyPct = interpolate(f, [1000, 1060], [55, 20], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  } else {
    topEnergyPct = interpolate(f, [1465, 1525], [20, 5], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  }

  let topMaskLbs = 0;
  if (f >= 120 && f < 660) {
    topMaskLbs = 10;
  } else if (f >= 660 && f < 820) {
    topMaskLbs = Math.round(
      interpolate(f, [660, 682], [10, 40], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f >= 820 && f < 1000) {
    topMaskLbs = Math.round(
      interpolate(f, [820, 845], [40, 80], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f >= 1000) {
    topMaskLbs = Math.round(
      interpolate(f, [1000, 1025], [80, 120], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  }

  let bottomEnergyPct = 90;
  if (f >= 1110 && f < 1650) {
    bottomEnergyPct = interpolate(f, [1110, 1280], [90, 85], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1650) {
    bottomEnergyPct = interpolate(f, [1650, 1710], [85, 82], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  const bottomRealBonds = f < 510 ? 0 : f < 1285 ? 1 : 2;

  const timeLabel =
    f < 600
      ? "2:00 PM"
      : f < 820
        ? "4:00 PM"
        : f < 1110
          ? "7:00 PM"
          : f < 1380
            ? "8:30 PM"
            : f < 1650
              ? "9:30 PM"
              : "10:00 PM";

  const windowProgress = interpolate(
    f,
    [0, 600, 820, 1060, 1400, 1680],
    [0.12, 0.25, 0.54, 0.85, 0.96, 1.0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // =========================================================================
  // 3. TOP PANEL PROPS & ROOM TRANSITION
  // =========================================================================
  const topMaskMode: "table" | "wearing" | "dropped" =
    f < TIMELINE.maskSnapFrame
      ? "table"
      : f < TIMELINE.stoneDropFrame
        ? "wearing"
        : "dropped";

  const topMaskStoneProgress = interpolate(f, [640, 675, 1015], [0, 0.55, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const topMaskWeightLabel =
    topMaskLbs >= 120
      ? "120 LB"
      : topMaskLbs >= 80
        ? "80 LB"
        : topMaskLbs >= 40
          ? "40 LB"
          : topMaskLbs >= 10
            ? "10 LB"
            : "";

  const topApplauseOpacity =
    f >= 210 && f <= 720
      ? interpolate(f, [210, 225, 670, 720], [0, 1, 0.9, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  // Crowd visible Acts 1-3, disperses cleanly as evening ends (f940..f1040)
  const topCrowdOpacity =
    f < 940
      ? 1
      : interpolate(f, [940, 1040], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  // Bedroom wall + deadbolt door + MinimalBedSet transition cleanly into right half in Act 5-6
  const topBedroomOpacity = interpolate(f, [1370, 1415], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  const topDoorLocked = f >= TIMELINE.doorLockFrame;
  const topDoorLockProgress = interpolate(
    f,
    [TIMELINE.doorLockFrame, TIMELINE.doorLockFrame + 14],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    }
  );

  // =========================================================================
  // 4. BOTTOM PANEL PROPS & CUSHION SPRING
  // =========================================================================
  const bottomMaskMode: "table" | "lifted" =
    f >= 315 && f < TIMELINE.woodSetDownFrame ? "lifted" : "table";
  const bottomMaskLiftY =
    bottomMaskMode === "lifted"
      ? interpolate(f, [315, 345, 370, TIMELINE.woodSetDownFrame], [0, -48, -42, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const bottomSitSpring =
    f >= TIMELINE.bottomSitFrame
      ? spring({
          frame: f - TIMELINE.bottomSitFrame,
          fps: EPISODE_FPS,
          config: { damping: 15, stiffness: 180, mass: 0.9 },
        })
      : 0;
  const bottomCushionComp = bottomSitSpring * 2.5;

  // Second attentive friend joins cleanly in Act 4 (f1110..f1145)
  const bottomFriend2Opacity = interpolate(f, [1110, 1145, 1520, 1580], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bottomWarmGlowOpacity = interpolate(f, [1150, 1300, 1650, 1710], [0, 0.1, 0.1, 0.14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bottomMugToastProgress =
    f >= 1150 && f <= 1220
      ? interpolate(f, [1150, 1165, 1190, 1220], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  // =========================================================================
  // 5. TOP HERO (THE MASK WEARER — accessory="none")
  // =========================================================================
  let topX = 270;
  let topYOff = 0;
  let topAnchor: "ground" | "pelvis" = "ground";
  let topFacing: "left" | "right" = "right";
  let topPose: StickmanPose = STICKMAN_POSES.enterRoom;
  let topExpr: StickmanExpression = "neutral";
  let topIcon: StickmanHeadIcon = "none";
  let topStrain = 0;
  let topPulse = 0;

  if (f < 88) {
    // Stepping in from left toward EntryTable
    const t = interpolate(f, [0, 88], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    topX = lerp(120, 268, t);
    topPose = computeWalkCyclePose((Math.abs(topX - 120) / 70) * Math.PI, {
      style: "normal",
      amp: interpolate(t, [0, 0.14, 0.84, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
  } else if (f < 135) {
    // Reaching & snapping GiantSmileMask onto face at f120
    topX = 268;
    const t = interpolate(f, [88, 120], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    topPose = interpolatePose(
      STICKMAN_POSES.enterRoom,
      STICKMAN_POSES.putOnMask,
      t
    );
    topExpr = f >= 120 ? "smug" : "neutral";
    topPulse = bouncePulse(f, TIMELINE.maskSnapFrame, 12);
  } else if (f < 600) {
    // Walks into crowd center & waves loudly!
    const t = interpolate(f, [135, 190], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    topX = lerp(268, 415, t);
    const waveOsc = Math.sin((f - 135) * 0.18);
    topPose = {
      ...STICKMAN_POSES.waveLoud,
      frontUpperArm: STICKMAN_POSES.waveLoud.frontUpperArm + waveOsc * 14,
      frontForearm: STICKMAN_POSES.waveLoud.frontForearm - waveOsc * 10,
    };
    topExpr = "smug";
  } else if (f < 1380) {
    // Act 3 -> Act 4: Gradually crushed under 40 LB -> 80 LB -> 120 LB stone mask!
    topX = interpolate(f, [600, 645], [415, 376], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    const crushT = interpolate(f, [650, 820, 1020], [0.22, 0.62, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    topPose = interpolatePose(
      STICKMAN_POSES.putOnMask,
      STICKMAN_POSES.hunchHeavy,
      crushT
    );
    topExpr = f >= 820 ? "pain" : "strained";
    topIcon = f >= 660 ? "sweat" : "none";
    topStrain = interpolate(f, [660, 820, 1000], [0.32, 0.65, 0.92], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    topPulse =
      bouncePulse(f, TIMELINE.stone40Frame, 12) +
      bouncePulse(f, TIMELINE.stone120Frame, 14);
  } else if (f < TIMELINE.stoneDropFrame) {
    // Act 5: Staggers heavily into right bedroom & locks deadbolt at f1430
    const walkT = interpolate(f, [1380, 1445], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    });
    topX = lerp(376, 612, walkT);
    const walkAmp = interpolate(walkT, [0, 0.14, 0.84, 1], [0, 0.85, 0.85, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    topPose =
      f >= 1422 && f <= 1448
        ? STICKMAN_POSES.doorShutClick
        : interpolatePose(
            computeWalkCyclePose((Math.abs(topX - 376) / 68) * Math.PI, {
              style: "tired",
              amp: walkAmp,
            }),
            STICKMAN_POSES.hunchHeavy,
            0.35
          );
    topFacing = f >= 1422 && f <= 1448 ? "left" : "right";
    topExpr = "pain";
    topIcon = "sweat";
    topStrain = 0.85;
    topPulse = bouncePulse(f, TIMELINE.doorLockFrame, 10);
  } else {
    // Collapsed leaning back against locked BedroomDeadboltDoor (f1465..end)
    topX = 612;
    topFacing = "right";
    const fallT = interpolate(
      f,
      [TIMELINE.stoneDropFrame, TIMELINE.stoneDropFrame + 18],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      }
    );
    topPose = interpolatePose(
      STICKMAN_POSES.hunchHeavy,
      STICKMAN_POSES.collapseDoor,
      fallT
    );
    // Subtle heavy exhausted chest breathing in Act 6
    const breath = Math.sin(f * 0.105) * 2.2;
    topPose = {
      ...topPose,
      torsoLean: topPose.torsoLean + breath * 0.6,
      headTilt: topPose.headTilt + breath,
    };
    topExpr = f >= 1540 ? "tired" : "sad";
    topIcon = f < 1650 ? "sweat" : "none";
    topPulse = bouncePulse(f, TIMELINE.stoneDropFrame, 14);
  }

  // =========================================================================
  // 6. BOTTOM HERO (AUTHENTIC INTROVERT — accessory="glasses")
  // =========================================================================
  let botX = 270;
  let botYOff = 0;
  let botAnchor: "ground" | "pelvis" = "ground";
  let botFacing: "left" | "right" = "right";
  let botPose: StickmanPose = STICKMAN_POSES.enterRoom;
  let botExpr: StickmanExpression = "neutral";
  let botIcon: StickmanHeadIcon = "none";
  let botPulse = 0;

  if (f < 88) {
    const t = interpolate(f, [0, 88], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    botX = lerp(120, 268, t);
    botPose = computeWalkCyclePose((Math.abs(botX - 120) / 70) * Math.PI, {
      style: "normal",
      amp: interpolate(t, [0, 0.14, 0.84, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
  } else if (f < 315) {
    // Calmly stands looking at the mask on EntryTable during Act 1
    botX = 268;
    botFacing = "left";
    botPose = STICKMAN_POSES.thinking;
    botExpr = "neutral";
  } else if (f < 410) {
    // Act 2: Lifts mask briefly, hesitates, then sets it firmly back on EntryTable at f390!
    botX = 268;
    botFacing = "left";
    const downT = interpolate(f, [365, TIMELINE.woodSetDownFrame], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    botPose = interpolatePose(
      STICKMAN_POSES.holding,
      STICKMAN_POSES.setDownMask,
      downT
    );
    botExpr = f < TIMELINE.woodSetDownFrame ? "strained" : "calm";
    botPulse = bouncePulse(f, TIMELINE.woodSetDownFrame, 12);
  } else if (f < TIMELINE.bottomSitFrame) {
    // Walks calmly across room to cozy corner chair (x = 505)
    const walkT = interpolate(f, [410, TIMELINE.bottomSitFrame - 6], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    botX = lerp(268, 505, walkT);
    botFacing = "right";
    botPose = computeWalkCyclePose((Math.abs(botX - 268) / 72) * Math.PI, {
      style: "confident",
      amp: interpolate(walkT, [0, 0.14, 0.84, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
    botExpr = "calm";
  } else if (f < TIMELINE.act6Start) {
    // Seated comfortably chatting over WarmCoffeeMugs (Acts 2-5)
    botX = 505;
    botYOff = seatOffset + bottomCushionComp;
    botAnchor = "pelvis";
    botFacing = "right";
    const baseSit = STICKMAN_POSES.sitCalmChat;
    const toastLift = bottomMugToastProgress * 22;
    botPose = {
      ...baseSit,
      frontUpperArm: baseSit.frontUpperArm + toastLift,
      frontForearm: baseSit.frontForearm + toastLift * 0.4,
    };
    botExpr = "calm";
    botIcon = f >= 1170 ? "spark" : "none";
    botPulse =
      bouncePulse(f, TIMELINE.bottomSitFrame, 12) +
      bouncePulse(f, TIMELINE.mugClinkFrame, 10);
  } else {
    // Act 6 & 7 (10:00 PM): Peaceful upright chair rest at 82% energy!
    botX = 505;
    botYOff = seatOffset + bottomCushionComp;
    botAnchor = "pelvis";
    botFacing = "right";
    botPose = STICKMAN_POSES.relaxChair;
    botExpr = "calm";
    botIcon = "spark";
  }

  // =========================================================================
  // 7. BOTTOM FRIENDS (Attentive calm listeners in Panel B)
  // =========================================================================
  const friend1Visible = f < 1600;
  const friend1Opacity =
    f < 1530
      ? 1
      : interpolate(f, [1530, 1595], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  let friend1Pose: StickmanPose = {
    ...STICKMAN_POSES.sitCalmChat,
    frontUpperArm:
      STICKMAN_POSES.sitCalmChat.frontUpperArm + bottomMugToastProgress * 20,
    headTilt: STICKMAN_POSES.sitCalmChat.headTilt + Math.sin(f * 0.08) * 3,
  };
  let friend1Pulse = 0;

  // =========================================================================
  // 8. LIVE INTERACTIVE SPEAKER / LISTENER MICRO-REACTIONS
  // =========================================================================
  const activeBubble = getActiveSpeechBubble(f);
  if (activeBubble) {
    const local = f - activeBubble.startFrame;
    const speakPop =
      local >= 0 && local <= 10 ? Math.sin((local / 10) * Math.PI) * 0.6 : 0;
    const nod = Math.sin(local * 0.28) * 3.5;
    const gesture = Math.sin(local * 0.22) * 10;

    if (activeBubble.speaker === "topHero") {
      topPulse = Math.max(topPulse, speakPop);
      topPose = {
        ...topPose,
        headTilt: topPose.headTilt + nod,
      };
    } else if (activeBubble.speaker === "bottomHero") {
      botPulse = Math.max(botPulse, speakPop);
      botPose = {
        ...botPose,
        headTilt: botPose.headTilt + nod,
        frontForearm: botPose.frontForearm + gesture * 0.5,
      };
      friend1Pose = {
        ...friend1Pose,
        headTilt: friend1Pose.headTilt + Math.sin(local * 0.17) * 4.5,
      };
    } else if (activeBubble.speaker === "bottomFriend") {
      friend1Pulse = Math.max(friend1Pulse, speakPop);
      friend1Pose = {
        ...friend1Pose,
        headTilt: friend1Pose.headTilt + nod,
        frontUpperArm: friend1Pose.frontUpperArm + 12 + gesture * 0.5,
      };
    }
  }

  return {
    storyFrame: f,
    topPanelOpacity,
    bottomPanelOpacity,
    topEnergyPct,
    topMaskLbs,
    bottomEnergyPct,
    bottomRealBonds,
    timeLabel,
    windowProgress,
    topMaskMode,
    topMaskStoneProgress,
    topMaskWeightLabel,
    topApplauseOpacity,
    topCrowdOpacity,
    topBedroomOpacity,
    topDoorLocked,
    topDoorLockProgress,
    bottomMaskMode,
    bottomMaskLiftY,
    bottomCushionComp,
    bottomFriend2Opacity,
    bottomWarmGlowOpacity,
    bottomMugToastProgress,
    topHero: {
      visible: true,
      opacity: 1,
      x: topX,
      yOffsetFromGround: topYOff,
      anchorMode: topAnchor,
      facing: topFacing,
      pose: topPose,
      expression: topExpr,
      headIcon: topIcon,
      headLookTarget: 0,
      strainLevel: topStrain,
      actionPulse: topPulse,
    },
    bottomHero: {
      visible: true,
      opacity: 1,
      x: botX,
      yOffsetFromGround: botYOff,
      anchorMode: botAnchor,
      facing: botFacing,
      pose: botPose,
      expression: botExpr,
      headIcon: botIcon,
      headLookTarget: 0,
      strainLevel: 0,
      actionPulse: botPulse,
    },
    bottomFriend1: {
      visible: friend1Visible,
      opacity: friend1Opacity,
      x: 710,
      yOffsetFromGround: seatOffset + 2,
      anchorMode: "pelvis",
      facing: "left",
      pose: friend1Pose,
      expression: "calm",
      headIcon: "none",
      headLookTarget: -4,
      strainLevel: 0,
      actionPulse: friend1Pulse,
    },
    bottomFriend2: {
      visible: bottomFriend2Opacity > 0.01,
      opacity: bottomFriend2Opacity,
      x: 805,
      yOffsetFromGround: 0,
      anchorMode: "ground",
      facing: "left",
      pose: STICKMAN_POSES.idle,
      expression: "calm",
      headIcon: "none",
      headLookTarget: -8,
      strainLevel: 0,
      actionPulse: 0,
    },
  };
};
