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
import { EPISODE_FPS, STAGE_LAYOUT, TIMELINE } from "./timeline";

export interface CharacterRenderState {
  visible: boolean;
  opacity: number;
  x: number;
  y: number;
  anchorMode: "ground" | "pelvis";
  facing: "left" | "right";
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  headLookTarget: number;
  strainLevel: number;
  actionPulse: number;
  elevationPx: number;
}

export interface IntrovertSceneState {
  /** Logical frame (wraps back to Act 1 start after clean canvas pause at f2115) */
  storyFrame: number;
  batteryPct: number;
  /** Elapsed minutes after 8:00 PM (0 = 8:00 PM, 240 = 12:00 AM) */
  clockMinutes: number;
  clockLabel: string;
  /** TimeOfDayWindow progress (0.48 warm dusk -> 1.0 starry midnight) */
  windowProgress: number;
  /** Overhead warm lamp radial glow intensity (0 -> 0.14) */
  lampGlowOpacity: number;
  /** Bench cushion compression on left & right seats (0..3px) */
  benchCompressionLeft: number;
  benchCompressionRight: number;
  /** LoungeCup state: held by introvert or resting calmly on side table */
  cupState: "held" | "placing" | "table";
  cupPlaceProgress: number;
  /** ConversationAura mode */
  auraMode: "none" | "stress" | "warm";
  auraIntensity: number;
  /** SocialBatteryMeter world coordinates (guaranteed zero overlap with bubbles) */
  batteryMeterPos: { x: number; y: number };
  /** Character states */
  introvert: CharacterRenderState;
  guest1: CharacterRenderState;
  guest2: CharacterRenderState;
  deepListener: CharacterRenderState;
}

const formatClockTime = (minutesFromEightPm: number): string => {
  const totalMins = Math.round(minutesFromEightPm);
  const totalFromNoon = 8 * 60 + totalMins; // 8:00 PM = 480
  const hour24 = Math.floor(totalFromNoon / 60) % 24;
  const mins = totalFromNoon % 60;
  const isAm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const suffix = isAm ? "AM" : "PM";
  return `${hour12}:${mins.toString().padStart(2, "0")} ${suffix}`;
};

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

export const computeSceneState = (rawFrame: number): IntrovertSceneState => {
  // During f2115..f2160 loop fade-in, smoothly display clean Act 1 initial state (8:00 PM, 85%)
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const groundY = STAGE_LAYOUT.groundY;
  const seatY = STAGE_LAYOUT.loungeBench.seatY;

  // =========================================================================
  // 1. SOCIAL BATTERY PERCENTAGE (85 -> 58 -> 24 -> 8 -> 25 -> 100)
  // =========================================================================
  let batteryPct = 85;
  if (f < 210) {
    batteryPct = 85;
  } else if (f < 480) {
    batteryPct = interpolate(f, [210, 248], [85, 58], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  } else if (f < 840) {
    batteryPct = interpolate(f, [480, 525], [58, 24], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  } else if (f < 1240) {
    batteryPct = interpolate(f, [840, 878], [24, 8], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  } else if (f < 1340) {
    batteryPct = interpolate(f, [1240, 1305], [8, 25], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  } else {
    batteryPct = interpolate(f, [1340, 1560], [25, 100], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });
  }

  // =========================================================================
  // 2. CLOCK & WINDOW PROGRESSION (8:00 PM -> 12:00 AM)
  // =========================================================================
  let clockMinutes = 0; // 8:00 PM
  if (f >= 300 && f < 660) {
    clockMinutes = interpolate(f, [300, 380], [0, 15], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 660 && f < 1020) {
    clockMinutes = interpolate(f, [660, 740], [15, 30], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1020 && f < 1320) {
    clockMinutes = interpolate(f, [1020, 1100], [30, 35], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1320 && f < 1650) {
    // Time-lapse rush across 3 deep hours (8:35 PM -> 11:30 PM)
    clockMinutes = interpolate(f, [1340, 1630], [35, 210], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
  } else if (f >= 1650) {
    clockMinutes = interpolate(f, [1650, 1715], [210, 240], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  }

  // Dusk at 8:00-8:35 PM (0.48..0.58), transitions cleanly into starry night sky (>= 0.80) by 9:15 PM (f1460!)
  const windowProgress = interpolate(
    clockMinutes,
    [0, 35, 65, 160, 240],
    [0.48, 0.56, 0.82, 0.96, 1.0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  // =========================================================================
  // 3. OVERHEAD WARM LAMP & BENCH CUSHION SPRINGS
  // =========================================================================
  const lampGlowOpacity = interpolate(f, [1085, 1270], [0, 0.14], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  const leftSitSpring =
    f >= TIMELINE.introvertSitFrame
      ? spring({
          frame: f - TIMELINE.introvertSitFrame,
          fps: EPISODE_FPS,
          config: { damping: 14, stiffness: 180, mass: 0.9 },
        })
      : 0;
  const benchCompressionLeft = leftSitSpring * 3.0;

  const rightSitSpring =
    f >= TIMELINE.deepListenerSitFrame
      ? spring({
          frame: f - TIMELINE.deepListenerSitFrame,
          fps: EPISODE_FPS,
          config: { damping: 16, stiffness: 160, mass: 0.9 },
        })
      : 0;
  const benchCompressionRight = rightSitSpring * 2.5;

  // =========================================================================
  // 4. LOUNGE CUP & CONVERSATION AURA
  // =========================================================================
  const cupPlaceProgress = interpolate(
    f,
    [TIMELINE.cupPlaceFrame, TIMELINE.cupPlaceFrame + 28],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );
  const cupState: "held" | "placing" | "table" =
    cupPlaceProgress <= 0.01
      ? "held"
      : cupPlaceProgress >= 0.99
        ? "table"
        : "placing";

  // Stress aura during small-talk drains; warm calm aura after deep question
  let auraMode: "none" | "stress" | "warm" = "none";
  let auraIntensity = 0;
  if (f >= 145 && f <= 255) {
    auraMode = "stress";
    auraIntensity = interpolate(f, [145, 175, 225, 255], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 415 && f <= 545) {
    auraMode = "stress";
    auraIntensity = interpolate(f, [415, 445, 505, 545], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 820 && f <= 910) {
    auraMode = "stress";
    auraIntensity = interpolate(f, [820, 845, 880, 910], [0, 0.85, 0.85, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 1225) {
    auraMode = "warm";
    auraIntensity = interpolate(f, [1225, 1300], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  }

  // =========================================================================
  // 5. INTROVERT (PROTAGONIST — accessory="glasses")
  // =========================================================================
  let introvertX: number = STAGE_LAYOUT.standingZone.introvertX;
  let introvertY: number = groundY;
  let introvertAnchor: "ground" | "pelvis" = "ground";
  let introvertFacing: "left" | "right" = "right";
  let introvertPose: StickmanPose = STICKMAN_POSES.standAwkward;
  let introvertExpr: StickmanExpression = "neutral";
  let introvertIcon: StickmanHeadIcon = "none";
  let introvertLook = 0;
  let introvertStrain = 0;
  let introvertPulse = 0;

  if (f < 170) {
    // Standing awkwardly hugging cup before small talk shock hits
    introvertX = STAGE_LAYOUT.standingZone.introvertX;
    introvertPose = STICKMAN_POSES.standAwkward;
    introvertExpr = f >= 125 ? "strained" : "neutral";
    introvertIcon = f >= 138 ? "sweat" : "none";
    introvertStrain = f >= 135 ? 0.28 : 0;
  } else if (f < TIMELINE.act1End) {
    // Stiff defensive step back during Guest 1's weather talk
    const stepT = interpolate(f, [170, 212], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    introvertX = lerp(
      STAGE_LAYOUT.standingZone.introvertX,
      STAGE_LAYOUT.standingZone.introvertBackX,
      stepT
    );
    introvertPose = interpolatePose(
      STICKMAN_POSES.standAwkward,
      STICKMAN_POSES.stepBackStiff,
      stepT
    );
    introvertExpr = "strained";
    introvertIcon = "sweat";
    introvertStrain = 0.45;
    introvertPulse = bouncePulse(f, TIMELINE.drain1Frame, 12);
  } else if (f < TIMELINE.act2End) {
    // Act 2: Trapped in standing small talk escalation, sweating & glancing left at EXIT
    introvertX = STAGE_LAYOUT.standingZone.introvertBackX;
    const tenseT = interpolate(f, [300, 355], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    introvertPose = interpolatePose(
      STICKMAN_POSES.stepBackStiff,
      STICKMAN_POSES.standAwkward,
      tenseT
    );
    introvertExpr = f >= 475 ? "pain" : "strained";
    introvertIcon = "sweat";
    introvertStrain = f >= 475 ? 0.78 : 0.48;
    // Glances anxiously left toward ExitDoor after battery crashes
    introvertLook = interpolate(f, [500, 535], [0, -24], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    introvertPulse = bouncePulse(f, TIMELINE.drain2Frame, 14);
  } else if (f < TIMELINE.introvertSitFrame) {
    // Act 3: Tired zero-slip walk from standing zone (368) to LoungeBench left seat (585)
    const walkT = interpolate(
      f,
      [TIMELINE.walkToBenchStart, TIMELINE.introvertSitFrame - 6],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.quad),
      }
    );
    introvertX = lerp(
      STAGE_LAYOUT.standingZone.introvertBackX,
      STAGE_LAYOUT.loungeBench.introvertSeatX,
      walkT
    );
    const dist = Math.abs(introvertX - STAGE_LAYOUT.standingZone.introvertBackX);
    const walkPhase = (dist / 78) * Math.PI;
    const walkAmp = interpolate(walkT, [0, 0.14, 0.84, 1], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    introvertPose = computeWalkCyclePose(walkPhase, {
      style: "tired",
      amp: walkAmp,
    });
    introvertExpr = "tired";
    introvertIcon = "sweat";
    introvertStrain = 0.55;
  } else if (f < 1095) {
    // Act 3 -> early Act 4: Slumped on LoungeBench facing LEFT toward EXIT door
    introvertX = STAGE_LAYOUT.loungeBench.introvertSeatX;
    introvertY = seatY + benchCompressionLeft;
    introvertAnchor = "pelvis";
    introvertFacing = "left";
    introvertPose = STICKMAN_POSES.sitSlumpBench;
    introvertExpr = f >= 920 ? "sad" : "tired";
    introvertIcon = f < 915 ? "sweat" : "none";
    introvertLook = -14; // staring wistfully toward EXIT door
    introvertPulse = bouncePulse(f, TIMELINE.introvertSitFrame, 14);
  } else if (f < TIMELINE.act5Start) {
    // Act 4 Turning Point: Deep Listener asks real question -> turns right & leans in!
    introvertX = STAGE_LAYOUT.loungeBench.introvertSeatX;
    introvertY = seatY + benchCompressionLeft;
    introvertAnchor = "pelvis";
    introvertFacing = "right";
    const perkT = interpolate(f, [1195, 1255], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    introvertPose = interpolatePose(
      STICKMAN_POSES.sitSlumpBench,
      STICKMAN_POSES.sitLeanIn,
      perkT
    );
    introvertExpr = f >= 1220 ? "calm" : "neutral";
    introvertIcon = f >= 1225 ? "spark" : "none";
    introvertLook = 6;
    introvertPulse = bouncePulse(f, TIMELINE.breathRingFrame, 14);
  } else {
    // Act 5 & Act 6 & Act 7: Expressive animated storytelling on bench (100% flow!)
    introvertX = STAGE_LAYOUT.loungeBench.introvertSeatX;
    introvertY = seatY + benchCompressionLeft;
    introvertAnchor = "pelvis";
    introvertFacing = "right";
    const talkPhase = (f - TIMELINE.act5Start) * 0.12;
    const gestureWave = Math.sin(talkPhase);
    const gestureWave2 = Math.cos(talkPhase * 0.78);
    const baseTalk = STICKMAN_POSES.talkAnimated;
    introvertPose = {
      ...baseTalk,
      torsoLean: baseTalk.torsoLean + Math.sin(talkPhase * 0.5) * 2.5,
      headTilt: baseTalk.headTilt + Math.cos(talkPhase * 0.6) * 3,
      frontUpperArm: baseTalk.frontUpperArm + gestureWave * 16,
      frontForearm: baseTalk.frontForearm + gestureWave2 * 14,
      backUpperArm: baseTalk.backUpperArm - gestureWave * 12,
      backForearm: baseTalk.backForearm + gestureWave * 10,
    };
    introvertExpr = f >= TIMELINE.act6Start ? "calm" : "focused";
    introvertIcon = "spark";
    introvertLook = 4;
    introvertPulse = bouncePulse(f, TIMELINE.chargeFullFrame, 14);
  }

  // =========================================================================
  // 6. GUEST 1 (accessory="cap") — Small talk 1, then ambient background -> exits
  // =========================================================================
  let g1Visible = true;
  let g1Opacity = 1;
  let g1X = 720;
  let g1Facing: "left" | "right" = "left";
  let g1Pose: StickmanPose = STICKMAN_POSES.chatCasual;
  let g1Expr: StickmanExpression = "smug";

  if (f < 96) {
    // Walks in calmly from right to x = 515
    const t = interpolate(f, [10, 96], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    g1X = lerp(740, STAGE_LAYOUT.standingZone.guest1StopX, t);
    const dist = Math.abs(g1X - 740);
    g1Pose = computeWalkCyclePose((dist / 80) * Math.PI, {
      style: "normal",
      amp: interpolate(t, [0, 0.12, 0.85, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
    g1Facing = "left";
  } else if (f < TIMELINE.act1End) {
    // Chatting casually in Act 1
    g1X = STAGE_LAYOUT.standingZone.guest1StopX;
    g1Facing = "left";
    const wave = Math.sin((f - 120) * 0.16);
    g1Pose = {
      ...STICKMAN_POSES.chatCasual,
      frontUpperArm: STICKMAN_POSES.chatCasual.frontUpperArm + wave * 12,
      frontForearm: STICKMAN_POSES.chatCasual.frontForearm - wave * 8,
    };
  } else if (f < 370) {
    // Steps back smoothly to background left-center near CocktailTable
    const t = interpolate(f, [300, 370], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    g1X = lerp(STAGE_LAYOUT.standingZone.guest1StopX, 212, t);
    g1Opacity = lerp(1, 0.45, t);
    g1Facing = "left";
    g1Pose = computeWalkCyclePose((Math.abs(g1X - 552) / 80) * Math.PI, {
      style: "normal",
      amp: interpolate(t, [0, 0.15, 0.85, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
  } else if (f < 1380) {
    // Ambient background chatting quietly near cocktail table (non-focused dim)
    g1X = 212;
    g1Facing = "right";
    g1Opacity = f >= 660 ? 0.38 : 0.45;
    g1Pose = STICKMAN_POSES.idle;
    g1Expr = "neutral";
  } else if (f < 1470) {
    // Walks calmly out through ExitDoor during Act 5 time-lapse
    const t = interpolate(f, [1380, 1460], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    g1X = lerp(212, 138, t);
    g1Facing = "left";
    g1Opacity = interpolate(t, [0, 0.65, 1], [0.38, 0.3, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    g1Pose = computeWalkCyclePose((Math.abs(g1X - 212) / 76) * Math.PI, {
      style: "normal",
      amp: 0.9,
    });
  } else {
    g1Visible = false;
    g1Opacity = 0;
  }

  // =========================================================================
  // 7. GUEST 2 (accessory="none") — Small talk 2 escalation, then exits
  // =========================================================================
  let g2Visible = f >= 305 && f < 1510;
  let g2Opacity = 1;
  let g2X = 760;
  let g2Facing: "left" | "right" = "left";
  let g2Pose: StickmanPose = STICKMAN_POSES.chatCasual;
  let g2Expr: StickmanExpression = "smug";

  if (f >= 305 && f < 385) {
    const t = interpolate(f, [305, 385], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    });
    g2X = lerp(760, STAGE_LAYOUT.standingZone.guest2StopX, t);
    g2Opacity = interpolate(t, [0, 0.2], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    g2Pose = computeWalkCyclePose((Math.abs(g2X - 760) / 80) * Math.PI, {
      style: "confident",
      amp: interpolate(t, [0, 0.14, 0.85, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
  } else if (f >= 385 && f < TIMELINE.act2End) {
    g2X = STAGE_LAYOUT.standingZone.guest2StopX;
    const wave = Math.sin((f - 390) * 0.18);
    g2Pose = {
      ...STICKMAN_POSES.chatCasual,
      frontUpperArm: STICKMAN_POSES.chatCasual.frontUpperArm + wave * 15,
      frontForearm: STICKMAN_POSES.chatCasual.frontForearm - wave * 10,
    };
  } else if (f >= TIMELINE.act2End && f < 745) {
    // Drifts back toward Guest 1 near CocktailTable (x: 340)
    const t = interpolate(f, [660, 745], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    g2X = lerp(STAGE_LAYOUT.standingZone.guest2StopX, 325, t);
    g2Opacity = lerp(1, 0.38, t);
    g2Facing = "left";
    g2Pose = computeWalkCyclePose((Math.abs(g2X - 542) / 80) * Math.PI, {
      style: "normal",
      amp: interpolate(t, [0, 0.14, 0.85, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
  } else if (f >= 745 && f < 1410) {
    g2X = 325;
    g2Facing = "left";
    g2Opacity = 0.38;
    g2Pose = STICKMAN_POSES.idle;
    g2Expr = "neutral";
  } else if (f >= 1410 && f < 1510) {
    const t = interpolate(f, [1410, 1500], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    g2X = lerp(325, 138, t);
    g2Facing = "left";
    g2Opacity = interpolate(t, [0, 0.7, 1], [0.38, 0.28, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    g2Pose = computeWalkCyclePose((Math.abs(g2X - 325) / 76) * Math.PI, {
      style: "normal",
      amp: 0.9,
    });
  } else {
    g2Visible = false;
    g2Opacity = 0;
  }

  // =========================================================================
  // 8. DEEP LISTENER (accessory="scarf") — Enters Act 4, warm attentive anchor
  // =========================================================================
  let dlVisible = f >= TIMELINE.deepListenerEnterStart;
  let dlOpacity = 1;
  let dlX = 885;
  let dlY = groundY;
  let dlAnchor: "ground" | "pelvis" = "ground";
  let dlPose: StickmanPose = STICKMAN_POSES.idle;
  let dlPulse = 0;

  if (f >= TIMELINE.deepListenerEnterStart && f < TIMELINE.deepListenerSitFrame) {
    const t = interpolate(
      f,
      [TIMELINE.deepListenerEnterStart, TIMELINE.deepListenerSitFrame - 5],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.out(Easing.cubic),
      }
    );
    dlX = lerp(885, STAGE_LAYOUT.loungeBench.deepListenerSeatX, t);
    dlOpacity = interpolate(t, [0, 0.25], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    dlPose = computeWalkCyclePose((Math.abs(dlX - 885) / 76) * Math.PI, {
      style: "normal",
      amp: interpolate(t, [0, 0.16, 0.84, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
  } else if (f >= TIMELINE.deepListenerSitFrame) {
    dlX = STAGE_LAYOUT.loungeBench.deepListenerSeatX;
    dlY = seatY + benchCompressionRight;
    dlAnchor = "pelvis";
    // Subtle attentive head nod while listening in Acts 5-6
    const nod =
      f >= TIMELINE.act5Start ? Math.sin((f - TIMELINE.act5Start) * 0.085) * 4.5 : 0;
    dlPose = {
      ...STICKMAN_POSES.listenWarm,
      headTilt: STICKMAN_POSES.listenWarm.headTilt + nod,
    };
    dlPulse = bouncePulse(f, TIMELINE.deepListenerSitFrame, 12);
  }

  // =========================================================================
  // 8B. LIVE DIALOGUE INTERACTIVITY (Speaker & Listener Micro-Reactions)
  // =========================================================================
  const activeBubble = getActiveSpeechBubble(f);
  const bubbleLocal = activeBubble ? f - activeBubble.startFrame : -1;
  const speakBounce =
    activeBubble && bubbleLocal >= 0 && bubbleLocal <= 10
      ? Math.sin((bubbleLocal / 10) * Math.PI) * 0.65
      : 0;
  const speakNod = activeBubble ? Math.sin(bubbleLocal * 0.28) * 3.8 : 0;
  const speakGesture = activeBubble ? Math.sin(bubbleLocal * 0.24) * 11 : 0;

  // Apply speaker/listener liveliness dynamically without disturbing grounded legs
  if (activeBubble) {
    if (activeBubble.target === "introvert") {
      introvertPulse = Math.max(introvertPulse, speakBounce);
      introvertPose = {
        ...introvertPose,
        headTilt: introvertPose.headTilt + speakNod,
        frontForearm: introvertPose.frontForearm + speakGesture * 0.45,
      };
      // Deep Listener nods warmly whenever Introvert talks on the bench
      if (f >= TIMELINE.deepListenerSitFrame) {
        dlPose = {
          ...dlPose,
          headTilt: dlPose.headTilt + Math.sin(bubbleLocal * 0.16) * 4.5,
        };
      }
    } else if (activeBubble.target === "guest1") {
      g1Pose = {
        ...g1Pose,
        headTilt: g1Pose.headTilt + speakNod * 0.9,
        frontUpperArm: g1Pose.frontUpperArm + speakGesture * 0.6,
      };
      // Introvert stiffens slightly while listening to small talk
      introvertPose = {
        ...introvertPose,
        torsoLean: introvertPose.torsoLean - 2.5,
      };
    } else if (activeBubble.target === "guest2") {
      g2Pose = {
        ...g2Pose,
        headTilt: g2Pose.headTilt + speakNod * 0.9,
        frontUpperArm: g2Pose.frontUpperArm + speakGesture * 0.7,
      };
      introvertPose = {
        ...introvertPose,
        torsoLean: introvertPose.torsoLean - 3,
      };
    } else if (activeBubble.target === "deepListener") {
      dlPulse = Math.max(dlPulse, speakBounce);
      dlPose = {
        ...dlPose,
        headTilt: dlPose.headTilt + speakNod * 0.85,
        frontUpperArm: dlPose.frontUpperArm + 14 + speakGesture * 0.6,
        frontForearm: dlPose.frontForearm + 8 - speakGesture * 0.35,
      };
      // Introvert leans gently forward listening intently to Deep Listener
      if (f >= 1200) {
        introvertPose = {
          ...introvertPose,
          torsoLean: introvertPose.torsoLean + 3.5,
        };
      }
    }
  }

  // =========================================================================
  // 9. SOCIAL BATTERY METER POSITION (Clean open wall space, ZERO overlap with guests/table/bubbles)
  // =========================================================================
  const batteryMeterPos =
    f < TIMELINE.walkToBenchStart
      ? { x: introvertX - 88, y: 1030 }
      : {
          x: interpolate(
            f,
            [TIMELINE.walkToBenchStart, TIMELINE.introvertSitFrame],
            [STAGE_LAYOUT.standingZone.introvertBackX - 88, 434],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          ),
          y: interpolate(
            f,
            [TIMELINE.walkToBenchStart, TIMELINE.introvertSitFrame],
            [1030, 1096],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          ),
        };

  return {
    storyFrame: f,
    batteryPct,
    clockMinutes,
    clockLabel: formatClockTime(clockMinutes),
    windowProgress,
    lampGlowOpacity,
    benchCompressionLeft,
    benchCompressionRight,
    cupState,
    cupPlaceProgress,
    auraMode,
    auraIntensity,
    batteryMeterPos,
    introvert: {
      visible: true,
      opacity: 1,
      x: introvertX,
      y: introvertY,
      anchorMode: introvertAnchor,
      facing: introvertFacing,
      pose: introvertPose,
      expression: introvertExpr,
      headIcon: introvertIcon,
      headLookTarget: introvertLook,
      strainLevel: introvertStrain,
      actionPulse: introvertPulse,
      elevationPx: 0,
    },
    guest1: {
      visible: g1Visible,
      opacity: g1Opacity,
      x: g1X,
      y: groundY,
      anchorMode: "ground",
      facing: g1Facing,
      pose: g1Pose,
      expression: g1Expr,
      headIcon: "none",
      headLookTarget: 0,
      strainLevel: 0,
      actionPulse: 0,
      elevationPx: 0,
    },
    guest2: {
      visible: g2Visible,
      opacity: g2Opacity,
      x: g2X,
      y: groundY,
      anchorMode: "ground",
      facing: g2Facing,
      pose: g2Pose,
      expression: g2Expr,
      headIcon: "none",
      headLookTarget: 0,
      strainLevel: 0,
      actionPulse: 0,
      elevationPx: 0,
    },
    deepListener: {
      visible: dlVisible,
      opacity: dlOpacity,
      x: dlX,
      y: dlY,
      anchorMode: dlAnchor,
      facing: "left",
      pose: dlPose,
      expression: "calm",
      headIcon: "none",
      headLookTarget: -4,
      strainLevel: 0,
      actionPulse: dlPulse,
      elevationPx: 0,
    },
  };
};
