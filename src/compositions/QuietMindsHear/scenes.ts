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
  computeImpactActionPose,
  computeSpeakingCadence,
  transitionPoseWithCraft,
  type GestureStyle,
} from "../../lib/characterMotion";
import { easing, lerp } from "../../lib/timing";
import { getActiveSpeechBubble } from "./cues";
import { BOARDROOM_LAYOUT, EPISODE_FPS, TIMELINE } from "./timeline";

export interface BoardroomCharState {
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
  speakingIntensity: number;
}

export interface ColleagueState {
  x: number;
  facing: "left" | "right";
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  headLookTarget: number;
  speakingIntensity: number;
}

export interface QuietMindsSceneState {
  storyFrame: number;
  loudWords: number;
  introvertWords: number;
  solvedPct: number;
  /** Sunbeam & daylight window shift (0.08 crisp morning -> 0.30 bright midday) */
  windowProgress: number;
  /** Chair cushion compressions */
  leftChairComp: number;
  rightChairComp: number;
  /** ProblemKnotProp state */
  knotDropYOffset: number;
  knotScale: number;
  /** 0 = messy red/navy knot, 1 = clean Cobalt SolvedCube (morphs f1380..f1394) */
  knotSolveProgress: number;
  /** PatternConnectCue visibility above Introvert (Act 4) */
  patternCueProgress: number;
  /** PrecisionSolutionProp state */
  solutionMode: "hidden" | "held" | "placed";
  /** Characters */
  loudOne: BoardroomCharState;
  introvert: BoardroomCharState;
  colleagues: [ColleagueState, ColleagueState, ColleagueState];
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

export const computeQuietMindsScene = (
  rawFrame: number
): QuietMindsSceneState => {
  // Loop reset back to crisp Act 1 initial state during f2010..f2040
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const {
    groundY,
    seatY,
    loudChairX,
    loudStandX,
    introvertChairX,
    introvertPlaceX,
    introvertStandX,
    colleaguesX,
  } = BOARDROOM_LAYOUT;

  // =========================================================================
  // 0. ACTIVE DIALOGUE LIP-SYNC & SPEAKING CADENCE (Reusable characterMotion!)
  // =========================================================================
  const activeBubble = getActiveSpeechBubble(f);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame: f,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 17,
        pace:
          activeBubble.speaker === "loudOne"
            ? "fast"
            : activeBubble.speaker === "introvert"
              ? "calm"
              : "normal",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const loudSpeak =
    activeBubble?.speaker === "loudOne" ? speakCadence.speakingIntensity : 0;
  const intSpeak =
    activeBubble?.speaker === "introvert" ? speakCadence.speakingIntensity : 0;

  // =========================================================================
  // 1. REAL-WORLD METRICS (tabular-nums)
  // =========================================================================
  let loudWords = 0;
  if (f < 270) {
    loudWords = Math.round(
      interpolate(f, [90, 265], [0, 48], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f < 570) {
    loudWords = Math.round(
      interpolate(f, [270, 520], [48, 115], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else if (f < 915) {
    loudWords = Math.round(
      interpolate(f, [570, 720, 895], [115, 280, 610], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    );
  } else {
    loudWords = 610;
  }

  const introvertWords =
    f < 1110
      ? 0
      : Math.round(
          interpolate(f, [1110, 1160], [0, 3], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        );

  const solvedPct =
    f < TIMELINE.solutionLandFrame
      ? 0
      : Math.round(
          interpolate(
            f,
            [TIMELINE.solutionLandFrame, TIMELINE.solutionMorphEndFrame],
            [0, 100],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: easing.easeOutCubic,
            }
          )
        );

  // Subtle daylight window progression (bright Swiss office morning -> midday sun shift)
  const windowProgress = interpolate(f, [0, 1818], [0.08, 0.3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // =========================================================================
  // 2. PROBLEM KNOT & SOLUTION PROPS
  // =========================================================================
  const knotDropYOffset = interpolate(
    f,
    [0, TIMELINE.knotDropFrame],
    [-160, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );

  let knotScale = 1.0;
  if (f >= 140 && f < 600) {
    knotScale = interpolate(f, [140, 260], [1.0, 1.14], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 600 && f < 760) {
    knotScale = interpolate(f, [600, 650], [1.14, 1.35], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutBack,
    });
  } else if (f >= 760 && f < 890) {
    knotScale = interpolate(f, [760, 845], [1.35, 1.52], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f >= 890) {
    knotScale = interpolate(f, [890, 925], [1.52, 1.65], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutBack,
    });
  }

  const knotSolveProgress = interpolate(
    f,
    [TIMELINE.solutionLandFrame, TIMELINE.solutionMorphEndFrame],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );

  // PatternConnectCue above Introvert head during Act 4 (f1075..f1240)
  const patternCueProgress =
    f >= 1070 && f <= 1250
      ? interpolate(f, [1070, 1110, 1215, 1250], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const solutionMode: "hidden" | "held" | "placed" =
    f < 1100
      ? "hidden"
      : f < TIMELINE.solutionLandFrame
        ? "held"
        : "placed";

  // Chair compressions
  const loudSlumpSpring =
    f >= 912
      ? spring({
          frame: f - 912,
          fps: EPISODE_FPS,
          config: { damping: 14, stiffness: 170, mass: 0.9 },
        })
      : 0;
  const leftChairComp = loudSlumpSpring * 4.0;
  const rightChairComp = f < 1235 ? 3.0 : 0;

  // =========================================================================
  // 3. THE LOUD ONE (Left — Expressive Pitch -> Smug Mock -> Frantic -> Shocked!)
  // =========================================================================
  let loudX: number = loudStandX;
  let loudY: number = groundY;
  let loudAnchor: "ground" | "pelvis" = "ground";
  let loudPose: StickmanPose = STICKMAN_POSES.loudTableSlam;
  let loudExpr: StickmanExpression = "excited";
  let loudIcon: StickmanHeadIcon = "none";
  let loudLook = 10;
  let loudStrain = 0;
  let loudPulse = 0;

  if (f < 40) {
    // Jumps up from left chair with anticipation + crisp impact table slam at f20!
    const stepT = interpolate(f, [0, 16], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    loudX = lerp(loudChairX + 20, loudStandX, stepT);
    const slam = computeImpactActionPose({
      frame: f,
      impactFrame: TIMELINE.knotDropFrame,
      readyPose: STICKMAN_POSES.enterRoom,
      impactPose: STICKMAN_POSES.loudTableSlam,
      windupFrames: 12,
      recoilFrames: 18,
    });
    loudPose = slam.pose;
    loudExpr = "excited";
    loudLook = 14;
    loudPulse = slam.actionPulse;
  } else if (f < 330) {
    // Act 1: Enthusiastic pitching with overlapping forearm lag & energetic leg weight-bounce!
    loudX = loudStandX;
    loudPose = applyCharacterLife(STICKMAN_POSES.waveLoud, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 5,
      gesture: "talk_enthusiastic",
      gestureIntensity: 1.05,
      speakingIntensity: loudSpeak,
      energy: 1.25,
      weightShift: 0.85,
    });
    loudExpr = f < 260 ? "excited" : "smug";
    loudLook = 10;
  } else if (f < 570) {
    // Act 2: Anticipation -> overshoot transition into smug mocking point + rhythmic jab!
    loudX = loudStandX;
    const pointT = interpolate(f, [330, 362], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const basePoint = transitionPoseWithCraft(
      STICKMAN_POSES.chatCasual,
      STICKMAN_POSES.loudPointMock,
      pointT,
      { anticipation: 0.1, overshoot: 0.08, armLag: 0.1 }
    );
    loudPose = applyCharacterLife(basePoint, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 5,
      gesture: pointT >= 0.85 ? "point_emphasize" : "none",
      gestureIntensity: 1.0,
      speakingIntensity: loudSpeak,
      energy: 1.05,
      weightShift: 0.7,
    });
    loudExpr = f >= 472 && f <= 548 ? "annoyed" : "smug";
    loudLook = 14;
  } else if (f < 902) {
    // Act 3: Escalating noise — 3-phase table slams at f600 & f890 + frantic arm flailing & stomp!
    loudX = loudStandX;
    const inSlam1 = f >= 584 && f <= 622;
    const inSlam2 = f >= 874 && f <= 902;

    if (inSlam1) {
      const slam = computeImpactActionPose({
        frame: f,
        impactFrame: TIMELINE.loudSlam1Frame,
        readyPose: STICKMAN_POSES.waveLoud,
        impactPose: STICKMAN_POSES.loudTableSlam,
        windupFrames: 14,
        recoilFrames: 20,
      });
      loudPose = slam.pose;
      loudPulse = slam.actionPulse;
    } else if (inSlam2) {
      const slam = computeImpactActionPose({
        frame: f,
        impactFrame: TIMELINE.loudPeakStrainFrame,
        readyPose: STICKMAN_POSES.waveLoud,
        impactPose: STICKMAN_POSES.loudTableSlam,
        windupFrames: 14,
        recoilFrames: 12,
      });
      loudPose = slam.pose;
      loudPulse = slam.actionPulse;
    } else {
      loudPose = applyCharacterLife(STICKMAN_POSES.waveLoud, {
        frame: f,
        fps: EPISODE_FPS,
        seed: 5,
        gesture: "talk_frantic",
        gestureIntensity: 1.12,
        speakingIntensity: loudSpeak,
        energy: 1.42,
        weightShift: 0.95,
      });
    }
    loudExpr = f >= 760 ? "panicked" : "strained";
    loudIcon = f >= 700 && f < 820 ? "anger_vein" : "sweat";
    loudLook = 12;
    loudStrain = interpolate(f, [580, 890], [0.35, 0.88], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else {
    // Collapses wheezing into left office chair -> JOLTS SHOCKED when knot solves at f1380!
    const slumpT = interpolate(f, [902, 926], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    loudX = lerp(loudStandX, loudChairX, easing.easeOutCubic(slumpT));
    loudY = slumpT >= 0.65 ? seatY + leftChairComp : groundY;
    loudAnchor = slumpT >= 0.65 ? "pelvis" : "ground";

    // Shocked upright jolt right as SolvedCube snaps in (f1380..f1535)
    const isShockedWindow =
      f >= TIMELINE.solutionLandFrame && f < 1535;
    const shockJolt = isShockedWindow
      ? interpolate(
          f,
          [TIMELINE.solutionLandFrame, TIMELINE.solutionLandFrame + 10, 1500, 1535],
          [0, 1, 0.85, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

    const baseSlump: StickmanPose = {
      ...STICKMAN_POSES.loudWheezeSlump,
      torsoLean: STICKMAN_POSES.loudWheezeSlump.torsoLean + shockJolt * 16,
      headTilt: STICKMAN_POSES.loudWheezeSlump.headTilt - shockJolt * 18,
      frontUpperArm:
        STICKMAN_POSES.loudWheezeSlump.frontUpperArm + shockJolt * 24,
      frontForearm:
        STICKMAN_POSES.loudWheezeSlump.frontForearm + shockJolt * 38,
    };

    loudPose = applyCharacterLife(baseSlump, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 5,
      gesture: isShockedWindow ? "none" : "wheeze_exhausted",
      gestureIntensity: f >= 1535 ? 0.65 : 1.0,
      seated: true,
      energy: 0.58,
    });
    loudExpr = isShockedWindow
      ? "shocked"
      : f >= 1535
        ? "sad"
        : "tired";
    loudIcon = isShockedWindow
      ? "exclamation"
      : f < 1180
        ? "sweat"
        : "sigh";
    loudLook = isShockedWindow ? 18 : 6;
    loudStrain = f < 1380 ? 0.72 : 0.15;
    loudPulse = bouncePulse(f, TIMELINE.solutionLandFrame, 12);
  }

  // =========================================================================
  // 4. THE INTROVERT (Right — Calm Focused -> Skeptical -> Eureka -> Quiet Triumph!)
  // =========================================================================
  let intX: number = introvertChairX;
  let intY: number = seatY + rightChairComp;
  let intAnchor: "ground" | "pelvis" = "pelvis";
  const intFacing: "left" | "right" = "left";
  let intPose: StickmanPose = STICKMAN_POSES.introvertSitObserve;
  let intExpr: StickmanExpression = "focused";
  let intIcon: StickmanHeadIcon = "none";
  let intLook = -10;
  let intPulse = 0;

  if (f < 1030) {
    // Acts 1-3: Calmly seated observing with subtle attentive breathing & skeptical poise
    intX = introvertChairX;
    intY = seatY + rightChairComp;
    intAnchor = "pelvis";
    const leanExtra = interpolate(f, [750, 860], [0, 8], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const observeBase: StickmanPose = {
      ...STICKMAN_POSES.introvertSitObserve,
      torsoLean: STICKMAN_POSES.introvertSitObserve.torsoLean + leanExtra,
    };
    const isMocked = f >= 360 && f < 470;
    const isReplying = f >= 470 && f <= 555;
    intPose = applyCharacterLife(observeBase, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 11,
      gesture: isReplying
        ? "talk_calm"
        : isMocked
          ? "listen_skeptical"
          : "listen_attentive",
      gestureIntensity: 0.9,
      speakingIntensity: intSpeak,
      seated: true,
      energy: 0.72,
    });
    intExpr = isReplying ? "warm" : isMocked ? "skeptical" : "focused";
    intLook = -14;
  } else if (f < 1235) {
    // Act 4: Deep calm breath -> Pattern connects -> Holds PrecisionSolutionProp calmly!
    intX = introvertChairX;
    intY = seatY + rightChairComp;
    intAnchor = "pelvis";
    const liftT = interpolate(f, [1085, 1138], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const breathSwell =
      f >= 1050 && f <= 1110
        ? Math.sin(((f - 1050) / 60) * Math.PI) * -4.5
        : 0;
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.introvertSitObserve,
      STICKMAN_POSES.introvertBreathConnect,
      liftT,
      { anticipation: 0.06, overshoot: 0.04, armLag: 0.08 }
    );
    intPose = applyCharacterLife(
      { ...base, torsoLean: base.torsoLean + breathSwell },
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 11,
        gesture: intSpeak > 0.05 ? "talk_calm" : "listen_attentive",
        gestureIntensity: 0.75,
        speakingIntensity: intSpeak,
        seated: true,
        energy: 0.78,
        lockFrontArm: f >= 1100, // keep Cobalt key block rock-steady once held!
      }
    );
    intExpr = f < 1098 ? "calm" : f < 1165 ? "proud" : "focused";
    intIcon = f >= 1085 && f <= 1225 ? "spark" : "none";
    intLook = -8;
    intPulse = bouncePulse(f, TIMELINE.introvertBreathFrame, 14);
  } else if (f < 1290) {
    // Rises smoothly onto groundY = 1380 with anticipation knee dip while carrying key block
    const riseT = interpolate(f, [1235, 1278], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    intX = lerp(introvertChairX, 778, easing.easeOutCubic(riseT));
    intY = groundY;
    intAnchor = "ground";
    intPose = transitionPoseWithCraft(
      STICKMAN_POSES.holding,
      STICKMAN_POSES.enterRoom,
      riseT * 0.42,
      { anticipation: 0.1, overshoot: 0.04, armLag: 0.06 }
    );
    intExpr = "focused";
    intLook = -10;
  } else if (f < 1360) {
    // Walks calmly across floor (x: 778 -> 650) with expressive zero-slip walk cycle
    const walkT = interpolate(f, [1290, 1356], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    intX = lerp(778, introvertPlaceX, walkT);
    intY = groundY;
    intAnchor = "ground";
    intPose = computeExpressiveWalk(Math.abs(intX - 778), {
      stepLengthPx: 76,
      style: "carry",
      amp: interpolate(walkT, [0, 0.14, 0.84, 1], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    });
    intExpr = "focused";
    intLook = -12;
  } else if (f < 1475) {
    // Leans forward smoothly with anticipation + places PrecisionSolutionProp onto center knot at f1380!
    intX = introvertPlaceX;
    intY = groundY;
    intAnchor = "ground";
    const placeT = interpolate(f, [1356, TIMELINE.solutionLandFrame], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const recoverT = interpolate(f, [1415, 1472], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const basePlace =
      f < 1415
        ? transitionPoseWithCraft(
            STICKMAN_POSES.holding,
            STICKMAN_POSES.introvertPlaceSolution,
            placeT,
            { anticipation: 0.08, overshoot: 0.05, armLag: 0.08 }
          )
        : transitionPoseWithCraft(
            STICKMAN_POSES.introvertPlaceSolution,
            STICKMAN_POSES.introvertCalmStand,
            recoverT,
            { anticipation: 0.05, overshoot: 0.05, armLag: 0.08 }
          );
    intPose = applyCharacterLife(basePlace, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 11,
      gesture: f >= 1415 ? "calm_present" : "none",
      gestureIntensity: 0.6,
      energy: 0.78,
      weightShift: 0.45,
      lockFrontArm: f < TIMELINE.solutionLandFrame,
    });
    intExpr = f >= TIMELINE.solutionLandFrame ? "proud" : "focused";
    intIcon = f >= TIMELINE.solutionLandFrame ? "spark" : "none";
    intLook = -10;
    intPulse = bouncePulse(f, TIMELINE.solutionLandFrame, 14);
  } else {
    // Steps half-step back & stands composed in quiet triumph beside the solved table!
    const stepT = interpolate(f, [1475, 1525], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    intX = lerp(introvertPlaceX, introvertStandX, stepT);
    intY = groundY;
    intAnchor = "ground";
    intPose = applyCharacterLife(STICKMAN_POSES.introvertCalmStand, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 11,
      gesture: "calm_present",
      gestureIntensity: 0.85,
      energy: 0.76,
      weightShift: 0.55,
    });
    intExpr = "proud";
    intIcon = "spark";
    intLook = -12;
  }

  // =========================================================================
  // 5. 3 BACKGROUND COLLEAGUES (Rich Dynamic Moods + Arm/Head Gestures + Lip-Sync!)
  // =========================================================================
  const makeColleague = (idx: 0 | 1 | 2): ColleagueState => {
    let facing: "left" | "right" = "left";
    let look = -18;
    let expr: StickmanExpression = "warm";
    let icon: StickmanHeadIcon = "none";
    let gesture: GestureStyle = "admire_nod";
    let energy = 0.85;

    const speakerKey =
      idx === 0 ? "colleague1" : idx === 1 ? "colleague2" : "colleague3";
    const colSpeak =
      activeBubble?.speaker === speakerKey ? speakCadence.speakingIntensity : 0;

    if (f < 270) {
      // Act 1: Impressed & attentive nodding left toward Loud One
      facing = "left";
      look = -18;
      expr = idx === 0 ? "excited" : "warm";
      gesture = "admire_nod";
      energy = 0.95;
    } else if (f < 570) {
      // Act 2: Colleague #1 agrees ("Sounds bold!"), then #2/#3 glance skeptically at Introvert
      const glanceRight = idx >= 1 && f >= 420 && f <= 495;
      facing = glanceRight ? "right" : "left";
      look = glanceRight ? 16 : -18;
      expr = glanceRight ? "skeptical" : idx === 0 && f < 360 ? "excited" : "neutral";
      gesture = glanceRight
        ? "listen_skeptical"
        : colSpeak > 0.05
          ? "talk_calm"
          : "listen_attentive";
      energy = 0.82;
    } else if (f < 1020) {
      // Act 3: Escalating confusion & overwhelm ("We're totally lost...") -> exhausted!
      facing = "left";
      look = -10;
      if (f >= 780) {
        expr = "tired";
        icon = idx === 1 ? "sigh" : "none";
        gesture = "wheeze_exhausted";
        energy = 0.62;
      } else {
        expr = idx === 2 ? "strained" : "confused";
        icon = idx === 1 && f >= 660 ? "question" : "none";
        gesture = "listen_overwhelmed";
        energy = 0.95;
      }
    } else if (f < TIMELINE.solutionLandFrame) {
      // Act 4: Nearest colleagues turn curiously right as Introvert connects pattern & stands!
      const curious = (idx === 2 && f >= 1185) || (idx === 1 && f >= 1305);
      facing = curious ? "right" : "left";
      look = curious ? 18 : -8;
      expr = curious ? "warm" : "tired";
      gesture = curious ? "listen_attentive" : "wheeze_exhausted";
      energy = 0.72;
    } else {
      // Act 5-7: ALL 3 colleagues turn synchronously RIGHT in sparkling warm awe & respect!
      facing = "right";
      look = 22;
      expr = "awe";
      gesture = colSpeak > 0.05 ? "talk_calm" : "admire_nod";
      energy = 0.95;
    }

    const lifePose = applyCharacterLife(STICKMAN_POSES.colleagueSeatedTurn, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 17 + idx * 13,
      gesture,
      gestureIntensity: 0.92,
      speakingIntensity: colSpeak,
      seated: true,
      energy,
    });

    return {
      x: colleaguesX[idx],
      facing,
      pose: {
        ...lifePose,
        headTilt:
          lifePose.headTilt +
          (colSpeak > 0.05 ? speakCadence.headNodDeg * 0.7 : 0),
      },
      expression: expr,
      headIcon: icon,
      headLookTarget: look,
      speakingIntensity: colSpeak,
    };
  };

  const colleagues: [ColleagueState, ColleagueState, ColleagueState] = [
    makeColleague(0),
    makeColleague(1),
    makeColleague(2),
  ];

  // =========================================================================
  // 6. ENTRY POP & CONVERSATIONAL HEAD NOD FOR ACTIVE HERO SPEAKER
  // =========================================================================
  if (activeBubble?.speaker === "loudOne") {
    loudPulse = Math.max(loudPulse, speakCadence.entryPulse);
    loudPose = {
      ...loudPose,
      headTilt: loudPose.headTilt + speakCadence.headNodDeg,
    };
  } else if (activeBubble?.speaker === "introvert") {
    intPulse = Math.max(intPulse, speakCadence.entryPulse);
    intPose = {
      ...intPose,
      headTilt: intPose.headTilt + speakCadence.headNodDeg * 0.65,
    };
  }

  return {
    storyFrame: f,
    loudWords,
    introvertWords,
    solvedPct,
    windowProgress,
    leftChairComp,
    rightChairComp,
    knotDropYOffset,
    knotScale,
    knotSolveProgress,
    patternCueProgress,
    solutionMode,
    loudOne: {
      x: loudX,
      y: loudY,
      anchorMode: loudAnchor,
      facing: "right",
      pose: loudPose,
      expression: loudExpr,
      headIcon: loudIcon,
      headLookTarget: loudLook,
      strainLevel: loudStrain,
      actionPulse: loudPulse,
      speakingIntensity: loudSpeak,
    },
    introvert: {
      x: intX,
      y: intY,
      anchorMode: intAnchor,
      facing: intFacing,
      pose: intPose,
      expression: intExpr,
      headIcon: intIcon,
      headLookTarget: intLook,
      strainLevel: 0,
      actionPulse: intPulse,
      speakingIntensity: intSpeak,
    },
    colleagues,
  };
};
