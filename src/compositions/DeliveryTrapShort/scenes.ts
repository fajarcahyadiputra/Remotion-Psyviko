import { Easing, interpolate, spring } from "remotion";
import {
  STICKMAN_POSES,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
} from "../../components/stickman/StickmanRig";
import {
  applyCharacterLife,
  computeExpressiveWalk,
  computeSpeakingCadence,
  transitionPoseWithCraft,
} from "../../lib/characterMotion";
import { easing, lerp } from "../../lib/timing";
import { getActiveSpeechBubble } from "./cues";
import {
  BUDGET_CONSTANTS,
  EPISODE_FPS,
  SPLIT_METRICS,
  TIMELINE,
} from "./timeline";

export interface DeliveryHeroState {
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
  showPhone: boolean;
  phoneGlow: number;
  showBowl: boolean;
}

export interface DeliveryTrapSceneState {
  storyFrame: number;
  /** Panel focus dimming (active = 1.0, non-focus = 0.44) */
  topPanelOpacity: number;
  bottomPanelOpacity: number;
  /** Live cash balances ($600 -> $0 vs $600 -> $480) */
  topCash: number;
  bottomCash: number;
  /** Number of visible stacked delivery boxes (0..20) */
  boxCount: number;
  /** Squash-and-stretch impact wave on latest box landing (0..1) */
  boxImpactWave: number;
  /** Top meter empty warning shudder (0..1) */
  topMeterShudder: number;
  /** Starting cash sync pulse in Act 1 */
  act1MeterPulse: number;
  /** Couch cushion downward compression (0..4px) */
  couchCompressionPx: number;
  /** TimeOfDayWindow progress (0..1) for Panel A & Panel B */
  topWindowProgress: number;
  bottomWindowProgress: number;
  /** Cooking stove burner glow & steam intensity (0..1) */
  stoveBurnerGlow: number;
  steamIntensity: number;
  /** Pan toss tilt angle in degrees */
  panFlipAngleDeg: number;
  /** Food toss arc progress (0..1) */
  foodTossArc: number;
  /** Plated dinner visibility on kitchen counter */
  showPlatedMeal: boolean;
  /** Characters */
  charA: DeliveryHeroState;
  charB: DeliveryHeroState;
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

export const computeDeliveryTrapScene = (
  rawFrame: number
): DeliveryTrapSceneState => {
  // Seamless loop reset frame during final 12f fade-in (2028..2040)
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  // =========================================================================
  // 0. ACTIVE SPEAKING CADENCE (Lip-Sync + Conversational Head/Hand Accent)
  // =========================================================================
  const activeBubble = getActiveSpeechBubble(f);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame: f,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 19,
        pace: activeBubble.speaker === "cook" ? "calm" : "normal",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const aSpeak =
    activeBubble?.speaker === "delivery" ? speakCadence.speakingIntensity : 0;
  const bSpeak =
    activeBubble?.speaker === "cook" ? speakCadence.speakingIntensity : 0;

  // =========================================================================
  // 1. PANEL FOCUS DIMMING (Active = 1.0, Non-Focus = 0.44, Smooth Transitions)
  // =========================================================================
  let topPanelOpacity = 1.0;
  let bottomPanelOpacity = 1.0;

  if (f >= 270 && f < 570) {
    // Act 2: Focus Panel B (Cooking)
    topPanelOpacity = interpolate(f, [270, 315], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = 1.0;
  } else if (f >= 570 && f < 1080) {
    // Act 3: Focus Panel A (Delivery)
    topPanelOpacity = interpolate(f, [570, 615], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [570, 615], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1080 && f < 1320) {
    // Act 4: Focus Panel B (Week 4 Clean Kitchen)
    topPanelOpacity = interpolate(f, [1080, 1125], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [1080, 1125], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1320 && f < 1560) {
    // Act 5: Focus Panel A (Consequence + BROKE)
    topPanelOpacity = interpolate(f, [1320, 1360], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    bottomPanelOpacity = interpolate(f, [1320, 1360], [1, 0.44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1560) {
    // Act 6-7: Full Wide 50/50 Payoff — BOTH bright 1.0!
    topPanelOpacity = 1.0;
    bottomPanelOpacity = interpolate(f, [1560, 1605], [0.44, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  // =========================================================================
  // 2. REAL-WORLD BUDGET BALANCES ($600 -> $0 vs $600 -> $480) & BOX COUNT
  // =========================================================================
  let topCash: number = BUDGET_CONSTANTS.startingCash;
  if (f >= TIMELINE.boxLand1Frame && f < TIMELINE.boxLand2Frame) {
    topCash = Math.round(
      interpolate(f, [TIMELINE.boxLand1Frame, 750], [600, 450], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  } else if (f >= TIMELINE.boxLand2Frame && f < TIMELINE.boxLand3Frame) {
    topCash = Math.round(
      interpolate(f, [TIMELINE.boxLand2Frame, 862], [450, 300], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  } else if (f >= TIMELINE.boxLand3Frame && f < TIMELINE.boxLand4Frame) {
    topCash = Math.round(
      interpolate(f, [TIMELINE.boxLand3Frame, 916], [300, 150], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  } else if (f >= TIMELINE.boxLand4Frame) {
    topCash = Math.round(
      interpolate(f, [TIMELINE.boxLand4Frame, 1025], [150, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  }

  let bottomCash: number = BUDGET_CONSTANTS.startingCash;
  if (f >= TIMELINE.panChime1Frame && f < 750) {
    bottomCash = Math.round(
      interpolate(f, [TIMELINE.panChime1Frame, 520], [600, 570], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  } else if (f >= 750 && f < 1080) {
    bottomCash = Math.round(
      interpolate(f, [750, 1040], [570, 510], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f >= 1080 && f < TIMELINE.panChime2Frame) {
    bottomCash = 510;
  } else if (f >= TIMELINE.panChime2Frame) {
    bottomCash = Math.round(
      interpolate(f, [TIMELINE.panChime2Frame, 1295], [510, 480], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    );
  }

  // Delivery Box accumulation (0 -> 20 visual boxes across 4 escalating waves!)
  let boxCount = 0;
  if (f >= TIMELINE.boxLand1Frame && f < TIMELINE.boxLand2Frame) {
    boxCount = Math.round(
      interpolate(f, [TIMELINE.boxLand1Frame, 742], [1, 5], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f >= TIMELINE.boxLand2Frame && f < TIMELINE.boxLand3Frame) {
    boxCount = Math.round(
      interpolate(f, [TIMELINE.boxLand2Frame, 855], [5, 10], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f >= TIMELINE.boxLand3Frame && f < TIMELINE.boxLand4Frame) {
    boxCount = Math.round(
      interpolate(f, [TIMELINE.boxLand3Frame, 912], [10, 15], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f >= TIMELINE.boxLand4Frame) {
    boxCount = Math.round(
      interpolate(f, [TIMELINE.boxLand4Frame, 1018], [15, 20], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  }

  const boxImpactWave = Math.max(
    bouncePulse(f, TIMELINE.boxLand1Frame, 14),
    bouncePulse(f, TIMELINE.boxLand2Frame, 14),
    bouncePulse(f, TIMELINE.boxLand3Frame, 14),
    bouncePulse(f, TIMELINE.boxLand4Frame, 16)
  );

  const topMeterShudder =
    f >= 1015 && f <= 1065
      ? Math.sin((f - 1015) * 0.9) *
        interpolate(f, [1015, 1065], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const act1MeterPulse =
    f >= 180 && f <= 255
      ? Math.sin(((f - 180) / 75) * Math.PI * 2) * 0.5 + 0.5
      : 0;

  // =========================================================================
  // 3. WINDOW PROGRESSION & KITCHEN STOVE / PAN PHYSICS
  // =========================================================================
  const topWindowProgress =
    f < 750
      ? interpolate(f, [0, 750], [0.52, 0.85], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : f < 915
        ? 0.5 + 0.45 * Math.sin((f - 750) * 0.085) // rapid weeks 2-3 dusk-night cycle!
        : interpolate(f, [915, 1320], [0.78, 0.96], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

  const bottomWindowProgress = interpolate(f, [0, 1815], [0.52, 0.72], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const stoveBurnerGlow =
    f >= TIMELINE.burnerClickFrame && f <= 1320
      ? interpolate(
          f,
          [TIMELINE.burnerClickFrame, TIMELINE.burnerClickFrame + 24, 1290, 1320],
          [0, 1, 1, 0.3],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : f > 1320
        ? 0.22
        : 0;

  const steamIntensity =
    f >= 310
      ? interpolate(f, [310, 360, 1320, 1560], [0, 1, 0.85, 0.6], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  // Crisp pan flip toss at f448 (Act 2) & subtle stir toss at f1244 (Act 4)
  const flipWave1 = bouncePulse(f, TIMELINE.panFlipFrame - 6, 18);
  const flipWave2 = bouncePulse(f, 1244, 16);
  const panFlipAngleDeg = -(flipWave1 * 24 + flipWave2 * 16);
  const foodTossArc = Math.max(
    bouncePulse(f, TIMELINE.panFlipFrame - 2, 20),
    bouncePulse(f, 1248, 16) * 0.7
  );
  const showPlatedMeal = f >= 462;

  // Couch compression spring (compresses 4px when Character A sits at f124, extra micro-dip on box lands)
  const sitSpring =
    f >= 124 && f < 1338
      ? spring({
          frame: f - 124,
          fps: EPISODE_FPS,
          config: { damping: 14, stiffness: 180, mass: 0.9 },
        })
      : 0;
  const standRelease =
    f >= 1325
      ? interpolate(f, [1325, 1344], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const couchCompressionPx =
    (sitSpring * 3.8 + boxImpactWave * 0.6) * standRelease;

  // =========================================================================
  // 4. CHARACTER A (TOP — DELIVERY, accessory="cap", accentDanger)
  // =========================================================================
  let aX: number = SPLIT_METRICS.charACouchX;
  let aAnchor: "ground" | "pelvis" = "pelvis";
  let aPose: StickmanPose = STICKMAN_POSES.slumpCouch;
  let aExpr: StickmanExpression = "tired";
  let aIcon: StickmanHeadIcon = "none";
  let aLook = 6;
  let aStrain = 0;
  let aPulse = 0;
  let aShowPhone = false;
  let aPhoneGlow = 0;

  if (f < 124) {
    // Act 1 walk-in from x: 160 -> 300 with tired slumped walk cycle
    const walkT = interpolate(f, [0, 114], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    aX = lerp(160, SPLIT_METRICS.charACouchX, walkT);
    aAnchor = "ground";
    aPose = computeExpressiveWalk(Math.abs(aX - 160), {
      stepLengthPx: 72,
      style: "tired",
      amp: interpolate(walkT, [0, 0.12, 0.86, 1], [0.4, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
    aExpr = "tired";
    aLook = 6;
  } else if (f < 570) {
    // Drops onto couch compressing cushion 4px, stays slumped holding phone in Act 2
    aX = SPLIT_METRICS.charACouchX;
    aAnchor = "pelvis";
    const dropT = interpolate(f, [124, 148], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const baseCouch = transitionPoseWithCraft(
      STICKMAN_POSES.exhausted,
      STICKMAN_POSES.slumpCouch,
      dropT,
      { anticipation: 0.05, overshoot: 0.06, armLag: 0.08 }
    );
    aPose = applyCharacterLife(baseCouch, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: aSpeak > 0.05 ? "talk_calm" : "wheeze_exhausted",
      gestureIntensity: f >= 270 ? 0.55 : 0.9,
      speakingIntensity: aSpeak,
      seated: true,
      energy: 0.62,
    });
    aExpr = f < 270 ? "tired" : "deadpan";
    aIcon = f >= 124 && f < 260 ? "sweat" : "none";
    aShowPhone = f >= 280;
    aPhoneGlow = f >= 280 ? 0.45 : 0;
    aPulse = bouncePulse(f, 128, 12);
  } else if (f < 1320) {
    // Act 3-4: Slouched deeper tapping delivery app repeatedly (f700, f810, f875) -> buried in boxes!
    aX = SPLIT_METRICS.charACouchX - (f >= 920 ? 18 : 0); // crowded slightly left by box fortress!
    aAnchor = "pelvis";
    aShowPhone = f < 1060;

    const tapActive =
      bouncePulse(f, TIMELINE.phoneTap1Frame - 4, 18) +
      bouncePulse(f, TIMELINE.phoneTap2Frame - 4, 16) +
      bouncePulse(f, TIMELINE.phoneTap3Frame - 4, 16);
    aPhoneGlow = f < 1060 ? 0.5 + Math.min(0.5, tapActive * 0.6) : 0;

    const tapPoseT = interpolate(f, [585, 625], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const basePhone = transitionPoseWithCraft(
      STICKMAN_POSES.slumpCouch,
      STICKMAN_POSES.phoneTap,
      tapPoseT,
      { anticipation: 0.05, overshoot: 0.04 }
    );
    const tapJabPose: StickmanPose = {
      ...basePhone,
      frontUpperArm: basePhone.frontUpperArm + tapActive * 12,
      frontForearm: basePhone.frontForearm - tapActive * 16,
      headTilt: basePhone.headTilt + tapActive * 4,
    };

    aPose = applyCharacterLife(tapJabPose, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 7,
      gesture:
        aSpeak > 0.05
          ? "talk_calm"
          : f >= 940
            ? "fidget_impatient"
            : "wheeze_exhausted",
      gestureIntensity: f >= 1080 ? 0.45 : 0.85,
      speakingIntensity: aSpeak,
      seated: true,
      energy: f >= 940 ? 0.95 : 0.65,
      lockFrontArm: tapActive > 0.05,
    });

    if (f < 718) {
      aExpr = "tired";
      aLook = 8;
    } else if (f < 760) {
      aExpr = "calm"; // brief lazy relief on 1st delivery!
      aLook = 14;
    } else if (f < 925) {
      aExpr = "deadpan"; // zoned out tapping autopilot
      aLook = 12;
    } else {
      aExpr = "confused"; // uneasy watching boxes & balance drop to $0
      aIcon = "sweat";
      aLook = 18;
      aStrain = interpolate(f, [950, 1030], [0.2, 0.72], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
    aPulse = Math.max(tapActive * 0.45, boxImpactWave * 0.55);
  } else {
    // Act 5-7: Stands up off couch -> turns empty pockets out in SHOCK -> slumps defeated under BROKE!
    const standT = interpolate(f, [1320, 1352], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    aX = lerp(SPLIT_METRICS.charACouchX - 18, 285, easing.easeOutCubic(standT));
    aAnchor = standT >= 0.45 ? "ground" : "pelvis";

    const isShockPhase = f < 1445;
    const defeatT = interpolate(f, [1445, 1485], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    const baseStand = isShockPhase
      ? transitionPoseWithCraft(
          STICKMAN_POSES.slumpCouch,
          STICKMAN_POSES.shockEmpty,
          standT,
          { anticipation: 0.08, overshoot: 0.07, armLag: 0.08 }
        )
      : transitionPoseWithCraft(
          STICKMAN_POSES.shockEmpty,
          STICKMAN_POSES.exhausted,
          defeatT * 0.62,
          { anticipation: 0.04, overshoot: 0.04 }
        );

    aPose = applyCharacterLife(baseStand, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: isShockPhase
        ? aSpeak > 0.05
          ? "talk_enthusiastic"
          : "none"
        : "wheeze_exhausted",
      gestureIntensity: isShockPhase ? 0.75 : 0.7,
      speakingIntensity: aSpeak,
      seated: false,
      energy: isShockPhase ? 1.1 : 0.55,
      weightShift: isShockPhase ? 0.5 : 0.35,
    });

    aExpr = isShockPhase ? "shocked" : "sad";
    aIcon = isShockPhase ? "exclamation" : f >= 1512 ? "sigh" : "none";
    aLook = isShockPhase ? 22 : 12;
    aPulse = Math.max(
      bouncePulse(f, 1345, 12),
      bouncePulse(f, TIMELINE.brokeStampFrame, 12)
    );
  }

  // =========================================================================
  // 5. CHARACTER B (BOTTOM — HOME COOK, accessory="glasses", accentSuccess)
  // =========================================================================
  let bX: number = SPLIT_METRICS.charBStartX;
  const bAnchor: "ground" | "pelvis" = "ground";
  let bPose: StickmanPose = STICKMAN_POSES.idle;
  let bExpr: StickmanExpression = "tired";
  let bIcon: StickmanHeadIcon = "none";
  let bLook = 10;
  let bPulse = 0;
  let bShowBowl = false;

  if (f < 124) {
    // Act 1: Walks in equally tired from x: 160 -> 340
    const walkT = interpolate(f, [0, 114], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    bX = lerp(160, SPLIT_METRICS.charBStartX, walkT);
    bPose = computeExpressiveWalk(Math.abs(bX - 160), {
      stepLengthPx: 72,
      style: "tired",
      amp: interpolate(walkT, [0, 0.12, 0.86, 1], [0.4, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
    bExpr = "tired";
    bLook = 8;
  } else if (f < 270) {
    // Sighs briefly, then looks calmly toward stove pan with resolve!
    bX = SPLIT_METRICS.charBStartX;
    const resolveT = interpolate(f, [185, 225], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const baseResolve = transitionPoseWithCraft(
      STICKMAN_POSES.exhausted,
      STICKMAN_POSES.idle,
      resolveT,
      { anticipation: 0.05, overshoot: 0.05 }
    );
    bPose = applyCharacterLife(baseResolve, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 13,
      gesture: bSpeak > 0.05 ? "talk_calm" : "listen_attentive",
      gestureIntensity: 0.8,
      speakingIntensity: bSpeak,
      energy: 0.82,
      weightShift: 0.55,
    });
    bExpr = f < 195 ? "tired" : "focused";
    bLook = 14;
  } else if (f < 570) {
    // Act 2: Steps to stove (x: 340 -> 410), stirs & executes crisp pan flip toss at f448!
    const stepT = interpolate(f, [270, 310], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    bX = lerp(SPLIT_METRICS.charBStartX, SPLIT_METRICS.charBStoveX, stepT);

    if (f < 310) {
      bPose = computeExpressiveWalk(
        Math.abs(bX - SPLIT_METRICS.charBStartX),
        { stepLengthPx: 68, style: "normal", amp: 0.85 }
      );
    } else {
      const stirWave = Math.sin((f - 310) * 0.16) * 8;
      const panPose: StickmanPose = {
        ...STICKMAN_POSES.panFlip,
        frontUpperArm:
          STICKMAN_POSES.panFlip.frontUpperArm + stirWave + flipWave1 * 28,
        frontForearm:
          STICKMAN_POSES.panFlip.frontForearm - stirWave * 0.6 + flipWave1 * 18,
        torsoLean: STICKMAN_POSES.panFlip.torsoLean - flipWave1 * 8,
        hipOffsetY: STICKMAN_POSES.panFlip.hipOffsetY + flipWave1 * 5,
      };
      bPose = applyCharacterLife(panPose, {
        frame: f,
        fps: EPISODE_FPS,
        seed: 13,
        gesture: bSpeak > 0.05 ? "talk_calm" : "none",
        gestureIntensity: 0.7,
        speakingIntensity: bSpeak,
        energy: 1.0,
        weightShift: 0.65,
        lockFrontArm: flipWave1 > 0.05,
      });
    }
    bExpr = f >= TIMELINE.panFlipFrame ? "excited" : "focused";
    bIcon = f >= TIMELINE.panFlipFrame ? "spark" : "none";
    bLook = 14;
    bPulse = bouncePulse(f, TIMELINE.panFlipFrame, 12);
  } else if (f < 1080) {
    // Act 3 (dimmed background): Calm rhythmic cooking stir (alive, never frozen!)
    bX = SPLIT_METRICS.charBStoveX;
    const calmStir = Math.sin(f * 0.11) * 7;
    bPose = applyCharacterLife(
      {
        ...STICKMAN_POSES.panFlip,
        frontUpperArm: STICKMAN_POSES.panFlip.frontUpperArm + calmStir,
        frontForearm: STICKMAN_POSES.panFlip.frontForearm - calmStir * 0.5,
      },
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 13,
        gesture: "listen_attentive",
        gestureIntensity: 0.55,
        energy: 0.78,
        weightShift: 0.45,
      }
    );
    bExpr = "warm";
    bLook = 12;
  } else if (f < 1320) {
    // Act 4: Plates Week 4 dinner, holds warm bowl glancing proudly toward $480 meter, enjoys bite!
    bX = SPLIT_METRICS.charBStoveX - 18;
    bShowBowl = f >= 1110;
    const eatT = interpolate(f, [1095, 1130], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const baseEat = transitionPoseWithCraft(
      STICKMAN_POSES.panFlip,
      STICKMAN_POSES.eatBowl,
      eatT,
      { anticipation: 0.06, overshoot: 0.05, armLag: 0.08 }
    );
    const biteWave = bouncePulse(f, 1265, 28);
    bPose = applyCharacterLife(
      {
        ...baseEat,
        frontForearm: baseEat.frontForearm + biteWave * 16,
        headTilt: baseEat.headTilt + biteWave * 5,
      },
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 13,
        gesture: bSpeak > 0.05 ? "talk_calm" : "calm_present",
        gestureIntensity: 0.72,
        speakingIntensity: bSpeak,
        energy: 0.85,
        weightShift: 0.55,
        lockFrontArm: biteWave > 0.05,
      }
    );
    bExpr = f >= TIMELINE.panChime2Frame ? "proud" : "warm";
    bIcon = f >= TIMELINE.panChime2Frame ? "spark" : "none";
    bLook = 16;
    bPulse = bouncePulse(f, TIMELINE.panChime2Frame, 12);
  } else {
    // Act 5-7: Relaxed proud posture beside clean kitchen & tall Mint $480 meter!
    bX = SPLIT_METRICS.charBStoveX - 30;
    bShowBowl = false;
    const proudT = interpolate(f, [1320, 1365], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const baseProud = transitionPoseWithCraft(
      STICKMAN_POSES.eatBowl,
      STICKMAN_POSES.introvertCalmStand,
      proudT,
      { anticipation: 0.05, overshoot: 0.05 }
    );
    const approveNod = bouncePulse(f, TIMELINE.savedStampFrame, 24) * 7;
    bPose = applyCharacterLife(
      { ...baseProud, headTilt: baseProud.headTilt + approveNod },
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 13,
        gesture: "calm_present",
        gestureIntensity: 0.85,
        energy: 0.8,
        weightShift: 0.55,
      }
    );
    bExpr = "proud";
    bIcon = f >= TIMELINE.savedStampFrame ? "spark" : "none";
    bLook = 14;
    bPulse = bouncePulse(f, TIMELINE.savedStampFrame, 12);
  }

  // Entry pop & head nod accent for active speaker
  if (activeBubble?.speaker === "delivery") {
    aPulse = Math.max(aPulse, speakCadence.entryPulse);
    aPose = { ...aPose, headTilt: aPose.headTilt + speakCadence.headNodDeg };
  } else if (activeBubble?.speaker === "cook") {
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
    topCash,
    bottomCash,
    boxCount,
    boxImpactWave,
    topMeterShudder,
    act1MeterPulse,
    couchCompressionPx,
    topWindowProgress,
    bottomWindowProgress,
    stoveBurnerGlow,
    steamIntensity,
    panFlipAngleDeg,
    foodTossArc,
    showPlatedMeal,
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
      showPhone: aShowPhone,
      phoneGlow: aPhoneGlow,
      showBowl: false,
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
      showPhone: false,
      phoneGlow: 0,
      showBowl: bShowBowl,
    },
  };
};
