import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SoundEngine, type SfxEvent } from "../../components/audio/SoundEngine";
import {
  EmotionLines,
  FloatingDelta,
  ImpactRing,
} from "../../components/fx/ActionFX";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { MetricCounter } from "../../components/hud/MetricCounter";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { StatusStamp } from "../../components/hud/StatusStamp";
import { TwoWaySplit } from "../../components/layout/SplitLayout";
import {
  StickmanRig,
  type StickmanExpression,
  type StickmanPose,
  type StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../lib/theme";
import { computeCameraShake, easing, lerp } from "../../lib/timing";
import {
  CompoundingStaircase,
  getStairStepsLayout,
} from "./props/CompoundingStaircase";
import { ConfinedBox } from "./props/ConfinedBox";
import { DebtChain } from "./props/DebtChain";
import { LuxuryItem } from "./props/LuxuryItems";
import { PaycheckCrate } from "./props/PaycheckCrate";
import type { LookingRichProps } from "./schema";
import { createTimeline, type EpisodeTimeline } from "./timeline";

const formatNetWorth = (usd: number): string => {
  const abs = Math.abs(usd);
  const sign = usd < 0 ? "-" : "";
  if (abs < 500) return "$0";
  if (abs >= 1_000_000) {
    return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  }
  return `${sign}$${Math.round(abs / 1_000)}K`;
};

const splitPunchline = (text: string): { line1: string; line2?: string } => {
  const words = text.trim().split(/\s+/);
  if (words.length <= 2) return { line1: text };
  const mid = Math.floor(words.length / 2);
  return {
    line1: words.slice(0, mid).join(" "),
    line2: words.slice(mid).join(" "),
  };
};

// Shared aligned box bounds: x in [88, 880] -> right margin = 200px (>= 150px safe zone!)
const BOX_X = 88;
const BOX_WIDTH = 792; // right edge = 880px
const HUD_RIGHT_OFFSET = 200; // aligns right HUD metrics flush with box right edge (880px)

/**
 * Top Panel Scene ("STATUS")
 */
const StatusPanelScene: React.FC<{
  frame: number;
  fps: number;
  T: EpisodeTimeline;
  /** Bound to endFadeOpacity so OUT stamp & chains vanish cleanly by f1402 */
  endFadeOpacity?: number;
}> = ({ frame, fps, T, endFadeOpacity = 1 }) => {
  const boxTopY = 355;
  const groundY = 825;
  const crateX = 640;

  // Dynamic physical lunge & chain yank recoil
  const lunge1 = interpolate(
    frame,
    [T.CYCLE_1_START, T.CYCLE_1_COFFEE_SWAP, T.CYCLE_1_CHAIN_LOCK, T.CYCLE_1_CHAIN_LOCK + 10],
    [0, 52, 52, -12],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );
  const lunge2 = interpolate(
    frame,
    [T.CYCLE_2_START + 8, T.CYCLE_2_CAR_SWAP, T.CYCLE_2_CHAIN_2_LOCK, T.CYCLE_2_CHAIN_2_LOCK + 12],
    [0, 56, 56, -24],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );
  const finalPullBack = interpolate(
    frame,
    [T.CYCLE_2_CHAIN_3_LOCK, T.CYCLE_2_CHAIN_3_LOCK + 14],
    [0, -18],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );
  const stickmanX = 430 + (frame < T.CYCLE_2_START ? lunge1 : -12 + lunge2 + finalPullBack);

  const breathOffset = Math.sin(frame / 18) * 1.5;

  const squeezePx = interpolate(
    frame,
    [T.CYCLE_2_START, T.INFLECTION_AGE_35],
    [0, 52],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );
  const coldPressure = interpolate(
    frame,
    [T.CYCLE_2_START, T.INFLECTION_AGE_35],
    [0, 0.9],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const chainLayer1 = interpolate(
    frame,
    [T.CYCLE_1_CHAIN_LOCK, T.CYCLE_1_CHAIN_LOCK + 14],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );
  const chainLayer2 = interpolate(
    frame,
    [T.CYCLE_2_CHAIN_2_LOCK, T.CYCLE_2_CHAIN_2_LOCK + 14],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );
  const chainLayer3 = interpolate(
    frame,
    [T.CYCLE_2_CHAIN_3_LOCK, T.CYCLE_2_CHAIN_3_LOCK + 16],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );
  const chainLayers = (chainLayer1 + chainLayer2 + chainLayer3) * endFadeOpacity;

  const latestLockFrame =
    frame >= T.CYCLE_2_CHAIN_3_LOCK
      ? T.CYCLE_2_CHAIN_3_LOCK
      : frame >= T.CYCLE_2_CHAIN_2_LOCK
        ? T.CYCLE_2_CHAIN_2_LOCK
        : T.CYCLE_1_CHAIN_LOCK;

  let basePose: StickmanPoseName = "idle";
  let blendToPose: StickmanPoseName | undefined;
  let blendFactor = 0;

  if (frame < T.CYCLE_1_START) {
    basePose = "idle";
    blendToPose = "splurgeGrab";
    blendFactor = interpolate(frame, [0, T.HOOK_END], [0.2, 0.55], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  } else if (frame < T.CYCLE_1_CHAIN_LOCK) {
    basePose = "idle";
    blendToPose = "splurgeGrab";
    blendFactor = interpolate(
      frame,
      [T.CYCLE_1_START, T.CYCLE_1_COFFEE_SWAP + 8],
      [0.55, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
  } else if (frame < T.CYCLE_2_START) {
    // Reaches for sneaker while already burdened by chain 1
    basePose = "chainHunch";
    blendToPose = "splurgeGrab";
    blendFactor = interpolate(
      frame,
      [T.CYCLE_1_CHAIN_LOCK, T.CYCLE_1_SNEAKER_SWAP, T.CYCLE_1_SNEAKER_SWAP + 26],
      [0.15, 0.9, 0.25],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
  } else if (frame < T.CYCLE_2_CHAIN_2_LOCK) {
    basePose = "chainHunch";
    blendToPose = "splurgeGrab";
    blendFactor = interpolate(
      frame,
      [T.CYCLE_2_START + 8, T.CYCLE_2_CAR_SWAP + 8, T.CYCLE_2_CHAIN_2_LOCK],
      [0.25, 0.92, 0.08],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else {
    // Heavy gravity-burdened chainHunch
    basePose = "idle";
    blendToPose = "chainHunch";
    blendFactor = interpolate(
      frame,
      [T.CYCLE_2_CHAIN_2_LOCK, T.INFLECTION_AGE_35],
      [0.68, 1.0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeInOutCubic }
    );
  }

  const expression: StickmanExpression =
    frame >= T.STAMP_OUT_IMPACT
      ? "panicked"
      : chainLayers >= 1.8
        ? "angry"
        : chainLayers >= 0.6
          ? "annoyed"
          : "neutral";

  const microPoseOffset: Partial<StickmanPose> = {
    hipOffsetY: breathOffset,
    headTilt: Math.sin(frame / 22) * 1.4,
  };

  const auraCrimson = interpolate(chainLayers, [0, 3], [0, 0.56], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <svg
        width={1080}
        height={907}
        viewBox="0 0 1080 907"
        style={{ position: "absolute", inset: 0 }}
      >
        <ConfinedBox
          x={BOX_X}
          topY={boxTopY}
          width={BOX_WIDTH}
          groundY={groundY}
          squeezePx={squeezePx}
          coldPressure={coldPressure}
        />

        {/* Paycheck Crates pop out cleanly in 4 frames right BEFORE LuxuryItems pop in (zero overlap!) */}
        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={-4}
          consumeFrame={T.CYCLE_1_COFFEE_SWAP}
          x={crateX}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />
        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={T.PAYCHECK_2_DROP - 14}
          consumeFrame={T.CYCLE_1_SNEAKER_SWAP}
          x={crateX}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />
        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={T.PAYCHECK_3_DROP - 14}
          consumeFrame={T.CYCLE_2_CAR_SWAP}
          x={crateX}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />
        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={T.PAYCHECK_4_DROP - 14}
          consumeFrame={T.CYCLE_2_CHAIN_3_LOCK - 10}
          x={crateX}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />

        {/* Luxury silhouettes cleanly replace each popped-out $ PAY crate (+4f offset = zero overlap) */}
        <LuxuryItem
          kind="coffee"
          frame={frame}
          fps={fps}
          appearFrame={T.CYCLE_1_COFFEE_SWAP + 4}
          flashDecayFrame={T.CYCLE_1_LUXURY_FLASH}
          x={crateX}
          y={groundY - 90}
          scale={1.24}
        />
        <LuxuryItem
          kind="sneaker"
          frame={frame}
          fps={fps}
          appearFrame={T.CYCLE_1_SNEAKER_SWAP + 4}
          flashDecayFrame={T.CYCLE_1_SNEAKER_SWAP + 24}
          x={crateX}
          y={groundY - 76}
          scale={1.26}
        />
        <LuxuryItem
          kind="car"
          frame={frame}
          fps={fps}
          appearFrame={T.CYCLE_2_CAR_SWAP + 4}
          flashDecayFrame={T.CYCLE_2_CAR_FLASH}
          x={crateX + 12}
          y={groundY - 96}
          scale={1.22}
        />

        {/* Debt Chains anchored to dragged-back ankle on groundY */}
        {endFadeOpacity > 0.01 && (
          <DebtChain
            frame={frame}
            layers={chainLayers}
            ankleX={stickmanX - 54}
            groundY={groundY}
            anchorX={BOX_X + squeezePx + 96}
            latestLockFrame={latestLockFrame}
          />
        )}

        <StickmanRig
          pose={basePose}
          blendToPose={blendToPose}
          blendFactor={blendFactor}
          poseOffset={microPoseOffset}
          x={stickmanX}
          y={groundY}
          scale={1.26}
          facing="right"
          strokeColor={COLORS.textPrimary}
          accent={COLORS.crimson}
          auraIntensity={auraCrimson}
          expression={expression}
          idleSeed={1}
          filterId="status-stickman-aura"
        />

        {/* Interactive Shockwaves */}
        <ImpactRing frame={frame} triggerFrame={10} x={crateX} y={groundY - 4} accent="coldBlue" maxRadius={64} />
        <ImpactRing frame={frame} triggerFrame={T.PAYCHECK_2_DROP} x={crateX} y={groundY - 4} accent="coldBlue" maxRadius={58} />
        <ImpactRing frame={frame} triggerFrame={T.PAYCHECK_3_DROP} x={crateX} y={groundY - 4} accent="coldBlue" maxRadius={58} />
        <ImpactRing frame={frame} triggerFrame={T.CYCLE_1_CHAIN_LOCK} x={stickmanX - 52} y={groundY - 12} accent="crimson" maxRadius={74} />
        <ImpactRing frame={frame} triggerFrame={T.CYCLE_2_CHAIN_2_LOCK} x={stickmanX - 52} y={groundY - 12} accent="crimson" maxRadius={84} />
        <ImpactRing frame={frame} triggerFrame={T.CYCLE_2_CHAIN_3_LOCK} x={stickmanX - 52} y={groundY - 12} accent="crimson" maxRadius={94} />

        {/* Floating Debt Loss Pop-Ups */}
        <FloatingDelta frame={frame} fps={fps} triggerFrame={T.CYCLE_1_LUXURY_FLASH} x={crateX} y={groundY - 175} text="-$6K" accent="crimson" fontSize={36} />
        <FloatingDelta frame={frame} fps={fps} triggerFrame={T.CYCLE_2_CAR_FLASH} x={crateX} y={groundY - 185} text="-$42K" accent="crimson" fontSize={42} />
        <FloatingDelta frame={frame} fps={fps} triggerFrame={T.CYCLE_2_CHAIN_3_LOCK} x={535} y={groundY - 210} text="-$36K" accent="crimson" fontSize={40} />

        <EmotionLines
          frame={frame}
          x={stickmanX + 66}
          y={groundY - 235}
          kind="sweat"
          opacity={chainLayers >= 1.5 && frame < T.STAMP_OUT_IMPACT + 60 ? 0.9 * endFadeOpacity : 0}
        />
      </svg>

      {/* Mid-video Elimination Stamp ("OUT") — strictly bound to endFadeOpacity (zero ghosting at f1405!) */}
      {endFadeOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 472,
            left: 550,
            zIndex: 25,
            opacity: endFadeOpacity,
          }}
        >
          <StatusStamp
            variant="stamp"
            text="OUT"
            triggerFrame={T.STAMP_OUT_IMPACT}
            accent="crimson"
            rotationDeg={-10}
          />
        </div>
      )}
    </div>
  );
};

/**
 * Bottom Panel Scene ("COMPOUND")
 */
const CompoundPanelScene: React.FC<{
  frame: number;
  fps: number;
  T: EpisodeTimeline;
  endFadeOpacity?: number;
}> = ({ frame, fps, T, endFadeOpacity = 1 }) => {
  const boxTopY = 395;
  const groundY = 678;
  const seedOriginX = 345;
  const totalRise = 330; // top step at y = 348 (47px above boxTopY = 395)

  const steps = React.useMemo(
    () => getStairStepsLayout(seedOriginX - 24, groundY, totalRise),
    [seedOriginX, groundY, totalRise]
  );

  const seedGrowth = interpolate(
    frame,
    [T.CYCLE_1_SEED_PLANT, T.CYCLE_1_END, T.INFLECTION_AGE_35],
    [0, 0.38, 1.0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const crackGlow = interpolate(
    frame,
    [T.SEED_CRACK_GLOW, T.BREAKOUT_START],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeInOutCubic }
  );

  // Staircase expands right into the ceiling crack (~15.8s) and punches cleanly through at ~16.6s
  const stairExpansion =
    interpolate(
      frame,
      [T.BREAKOUT_START, T.CEILING_SHATTER_IMPACT + 18],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    ) * endFadeOpacity;

  // Ceiling stress cracks appear right as steps 3/4 touch ceiling (~15.8s = f948)
  const ceilingCrackProgress = interpolate(
    frame,
    [T.CEILING_CRACK_START, T.CEILING_SHATTER_IMPACT],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Ceiling shatters into 12 deterministic shards right at ~16.6s (f996) as summit & stickman punch through!
  const ceilingBreakProgress = interpolate(
    frame,
    [T.CEILING_SHATTER_IMPACT, T.CEILING_SHATTER_IMPACT + 44],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  let stickmanX = 255;
  let stickmanY = groundY;
  let basePose: StickmanPoseName = "idle";
  let blendToPose: StickmanPoseName | undefined;
  let blendFactor = 0;
  let poseOffset: Partial<StickmanPose> = {
    hipOffsetY: Math.sin(frame / 18) * 1.5,
  };

  if (frame < T.CYCLE_1_START) {
    basePose = "idle";
    blendToPose = "plantSeed";
    blendFactor = interpolate(frame, [0, T.HOOK_END], [0.08, 0.25], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    stickmanX = 255;
    stickmanY = groundY;
  } else if (frame < T.INFLECTION_AGE_35) {
    // Grounded low kneeling/crouching plantSeed pose positioned cleanly beside the seed
    const crouchEase = interpolate(
      frame,
      [T.CYCLE_1_START, T.CYCLE_1_SEED_PLANT + 10],
      [0.25, 1.0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
    // Gentle subtle tending pulse while kneeling (never jumping/running backward)
    const tendPulse = Math.sin(((frame - T.CYCLE_1_SEED_PLANT) / 45) * Math.PI) * 0.08;
    basePose = "idle";
    blendToPose = "plantSeed";
    blendFactor = Math.max(0.78, Math.min(1, crouchEase - Math.abs(tendPulse)));
    stickmanX = 262;
    stickmanY = groundY;
  } else if (frame < T.BREAKOUT_START) {
    // Rises calmly to standing idle watching the seed crack open with golden light
    basePose = "plantSeed";
    blendToPose = "idle";
    blendFactor = interpolate(
      frame,
      [T.INFLECTION_AGE_35, T.SEED_CRACK_GLOW + 24],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
    stickmanX = 262;
    stickmanY = groundY;
  } else if (frame < T.CLIMB_SUMMIT_ARRIVE) {
    // Exact grounded stair-climb: each waypoint locks strictly to (stepCenterX, stepTopY).
    // Arrives solidly on top summit step at CLIMB_SUMMIT_ARRIVE (~17.8s = f1068) — zero floating into thin air!
    const climbKeyframes = [
      { f: T.BREAKOUT_START, x: 262, y: groundY },
      { f: T.STAIR_STEP_1, x: steps[0].x + steps[0].width * 0.5, y: steps[0].topY },
      { f: T.STAIR_STEP_2, x: steps[1].x + steps[1].width * 0.5, y: steps[1].topY },
      { f: T.STAIR_STEP_3, x: steps[2].x + steps[2].width * 0.5, y: steps[2].topY },
      { f: T.STAIR_STEP_4, x: steps[3].x + steps[3].width * 0.5, y: steps[3].topY },
      { f: T.STAIR_STEP_4 + 12, x: steps[3].x + steps[3].width * 0.5, y: steps[3].topY }, // solid planted pause on Step 4 across f990..f1002
      { f: T.CLIMB_SUMMIT_ARRIVE, x: steps[4].x + steps[4].width * 0.5, y: steps[4].topY },
    ];

    let segIdx = 0;
    for (let i = 0; i < climbKeyframes.length - 1; i++) {
      if (frame >= climbKeyframes[i].f) segIdx = i;
    }
    const k0 = climbKeyframes[segIdx];
    const k1 = climbKeyframes[Math.min(climbKeyframes.length - 1, segIdx + 1)];
    const segP = interpolate(frame, [k0.f, k1.f], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });

    stickmanX = lerp(k0.x, k1.x, segP);
    stickmanY = lerp(k0.y, k1.y, segP);

    const isMoving = Math.abs(k1.x - k0.x) > 1;
    const stride = isMoving ? Math.sin(segP * Math.PI) : 0;
    basePose = "climbStair";
    poseOffset = {
      frontThigh: stride * 12,
      backThigh: -stride * 10,
      frontUpperArm: -stride * 8,
      backUpperArm: stride * 8,
    };
  } else {
    // Immediate grounded standTriumph centered firmly on summit step from ~17.8s onward!
    stickmanX = steps[4].x + steps[4].width * 0.5;
    stickmanY = steps[4].topY;
    basePose = "climbStair";
    blendToPose = "standTriumph";
    blendFactor = interpolate(
      frame,
      [T.CLIMB_SUMMIT_ARRIVE, T.CLIMB_SUMMIT_ARRIVE + 14],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutExpo }
    );
    poseOffset = {
      hipOffsetY: Math.sin(frame / 18) * 1.2,
    };
  }

  const expression: StickmanExpression =
    frame >= T.CLIMB_SUMMIT_ARRIVE
      ? "relieved"
      : frame >= T.CYCLE_2_START && frame < T.INFLECTION_AGE_35
        ? "deadpan"
        : "neutral";

  const amberAura =
    interpolate(
      frame,
      [T.SEED_CRACK_GLOW, T.BREAKOUT_START, T.CLIMAX_DROP],
      [0, 0.38, 0.9],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    ) * endFadeOpacity;

  const goldenSparksOpacity =
    interpolate(
      frame,
      [T.SEED_CRACK_GLOW, T.BREAKOUT_START + 20, T.CLIMAX_END],
      [0, 0.88, 0.6],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    ) * endFadeOpacity;

  const summitStep = steps[steps.length - 1];

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <EnvironmentFX
        mode="sparks"
        count={24}
        width={1080}
        height={1013}
        originX={frame >= T.BREAKOUT_START ? stickmanX : seedOriginX}
        originY={frame >= T.BREAKOUT_START ? stickmanY - 24 : groundY - 24}
        accent={COLORS.amber}
        opacity={goldenSparksOpacity}
        seed={303}
      />

      <svg
        width={1080}
        height={1013}
        viewBox="0 0 1080 1013"
        style={{ position: "absolute", inset: 0 }}
      >
        {frame >= T.CLIMB_SUMMIT_ARRIVE && endFadeOpacity > 0.01 && (
          <circle
            cx={stickmanX}
            cy={stickmanY - 125}
            r={interpolate(
              frame,
              [T.CLIMB_SUMMIT_ARRIVE, T.CLIMAX_DROP + 24],
              [48, 175],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutExpo }
            )}
            fill={COLORS.amber}
            opacity={
              interpolate(
                frame,
                [T.CLIMB_SUMMIT_ARRIVE, T.CLIMAX_DROP],
                [0, 0.16],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              ) * endFadeOpacity
            }
          />
        )}

        <ConfinedBox
          x={BOX_X}
          topY={boxTopY}
          width={BOX_WIDTH}
          groundY={groundY}
          coldPressure={interpolate(
            frame,
            [T.CYCLE_2_START, T.INFLECTION_AGE_35, T.BREAKOUT_START],
            [0, 0.35, 0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )}
          ceilingCrackProgress={ceilingCrackProgress}
          ceilingBreakProgress={ceilingBreakProgress}
          breakCenterX={summitStep.x + summitStep.width * 0.45}
          breakGapWidth={230}
        />

        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={-4}
          consumeFrame={T.CYCLE_1_SEED_PLANT}
          x={475}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />
        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={T.PAYCHECK_2_DROP - 14}
          consumeFrame={T.CYCLE_1_END}
          x={475}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />
        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={T.PAYCHECK_3_DROP - 14}
          consumeFrame={T.CYCLE_2_CAR_FLASH}
          x={475}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />
        <PaycheckCrate
          frame={frame}
          fps={fps}
          dropFrame={T.PAYCHECK_4_DROP - 14}
          consumeFrame={T.CYCLE_2_CHAIN_3_LOCK}
          x={475}
          groundY={groundY}
          startY={boxTopY - 30}
          size={108}
        />

        {endFadeOpacity > 0.01 && (
          <CompoundingStaircase
            frame={frame}
            originX={seedOriginX}
            groundY={groundY}
            seedGrowth={seedGrowth}
            crackGlow={crackGlow}
            stairExpansion={stairExpansion}
            totalRise={totalRise}
          />
        )}

        <StickmanRig
          pose={basePose}
          blendToPose={blendToPose}
          blendFactor={blendFactor}
          poseOffset={poseOffset}
          x={stickmanX}
          y={stickmanY}
          scale={1.22}
          facing="right"
          strokeColor={COLORS.textPrimary}
          accent={COLORS.amber}
          auraIntensity={amberAura}
          expression={expression}
          idleSeed={3}
          renderFrontHandProp={
            frame >= T.CYCLE_1_START && frame < T.INFLECTION_AGE_35
              ? (hand) => (
                  <circle
                    cx={hand.x}
                    cy={hand.y + 4}
                    r={5.5}
                    fill={COLORS.amber}
                    stroke="none"
                  />
                )
              : undefined
          }
          filterId="compound-stickman-aura"
        />

        {/* Interactive Shockwaves */}
        <ImpactRing frame={frame} triggerFrame={10} x={475} y={groundY - 4} accent="coldBlue" maxRadius={64} />
        <ImpactRing frame={frame} triggerFrame={T.CYCLE_1_SEED_PLANT} x={seedOriginX} y={groundY - 6} accent="amber" maxRadius={54} />
        <ImpactRing frame={frame} triggerFrame={T.SEED_CRACK_GLOW} x={seedOriginX} y={groundY - 18} accent="amber" maxRadius={104} durationFrames={26} rayCount={8} />
        <ImpactRing frame={frame} triggerFrame={T.CEILING_SHATTER_IMPACT} x={summitStep.x + 48} y={boxTopY} accent="amber" maxRadius={112} durationFrames={24} rayCount={8} />
        <ImpactRing frame={frame} triggerFrame={T.CLIMB_SUMMIT_ARRIVE} x={summitStep.x + 56} y={summitStep.topY} accent="amber" maxRadius={92} durationFrames={24} rayCount={8} />

        {/* Floating Compounding Gain Pop-Ups */}
        <FloatingDelta frame={frame} fps={fps} triggerFrame={T.CYCLE_1_SEED_PLANT + 6} x={seedOriginX + 10} y={groundY - 72} text="+$14K" accent="amber" fontSize={34} />
        <FloatingDelta frame={frame} fps={fps} triggerFrame={T.CYCLE_2_START + 30} x={seedOriginX + 12} y={groundY - 96} text="+$68K" accent="amber" fontSize={36} />
        <FloatingDelta frame={frame} fps={fps} triggerFrame={T.SEED_CRACK_GLOW + 8} x={seedOriginX + 24} y={groundY - 125} text="+$210K" accent="amber" fontSize={40} />
        <FloatingDelta frame={frame} fps={fps} triggerFrame={T.STAIR_STEP_2} x={steps[1].x + 36} y={steps[1].topY - 92} text="+$480K" accent="amber" fontSize={42} />

        <EmotionLines
          frame={frame}
          x={stickmanX + 54}
          y={stickmanY - 260}
          kind="spark"
          accent="amber"
          opacity={frame >= T.CLIMB_SUMMIT_ARRIVE ? 0.9 * endFadeOpacity : 0}
        />
      </svg>
    </div>
  );
};

const AgeTimelineBadge: React.FC<{
  age: number;
  isInflectionBlink: boolean;
  isBreakout: boolean;
}> = ({ age, isInflectionBlink, isBreakout }) => {
  const accentColor = isBreakout
    ? COLORS.amber
    : isInflectionBlink
      ? COLORS.crimson
      : COLORS.textPrimary;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 30px",
        borderRadius: 9999,
        backgroundColor: "rgba(9, 9, 11, 0.96)",
        border: `2px solid ${
          isInflectionBlink
            ? COLORS.crimson
            : isBreakout
              ? COLORS.amber
              : "rgba(250, 250, 250, 0.28)"
        }`,
        boxShadow: isBreakout
          ? `0 0 28px ${COLORS.amber}44, 0 8px 24px rgba(0,0,0,0.8)`
          : isInflectionBlink
            ? `0 0 28px ${COLORS.crimson}66, 0 8px 24px rgba(0,0,0,0.8)`
            : "0 8px 24px rgba(0, 0, 0, 0.78)",
      }}
    >
      <span
        style={{
          fontFamily: FONTS.hud,
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: "0.14em",
          color: COLORS.textMuted,
          textTransform: "uppercase",
        }}
      >
        AGE
      </span>
      <span
        style={{
          fontFamily: FONTS.display,
          fontSize: 54,
          lineHeight: 1,
          letterSpacing: "0.04em",
          color: accentColor,
          fontVariantNumeric: "tabular-nums",
          minWidth: "1.1em",
          textAlign: "center",
        }}
      >
        {age}
      </span>
    </div>
  );
};

export const LookingRichKeepsYouBroke: React.FC<LookingRichProps> = ({
  bpm,
  topLabel,
  bottomLabel,
  startAge,
  endAge,
  punchline,
  enableFilmGrain,
  musicSeed,
  bgmStartSec,
  muteAudio,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const T = React.useMemo(() => createTimeline(bpm, fps), [bpm, fps]);

  // 2-Stage Seamless Loop Reset (ZERO OUT stamp / chain / staircase ghosting at f1405!):
  // Stage A (f1380 -> f1402): End state fades cleanly to 0
  const endFadeOpacity = interpolate(
    frame,
    [T.LOOP_RESET_START, T.LOOP_END_CLEAR],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    }
  );
  // Stage B (f1400 -> f1436): Clean Frame 0 state fades smoothly in to 1 (clearly visible & 0% ghosting at f1405!)
  const loopStartFadeIn = interpolate(
    frame,
    [T.LOOP_END_CLEAR, T.LOOP_RESET_END - 4],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    }
  );

  // Fade out ALL HUD (AGE 45, STATUS, COMPOUND, -$84K, $1.2M) cleanly in 8 frames on Climax Drop
  // so punchline text has ZERO visual collision with HUD while silhouettes remain visible (~0.35)!
  const hudClimaxOpacity = interpolate(
    frame,
    [T.CLIMAX_DROP, T.CLIMAX_DROP + 8],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const cameraScale = interpolate(
    frame,
    [
      T.START,
      T.CYCLE_2_START,
      T.INFLECTION_END,
      T.PRE_DROP_END,
      T.LOOP_RESET_START,
      T.LOOP_RESET_END,
    ],
    [1.0, 1.0, 1.02, 1.05, 1.05, 1.0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const crate1Shake = computeCameraShake(frame, 10, {
    intensity: 4.5,
    durationFrames: 4,
    seed: 55,
  });
  const stampShake = computeCameraShake(frame, T.STAMP_OUT_IMPACT, {
    intensity: 7,
    durationFrames: 3,
    seed: 101,
  });
  const ceilingCrackShake = computeCameraShake(frame, T.CEILING_CRACK_START, {
    intensity: 5,
    durationFrames: 2,
    seed: 155,
  });
  const ceilingBreakShake = computeCameraShake(frame, T.CEILING_SHATTER_IMPACT, {
    intensity: 6.5,
    durationFrames: 4,
    seed: 177,
  });
  const dropShake = computeCameraShake(frame, T.CLIMAX_DROP, {
    intensity: 9,
    durationFrames: 4,
    seed: 202,
  });

  const shakeX =
    crate1Shake.x + stampShake.x + ceilingCrackShake.x + ceilingBreakShake.x + dropShake.x;
  const shakeY =
    crate1Shake.y + stampShake.y + ceilingCrackShake.y + ceilingBreakShake.y + dropShake.y;

  const midAge1 = Math.round(lerp(startAge, endAge, 0.2));
  const midAge2 = Math.round(lerp(startAge, endAge, 0.45));
  const inflectionAge = Math.round(lerp(startAge, endAge, 0.5));

  const rawAge = interpolate(
    frame,
    [
      T.START,
      T.HOOK_END,
      T.CYCLE_1_END,
      T.CYCLE_2_END,
      T.INFLECTION_AGE_35 + 15,
      T.INFLECTION_END,
      T.CLIMB_SUMMIT_ARRIVE,
    ],
    [startAge, startAge, midAge1, midAge2, inflectionAge, inflectionAge + 1, endAge],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const displayAge = Math.round(rawAge);
  const isInflectionBlink =
    frame >= T.INFLECTION_AGE_35 &&
    frame <= T.INFLECTION_AGE_35 + 36 &&
    Math.floor((frame - T.INFLECTION_AGE_35) / 6) % 2 === 0;

  const statusNetWorth = interpolate(
    frame,
    [
      T.START,
      T.CYCLE_1_START,
      T.CYCLE_1_END,
      T.CYCLE_2_END,
      T.INFLECTION_AGE_35 + 18,
    ],
    [0, 0, -6_000, -48_000, -84_000],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const compoundNetWorth = interpolate(
    frame,
    [
      T.START,
      T.CYCLE_1_START,
      T.CYCLE_1_END,
      T.CYCLE_2_END,
      T.INFLECTION_AGE_35 + 24,
      T.INFLECTION_END,
      T.CLIMB_SUMMIT_ARRIVE,
    ],
    [0, 0, 14_000, 82_000, 210_000, 480_000, 1_200_000],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const topPanelOpacity = interpolate(
    frame,
    [T.TOP_PANEL_DIM_START, T.TOP_PANEL_DIM_START + 24],
    [1, 0.35],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );

  const { line1, line2 } = React.useMemo(
    () => splitPunchline(punchline),
    [punchline]
  );

  const sfxEvents = React.useMemo<SfxEvent[]>(() => {
    const events: SfxEvent[] = [
      { frame: 10, type: "paycheckDrop", volume: 0.65, playbackRate: 1.0 },

      { frame: T.CYCLE_1_COFFEE_SWAP + 4, type: "tick", volume: 0.3, playbackRate: 0.97 },
      { frame: T.CYCLE_1_SNEAKER_SWAP + 4, type: "tick", volume: 0.32, playbackRate: 1.03 },
      { frame: T.CYCLE_1_SEED_PLANT, type: "seedPlant", volume: 0.5, playbackRate: 1.0 },
      { frame: T.CYCLE_1_CHAIN_LOCK, type: "chainClank", volume: 0.6, playbackRate: 0.95 },
      { frame: T.PAYCHECK_2_DROP, type: "paycheckDrop", volume: 0.58, playbackRate: 1.02 },

      { frame: T.PAYCHECK_3_DROP, type: "paycheckDrop", volume: 0.56, playbackRate: 1.04 },
      { frame: T.CYCLE_2_CAR_SWAP + 4, type: "tick", volume: 0.32, playbackRate: 0.96 },
      { frame: T.CYCLE_2_CHAIN_2_LOCK, type: "chainClank", volume: 0.66, playbackRate: 0.94 },
      { frame: T.PAYCHECK_4_DROP, type: "paycheckDrop", volume: 0.55, playbackRate: 1.06 },
      { frame: T.CYCLE_2_CHAIN_3_LOCK, type: "chainClank", volume: 0.72, playbackRate: 0.92 },

      // Brutal OUT metallic slam + sub thump (vol 0.78) at Beat 22 (~11.0s)
      { frame: T.STAMP_OUT_IMPACT, type: "stamp", volume: 0.78, playbackRate: 0.96 },
      { frame: T.SEED_CRACK_GLOW, type: "seedPlant", volume: 0.55, playbackRate: 1.06 },

      // Golden staircase rise steps
      { frame: T.STAIR_STEP_1, type: "stairRise", volume: 0.46, playbackRate: 0.98 },
      { frame: T.STAIR_STEP_2, type: "stairRise", volume: 0.5, playbackRate: 1.01 },
      { frame: T.STAIR_STEP_3, type: "stairRise", volume: 0.54, playbackRate: 1.04 },
      { frame: T.STAIR_STEP_4, type: "stairRise", volume: 0.58, playbackRate: 1.06 },

      // Crisp glass_shatter.wav synchronized right at ceiling breakthrough (~16.6s = f996, vol 0.55)
      { frame: T.CEILING_SHATTER_IMPACT, type: "glassShatter", volume: 0.55, playbackRate: 1.0 },

      // Deep cinematic sub-bass boom (95Hz -> 38Hz, vol 0.85) right on Beat 38 (19.0s = f1140)
      { frame: T.CLIMAX_DROP, type: "impact", volume: 0.85, playbackRate: 1.0 },
    ];

    for (let i = 0; i < 5; i++) {
      const f = T.CYCLE_2_START + i * 60;
      const rate = Number((0.94 + i * 0.03).toFixed(2));
      events.push({ frame: f, type: "tick", volume: 0.24, playbackRate: rate });
    }

    return events;
  }, [T]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack, overflow: "hidden" }}>
      {/* Audio Choreography: Sharp pre-drop tension ducking (0.55 -> 0.10 at f1080-f1138) -> boost 0.65 at Beat 38 */}
      <SoundEngine
        muted={muteAudio}
        events={sfxEvents}
        bgm={{
          randomFromLibrary: true,
          musicSeed,
          trimBefore: Math.round(bgmStartSec * fps),
          baseVolume: 0.55,
          climaxBoost: {
            frame: T.CLIMAX_DROP,
            volume: 0.65,
            rampFrames: 3,
          },
          fadeInFrames: 24,
          fadeOutFrames: 42,
          duckingZones: [
            {
              startFrame: T.PRE_DROP_START, // f1080 (18.0s)
              endFrame: T.CLIMAX_DROP - 2, // f1138 (18.96s)
              multiplier: 0.182, // 0.55 * 0.182 = 0.10 sharp pre-drop silence!
              rampFrames: 6,
            },
          ],
        }}
      />

      {/* Main Episode Layer (strictly fades to 0 by f1402 so zero elements ghost into loop reset) */}
      {endFadeOpacity > 0.005 && (
        <AbsoluteFill
          style={{
            opacity: endFadeOpacity,
            transform: `translate(${shakeX}px, ${shakeY}px) scale(${cameraScale})`,
            transformOrigin: "50% 50%",
          }}
        >
          <TwoWaySplit
            topSafeOffset={182}
            hudRightOffset={HUD_RIGHT_OFFSET}
            hudOpacity={hudClimaxOpacity}
            dividerRevealFrame={-1}
            top={{
              label: topLabel,
              accent: COLORS.crimson,
              bgColor: COLORS.bgBlack,
              spotlightOpacity: 0.1,
              contentOpacity: topPanelOpacity,
              rightHud: (
                <MetricCounter
                  mode="currency"
                  value={statusNetWorth}
                  formattedText={formatNetWorth(statusNetWorth)}
                  accent={statusNetWorth < 0 ? COLORS.crimson : COLORS.textPrimary}
                />
              ),
              content: (
                <StatusPanelScene
                  frame={frame}
                  fps={fps}
                  T={T}
                  endFadeOpacity={endFadeOpacity}
                />
              ),
            }}
            bottom={{
              label: bottomLabel,
              accent: COLORS.amber,
              bgColor: "#0C0D12",
              spotlightOpacity: interpolate(
                frame,
                [T.START, T.BREAKOUT_START, T.CLIMAX_DROP],
                [0.09, 0.16, 0.24],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              ),
              rightHud: (
                <MetricCounter
                  mode="currency"
                  value={compoundNetWorth}
                  formattedText={formatNetWorth(compoundNetWorth)}
                  accent={compoundNetWorth > 0 ? COLORS.amber : COLORS.textPrimary}
                />
              ),
              content: (
                <CompoundPanelScene
                  frame={frame}
                  fps={fps}
                  T={T}
                  endFadeOpacity={endFadeOpacity}
                />
              ),
            }}
            centerHud={
              <AgeTimelineBadge
                age={displayAge}
                isInflectionBlink={isInflectionBlink}
                isBreakout={frame >= T.BREAKOUT_START}
              />
            }
          />
        </AbsoluteFill>
      )}

      {/* Clean Climax Punchline Overlay (zero muddy red wash; silhouettes visible at ~0.35 behind radial scrim) */}
      <PunchlineOverlay
        triggerFrame={T.CLIMAX_DROP}
        kicker={`AGE ${endAge}`}
        line1={line1}
        line2={line2}
        accentWord="BROKE."
        accent={COLORS.crimson}
        backdropOpacity={0.65}
        shakeIntensity={8}
        shakeDurationFrames={4}
        fadeOutStartFrame={T.LOOP_RESET_START}
        fadeOutEndFrame={T.LOOP_END_CLEAR}
        offsetY={-125}
      />

      {/* Clean Frame 0 Loop Reset Layer (starts fading in ONLY AFTER end state is 0% at f1403) */}
      {loopStartFadeIn > 0.005 && (
        <AbsoluteFill style={{ opacity: loopStartFadeIn }}>
          <TwoWaySplit
            topSafeOffset={182}
            hudRightOffset={HUD_RIGHT_OFFSET}
            dividerRevealFrame={-1}
            top={{
              label: topLabel,
              accent: COLORS.crimson,
              bgColor: COLORS.bgBlack,
              spotlightOpacity: 0.1,
              rightHud: (
                <MetricCounter
                  mode="currency"
                  value={0}
                  formattedText="$0"
                  accent={COLORS.textPrimary}
                />
              ),
              content: (
                <StatusPanelScene
                  frame={0}
                  fps={fps}
                  T={T}
                  endFadeOpacity={0}
                />
              ),
            }}
            bottom={{
              label: bottomLabel,
              accent: COLORS.amber,
              bgColor: "#0C0D12",
              spotlightOpacity: 0.09,
              rightHud: (
                <MetricCounter
                  mode="currency"
                  value={0}
                  formattedText="$0"
                  accent={COLORS.textPrimary}
                />
              ),
              content: (
                <CompoundPanelScene
                  frame={0}
                  fps={fps}
                  T={T}
                  endFadeOpacity={0}
                />
              ),
            }}
            centerHud={
              <AgeTimelineBadge
                age={startAge}
                isInflectionBlink={false}
                isBreakout={false}
              />
            }
          />
        </AbsoluteFill>
      )}

      <EnvironmentFX
        mode="none"
        vignetteStrength={0.38}
        filmGrainOpacity={enableFilmGrain ? 0.05 : 0}
        seed={404}
      />
    </AbsoluteFill>
  );
};
