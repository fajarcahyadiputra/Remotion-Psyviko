import { Easing, interpolate } from "remotion";
import {
  STICKMAN_POSES,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
} from "../../components/stickman/StickmanRig";
import {
  applyCharacterLife,
  computeExpressiveWalk,
  computeImpactActionPose,
  computeSpeakingCadence,
  transitionPoseWithCraft,
} from "../../lib/characterMotion";
import { easing, lerp } from "../../lib/timing";
import { getActiveSpeechBubble } from "./cues";
import {
  DEBT_CONSTANTS,
  DEBT_LAYOUT,
  EPISODE_FPS,
  TIMELINE,
} from "./timeline";

export interface DebtHeroState {
  x: number;
  anchorMode: "ground" | "pelvis";
  facing: "left" | "right";
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  headLookTarget: number;
  strainLevel: number;
  actionPulse: number;
  speakingIntensity: number;
}

export interface DebtBlockState {
  centerX: number;
  width: number;
  height: number;
  amount: number;
  /** 0 = neutral slate, 1 = deep Terracotta danger */
  dangerTint: number;
  /** 0..1 visible fracture cracks (Panel B) */
  crackLevel: number;
  /** 0 = intact, 1 = shattered into dissolving pebbles */
  shatterProgress: number;
  /** Brief impact squash/jolt wave (0..1) */
  hitWave: number;
}

export interface ArrowStrikeState {
  visible: boolean;
  tipX: number;
  thickness: number;
  opacity: number;
  embedded: boolean;
}

export interface CoinFlightState {
  visible: boolean;
  x: number;
  yOffsetAboveGround: number;
  amountLabel: "$50" | "$500";
  radius: number;
  rotationDeg: number;
  opacity: number;
}

export interface CreditCardDebtSceneState {
  storyFrame: number;
  topPanelOpacity: number;
  bottomPanelOpacity: number;
  topDebt: number;
  bottomDebt: number;
  topWindowProgress: number;
  bottomWindowProgress: number;
  chairCompressionPx: number;
  topBlock: DebtBlockState;
  bottomBlock: DebtBlockState;
  aprArrow: ArrowStrikeState;
  topCoin: CoinFlightState;
  bottomCoin: CoinFlightState;
  charA: DebtHeroState;
  charB: DebtHeroState;
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

export const computeCreditCardDebtScene = (
  rawFrame: number
): CreditCardDebtSceneState => {
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  // =========================================================================
  // 0. SPEAKING CADENCE (Lip-Sync + Conversational Micro-Acting)
  // =========================================================================
  const activeBubble = getActiveSpeechBubble(f);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame: f,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 17,
        pace: activeBubble.speaker === "fullPayer" ? "calm" : "normal",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const aSpeak =
    activeBubble?.speaker === "minPayer" ? speakCadence.speakingIntensity : 0;
  const bSpeak =
    activeBubble?.speaker === "fullPayer" ? speakCadence.speakingIntensity : 0;

  // =========================================================================
  // 1. PANEL FOCUS DIMMING (Active = 1.0, Non-Focus = 0.44)
  // =========================================================================
  let topPanelOpacity = 1.0;
  let bottomPanelOpacity = 1.0;

  if (f >= 300 && f < 600) {
    topPanelOpacity = interpolate(f, [300, 345], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 600 && f < 1140) {
    topPanelOpacity = interpolate(f, [600, 645], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [600, 645], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1140 && f < 1410) {
    topPanelOpacity = interpolate(f, [1140, 1185], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [1140, 1185], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1410 && f < 1650) {
    topPanelOpacity = interpolate(f, [1410, 1450], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [1410, 1450], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1650) {
    topPanelOpacity = 1.0;
    bottomPanelOpacity = interpolate(f, [1650, 1695], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  // =========================================================================
  // 2. DETERMINISTIC DEBT MATH ($5,000 -> $6,400 vs $5,000 -> $0)
  // =========================================================================
  let topDebt: number = DEBT_CONSTANTS.startingDebt;
  if (f >= TIMELINE.aprArrowHit1Frame && f < TIMELINE.aprArrowHit2Frame) {
    topDebt = Math.round(
      interpolate(f, [TIMELINE.aprArrowHit1Frame, 765], [5000, 5300], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  } else if (f >= TIMELINE.aprArrowHit2Frame && f < TIMELINE.aprArrowHit3Frame) {
    topDebt = Math.round(
      interpolate(f, [TIMELINE.aprArrowHit2Frame, 930], [5300, 5850], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  } else if (f >= TIMELINE.aprArrowHit3Frame) {
    topDebt = Math.round(
      interpolate(f, [TIMELINE.aprArrowHit3Frame, 1105], [5850, 6400], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  }

  let bottomDebt: number = DEBT_CONSTANTS.startingDebt;
  if (f >= TIMELINE.fullPayHit1Frame && f < 660) {
    bottomDebt = Math.round(
      interpolate(f, [TIMELINE.fullPayHit1Frame, 520], [5000, 4600], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  } else if (f >= 660 && f < 1140) {
    bottomDebt = Math.round(
      interpolate(f, [660, 1110], [4600, 500], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f >= 1140 && f < TIMELINE.fullPayFinalHitFrame) {
    bottomDebt = 500;
  } else if (f >= TIMELINE.fullPayFinalHitFrame) {
    bottomDebt = Math.round(
      interpolate(
        f,
        [TIMELINE.fullPayFinalHitFrame, TIMELINE.fullPayFinalHitFrame + 18],
        [500, 0],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        }
      )
    );
  }

  // =========================================================================
  // 3. TOP & BOTTOM DEBT MONOLITH GEOMETRY (Strict Grounding on groundY)
  // =========================================================================
  // Top block nudges right 6px on weak $50 taps, then SLAMS leftward & swells on +24% APR strikes!
  const tinyNudge =
    bouncePulse(f, TIMELINE.minPayHit1Frame, 16) * 6 +
    bouncePulse(f, TIMELINE.minPayHit2Frame, 14) * 5 +
    bouncePulse(f, TIMELINE.minPayHit3Frame, 14) * 4;

  const growT1 = interpolate(f, [TIMELINE.aprArrowHit1Frame, 760], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const growT2 = interpolate(f, [TIMELINE.aprArrowHit2Frame, 925], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const growT3 = interpolate(f, [TIMELINE.aprArrowHit3Frame, 1095], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  // Width: 185 -> 225 -> 268 -> 310; CenterX shifts left so right face stays safely <= 740px & left face crowds Char A (~365px)!
  const topBlockW = 185 + growT1 * 40 + growT2 * 43 + growT3 * 42;
  const topBlockH = 158 + growT1 * 22 + growT2 * 24 + growT3 * 26;
  const topBlockCenterX =
    652 - growT1 * 46 - growT2 * 44 - growT3 * 38 + tinyNudge; // 652 -> 524 (spans 369..679!)
  const topDangerTint = Math.min(1, growT1 * 0.35 + growT2 * 0.35 + growT3 * 0.3);
  const topHitWave = Math.max(
    bouncePulse(f, TIMELINE.aprArrowHit1Frame, 14),
    bouncePulse(f, TIMELINE.aprArrowHit2Frame, 14),
    bouncePulse(f, TIMELINE.aprArrowHit3Frame, 16)
  );

  // Bottom block shrinks smoothly $5,000 (w=185) -> $4,600 (w=165) -> $500 (w=68) -> shatters at f1320!
  const bShrink1 = interpolate(f, [TIMELINE.fullPayHit1Frame, 505], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const bShrinkMid = interpolate(f, [660, 1110], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const bottomBlockW = Math.max(66, 185 - bShrink1 * 20 - bShrinkMid * 99);
  const bottomBlockH = Math.max(76, 158 - bShrink1 * 12 - bShrinkMid * 70);
  const bottomBlockCenterX = 635 - bShrinkMid * 42;
  const bottomCrackLevel = Math.min(1, bShrink1 * 0.38 + bShrinkMid * 0.62);
  const bottomShatterProgress = interpolate(
    f,
    [TIMELINE.debtShatterFrame, TIMELINE.debtShatterFrame + 32],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const bottomHitWave = Math.max(
    bouncePulse(f, TIMELINE.fullPayHit1Frame, 14),
    bouncePulse(f, TIMELINE.fullPayFinalHitFrame, 14)
  );

  // =========================================================================
  // 4. +24% APR ARROW STRIKES (Right Edge x: 885 -> Block Right Face)
  // =========================================================================
  const topBlockRightX = topBlockCenterX + topBlockW / 2;
  let aprArrow: ArrowStrikeState = {
    visible: false,
    tipX: 885,
    thickness: 1,
    opacity: 0,
    embedded: false,
  };

  const evalArrowWave = (
    hitFrame: number,
    thickness: number,
    stayEmbedded = false
  ): ArrowStrikeState | null => {
    const launchFrame = hitFrame - 18;
    const fadeEnd = hitFrame + 38;
    if (f < launchFrame) return null;
    if (!stayEmbedded && f > fadeEnd) return null;
    const travel = interpolate(f, [launchFrame, hitFrame], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    });
    const rebound = bouncePulse(f, hitFrame, 10) * 10;
    const tipX = lerp(890, topBlockRightX - 4, travel) + rebound;
    const opacity = stayEmbedded
      ? interpolate(f, [launchFrame, launchFrame + 5], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : interpolate(f, [launchFrame, launchFrame + 5, hitFrame + 16, fadeEnd], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
    return {
      visible: true,
      tipX,
      thickness,
      opacity,
      embedded: stayEmbedded && f >= hitFrame,
    };
  };

  const a1 = evalArrowWave(TIMELINE.aprArrowHit1Frame, 0.95, false);
  const a2 = evalArrowWave(TIMELINE.aprArrowHit2Frame, 1.15, false);
  const a3 = evalArrowWave(TIMELINE.aprArrowHit3Frame, 1.32, true);
  if (a3) aprArrow = a3;
  else if (a2) aprArrow = a2;
  else if (a1) aprArrow = a1;

  // =========================================================================
  // 5. PAYMENT COINS ($50 Tiny Coin vs $500 Bold Disc)
  // =========================================================================
  const evalCoin = (
    hitFrame: number,
    startX: number,
    targetX: number,
    amountLabel: "$50" | "$500",
    radius: number,
    reboundAfterHit: boolean
  ): CoinFlightState | null => {
    const launch = hitFrame - 16;
    const end = hitFrame + (reboundAfterHit ? 22 : 10);
    if (f < launch || f > end) return null;
    if (f <= hitFrame) {
      const p = (f - launch) / 16;
      return {
        visible: true,
        x: lerp(startX, targetX, p),
        yOffsetAboveGround: 105 + Math.sin(p * Math.PI) * (amountLabel === "$50" ? 32 : 24),
        amountLabel,
        radius,
        rotationDeg: p * 260,
        opacity: 1,
      };
    }
    const p = (f - hitFrame) / Math.max(1, end - hitFrame);
    return {
      visible: true,
      x: reboundAfterHit ? targetX - p * 44 : targetX + p * 8,
      yOffsetAboveGround: reboundAfterHit
        ? Math.max(14, 105 - p * p * 95)
        : 105,
      amountLabel,
      radius,
      rotationDeg: 260 - p * 180,
      opacity: 1 - p,
    };
  };

  const topBlockLeftX = topBlockCenterX - topBlockW / 2;
  const bottomBlockLeftX = bottomBlockCenterX - bottomBlockW / 2;

  const topCoin: CoinFlightState = evalCoin(
    TIMELINE.minPayHit1Frame,
    375,
    topBlockLeftX - 8,
    "$50",
    16,
    true
  ) ??
    evalCoin(
      TIMELINE.minPayHit2Frame,
      340,
      topBlockLeftX - 8,
      "$50",
      16,
      true
    ) ??
    evalCoin(
      TIMELINE.minPayHit3Frame,
      305,
      topBlockLeftX - 8,
      "$50",
      16,
      true
    ) ?? {
      visible: false,
      x: 0,
      yOffsetAboveGround: 0,
      amountLabel: "$50",
      radius: 16,
      rotationDeg: 0,
      opacity: 0,
    };

  const bottomCoin: CoinFlightState = evalCoin(
    TIMELINE.fullPayHit1Frame,
    390,
    bottomBlockLeftX - 10,
    "$500",
    25,
    false
  ) ??
    evalCoin(
      TIMELINE.fullPayFinalHitFrame,
      465,
      bottomBlockLeftX - 8,
      "$500",
      25,
      false
    ) ?? {
      visible: false,
      x: 0,
      yOffsetAboveGround: 0,
      amountLabel: "$500",
      radius: 25,
      rotationDeg: 0,
      opacity: 0,
    };

  // =========================================================================
  // 6. WINDOW PROGRESSION & CHAIR COMPRESSION
  // =========================================================================
  const topWindowProgress =
    f < 780
      ? interpolate(f, [0, 780], [0.18, 0.45], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : f < 960
        ? 0.45 + 0.35 * Math.sin((f - 780) * 0.065)
        : interpolate(f, [960, 1500], [0.68, 0.92], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

  const bottomWindowProgress = interpolate(f, [0, 1920], [0.18, 0.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Chair compresses 3px when Character A gets pinned backward at f1055..f1390
  const chairCompressionPx =
    f >= TIMELINE.aprArrowHit3Frame && f < 1410
      ? interpolate(
          f,
          [TIMELINE.aprArrowHit3Frame, TIMELINE.aprArrowHit3Frame + 12, 1385, 1410],
          [0, 3.2, 3.0, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

  // =========================================================================
  // 7. CHARACTER A (TOP — MINIMUM PAYER, accessory="scarf", accentDanger)
  // =========================================================================
  let aX: number = DEBT_LAYOUT.charStartX;
  let aAnchor: "ground" | "pelvis" = "ground";
  let aPose: StickmanPose = STICKMAN_POSES.idle;
  let aExpr: StickmanExpression = "confused";
  let aIcon: StickmanHeadIcon = "none";
  let aLook = 14;
  let aStrain = 0;
  let aPulse = 0;

  if (f < 110) {
    // Steps away from desk (270 -> 340) staring at $5,000 monolith
    const walkT = interpolate(f, [0, 75], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    aX = lerp(270, DEBT_LAYOUT.charStartX, walkT);
    aPose =
      f < 75
        ? computeExpressiveWalk(Math.abs(aX - 270), {
            stepLengthPx: 70,
            style: "normal",
            amp: interpolate(walkT, [0, 0.15, 0.85, 1], [0.4, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          })
        : applyCharacterLife(STICKMAN_POSES.idle, {
            frame: f,
            fps: EPISODE_FPS,
            seed: 9,
            gesture: aSpeak > 0.05 ? "talk_calm" : "listen_attentive",
            speakingIntensity: aSpeak,
            energy: 0.85,
          });
    aExpr = "confused";
    aIcon = f < 110 ? "sweat" : "none";
  } else if (f < 600) {
    // Casual shrug -> relaxed bouncing tiny coin while dimmed in Act 2
    aX = DEBT_LAYOUT.charStartX;
    aPose = applyCharacterLife(STICKMAN_POSES.casualNudge, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 9,
      gesture: aSpeak > 0.05 ? "talk_calm" : "fidget_impatient",
      gestureIntensity: f >= 300 ? 0.55 : 0.85,
      speakingIntensity: aSpeak,
      energy: 0.85,
    });
    aExpr = f < 200 ? "confused" : "smug";
    aIcon = f < 160 ? "sweat" : "none";
  } else if (f < 1055) {
    // Act 3 Cycles 1-2: Casual $50 flick -> pushed back step by step by +24% APR!
    aX = 340 - growT1 * 40 - growT2 * 38; // 340 -> 300 -> 262
    const flick1 = bouncePulse(f, TIMELINE.minPayHit1Frame - 12, 20);
    const flick2 = bouncePulse(f, TIMELINE.minPayHit2Frame - 12, 18);
    const flick3 = bouncePulse(f, TIMELINE.minPayHit3Frame - 12, 18);
    const flickWave = Math.max(flick1, flick2, flick3);

    const bracing =
      (f >= TIMELINE.aprArrowHit1Frame - 4 && f <= TIMELINE.aprArrowHit1Frame + 42) ||
      (f >= TIMELINE.aprArrowHit2Frame - 4 && f <= TIMELINE.aprArrowHit2Frame + 55);

    const basePose: StickmanPose = bracing
      ? STICKMAN_POSES.braceImpact
      : {
          ...STICKMAN_POSES.casualNudge,
          frontUpperArm: STICKMAN_POSES.casualNudge.frontUpperArm + flickWave * 28,
          frontForearm: STICKMAN_POSES.casualNudge.frontForearm - flickWave * 16,
        };

    aPose = applyCharacterLife(basePose, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 9,
      gesture:
        aSpeak > 0.05
          ? "talk_enthusiastic"
          : bracing
            ? "none"
            : "fidget_impatient",
      gestureIntensity: 0.85,
      speakingIntensity: aSpeak,
      energy: f >= 780 ? 1.25 : 0.95,
    });

    aExpr =
      f < TIMELINE.aprArrowHit1Frame
        ? "smug"
        : f < 780
          ? "shocked"
          : "strained";
    aIcon = f >= 780 ? "sweat" : f >= TIMELINE.aprArrowHit1Frame ? "exclamation" : "none";
    aStrain = f >= 780 ? 0.62 : 0;
    aPulse = Math.max(
      bouncePulse(f, TIMELINE.aprArrowHit1Frame, 12),
      bouncePulse(f, TIMELINE.aprArrowHit2Frame, 12)
    );
  } else if (f < 1410) {
    // Act 3 Cycle 3 -> Act 4: Pinned tightly backward onto desk chair cushion (seatY compression 3px!)
    const pinT = interpolate(f, [TIMELINE.aprArrowHit3Frame, TIMELINE.aprArrowHit3Frame + 18], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    aX = lerp(262, DEBT_LAYOUT.charPinnedX, easing.easeOutCubic(pinT));
    aAnchor = pinT >= 0.4 ? "pelvis" : "ground";
    const basePin = transitionPoseWithCraft(
      STICKMAN_POSES.braceImpact,
      STICKMAN_POSES.pinnedSit,
      pinT,
      { anticipation: 0.04, overshoot: 0.06 }
    );
    aPose = applyCharacterLife(basePin, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 9,
      gesture: "wheeze_exhausted",
      gestureIntensity: f >= 1140 ? 0.5 : 0.9,
      seated: true,
      energy: 0.72,
    });
    aExpr = f < 1140 ? "shocked" : "panicked";
    aIcon = f < 1140 ? "exclamation" : "sweat";
    aStrain = 0.78;
    aPulse = bouncePulse(f, TIMELINE.aprArrowHit3Frame, 14);
  } else {
    // Act 5-7: Pushes vainly against $6,400 monolith -> drops hands in quiet defeat cleanly beside block!
    aX = 242;
    aAnchor = "ground";
    const isPushing = f < 1506;
    const defeatT = interpolate(f, [1506, 1545], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    const baseAct5 = isPushing
      ? STICKMAN_POSES.braceImpact
      : transitionPoseWithCraft(
          STICKMAN_POSES.braceImpact,
          STICKMAN_POSES.exhausted,
          defeatT * 0.48,
          { anticipation: 0.04, overshoot: 0.04 }
        );

    aPose = applyCharacterLife(baseAct5, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 9,
      gesture: isPushing
        ? aSpeak > 0.05
          ? "talk_frantic"
          : "none"
        : "wheeze_exhausted",
      gestureIntensity: isPushing ? 0.8 : 0.75,
      speakingIntensity: aSpeak,
      energy: isPushing ? 1.15 : 0.55,
      weightShift: 0.4,
    });
    aExpr = isPushing ? "panicked" : "sad";
    aIcon = isPushing ? "sweat" : f >= TIMELINE.trappedStampFrame ? "sigh" : "none";
    aStrain = isPushing ? 0.74 : 0.15;
    aPulse = bouncePulse(f, TIMELINE.trappedStampFrame, 12);
  }

  // =========================================================================
  // 8. CHARACTER B (BOTTOM — FULL PAYER, accessory="glasses", accentSuccess)
  // =========================================================================
  let bX: number = DEBT_LAYOUT.charStartX;
  const bAnchor: "ground" | "pelvis" = "ground";
  let bPose: StickmanPose = STICKMAN_POSES.idle;
  let bExpr: StickmanExpression = "confused";
  let bIcon: StickmanHeadIcon = "none";
  let bLook = 14;
  let bPulse = 0;

  if (f < 110) {
    // Steps away from desk staring at same $5,000 block
    const walkT = interpolate(f, [0, 75], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    bX = lerp(270, DEBT_LAYOUT.charStartX, walkT);
    bPose =
      f < 75
        ? computeExpressiveWalk(Math.abs(bX - 270), {
            stepLengthPx: 70,
            style: "normal",
            amp: interpolate(walkT, [0, 0.15, 0.85, 1], [0.4, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          })
        : applyCharacterLife(STICKMAN_POSES.idle, {
            frame: f,
            fps: EPISODE_FPS,
            seed: 17,
            gesture: "listen_attentive",
            energy: 0.85,
          });
    bExpr = "confused";
    bIcon = "sweat";
  } else if (f < 300) {
    // Locks in with determination!
    bX = DEBT_LAYOUT.charStartX;
    bPose = applyCharacterLife(STICKMAN_POSES.idle, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 17,
      gesture: bSpeak > 0.05 ? "talk_calm" : "calm_present",
      speakingIntensity: bSpeak,
      energy: 0.9,
    });
    bExpr = "focused";
  } else if (f < 600) {
    // Act 2: Winds up and hammers $500 coin straight into block at f465!
    bX = DEBT_LAYOUT.charStartX + 12;
    const inThrow = f >= TIMELINE.fullPayHit1Frame - 24 && f <= TIMELINE.fullPayHit1Frame + 22;
    if (inThrow) {
      const strike = computeImpactActionPose({
        frame: f,
        impactFrame: TIMELINE.fullPayHit1Frame - 8,
        readyPose: STICKMAN_POSES.idle,
        impactPose: STICKMAN_POSES.powerThrow,
        windupFrames: 14,
        recoilFrames: 22,
      });
      bPose = strike.pose;
      bPulse = strike.actionPulse;
    } else {
      bPose = applyCharacterLife(STICKMAN_POSES.idle, {
        frame: f,
        fps: EPISODE_FPS,
        seed: 17,
        gesture: bSpeak > 0.05 ? "talk_calm" : "calm_present",
        speakingIntensity: bSpeak,
        energy: 0.96,
      });
    }
    bExpr = f >= TIMELINE.fullPayHit1Frame ? "excited" : "focused";
    bIcon = f >= TIMELINE.fullPayHit1Frame ? "spark" : "none";
  } else if (f < 1140) {
    // Act 3 (dimmed background): Steady disciplined chipping away as block shrinks
    bX = lerp(352, DEBT_LAYOUT.charBAdvanceX, bShrinkMid);
    const chipBeat = Math.sin(f * 0.14) * 14;
    bPose = applyCharacterLife(
      {
        ...STICKMAN_POSES.powerThrow,
        torsoLean: 8 + Math.sin(f * 0.14) * 5,
        frontUpperArm: 64 + chipBeat,
        frontForearm: 28 - chipBeat * 0.4,
      },
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 17,
        gesture: "listen_attentive",
        gestureIntensity: 0.6,
        energy: 0.9,
      }
    );
    bExpr = "focused";
  } else if (f < 1410) {
    // Act 4: Confident final $500 coin strike at f1295 -> shatters stone at f1320!
    bX = DEBT_LAYOUT.charBAdvanceX;
    const inFinalThrow =
      f >= TIMELINE.fullPayFinalHitFrame - 22 &&
      f <= TIMELINE.fullPayFinalHitFrame + 24;
    if (inFinalThrow) {
      const strike = computeImpactActionPose({
        frame: f,
        impactFrame: TIMELINE.fullPayFinalHitFrame - 8,
        readyPose: STICKMAN_POSES.idle,
        impactPose: STICKMAN_POSES.powerThrow,
        windupFrames: 14,
        recoilFrames: 22,
      });
      bPose = strike.pose;
      bPulse = strike.actionPulse;
    } else if (f >= TIMELINE.debtShatterFrame) {
      const vicT = interpolate(f, [TIMELINE.debtShatterFrame, TIMELINE.debtShatterFrame + 32], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      bPose = applyCharacterLife(
        transitionPoseWithCraft(
          STICKMAN_POSES.powerThrow,
          STICKMAN_POSES.victoryStand,
          vicT,
          { anticipation: 0.04, overshoot: 0.06 }
        ),
        {
          frame: f,
          fps: EPISODE_FPS,
          seed: 17,
          gesture: "calm_present",
          energy: 0.85,
        }
      );
    } else {
      bPose = applyCharacterLife(STICKMAN_POSES.idle, {
        frame: f,
        fps: EPISODE_FPS,
        seed: 17,
        gesture: bSpeak > 0.05 ? "talk_calm" : "calm_present",
        speakingIntensity: bSpeak,
        energy: 0.9,
      });
    }
    bExpr = f >= TIMELINE.debtShatterFrame ? "proud" : "warm";
    bIcon = f >= TIMELINE.debtShatterFrame ? "spark" : "none";
    bPulse = Math.max(bPulse, bouncePulse(f, TIMELINE.debtShatterFrame, 14));
  } else {
    // Act 5-7: Tall proud victory stance over wide open $0 floor!
    bX = DEBT_LAYOUT.charBAdvanceX - 24;
    bPose = applyCharacterLife(STICKMAN_POSES.victoryStand, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 17,
      gesture: "calm_present",
      gestureIntensity: 0.9,
      energy: 0.82,
      weightShift: 0.55,
    });
    bExpr = "proud";
    bIcon = f >= TIMELINE.debtFreeStampFrame ? "spark" : "none";
    bLook = 10;
    bPulse = bouncePulse(f, TIMELINE.debtFreeStampFrame, 12);
  }

  // Entry pop & head nod accent for active speaker
  if (activeBubble?.speaker === "minPayer") {
    aPulse = Math.max(aPulse, speakCadence.entryPulse);
    aPose = { ...aPose, headTilt: aPose.headTilt + speakCadence.headNodDeg };
  } else if (activeBubble?.speaker === "fullPayer") {
    bPulse = Math.max(bPulse, speakCadence.entryPulse);
    bPose = {
      ...bPose,
      headTilt: bPose.headTilt + speakCadence.headNodDeg * 0.75,
    };
  }

  return {
    storyFrame: f,
    topPanelOpacity,
    bottomPanelOpacity,
    topDebt,
    bottomDebt,
    topWindowProgress,
    bottomWindowProgress,
    chairCompressionPx,
    topBlock: {
      centerX: topBlockCenterX,
      width: topBlockW,
      height: topBlockH,
      amount: topDebt,
      dangerTint: topDangerTint,
      crackLevel: 0,
      shatterProgress: 0,
      hitWave: topHitWave,
    },
    bottomBlock: {
      centerX: bottomBlockCenterX,
      width: bottomBlockW,
      height: bottomBlockH,
      amount: bottomDebt,
      dangerTint: 0,
      crackLevel: bottomCrackLevel,
      shatterProgress: bottomShatterProgress,
      hitWave: bottomHitWave,
    },
    aprArrow,
    topCoin,
    bottomCoin,
    charA: {
      x: aX,
      anchorMode: aAnchor,
      facing: "right",
      pose: aPose,
      expression: aExpr,
      headIcon: aIcon,
      headLookTarget: aLook,
      strainLevel: aStrain,
      actionPulse: aPulse,
      speakingIntensity: aSpeak,
    },
    charB: {
      x: bX,
      anchorMode: bAnchor,
      facing: "right",
      pose: bPose,
      expression: bExpr,
      headIcon: bIcon,
      headLookTarget: bLook,
      strainLevel: 0,
      actionPulse: bPulse,
      speakingIntensity: bSpeak,
    },
  };
};
