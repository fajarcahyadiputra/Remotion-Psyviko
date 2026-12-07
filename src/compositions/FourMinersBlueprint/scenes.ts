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
  BLUEPRINT_LAYOUT,
  EPISODE_FPS,
  metersToX,
  TIMELINE,
  type MinerId,
} from "./timeline";

export type MinerStatusTag =
  | ""
  | "SETTLED"
  | "QUIT"
  | "CRASHED"
  | "REACHED";

export interface MinerState {
  id: MinerId;
  /** Physical distance dug along tunnel (0..100m) */
  meters: number;
  /** Excavated right rock face X coordinate */
  wallX: number;
  /** Character X position inside tunnel */
  charX: number;
  anchorMode: "ground" | "pelvis";
  facing: "left" | "right";
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  headLookTarget: number;
  strainLevel: number;
  actionPulse: number;
  speakingIntensity: number;
  /** Focus opacity: 1.0 active, 0.42 dimmed non-focus */
  laneOpacity: number;
  statusTag: MinerStatusTag;
  /** Shovel state: held in hand, leaning on wall, dropped on floor, or hidden */
  toolMode: "held" | "wall" | "dropped" | "none";
  /** Timber support beams installed at exact meter marks (e.g., [12, 20, 40, 60, 80]) */
  beamMeters: number[];
  /** Lantern intensity (0 = broken/out, 1 = steady) */
  lanternGlow: number;
  /** Rock chip burst pulse (0..1) */
  digBurst: number;
}

export interface FourMinersSceneState {
  storyFrame: number;
  miners: Record<MinerId, MinerState>;
  /** Talent crate compression (0..3px) when sitting */
  talentCrateComp: number;
  /** Talent small gem state ("wall" | "held") */
  talentGemMode: "wall" | "held";
  /** Obsession ceiling crack progress (0..1) and collapse rubble progress (0..1) */
  obsessionCrackProgress: number;
  obsessionCollapseProgress: number;
  /** Discipline 100m breakthrough diamond radiance (0..1) */
  diamondBreakProgress: number;
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

/** Procedural rhythmic digging swing pose layered with forearm lag */
const makeDigPose = (
  frame: number,
  speed: number,
  seed: number,
  amp = 1,
  speakingIntensity = 0
): { pose: StickmanPose; burst: number } => {
  const p = frame * speed + seed;
  const swing = Math.sin(p);
  const swingLag = Math.sin(p - 0.55);
  const strike = Math.pow(Math.max(0, Math.sin(p + 0.3)), 4);
  const base: StickmanPose = {
    ...STICKMAN_POSES.digSwing,
    torsoLean: STICKMAN_POSES.digSwing.torsoLean + swing * 9 * amp,
    headTilt: STICKMAN_POSES.digSwing.headTilt + swingLag * 4 * amp,
    frontUpperArm: STICKMAN_POSES.digSwing.frontUpperArm + swing * 24 * amp,
    frontForearm: STICKMAN_POSES.digSwing.frontForearm - swingLag * 16 * amp,
    backUpperArm: STICKMAN_POSES.digSwing.backUpperArm + swing * 18 * amp,
    backForearm: STICKMAN_POSES.digSwing.backForearm - swingLag * 12 * amp,
    frontShin: STICKMAN_POSES.digSwing.frontShin - Math.max(0, swing) * 6 * amp,
  };
  return {
    pose: applyCharacterLife(base, {
      frame,
      fps: EPISODE_FPS,
      seed,
      gesture: speakingIntensity > 0.05 ? "talk_calm" : "none",
      speakingIntensity,
      energy: Math.min(1.5, speed * 5.5),
      weightShift: 0.45,
      lockFrontArm: true,
    }),
    burst: strike * amp,
  };
};

export const computeFourMinersScene = (
  rawFrame: number
): FourMinersSceneState => {
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  // Active SpeechBubble lip-sync cadence
  const activeBubble = getActiveSpeechBubble(f);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame: f,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 17,
        pace:
          activeBubble.lane === "obsession" || activeBubble.lane === "motivation"
            ? "fast"
            : "calm",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const getSpeak = (id: MinerId) =>
    activeBubble?.lane === id ? speakCadence.speakingIntensity : 0;

  // =========================================================================
  // 1. FOCUS LANE OPACITY (Active = 1.0, Non-Focus = 0.42, All = 1.0 in Act 1 & 6)
  // =========================================================================
  const computeLaneOpacity = (id: MinerId): number => {
    if (f < 288 || f >= 1656) return 1.0;
    const activeLane: MinerId =
      f < 576
        ? "talent"
        : f < 816
          ? "motivation"
          : f < 1056
            ? "obsession"
            : "discipline";
    const transitionStarts = [288, 576, 816, 1056, 1656];
    const nearest = transitionStarts.reduce((acc, s) =>
      f >= s ? s : acc
    , 0);
    const prevLane: MinerId | "all" =
      nearest === 288
        ? "all"
        : nearest === 576
          ? "talent"
          : nearest === 816
            ? "motivation"
            : nearest === 1056
              ? "obsession"
              : "discipline";
    const t = interpolate(f, [nearest, nearest + 28], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const fromOp = prevLane === "all" || prevLane === id ? 1.0 : 0.42;
    const toOp = activeLane === id ? 1.0 : 0.42;
    return lerp(fromOp, toOp, t);
  };

  // =========================================================================
  // 2. LANE 1 — DISCIPLINE (Steady 0m -> 100m with Timber Beams every 20m!)
  // =========================================================================
  let discMeters = 0;
  if (f < 100) {
    discMeters = interpolate(f, [0, 100], [0, 3], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 288) {
    discMeters = interpolate(f, [100, 288], [3, 15], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 1056) {
    discMeters = interpolate(f, [288, 1056], [15, 52], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 1392) {
    discMeters = interpolate(f, [1056, 1392], [52, 95], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < TIMELINE.diamondBreakthroughFrame) {
    discMeters = interpolate(
      f,
      [1392, TIMELINE.diamondBreakthroughFrame],
      [95, 99],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else {
    discMeters = 100;
  }

  const discBeams: number[] = [];
  if (discMeters >= 12) discBeams.push(10);
  if (discMeters >= 24) discBeams.push(24);
  if (discMeters >= 42) discBeams.push(42);
  if (discMeters >= 62) discBeams.push(60);
  if (discMeters >= 80) discBeams.push(80);

  const discWallX = metersToX(discMeters);
  const discSpeak = getSpeak("discipline");
  const installingBeam =
    (f >= 210 && f <= 245) ||
    (f >= 1110 && f <= 1146) ||
    (f >= 1200 && f <= 1236);
  const diamondBreakProgress = interpolate(
    f,
    [TIMELINE.diamondBreakthroughFrame, TIMELINE.diamondBreakthroughFrame + 28],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  let discPose: StickmanPose;
  let discBurst = 0;
  let discExpr: StickmanExpression = "focused";
  let discIcon: StickmanHeadIcon = "none";
  let discCharX = Math.max(152, discWallX - 36);
  let discTool: MinerState["toolMode"] = "held";
  let discPulse = bouncePulse(f, TIMELINE.diamondBreakthroughFrame, 14);

  if (f >= TIMELINE.diamondBreakthroughFrame + 16) {
    // Steps calmly into glowing 100m diamond vault & stands proud!
    const stepT = interpolate(
      f,
      [TIMELINE.diamondBreakthroughFrame + 16, TIMELINE.diamondBreakthroughFrame + 60],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    discCharX = lerp(654, 704, easing.easeOutCubic(stepT));
    discPose = applyCharacterLife(
      transitionPoseWithCraft(
        STICKMAN_POSES.digSwing,
        STICKMAN_POSES.victoryStand,
        stepT,
        { anticipation: 0.04, overshoot: 0.05 }
      ),
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 5,
        gesture: "calm_present",
        energy: 0.82,
        weightShift: 0.45,
      }
    );
    discExpr = "proud";
    discIcon = f < 1656 ? "spark" : "none";
    discTool = "wall";
  } else if (installingBeam) {
    discPose = applyCharacterLife(STICKMAN_POSES.installBeam, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 5,
      gesture: discSpeak > 0.05 ? "talk_calm" : "none",
      speakingIntensity: discSpeak,
      energy: 0.85,
      lockFrontArm: true,
    });
    discExpr = "warm";
    discTool = "none";
  } else if (f < 80) {
    // Ready raise before synchronized opening strike at f=120
    const readyT = interpolate(f, [0, 75], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    discPose = applyCharacterLife(
      transitionPoseWithCraft(STICKMAN_POSES.idle, STICKMAN_POSES.digSwing, readyT),
      { frame: f, fps: EPISODE_FPS, seed: 5, energy: 0.85 }
    );
  } else {
    const dig = makeDigPose(f, 0.14, 5, 0.9, discSpeak);
    discPose = dig.pose;
    discBurst = dig.burst;
    discExpr = f >= 1056 ? "warm" : "focused";
  }

  // =========================================================================
  // 3. LANE 2 — MOTIVATION (Sprints fast 0m -> 72m, burns out, drops shovel & walks away!)
  // =========================================================================
  let motMeters = 0;
  if (f < 100) {
    motMeters = interpolate(f, [0, 100], [0, 4], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 288) {
    motMeters = interpolate(f, [100, 288], [4, 28], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 576) {
    motMeters = interpolate(f, [288, 576], [28, 36], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < TIMELINE.motivationExhaustFrame) {
    motMeters = interpolate(
      f,
      [576, TIMELINE.motivationExhaustFrame],
      [36, 72],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      }
    );
  } else {
    motMeters = 72;
  }

  const motWallX = metersToX(motMeters);
  const motSpeak = getSpeak("motivation");
  let motCharX = Math.max(152, motWallX - 36);
  let motFacing: "left" | "right" = "right";
  let motPose: StickmanPose;
  let motBurst = 0;
  let motExpr: StickmanExpression = "excited";
  let motIcon: StickmanHeadIcon = "none";
  let motTool: MinerState["toolMode"] = "held";
  let motStrain = 0;
  let motPulse = 0;

  if (f < 80) {
    const readyT = interpolate(f, [0, 75], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    motPose = applyCharacterLife(
      transitionPoseWithCraft(STICKMAN_POSES.idle, STICKMAN_POSES.digSwing, readyT),
      { frame: f, fps: EPISODE_FPS, seed: 11, energy: 1.15 }
    );
  } else if (f < TIMELINE.motivationExhaustFrame) {
    const dig = makeDigPose(f, 0.24, 11, 1.15, motSpeak);
    motPose = dig.pose;
    motBurst = dig.burst;
    motExpr = "excited";
  } else if (f < 768) {
    // Runs out of energy -> drops shovel on groundY!
    const dropT = interpolate(f, [TIMELINE.motivationExhaustFrame, 756], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    motPose = applyCharacterLife(
      transitionPoseWithCraft(
        STICKMAN_POSES.digSwing,
        STICKMAN_POSES.exhausted,
        dropT * 0.72
      ),
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 11,
        gesture: "wheeze_exhausted",
        energy: 0.6,
      }
    );
    motExpr = "tired";
    motIcon = "sweat";
    motTool = f >= TIMELINE.motivationShovelDropFrame ? "dropped" : "held";
    motStrain = 0.65;
    motPulse = bouncePulse(f, TIMELINE.motivationExhaustFrame, 12);
  } else {
    // Turns around and walks defeated back left away from the 100m diamonds!
    motFacing = "left";
    motTool = "dropped";
    const walkBackDist = interpolate(f, [768, 1900], [0, 290], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    motCharX = Math.max(190, motWallX - 44 - walkBackDist);
    const stillWalking = f < 1860;
    motPose = stillWalking
      ? computeExpressiveWalk(walkBackDist, {
          stepLengthPx: 54,
          style: "tired",
          amp: 0.78,
        })
      : applyCharacterLife(STICKMAN_POSES.exhausted, {
          frame: f,
          fps: EPISODE_FPS,
          seed: 11,
          gesture: "wheeze_exhausted",
          energy: 0.5,
        });
    motExpr = "sad";
    motIcon = f < 1056 ? "sigh" : "none";
  }

  // =========================================================================
  // 4. LANE 3 — OBSESSION (Furious dig 0m -> 84m with ZERO beams after 20m -> COLLAPSE!)
  // =========================================================================
  let obsMeters = 0;
  if (f < 100) {
    obsMeters = interpolate(f, [0, 100], [0, 4], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 288) {
    obsMeters = interpolate(f, [100, 288], [4, 26], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 816) {
    obsMeters = interpolate(f, [288, 816], [26, 44], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < TIMELINE.obsessionCollapseFrame) {
    obsMeters = interpolate(
      f,
      [816, TIMELINE.obsessionCollapseFrame],
      [44, 84],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      }
    );
  } else {
    obsMeters = 84;
  }

  const obsWallX = metersToX(obsMeters);
  const obsSpeak = getSpeak("obsession");
  const obsessionCrackProgress = interpolate(
    f,
    [840, TIMELINE.obsessionCollapseFrame - 6],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const obsessionCollapseProgress = interpolate(
    f,
    [TIMELINE.obsessionCollapseFrame - 6, TIMELINE.obsessionCollapseFrame + 6],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.in(Easing.cubic),
    }
  );

  let obsCharX = Math.max(152, obsWallX - 38);
  let obsPose: StickmanPose;
  let obsBurst = 0;
  let obsExpr: StickmanExpression = "strained";
  let obsIcon: StickmanHeadIcon = "none";
  let obsTool: MinerState["toolMode"] = "held";
  let obsStrain = 0;
  let obsPulse = 0;

  if (f < 80) {
    const readyT = interpolate(f, [0, 75], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    obsPose = applyCharacterLife(
      transitionPoseWithCraft(STICKMAN_POSES.idle, STICKMAN_POSES.digSwing, readyT),
      { frame: f, fps: EPISODE_FPS, seed: 19, energy: 1.25 }
    );
  } else if (f < TIMELINE.obsessionCollapseFrame) {
    const dig = makeDigPose(f, 0.3, 19, 1.22, obsSpeak);
    obsPose = dig.pose;
    obsBurst = dig.burst;
    obsExpr = f >= 840 ? "panicked" : "strained";
    obsIcon = f >= 860 ? "exclamation" : f >= 816 ? "anger_vein" : "none";
    obsStrain = f >= 816 ? 0.8 : 0.25;
  } else {
    // Recoils left & falls kneeling in shock before rubble pile!
    const fallT = interpolate(
      f,
      [TIMELINE.obsessionCollapseFrame - 2, TIMELINE.obsessionCollapseFrame + 10],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    obsCharX = lerp(obsWallX - 38, obsWallX - 118, easing.easeOutCubic(fallT));
    obsPose = applyCharacterLife(
      transitionPoseWithCraft(
        STICKMAN_POSES.digSwing,
        STICKMAN_POSES.kneelExhausted,
        fallT,
        { anticipation: 0.04, overshoot: 0.06 }
      ),
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 19,
        gesture: "wheeze_exhausted",
        energy: 0.62,
      }
    );
    obsExpr = f < 1060 ? "shocked" : "tired";
    obsIcon = f < 1056 ? "exclamation" : "sigh";
    obsTool = "dropped";
    obsStrain = f < 1060 ? 0.55 : 0.1;
    obsPulse = bouncePulse(f, TIMELINE.obsessionCollapseFrame, 14);
  }

  // =========================================================================
  // 5. LANE 4 — TALENT (Finds 1 small gem at 22m, rests shovel, sits on crate!)
  // =========================================================================
  let talMeters = 0;
  if (f < 100) {
    talMeters = interpolate(f, [0, 100], [0, 3], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < 288) {
    talMeters = interpolate(f, [100, 288], [3, 18], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f < TIMELINE.talentGemPopFrame) {
    talMeters = interpolate(f, [288, TIMELINE.talentGemPopFrame], [18, 22], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else {
    talMeters = 22;
  }

  const talWallX = metersToX(talMeters); // 283px at 22m
  const talSpeak = getSpeak("talent");
  const talentGemMode: "wall" | "held" =
    f >= TIMELINE.talentGemPopFrame ? "held" : "wall";
  const talSitSpring =
    f >= 412
      ? spring({
          frame: f - 412,
          fps: EPISODE_FPS,
          config: { damping: 14, stiffness: 180, mass: 0.9 },
        })
      : 0;
  const talentCrateComp = talSitSpring * 3.0;

  let talCharX = Math.max(152, talWallX - 34);
  let talAnchor: "ground" | "pelvis" = "ground";
  let talPose: StickmanPose;
  let talBurst = 0;
  let talExpr: StickmanExpression = "smug";
  let talIcon: StickmanHeadIcon = "none";
  let talTool: MinerState["toolMode"] = "held";
  let talPulse = bouncePulse(f, TIMELINE.talentGemPopFrame, 12);

  if (f < 80) {
    const readyT = interpolate(f, [0, 75], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    talPose = applyCharacterLife(
      transitionPoseWithCraft(STICKMAN_POSES.idle, STICKMAN_POSES.digSwing, readyT),
      { frame: f, fps: EPISODE_FPS, seed: 29, energy: 0.9 }
    );
    talExpr = "warm";
  } else if (f < TIMELINE.talentGemPopFrame) {
    const dig = makeDigPose(f, 0.16, 29, 0.85, talSpeak);
    talPose = dig.pose;
    talBurst = dig.burst;
    talExpr = "smug";
  } else if (f < 412) {
    // Pops 1 gem into hand & steps neatly onto wooden crate at x=235!
    const backT = interpolate(f, [TIMELINE.talentGemPopFrame, 412], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    });
    talCharX = lerp(talWallX - 34, BLUEPRINT_LAYOUT.talentCrateX, backT);
    talPose = applyCharacterLife(STICKMAN_POSES.holding, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 29,
      energy: 0.9,
      lockFrontArm: true,
    });
    talExpr = "smug";
    talIcon = "spark";
    talTool = f >= 395 ? "wall" : "held";
  } else {
    // Seated comfortably on wooden crate (seatY = 1380) smugly admiring 1 small gem!
    talCharX = BLUEPRINT_LAYOUT.talentCrateX;
    talAnchor = "pelvis";
    talTool = "wall";
    const admireOsc = Math.sin(f * 0.08) * 6;
    talPose = applyCharacterLife(
      {
        ...STICKMAN_POSES.admireGem,
        frontForearm: STICKMAN_POSES.admireGem.frontForearm + admireOsc,
      },
      {
        frame: f,
        fps: EPISODE_FPS,
        seed: 29,
        gesture: talSpeak > 0.05 ? "talk_calm" : "listen_attentive",
        speakingIntensity: talSpeak,
        seated: true,
        energy: 0.72,
        lockFrontArm: true,
      }
    );
    talExpr = "smug";
    talIcon = f < 560 ? "spark" : "none";
  }

  // Apply conversational head nod + entry pop to active speaker
  const applySpeakBump = (m: MinerState): MinerState => {
    if (activeBubble?.lane !== m.id) return m;
    return {
      ...m,
      actionPulse: Math.max(m.actionPulse, speakCadence.entryPulse),
      pose: {
        ...m.pose,
        headTilt: m.pose.headTilt + speakCadence.headNodDeg * 0.7,
      },
    };
  };

  const miners: Record<MinerId, MinerState> = {
    discipline: applySpeakBump({
      id: "discipline",
      meters: Math.round(discMeters),
      wallX: discWallX,
      charX: discCharX,
      anchorMode: "ground",
      facing: "right",
      pose: discPose,
      expression: discExpr,
      headIcon: discIcon,
      headLookTarget: 10,
      strainLevel: 0,
      actionPulse: discPulse,
      speakingIntensity: discSpeak,
      laneOpacity: computeLaneOpacity("discipline"),
      statusTag: discMeters >= 100 ? "REACHED" : "",
      toolMode: discTool,
      beamMeters: discBeams,
      lanternGlow: 1.0,
      digBurst: discBurst,
    }),
    motivation: applySpeakBump({
      id: "motivation",
      meters: Math.round(motMeters),
      wallX: motWallX,
      charX: motCharX,
      anchorMode: "ground",
      facing: motFacing,
      pose: motPose,
      expression: motExpr,
      headIcon: motIcon,
      headLookTarget: motFacing === "left" ? -10 : 12,
      strainLevel: motStrain,
      actionPulse: motPulse,
      speakingIntensity: motSpeak,
      laneOpacity: computeLaneOpacity("motivation"),
      statusTag: f >= TIMELINE.motivationShovelDropFrame ? "QUIT" : "",
      toolMode: motTool,
      beamMeters: [
        ...(motMeters >= 15 ? [12] : []),
        ...(motMeters >= 34 ? [30] : []),
      ], // stops maintaining beams mid-sprint
      lanternGlow: f >= TIMELINE.motivationExhaustFrame ? 0.35 : 0.95,
      digBurst: motBurst,
    }),
    obsession: applySpeakBump({
      id: "obsession",
      meters: Math.round(obsMeters),
      wallX: obsWallX,
      charX: obsCharX,
      anchorMode: "ground",
      facing: "right",
      pose: obsPose,
      expression: obsExpr,
      headIcon: obsIcon,
      headLookTarget: f >= TIMELINE.obsessionCollapseFrame ? 16 : 14,
      strainLevel: obsStrain,
      actionPulse: obsPulse,
      speakingIntensity: obsSpeak,
      laneOpacity: computeLaneOpacity("obsession"),
      statusTag: f >= TIMELINE.obsessionCollapseFrame ? "CRASHED" : "",
      toolMode: obsTool,
      beamMeters: obsMeters >= 14 ? [14] : [], // ZERO beams after 25m -> collapse!
      lanternGlow: f >= TIMELINE.obsessionCollapseFrame ? 0.0 : 0.85,
      digBurst: obsBurst,
    }),
    talent: applySpeakBump({
      id: "talent",
      meters: Math.round(talMeters),
      wallX: talWallX,
      charX: talCharX,
      anchorMode: talAnchor,
      facing: "right",
      pose: talPose,
      expression: talExpr,
      headIcon: talIcon,
      headLookTarget: 6,
      strainLevel: 0,
      actionPulse: talPulse,
      speakingIntensity: talSpeak,
      laneOpacity: computeLaneOpacity("talent"),
      statusTag: f >= 412 ? "SETTLED" : "",
      toolMode: talTool,
      beamMeters: talMeters >= 10 ? [10] : [],
      lanternGlow: 0.78,
      digBurst: talBurst,
    }),
  };

  return {
    storyFrame: f,
    miners,
    talentCrateComp,
    talentGemMode,
    obsessionCrackProgress,
    obsessionCollapseProgress,
    diamondBreakProgress,
  };
};
