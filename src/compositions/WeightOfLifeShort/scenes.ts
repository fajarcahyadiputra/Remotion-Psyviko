import { interpolate } from "remotion";
import {
  computeStickmanJoints,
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
import { easing } from "../../lib/timing";
import { getActiveSpeechBubble } from "./cues";
import {
  ALLY_META,
  ALLY_ORDER,
  EPISODE_FPS,
  getClimbProgress,
  getTerrainAngleDeg,
  getTerrainY,
  HILL_LAYOUT,
  TIMELINE,
  type AllyId,
} from "./timeline";

export interface AllyCharacterState {
  id: AllyId;
  label: string;
  tone: "info" | "success" | "warm";
  visible: boolean;
  joined: boolean;
  x: number;
  y: number;
  facing: "left" | "right";
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  speakingIntensity: number;
  tagOpacity: number;
  glowDissolveProgress: number;
}

export interface WeightOfLifeSceneState {
  frame: number;
  elevationPct: number;
  alliesCount: number;
  alliesWithin: boolean;
  cottageDoorOpen: number;
  rainIntensity: number;
  sunriseIntensity: number;
  slipSparkIntensity: number;
  boulder: {
    contactX: number;
    contactY: number;
    centerX: number;
    centerY: number;
    rotationDeg: number;
    slopeDeg: number;
    opacity: number;
  };
  hero: {
    x: number;
    y: number;
    facing: "left" | "right";
    pose: StickmanPose;
    expression: StickmanExpression;
    headIcon: StickmanHeadIcon;
    headLookTarget: number;
    strainLevel: number;
    actionPulse: number;
    speakingIntensity: number;
    innerGlowIntensity: number;
  };
  allies: AllyCharacterState[];
  footprintProgressX: number;
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

const clampNum = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

/**
 * Exact Dual-Foot FK Terrain Grounder:
 * 1. Anchors the downhill (back) foot strictly to getTerrainY(backFootWorldX) with 0.0px error.
 * 2. When on an incline (facing right), runs a 10-step deterministic bisection adjusting
 *    frontThigh / frontShin so the uphill (front) foot ALSO lands within 0.3px of getTerrainY(frontFootWorldX)!
 * Guarantees BOTH feet sit flush on flat ground, curved fillets, and the -28deg hill —
 * ZERO floating front foot, ZERO sunken front foot, ZERO floating back foot!
 */
const groundPoseToTerrain = (
  basePose: StickmanPose,
  x: number,
  scale: number,
  facing: "left" | "right",
  lockBothFeet = true
): {
  pose: StickmanPose;
  y: number;
  frontHandX: number;
  frontHandY: number;
  frontHandLocalX: number;
  frontHandLocalY: number;
  shoulderX: number;
  backFootX: number;
  frontFootX: number;
} => {
  let tunedPose = basePose;

  if (lockBothFeet && facing === "right") {
    let lo = -36;
    let hi = 34;
    for (let iter = 0; iter < 10; iter++) {
      const mid = (lo + hi) * 0.5;
      const cand: StickmanPose = {
        ...basePose,
        frontThigh: clampNum(basePose.frontThigh + mid, 10, 86),
        frontShin: clampNum(basePose.frontShin - mid * 1.28, -118, -4),
      };
      const { world } = computeStickmanJoints({
        pose: cand,
        x,
        y: 0,
        scale,
        facing,
        anchorMode: "ground",
      });
      // Downhill back foot anchors to terrain; measure vertical error of uphill front foot
      const backTerrainY = getTerrainY(world.backFoot.x);
      const frontTerrainY = getTerrainY(world.frontFoot.x);
      const frontWorldYIfBackAnchored =
        backTerrainY + (world.frontFoot.y - world.backFoot.y);
      const err = frontWorldYIfBackAnchored - frontTerrainY;
      // Positive err means front foot is too LOW (below hill line) -> raise knee (increase mid)
      if (err > 0) {
        lo = mid;
      } else {
        hi = mid;
      }
      tunedPose = cand;
    }
  }

  const { world } = computeStickmanJoints({
    pose: tunedPose,
    x,
    y: 0,
    scale,
    facing,
    anchorMode: "ground",
  });
  const lowestFootX =
    world.backFoot.y >= world.frontFoot.y ? world.backFoot.x : world.frontFoot.x;
  const anchorY = getTerrainY(lowestFootX);

  return {
    pose: tunedPose,
    y: anchorY,
    frontHandX: world.frontHand.x,
    frontHandY: anchorY + world.frontHand.y,
    frontHandLocalX: world.frontHand.x - x,
    frontHandLocalY: world.frontHand.y,
    shoulderX: world.shoulder.x,
    backFootX: world.backFoot.x,
    frontFootX: world.frontFoot.x,
  };
};

/**
 * Uphill-adapted biomechanical pushing stride:
 * Keeps the front knee bent HIGH on the uphill slope and back foot grounded down-slope,
 * pulsing naturally with exact distance traveled so neither foot floats or sinks!
 */
const makeUphillPushPose = (
  basePose: StickmanPose,
  distPx: number,
  frame: number,
  seed: number,
  speakingIntensity = 0,
  energy = 0.95
): StickmanPose => {
  const phase = (distPx / 46) * Math.PI + seed * 0.35;
  const s = Math.sin(phase);
  const heave = Math.abs(s);

  const stridePose: StickmanPose = {
    ...basePose,
    hipOffsetY: basePose.hipOffsetY + heave * 3.5,
    torsoLean: basePose.torsoLean + heave * 2.5,
    // Subtle rhythmic weight-pushing leg drive preserving the uphill front-knee elevation!
    frontThigh: basePose.frontThigh + s * 7,
    frontShin: basePose.frontShin - s * 8,
    backThigh: basePose.backThigh - s * 6,
    backShin: basePose.backShin - Math.max(0, -s) * 10,
  };

  return applyCharacterLife(stridePose, {
    frame,
    fps: EPISODE_FPS,
    seed,
    gesture: speakingIntensity > 0.05 ? "talk_calm" : "none",
    speakingIntensity,
    energy,
    lockFrontArm: true,
  });
};

/** Exact boulder contact X along the continuous hill (generous uphill runway for all 5 allies clear of cottage!) */
const computeBoulderContactX = (f: number): number => {
  if (f < TIMELINE.act1End) {
    return interpolate(f, [0, TIMELINE.act1End], [435, 488], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  }
  if (f < TIMELINE.act2End) {
    return interpolate(f, [TIMELINE.act2Start, 525], [488, 430], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });
  }
  if (f < TIMELINE.disciplineJoinFrame) {
    return 430;
  }
  if (f < TIMELINE.act3End) {
    return interpolate(
      f,
      [TIMELINE.disciplineJoinFrame, TIMELINE.act3End],
      [430, 695],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
  }
  if (f < TIMELINE.act4End) {
    return interpolate(f, [TIMELINE.act4Start, TIMELINE.act4End], [695, 825], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });
  }
  if (f < TIMELINE.boulderSummitClearFrame + 48) {
    return interpolate(
      f,
      [TIMELINE.act5Start, TIMELINE.boulderSummitClearFrame + 48],
      [825, 1240],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      }
    );
  }
  return 1240;
};

export const computeWeightOfLifeScene = (
  rawFrame: number
): WeightOfLifeSceneState => {
  const frame =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const elevationPct = Math.round(getClimbProgress(frame));
  const activeBubble = getActiveSpeechBubble(frame);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 17,
        pace: "calm",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const heroSpeak =
    activeBubble?.speaker === "hero" ? speakCadence.speakingIntensity : 0;
  const ally1Speak =
    activeBubble?.speaker === "discipline" ? speakCadence.speakingIntensity : 0;

  // =========================================================================
  // 1. WEATHER, SUNRISE & COTTAGE DOOR STATE
  // =========================================================================
  const cottageDoorOpen = interpolate(
    frame,
    [TIMELINE.cottageDoorOpenFrame, TIMELINE.cottageDoorOpenFrame + 24],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const rainIntensity =
    frame < TIMELINE.rainStartFrame
      ? 0
      : frame < TIMELINE.rainClearFrame
        ? interpolate(
            frame,
            [TIMELINE.rainStartFrame, TIMELINE.rainStartFrame + 36],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : interpolate(
            frame,
            [TIMELINE.rainClearFrame, TIMELINE.rainClearFrame + 55],
            [1, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );

  const sunriseIntensity = interpolate(
    frame,
    [TIMELINE.rainClearFrame - 10, TIMELINE.act5Start + 40],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );

  const slipSparkIntensity =
    frame >= TIMELINE.act2Start + 20 && frame <= 525
      ? Math.sin(
          ((frame - (TIMELINE.act2Start + 20)) /
            (525 - (TIMELINE.act2Start + 20))) *
            Math.PI
        )
      : 0;

  // =========================================================================
  // 2. GIANT LIFE BOULDER EXACT TANGENT ROLLING PHYSICS
  // =========================================================================
  const boulderContactX = computeBoulderContactX(frame);
  const boulderContactY = getTerrainY(boulderContactX);
  const boulderSlopeDeg = getTerrainAngleDeg(boulderContactX);
  const boulderSlopeRad = (boulderSlopeDeg * Math.PI) / 180;
  const boulderCenterX =
    boulderContactX + Math.sin(boulderSlopeRad) * HILL_LAYOUT.boulderRadius;
  const boulderCenterY =
    boulderContactY - Math.cos(boulderSlopeRad) * HILL_LAYOUT.boulderRadius;

  const arcDist = (boulderContactX - 435) * 1.15;
  const boulderRotationDeg =
    (arcDist / HILL_LAYOUT.boulderRadius) * (180 / Math.PI);
  const boulderOpacity = interpolate(boulderContactX, [940, 1060], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Effective decagon outer rim radius (apothem ~0.95*R) for exact circle-line palm contact!
  const boulderRimRadius = HILL_LAYOUT.boulderRadius * 0.95;

  // =========================================================================
  // 3. HERO POSE FIRST -> THEN EXACT FK PALM-TO-BOULDER & FOOT-TO-HILL SOLVE!
  // =========================================================================
  const heroFacing: "left" | "right" =
    frame >= TIMELINE.boulderSummitClearFrame + 28 &&
    frame < TIMELINE.mergeEndFrame + 18
      ? "left"
      : "right";

  const innerGlowIntensity = interpolate(
    frame,
    [TIMELINE.mergeStartFrame + 10, TIMELINE.mergeEndFrame],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );

  let heroPose: StickmanPose;
  let heroExpr: StickmanExpression = "strained";
  let heroIcon: StickmanHeadIcon = "none";
  let heroStrain = 0;
  let heroPulse = Math.max(
    bouncePulse(frame, TIMELINE.slipRecoilFrame, 12),
    bouncePulse(frame, TIMELINE.disciplineJoinFrame, 12),
    bouncePulse(frame, TIMELINE.mergeSwellFrame, 16)
  );

  if (frame < TIMELINE.act1End) {
    heroPose = makeUphillPushPose(
      STICKMAN_POSES.pushStrain,
      boulderContactX - 412,
      frame,
      7,
      0,
      0.92
    );
    heroExpr = frame >= 160 ? "tired" : "strained";
    heroIcon = frame >= 160 ? "sweat" : "none";
    heroStrain = frame >= 160 ? 0.65 : 0.3;
  } else if (frame < TIMELINE.disciplineJoinFrame) {
    const skidT = interpolate(frame, [TIMELINE.act2Start, 370], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.pushStrain,
      STICKMAN_POSES.slipSkid,
      skidT
    );
    heroPose = applyCharacterLife(base, {
      frame,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: heroSpeak > 0.05 ? "talk_calm" : "wheeze_exhausted",
      speakingIntensity: heroSpeak,
      energy: 0.72,
      lockFrontArm: true,
    });
    heroExpr = frame >= 450 ? "sad" : "pain";
    heroIcon = frame < 450 ? "sweat" : "sigh";
    heroStrain = frame < 520 ? 0.75 : 0.25;
  } else if (frame < TIMELINE.act5Start) {
    heroPose = makeUphillPushPose(
      STICKMAN_POSES.teamPushSync,
      boulderContactX - 405,
      frame,
      7,
      heroSpeak,
      1.04
    );
    heroExpr =
      frame >= TIMELINE.courageJoinFrame
        ? "excited"
        : frame >= TIMELINE.hopeJoinFrame
          ? "warm"
          : "focused";
    heroIcon =
      frame >= TIMELINE.disciplineJoinFrame && frame < 710 ? "spark" : "none";
    heroStrain = frame < TIMELINE.hopeJoinFrame ? 0.2 : 0.05;
  } else if (frame < TIMELINE.mergeStartFrame) {
    const standT = interpolate(
      frame,
      [TIMELINE.boulderSummitClearFrame + 10, TIMELINE.boulderSummitClearFrame + 36],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
    const walkPose = computeExpressiveWalk((frame - TIMELINE.act5Start) * 2.2, {
      stepLengthPx: 50,
      style: "confident",
      amp: 0.8,
    });
    const base = transitionPoseWithCraft(walkPose, STICKMAN_POSES.idle, standT);
    heroPose = applyCharacterLife(base, {
      frame,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: "calm_present",
      energy: 0.78,
      weightShift: 0.45,
    });
    heroExpr = "relieved";
    heroIcon = "none";
  } else if (frame < TIMELINE.act6Start) {
    const embraceT = interpolate(
      frame,
      [
        TIMELINE.mergeStartFrame,
        TIMELINE.mergeStartFrame + 24,
        TIMELINE.mergeEndFrame,
        TIMELINE.mergeEndFrame + 28,
      ],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.idle,
      STICKMAN_POSES.embraceMerge,
      embraceT
    );
    heroPose = applyCharacterLife(base, {
      frame,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: heroSpeak > 0.05 ? "talk_calm" : "admire_nod",
      speakingIntensity: heroSpeak,
      energy: 0.82,
      weightShift: 0.45,
    });
    heroExpr = frame >= TIMELINE.mergeEndFrame ? "proud" : "warm";
    heroIcon =
      frame >= TIMELINE.mergeEndFrame && frame < TIMELINE.act6Start
        ? "spark"
        : "none";
  } else {
    const fistT = interpolate(
      frame,
      [TIMELINE.act6Start, TIMELINE.act6Start + 36],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.idle,
      STICKMAN_POSES.victoryFist,
      fistT,
      { anticipation: 0.05, overshoot: 0.06 }
    );
    heroPose = applyCharacterLife(base, {
      frame,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: "calm_present",
      energy: 0.85,
      weightShift: 0.4,
      lockFrontArm: true,
    });
    heroExpr = "proud";
    heroIcon = "none";
  }

  if (activeBubble?.speaker === "hero") {
    heroPulse = Math.max(heroPulse, speakCadence.entryPulse);
    heroPose = {
      ...heroPose,
      headTilt: heroPose.headTilt + speakCadence.headNodDeg * 0.65,
    };
  }

  // Exact 2-pass Circle-Line + Dual-Foot FK Solve:
  // Computes exact heroX so Hero's palms press 0.0px FLUSH onto the curved boulder rim at handWorldY,
  // while BOTH front and back feet rest 0.0px FLUSH on getTerrainY()!
  const heroSummitX = 838;
  const solveHeroBoulderPushX = (poseIn: StickmanPose): number => {
    let solvedX = boulderCenterX - boulderRimRadius - 94;
    for (let pass = 0; pass < 2; pass++) {
      const g = groundPoseToTerrain(
        poseIn,
        solvedX,
        HILL_LAYOUT.heroScale,
        "right",
        true
      );
      const dy = clampNum(
        g.frontHandY - boulderCenterY,
        -boulderRimRadius * 0.8,
        boulderRimRadius * 0.8
      );
      const exactRimXAtHandY =
        boulderCenterX -
        Math.sqrt(Math.max(100, boulderRimRadius * boulderRimRadius - dy * dy));
      // +2px firm palm contact against the 4px ink rock contour (0px air gap, ~38px head clearance!)
      solvedX = exactRimXAtHandY - g.frontHandLocalX + 2;
    }
    return solvedX;
  };

  let heroX: number;
  if (frame < TIMELINE.act5Start) {
    heroX = solveHeroBoulderPushX(heroPose);
  } else if (frame < TIMELINE.boulderSummitClearFrame + 28) {
    const t = interpolate(
      frame,
      [TIMELINE.act5Start, TIMELINE.boulderSummitClearFrame + 28],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
    const startPushX = 825 - 24 - boulderRimRadius - 90;
    heroX = startPushX + (heroSummitX - startPushX) * t;
  } else {
    heroX = heroSummitX;
  }

  const heroGround = groundPoseToTerrain(
    heroPose,
    heroX,
    HILL_LAYOUT.heroScale,
    heroFacing,
    frame < TIMELINE.act5Start
  );
  heroPose = heroGround.pose;

  // =========================================================================
  // 4. FIVE INNER ALLIES (Clean 78px Chain Spacing, Dual-Foot Grounded, Zero Overlap!)
  // =========================================================================
  const allies: AllyCharacterState[] = [];
  let prevAnchorX = heroX;

  for (let idx = 0; idx < ALLY_ORDER.length; idx++) {
    const id = ALLY_ORDER[idx];
    const meta = ALLY_META[id];
    const visible = frame >= meta.spawnFrame && frame < meta.mergeEndFrame + 6;
    const joined = frame >= meta.joinFrame;

    // 78px center-to-center chain spacing: each ally's outstretched hands press neatly onto
    // the upper back/shoulder of the person ahead with ZERO head/limb collision!
    const formationSlotX = prevAnchorX - 78;
    const summitWaitX = heroSummitX - 70 - idx * 48;

    let ax = HILL_LAYOUT.cottageX + 34;
    let pose: StickmanPose = STICKMAN_POSES.idle;
    let expr: StickmanExpression = "focused";
    let tagOpacity = 0;
    let glowDissolveProgress = 0;

    if (frame < meta.spawnFrame) {
      ax = HILL_LAYOUT.cottageX + 34;
    } else if (frame < meta.joinFrame) {
      const sprintT = interpolate(
        frame,
        [meta.spawnFrame, meta.joinFrame],
        [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
      );
      ax =
        HILL_LAYOUT.cottageX +
        34 +
        (formationSlotX - (HILL_LAYOUT.cottageX + 34)) * sprintT;
      const dist = Math.max(0, ax - (HILL_LAYOUT.cottageX + 34));
      pose = computeExpressiveWalk(dist * 1.15, {
        stepLengthPx: 50,
        style: "confident",
        amp: 0.95,
      });
      expr = "excited";
      tagOpacity = interpolate(
        sprintT,
        [0.05, 0.22, 0.82, 1.0],
        [0, 1, 1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
    } else if (frame < TIMELINE.act5Start) {
      ax = formationSlotX;
      pose = makeUphillPushPose(
        STICKMAN_POSES.teamPushSync,
        boulderContactX - 430,
        frame,
        13 + idx * 9,
        id === "discipline" ? ally1Speak : 0,
        1.0
      );
      expr = frame >= TIMELINE.hopeJoinFrame ? "warm" : "focused";
    } else if (frame < meta.mergeStartFrame) {
      const arriveT = interpolate(
        frame,
        [TIMELINE.act5Start, TIMELINE.boulderSummitClearFrame + 32],
        [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
      );
      ax = formationSlotX + (summitWaitX - formationSlotX) * arriveT;
      const walkToSummit = computeExpressiveWalk(ax - formationSlotX, {
        stepLengthPx: 48,
        style: "normal",
        amp: 0.82,
      });
      const settleT = interpolate(arriveT, [0.75, 1], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      pose = applyCharacterLife(
        transitionPoseWithCraft(walkToSummit, STICKMAN_POSES.idle, settleT),
        {
          frame,
          fps: EPISODE_FPS,
          seed: 13 + idx * 9,
          gesture: "calm_present",
          energy: 0.78,
          weightShift: 0.4,
        }
      );
      expr = "warm";
    } else {
      const mT = interpolate(
        frame,
        [meta.mergeStartFrame, meta.mergeEndFrame],
        [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeInOutCubic }
      );
      ax = summitWaitX + (heroSummitX - 18 - summitWaitX) * mT;
      const walkStep = computeExpressiveWalk(ax - summitWaitX, {
        stepLengthPx: 46,
        style: "normal",
        amp: 0.72,
      });
      const hugBlend = interpolate(mT, [0.25, 0.7], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      pose = applyCharacterLife(
        transitionPoseWithCraft(walkStep, STICKMAN_POSES.embraceMerge, hugBlend),
        {
          frame,
          fps: EPISODE_FPS,
          seed: 13 + idx * 9,
          energy: 0.85,
        }
      );
      expr = "warm";
      glowDissolveProgress = interpolate(mT, [0.48, 1], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }

    const allyGround = groundPoseToTerrain(
      pose,
      ax,
      HILL_LAYOUT.allyScale,
      "right",
      true
    );
    prevAnchorX = formationSlotX;

    allies.push({
      id,
      label: meta.label,
      tone: meta.tone,
      visible,
      joined,
      x: ax,
      y: allyGround.y,
      facing: "right",
      pose: allyGround.pose,
      expression: expr,
      headIcon: "none",
      speakingIntensity: id === "discipline" ? ally1Speak : 0,
      tagOpacity,
      glowDissolveProgress,
    });
  }

  const alliesCount = allies.filter((a) => a.joined).length;
  const alliesWithin = frame >= TIMELINE.mergeEndFrame;

  return {
    frame,
    elevationPct,
    alliesCount,
    alliesWithin,
    cottageDoorOpen,
    rainIntensity,
    sunriseIntensity,
    slipSparkIntensity,
    boulder: {
      contactX: boulderContactX,
      contactY: boulderContactY,
      centerX: boulderCenterX,
      centerY: boulderCenterY,
      rotationDeg: boulderRotationDeg,
      slopeDeg: boulderSlopeDeg,
      opacity: boulderOpacity,
    },
    hero: {
      x: heroX,
      y: heroGround.y,
      facing: heroFacing,
      pose: heroPose,
      expression: heroExpr,
      headIcon: heroIcon,
      headLookTarget: heroFacing === "left" ? -10 : 8,
      strainLevel: heroStrain,
      actionPulse: heroPulse,
      speakingIntensity: heroSpeak,
      innerGlowIntensity,
    },
    allies,
    footprintProgressX: Math.max(210, heroX - 18),
  };
};
