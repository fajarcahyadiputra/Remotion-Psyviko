import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SoundEngine, type SfxEvent } from "../../components/audio/SoundEngine";
import {
  AtmosphericBackdrop,
  GroundFloorStrip,
  OverheadLampCone,
  ViewfinderFrame,
} from "../../components/fx/CinematicStage";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import {
  DeltaPopup,
  FocusSpotlight,
  ImpactBurst,
  StrainGauge,
} from "../../components/fx/InteractiveFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { EditorialLabel, EditorialMetric } from "../../components/hud/EditorialHud";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { StatusStamp } from "../../components/hud/StatusStamp";
import {
  StickmanRig,
  type StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { COLORS } from "../../lib/theme";
import { computeCameraShake, easing } from "../../lib/timing";
import { CrowdCluster } from "./props/CrowdCluster";
import { MegaphoneProp } from "./props/MegaphoneProp";
import { StarterTool } from "./props/StarterTool";
import { StoneTower } from "./props/StoneTower";
import { ThrownStone, type ThrownStoneSpec } from "./props/ThrownStone";
import type { BuildFromStonesProps } from "./schema";
import {
  createBuildFromStonesTimeline,
  STONES_LAYOUT,
  type BuildFromStonesTimeline,
} from "./timeline";

/** Tactile 6-frame rapid recoil decay envelope (0..1..0) */
const recoilPulse = (frame: number, triggerFrames: number[], dur = 12): number => {
  let maxVal = 0;
  for (const tf of triggerFrames) {
    const local = frame - tf;
    if (local >= 0 && local <= dur) {
      const v = Math.sin((local / dur) * Math.PI);
      if (v > maxVal) maxVal = v;
    }
  }
  return maxVal;
};

/** Formats timeline progression cleanly as DAY 1 -> WEEK 2 -> MONTH 1..10 -> YEAR 1..5 */
const getTimelineLabel = (frame: number, T: BuildFromStonesTimeline): string => {
  if (frame < T.WEEK_2_MARK) return "DAY 1";
  if (frame < T.MONTH_1_MARK) return "WEEK 2";
  if (frame < T.MONTH_3_MARK) return "MONTH 1";
  if (frame < T.MONTH_6_MARK) return "MONTH 3";
  if (frame < T.MONTH_10_MARK) return "MONTH 6";
  if (frame < T.YEAR_1_MARK) return "MONTH 10";
  if (frame < T.YEAR_2_MARK) return "YEAR 1";
  if (frame < T.YEAR_3_MARK) return "YEAR 2";
  if (frame < T.YEAR_4_MARK) return "YEAR 3";
  if (frame < T.YEAR_5_MARK) return "YEAR 4";
  return "YEAR 5";
};

interface BuildFromStonesViewProps {
  frame: number;
  fps: number;
  T: BuildFromStonesTimeline;
  premiseHeader: string;
  finalTowerMeters: number;
  hudOpacity: number;
  climaxStageDim: number;
  endStateOpacity: number;
  cameraScale: number;
  cameraTy: number;
  shakeX: number;
  shakeY: number;
  isLoopClone?: boolean;
}

const BuildFromStonesView: React.FC<BuildFromStonesViewProps> = ({
  frame,
  fps,
  T,
  premiseHeader,
  finalTowerMeters,
  hudOpacity,
  climaxStageDim,
  endStateOpacity,
  cameraScale,
  cameraTy,
  shakeX,
  shakeY,
  isLoopClone = false,
}) => {
  const L = STONES_LAYOUT;

  // =========================================================================
  // PANEL OPACITY & DIMMING AFTER EARNED OUT STAMPS
  // =========================================================================
  const p1Dim = isLoopClone
    ? 1
    : frame >= T.P1_OUT_STAMP + 12
      ? interpolate(frame, [T.P1_OUT_STAMP + 12, T.P1_OUT_STAMP + 32], [1, 0.32], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const p2Dim = isLoopClone
    ? 1
    : frame >= T.P2_OUT_STAMP + 12
      ? interpolate(frame, [T.P2_OUT_STAMP + 12, T.P2_OUT_STAMP + 32], [1, 0.32], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const p1Op = p1Dim * climaxStageDim;
  const p2Op = p2Dim * climaxStageDim;
  const p3Op = climaxStageDim;

  // Opening step-out from crowd (x: 260 -> 540, f0..f60)
  const stepOutX = isLoopClone
    ? 260
    : interpolate(frame, [T.START, T.STEP_OUT_END], [260, 540], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      });

  // =========================================================================
  // PANEL 1: THE QUITTER (Steps out -> hit x2 -> drops tool -> retreats -> 60f hold -> OUT f450)
  // =========================================================================
  const p1X = isLoopClone
    ? 260
    : frame < T.P1_RETREAT_START
      ? stepOutX
      : interpolate(frame, [T.P1_RETREAT_START, T.P1_RETREAT_DONE], [540, 212], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeInOutCubic,
        });
  const p1Facing: "right" | "left" =
    !isLoopClone && frame >= T.P1_STONE_HIT_2 && frame < T.P1_RETREAT_DONE ? "left" : "right";
  const p1Pose: StickmanPoseName = isLoopClone
    ? "idle"
    : frame >= T.P1_STONE_HIT_2 && frame < T.P1_RETREAT_DONE
      ? "cower_retreat"
      : frame >= T.P1_RETREAT_DONE
        ? "crowd_mock"
        : "idle";
  const p1Pulse = isLoopClone ? 0 : recoilPulse(frame, [T.P1_STONE_HIT_1, T.P1_STONE_HIT_2]);
  const p1Look =
    !isLoopClone && frame >= T.P1_STONE_HIT_1 && frame < T.P1_RETREAT_DONE ? -16 : 0;

  const p1Stones: ThrownStoneSpec[] = [
    {
      id: "p1-s1",
      launchFrame: T.STONE_1_LAUNCH,
      hitFrame: T.P1_STONE_HIT_1,
      startX: 220,
      startY: L.p1GroundY - 90,
      targetX: 530,
      targetY: L.p1GroundY - 82,
      groundY: L.p1GroundY,
    },
    {
      id: "p1-s2",
      launchFrame: T.P1_STONE_HIT_2 - 42,
      hitFrame: T.P1_STONE_HIT_2,
      startX: 220,
      startY: L.p1GroundY - 92,
      targetX: 534,
      targetY: L.p1GroundY - 96,
      groundY: L.p1GroundY,
    },
  ];

  // =========================================================================
  // PANEL 2: THE EGO (Megaphone illusion -> barrage -> failed recovery -> shatter -> collapse -> 90f hold -> OUT f1050)
  // =========================================================================
  const p2BlastFrames = [T.P2_BLAST_1, T.P2_BLAST_2, T.P2_BLAST_3, T.P2_BLAST_MAX];
  const p2CrowdPushback = isLoopClone
    ? 0
    : recoilPulse(frame, [T.P2_BLAST_1, T.P2_BLAST_2, T.P2_BLAST_MAX], 28) * 15;

  const p2Pose: StickmanPoseName = isLoopClone
    ? "idle"
    : frame >= T.P2_COLLAPSE
      ? "collapse_empty"
      : frame >= T.P2_MEGAPHONE_SPAWN
        ? "megaphone_shout"
        : "idle";
  const p2Facing: "right" | "left" =
    !isLoopClone && frame >= T.P2_MEGAPHONE_SPAWN && frame < T.P2_COLLAPSE ? "left" : "right";
  const p2Strain = isLoopClone
    ? 0
    : frame >= T.P2_COLLAPSE
      ? 0
      : frame >= T.P2_STRAIN_START
        ? interpolate(
            frame,
            [T.P2_STRAIN_START, T.P2_BLAST_MAX, T.P2_MEGAPHONE_SHATTER],
            [0.22, 0.85, 1.0],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : 0;
  const p2Pulse = isLoopClone
    ? 0
    : recoilPulse(frame, [
        T.P2_BLAST_1,
        T.P2_BLAST_MAX,
        T.P2_STONE_1,
        T.P2_STONE_2,
        T.P2_STONE_3,
        T.P2_STONE_4,
        T.P2_COLLAPSE,
      ]);
  const p2GaugeVal = interpolate(
    frame,
    [T.P2_STRAIN_START, T.P2_BLAST_MAX, T.P2_MEGAPHONE_CRACK, T.P2_MEGAPHONE_SHATTER],
    [0.45, 0.84, 0.92, 1.0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const p2Stones: ThrownStoneSpec[] = [
    {
      id: "p2-s1",
      launchFrame: T.P2_STONE_1 - 36,
      hitFrame: T.P2_STONE_1,
      startX: 220,
      startY: L.p2GroundY - 88,
      targetX: 525,
      targetY: L.p2GroundY - 85,
      groundY: L.p2GroundY,
    },
    {
      id: "p2-s2",
      launchFrame: T.P2_STONE_2 - 36,
      hitFrame: T.P2_STONE_2,
      startX: 220,
      startY: L.p2GroundY - 94,
      targetX: 530,
      targetY: L.p2GroundY - 96,
      groundY: L.p2GroundY,
    },
    {
      id: "p2-s3",
      launchFrame: T.P2_STONE_3 - 34,
      hitFrame: T.P2_STONE_3,
      startX: 220,
      startY: L.p2GroundY - 90,
      targetX: 528,
      targetY: L.p2GroundY - 78,
      groundY: L.p2GroundY,
    },
    {
      id: "p2-s4",
      launchFrame: T.P2_STONE_4 - 34,
      hitFrame: T.P2_STONE_4,
      startX: 220,
      startY: L.p2GroundY - 92,
      targetX: 532,
      targetY: L.p2GroundY - 88,
      groundY: L.p2GroundY,
    },
  ];

  // =========================================================================
  // PANEL 3: THE BUILDER (Silent grind -> 3-cycle conversion -> Near-Quit Crisis -> Recovery -> 40m Summit)
  // =========================================================================
  const p3CourseFrames = [
    T.P3_BLOCK_1, // f360 (1m)
    T.P3_BLOCK_2, // f660 (2m)
    T.P3_BLOCK_3, // f840 (3m)
    T.P3_BLOCK_4, // f1140 (6m)
    T.P3_GRIND_STACK_1, // f1380 (14m)
    T.P3_GRIND_STACK_2, // f1500 (22m)
    T.P3_GRIND_STACK_3, // f1620 (28m)
    T.P3_KEYSTONE_LOCK, // f1980 (40m -> towerTopY = 1285)
  ];

  const p3HeightMeters = isLoopClone
    ? 0
    : Math.round(
        interpolate(
          frame,
          [
            T.START,
            T.P3_BLOCK_1 - 1,
            T.P3_BLOCK_1,
            T.P3_BLOCK_2,
            T.P3_BLOCK_3,
            T.P3_BLOCK_4,
            T.P3_GRIND_STACK_1,
            T.P3_GRIND_STACK_2,
            T.P3_GRIND_STACK_3,
            T.P3_STAND_HOIST,
            T.P3_KEYSTONE_LOCK,
          ],
          [0, 0, 1, 2, 3, 6, 14, 22, 28, 28, finalTowerMeters],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      );

  const p3ShoulderScale = isLoopClone
    ? 1.0
    : interpolate(frame, [T.SCENARIO_4_END, T.P3_KEYSTONE_LOCK], [1.0, 1.12], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  // Determine Builder's active pose, coordinates, scale & micro-physics across 8 scenarios
  let p3Pose: StickmanPoseName = "idle";
  let p3X = stepOutX;
  let p3Y: number = L.p3GroundY;
  let p3Scale = 0.72;
  let p3Strain = 0;
  let p3Look = 0;

  if (!isLoopClone) {
    const isPickWindow =
      (frame >= T.P2_MEGAPHONE_SPAWN && frame < T.P3_BLOCK_1 - 16) ||
      (frame >= T.P3_GRIND_HIT_1 + 14 && frame < T.P3_GRIND_STACK_1 - 18) ||
      (frame >= T.P3_GRIND_HIT_2 + 14 && frame < T.P3_GRIND_STACK_2 - 18) ||
      (frame >= T.P3_GRIND_HIT_3 + 14 && frame < T.P3_GRIND_STACK_3 - 18);

    const isStackWindow =
      (frame >= T.P3_BLOCK_1 - 16 && frame < T.P3_BLOCK_1 + 36) ||
      (frame >= T.P3_BLOCK_2 - 14 && frame < T.P3_BLOCK_2 + 30) ||
      (frame >= T.P3_BLOCK_3 - 14 && frame < T.P3_BLOCK_3 + 30) ||
      (frame >= T.P3_BLOCK_4 - 14 && frame < T.P3_BLOCK_4 + 34) ||
      (frame >= T.P3_GRIND_STACK_1 - 18 && frame < T.P3_GRIND_STACK_1 + 42) ||
      (frame >= T.P3_GRIND_STACK_2 - 18 && frame < T.P3_GRIND_STACK_2 + 42) ||
      (frame >= T.P3_GRIND_STACK_3 - 18 && frame < T.P3_GRIND_STACK_3 + 26);

    if (frame >= T.P3_KEYSTONE_LOCK) {
      // Scenario 7-8: Standing calm atop 40m luminous tower (towerTopY = 1285; head at ~1188 cleanly inside Panel 3!)
      p3Pose = "stand_summit";
      p3X = L.towerCenterX;
      p3Y = L.towerSummitY;
      p3Scale = 0.56;
      p3Look = 8; // serene downward-left gaze over silent crowd
    } else if (frame >= T.P3_STAND_HOIST && frame < T.P3_KEYSTONE_LOCK) {
      // Hoisting oversized amber boulder into keystone position
      p3Pose = "stack_stone";
      p3X = 532;
      p3Strain = interpolate(frame, [T.P3_STAND_HOIST, T.P3_KEYSTONE_LOCK], [0.42, 0.08], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      p3Look = -14;
    } else if (frame >= T.P3_CRISIS_HIT_3 && frame < T.P3_STAND_HOIST) {
      // Scenario 6: Near-Quit Crisis kneeling exhausted on groundY = 1545 -> recovery breath at f1830
      p3Pose = "kneel_exhausted";
      p3X = 528;
      p3Strain =
        frame < T.P3_RECOVERY_BREATH
          ? 0.92
          : interpolate(frame, [T.P3_RECOVERY_BREATH, T.P3_STAND_HOIST], [0.92, 0.08], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
      p3Look =
        frame >= T.P3_RECOVERY_BREATH
          ? interpolate(frame, [T.P3_RECOVERY_BREATH, T.P3_STAND_HOIST], [18, -12], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          : 20;
    } else if (isPickWindow) {
      p3Pose = "pick_stone";
      p3X = 520;
      p3Strain = frame >= T.SCENARIO_4_END ? 0.22 : 0.1;
      p3Look = 16;
    } else if (isStackWindow) {
      p3Pose = "stack_stone";
      p3X = 532;
      p3Strain = frame >= T.SCENARIO_4_END ? 0.18 : 0.08;
      p3Look = -10;
    } else {
      p3Pose = "idle";
      p3X = stepOutX;
      p3Strain = frame >= T.SCENARIO_4_END ? 0.15 : 0;
    }
  }

  const p3Pulse = isLoopClone
    ? 0
    : recoilPulse(frame, [
        T.P2_MEGAPHONE_SPAWN,
        T.P3_GRIND_HIT_1,
        T.P3_GRIND_HIT_2,
        T.P3_GRIND_HIT_3,
        T.P3_CRISIS_HIT_1,
        T.P3_CRISIS_HIT_2,
        T.P3_CRISIS_HIT_3,
        T.P3_KEYSTONE_LOCK,
      ]);

  const p3CrisisGaugeVal = interpolate(
    frame,
    [T.SCENARIO_5_END, T.P3_CRISIS_HIT_3, T.P3_RECOVERY_BREATH, T.P3_STAND_HOIST],
    [0.4, 0.94, 0.92, 0.28],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const p3Stones: ThrownStoneSpec[] = [
    {
      id: "p3-s1",
      launchFrame: T.P2_MEGAPHONE_SPAWN - 36,
      hitFrame: T.P2_MEGAPHONE_SPAWN,
      startX: 220,
      startY: L.p3GroundY - 88,
      targetX: 525,
      targetY: L.p3GroundY - 76,
      groundY: L.p3GroundY,
      pickupFrame: T.P3_BLOCK_1 - 12,
    },
    {
      id: "p3-g1",
      launchFrame: T.P3_GRIND_HIT_1 - 36,
      hitFrame: T.P3_GRIND_HIT_1,
      startX: 220,
      startY: L.p3GroundY - 90,
      targetX: 525,
      targetY: L.p3GroundY - 82,
      groundY: L.p3GroundY,
      pickupFrame: T.P3_GRIND_STACK_1 - 12,
    },
    {
      id: "p3-g2",
      launchFrame: T.P3_GRIND_HIT_2 - 36,
      hitFrame: T.P3_GRIND_HIT_2,
      startX: 220,
      startY: L.p3GroundY - 90,
      targetX: 525,
      targetY: L.p3GroundY - 82,
      groundY: L.p3GroundY,
      pickupFrame: T.P3_GRIND_STACK_2 - 12,
    },
    {
      id: "p3-g3",
      launchFrame: T.P3_GRIND_HIT_3 - 36,
      hitFrame: T.P3_GRIND_HIT_3,
      startX: 220,
      startY: L.p3GroundY - 90,
      targetX: 525,
      targetY: L.p3GroundY - 82,
      groundY: L.p3GroundY,
      pickupFrame: T.P3_GRIND_STACK_3 - 12,
    },
    // Scenario 6 Heavy Crisis Boulders (f1680, f1710, f1740)
    {
      id: "p3-c1",
      launchFrame: T.P3_CRISIS_HIT_1 - 28,
      hitFrame: T.P3_CRISIS_HIT_1,
      startX: 220,
      startY: L.p3GroundY - 98,
      targetX: 518,
      targetY: L.p3GroundY - 90,
      groundY: L.p3GroundY,
      heavy: true,
      pickupFrame: T.P3_KEYSTONE_LOCK,
    },
    {
      id: "p3-c2",
      launchFrame: T.P3_CRISIS_HIT_2 - 28,
      hitFrame: T.P3_CRISIS_HIT_2,
      startX: 220,
      startY: L.p3GroundY - 102,
      targetX: 536,
      targetY: L.p3GroundY - 86,
      groundY: L.p3GroundY,
      heavy: true,
      pickupFrame: T.P3_KEYSTONE_LOCK,
    },
    {
      id: "p3-c3",
      launchFrame: T.P3_CRISIS_HIT_3 - 28,
      hitFrame: T.P3_CRISIS_HIT_3,
      startX: 220,
      startY: L.p3GroundY - 104,
      targetX: 526,
      targetY: L.p3GroundY - 76,
      groundY: L.p3GroundY,
      heavy: true,
      pickupFrame: T.P3_STAND_HOIST + 6,
    },
  ];

  // Recovery breath ring expansion on Builder at f1830..f1890
  const breathRingP =
    !isLoopClone && frame >= T.P3_RECOVERY_BREATH && frame <= T.P3_STAND_HOIST
      ? interpolate(frame, [T.P3_RECOVERY_BREATH, T.P3_STAND_HOIST], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        })
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
      {/* =====================================================================
          LAYER 1: StageCamera — Wraps 3-panel visual world, characters, props, FX, stamps
          Smoothly zooms onto Panel 3 during Scenarios 5-6 and pulls wide (1.0) at f2100!
         ===================================================================== */}
      <AbsoluteFill
        style={{
          transform: `translate(${shakeX.toFixed(2)}px, ${(cameraTy + shakeY).toFixed(
            2
          )}px) scale(${cameraScale.toFixed(4)})`,
          transformOrigin: "50% 80%",
        }}
      >
        {/* FocusSpotlight locks warmly onto Panel 3 after both Panel 1 & 2 are eliminated */}
        <FocusSpotlight
          activePanelIndex={!isLoopClone && frame >= T.P3_SPOTLIGHT_LOCK && frame < T.PAYOFF_HOLD_START ? 2 : null}
          panelCount={3}
          layout="vertical"
          dimOpacity={0.22}
          bounds={{ left: L.safeLeft, top: L.p1Top, width: L.safeWidth, height: L.p3Bottom - L.p1Top }}
          accent="amber"
          exitOpacity={endStateOpacity * climaxStageDim}
        />

        <svg
          width={1080}
          height={1920}
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0 }}
        >
          {/* Horizontal Panel Dividers strictly inside x: 80..900 */}
          <g stroke="rgba(250, 250, 250, 0.14)" strokeWidth={1.5} opacity={climaxStageDim}>
            <line x1={L.safeLeft} y1={L.div1Y} x2={L.safeRight} y2={L.div1Y} />
            <line x1={L.safeLeft} y1={L.div2Y} x2={L.safeRight} y2={L.div2Y} />
          </g>

          {/* 2.5D Atmospheric Backdrops, Overhead Volumetric Lamp Cones & Shaded Ground Strips */}
          <AtmosphericBackdrop
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.p1GroundY}
            height={115}
            opacity={p1Op * 0.85}
          />
          <OverheadLampCone
            id="p1-lamp"
            x={550}
            topY={L.p1Top + 14}
            groundY={L.p1GroundY}
            spreadWidth={320}
            color="#FDE68A"
            intensity={p1Op * 0.9}
          />
          <GroundFloorStrip
            id="p1-floor"
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.p1GroundY}
            highlightX={550}
            opacity={p1Op}
          />

          <AtmosphericBackdrop
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.p2GroundY}
            height={115}
            opacity={p2Op * 0.85}
          />
          <OverheadLampCone
            id="p2-lamp"
            x={550}
            topY={L.p2Top + 14}
            groundY={L.p2GroundY}
            spreadWidth={320}
            color={!isLoopClone && frame >= T.P2_STRAIN_START ? "#FDA4AF" : "#FDE68A"}
            intensity={p2Op * 0.9}
          />
          <GroundFloorStrip
            id="p2-floor"
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.p2GroundY}
            highlightX={550}
            highlightColor={!isLoopClone && frame >= T.P2_STRAIN_START ? COLORS.crimson : "#FDE68A"}
            opacity={p2Op}
          />

          <AtmosphericBackdrop
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.p3GroundY}
            height={125}
            opacity={p3Op * 0.9}
          />
          <OverheadLampCone
            id="p3-lamp"
            x={510}
            topY={L.p3Top - 6}
            groundY={L.p3GroundY}
            spreadWidth={420}
            color={!isLoopClone && frame >= T.P3_KEYSTONE_LOCK ? COLORS.amber : "#FDE68A"}
            intensity={p3Op * (!isLoopClone && frame >= T.P3_KEYSTONE_LOCK ? 1.0 : 0.88)}
          />
          <GroundFloorStrip
            id="p3-floor"
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.p3GroundY}
            highlightX={600}
            highlightColor={COLORS.amber}
            opacity={p3Op}
          />

          {/* ==================== PANEL 1: THE QUITTER ==================== */}
          <g opacity={p1Op}>
            <CrowdCluster
              frame={isLoopClone ? 0 : frame}
              groundY={L.p1GroundY}
              mockStartFrame={T.CROWD_MOCK_START}
              panelKey="p1"
              opacity={endStateOpacity}
            />
            <StarterTool
              frame={isLoopClone ? 0 : frame}
              x={L.buildPadX}
              groundY={L.p1GroundY}
              dropFrame={T.P1_TOOL_DROP}
              opacity={endStateOpacity}
            />
            <StickmanRig
              pose={p1Pose}
              x={p1X}
              y={L.p1GroundY}
              scale={0.72}
              facing={p1Facing}
              strokeColor={COLORS.textPrimary}
              expression="none"
              renderStyle="cinematic"
              actionPulse={p1Pulse}
              headLookTarget={p1Look}
              idleSeed={101}
              filterId="stones-p1"
            />
            {!isLoopClone && (
              <>
                <ThrownStone frame={frame} stones={p1Stones} opacity={endStateOpacity} />
                <ImpactBurst
                  variant="dust"
                  x={534}
                  y={L.p1GroundY - 78}
                  triggerFrame={T.P1_STONE_HIT_1}
                  accent="coldBlue"
                  scale={0.95}
                  seed={11}
                />
                <ImpactBurst
                  variant="dust"
                  x={534}
                  y={L.p1GroundY - 84}
                  triggerFrame={T.P1_STONE_HIT_2}
                  accent="coldBlue"
                  scale={1.05}
                  seed={12}
                />
                <ImpactBurst
                  variant="dust"
                  x={L.buildPadX}
                  y={L.p1GroundY}
                  triggerFrame={T.P1_TOOL_DROP}
                  accent="white"
                  scale={0.85}
                  seed={13}
                />
              </>
            )}
          </g>

          {/* ==================== PANEL 2: THE EGO ==================== */}
          <g opacity={p2Op}>
            <CrowdCluster
              frame={isLoopClone ? 0 : frame}
              groundY={L.p2GroundY}
              mockStartFrame={T.CROWD_MOCK_START}
              pushbackPx={p2CrowdPushback}
              panelKey="p2"
              opacity={endStateOpacity}
            />
            <StarterTool
              frame={isLoopClone ? 0 : frame}
              x={L.buildPadX}
              groundY={L.p2GroundY}
              popOutStartFrame={T.P2_TOOL_SWAP_START}
              showStarterBrick={frame < T.P2_MEGAPHONE_SPAWN}
              opacity={endStateOpacity}
            />
            <StickmanRig
              pose={p2Pose}
              x={isLoopClone ? 260 : stepOutX}
              y={L.p2GroundY}
              scale={0.72}
              facing={p2Facing}
              strokeColor={COLORS.textPrimary}
              accent={COLORS.crimson}
              auraIntensity={
                !isLoopClone && frame >= T.P2_STRAIN_START && frame < T.P2_COLLAPSE ? 0.55 : 0
              }
              expression="none"
              renderStyle="cinematic"
              strainLevel={p2Strain}
              actionPulse={p2Pulse}
              idleSeed={202}
              filterId="stones-p2"
            />
            {!isLoopClone && (
              <>
                <MegaphoneProp
                  frame={frame}
                  spawnFrame={T.P2_MEGAPHONE_SPAWN}
                  blastFrames={p2BlastFrames}
                  crackFrame={T.P2_MEGAPHONE_CRACK}
                  shatterFrame={T.P2_MEGAPHONE_SHATTER}
                  x={488}
                  y={L.p2GroundY - 118}
                  groundY={L.p2GroundY}
                  opacity={endStateOpacity}
                />
                <ThrownStone frame={frame} stones={p2Stones} opacity={endStateOpacity} />
                {frame >= T.P2_STRAIN_START && frame < T.P2_OUT_STAMP && (
                  <StrainGauge
                    value={p2GaugeVal}
                    x={500}
                    y={860}
                    width={116}
                    label="EGO STRAIN"
                    snapFrame={T.P2_MEGAPHONE_SHATTER}
                    exitOpacity={endStateOpacity}
                  />
                )}
                <ImpactBurst
                  variant="ring"
                  x={476}
                  y={L.p2GroundY - 118}
                  triggerFrame={T.P2_BLAST_1}
                  accent="crimson"
                  scale={0.9}
                  seed={21}
                />
                <ImpactBurst
                  variant="ring"
                  x={476}
                  y={L.p2GroundY - 118}
                  triggerFrame={T.P2_BLAST_MAX}
                  accent="crimson"
                  durationFrames={34}
                  scale={1.2}
                  seed={22}
                />
                <ImpactBurst
                  variant="crack"
                  x={488}
                  y={L.p2GroundY - 118}
                  triggerFrame={T.P2_MEGAPHONE_CRACK}
                  accent="crimson"
                  scale={1.0}
                  seed={23}
                />
                <ImpactBurst
                  variant="spark"
                  x={488}
                  y={L.p2GroundY - 118}
                  triggerFrame={T.P2_MEGAPHONE_SHATTER}
                  accent="crimson"
                  scale={1.2}
                  seed={24}
                />
                <ImpactBurst
                  variant="dust"
                  x={540}
                  y={L.p2GroundY}
                  triggerFrame={T.P2_COLLAPSE}
                  accent="crimson"
                  scale={1.25}
                  seed={25}
                />
                <DeltaPopup
                  text="+1 ARGUMENT"
                  x={540}
                  y={908}
                  triggerFrame={T.P2_BLAST_1 + 5}
                  durationFrames={44}
                  accent="crimson"
                  fontSize={22}
                />
              </>
            )}
          </g>

          {/* ==================== PANEL 3: THE BUILDER ==================== */}
          <g opacity={p3Op}>
            <CrowdCluster
              frame={isLoopClone ? 0 : frame}
              groundY={L.p3GroundY}
              mockStartFrame={T.CROWD_MOCK_START}
              silentGazeFrame={T.CROWD_SILENCE_SNAP}
              panelKey="p3"
              opacity={endStateOpacity}
            />
            <StarterTool
              frame={isLoopClone ? 0 : frame}
              x={L.buildPadX}
              groundY={L.p3GroundY}
              popOutStartFrame={T.P3_TOOL_STOW_START}
              showStarterBrick={frame < T.P3_BLOCK_1}
              opacity={endStateOpacity}
            />
            {!isLoopClone && (
              <StoneTower
                frame={frame}
                fps={fps}
                leftX={L.towerLeft}
                width={L.towerWidth}
                groundY={L.p3GroundY}
                summitY={L.towerSummitY}
                courseFrames={p3CourseFrames}
                keystoneFrame={T.P3_KEYSTONE_LOCK}
                opacity={endStateOpacity}
              />
            )}

            {/* Warm Amber Recovery Breath Ring during Scenario 6 (f1830..f1890) */}
            {breathRingP > 0.01 && (
              <circle
                cx={p3X}
                cy={L.p3GroundY - 76}
                r={18 + breathRingP * 76}
                fill="none"
                stroke={COLORS.amber}
                strokeWidth={3.2 * (1 - breathRingP * 0.6)}
                opacity={(1 - breathRingP) * 0.85}
              />
            )}

            <StickmanRig
              pose={p3Pose}
              x={p3X}
              y={p3Y}
              scale={p3Scale}
              shoulderScale={p3ShoulderScale}
              facing="right"
              strokeColor={COLORS.textPrimary}
              accent={COLORS.amber}
              auraIntensity={
                !isLoopClone && frame >= T.P3_KEYSTONE_LOCK
                  ? 0.72
                  : !isLoopClone && frame >= T.SCENARIO_4_END
                    ? 0.28
                    : 0
              }
              expression="none"
              renderStyle="cinematic"
              strainLevel={p3Strain}
              actionPulse={p3Pulse}
              headLookTarget={p3Look}
              idleSeed={303}
              filterId="stones-p3"
            />

            {!isLoopClone && (
              <>
                <ThrownStone frame={frame} stones={p3Stones} opacity={endStateOpacity} />

                {/* Scenario 6 Crisis StrainGauge (f1650..f1920) */}
                {frame >= T.SCENARIO_5_END && frame < T.P3_LIFT_APEX && (
                  <StrainGauge
                    value={p3CrisisGaugeVal}
                    x={520}
                    y={1310}
                    width={118}
                    label={frame >= T.P3_RECOVERY_BREATH ? "BREATHE" : "PRESSURE"}
                    exitOpacity={endStateOpacity}
                  />
                )}

                {/* Tactile ImpactBursts on Block Placements & Crisis Impacts */}
                <ImpactBurst
                  variant="spark"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 32}
                  triggerFrame={T.P3_BLOCK_1}
                  accent="amber"
                  scale={0.9}
                  seed={31}
                />
                <ImpactBurst
                  variant="spark"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 145}
                  triggerFrame={T.P3_GRIND_STACK_1}
                  durationFrames={42}
                  accent="amber"
                  scale={1.1}
                  seed={32}
                />
                <ImpactBurst
                  variant="spark"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 185}
                  triggerFrame={T.P3_GRIND_STACK_2}
                  durationFrames={34}
                  accent="amber"
                  scale={1.1}
                  seed={33}
                />
                <ImpactBurst
                  variant="spark"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 220}
                  triggerFrame={T.P3_GRIND_STACK_3}
                  durationFrames={34}
                  accent="amber"
                  scale={1.15}
                  seed={34}
                />
                <ImpactBurst
                  variant="dust"
                  x={526}
                  y={L.p3GroundY}
                  triggerFrame={T.P3_CRISIS_HIT_3}
                  durationFrames={38}
                  accent="coldBlue"
                  scale={1.25}
                  seed={35}
                />
                <ImpactBurst
                  variant="ring"
                  x={L.towerCenterX}
                  y={L.towerSummitY}
                  triggerFrame={T.P3_KEYSTONE_LOCK}
                  durationFrames={44}
                  accent="amber"
                  scale={1.45}
                  seed={36}
                />
                <ImpactBurst
                  variant="dust"
                  x={190}
                  y={L.p3GroundY}
                  triggerFrame={T.CROWD_SILENCE_SNAP + 10}
                  accent="coldBlue"
                  scale={0.85}
                  seed={37}
                />

                {/* Clean Single-Active DeltaPopups */}
                <DeltaPopup
                  text="+1 BLOCK"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 68}
                  triggerFrame={T.P3_BLOCK_1 + 5}
                  durationFrames={42}
                  accent="amber"
                  fontSize={22}
                />
                <DeltaPopup
                  text="+1 BLOCK"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 135}
                  triggerFrame={T.P3_BLOCK_4 + 5}
                  durationFrames={42}
                  accent="amber"
                  fontSize={22}
                />
                <DeltaPopup
                  text="+4m"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 180}
                  triggerFrame={T.P3_GRIND_STACK_1 + 6}
                  durationFrames={44}
                  accent="amber"
                  fontSize={26}
                />
                <DeltaPopup
                  text="+6m"
                  x={L.towerCenterX}
                  y={L.p3GroundY - 220}
                  triggerFrame={T.P3_GRIND_STACK_2 + 6}
                  durationFrames={44}
                  accent="amber"
                  fontSize={26}
                />
              </>
            )}
          </g>
        </svg>

        {/* Panel 1 Earned StatusStamp ("OUT" + subLabel="HID IN THE CROWD") — strictly x <= 860 */}
        {!isLoopClone && frame >= T.P1_OUT_STAMP && endStateOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 472,
              left: 380,
              width: 400,
              display: "flex",
              justifyContent: "center",
              opacity: climaxStageDim * (frame >= T.P1_OUT_STAMP + 36 ? 0.72 : 1),
              zIndex: 24,
            }}
          >
            <div style={{ transform: "scale(0.62)", transformOrigin: "center top" }}>
              <StatusStamp
                variant="stamp"
                text="OUT"
                subLabel="HID IN THE CROWD"
                triggerFrame={T.P1_OUT_STAMP}
                accent="crimson"
                rotationDeg={-10}
                slamSpeed="dramatic"
                exitOpacity={endStateOpacity}
              />
            </div>
          </div>
        )}

        {/* Panel 2 Earned StatusStamp ("OUT" + subLabel="0 BUILT. BURNED OUT.") — strictly x <= 860 */}
        {!isLoopClone && frame >= T.P2_OUT_STAMP && endStateOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 906,
              left: 380,
              width: 400,
              display: "flex",
              justifyContent: "center",
              opacity: climaxStageDim * (frame >= T.P2_OUT_STAMP + 36 ? 0.72 : 1),
              zIndex: 24,
            }}
          >
            <div style={{ transform: "scale(0.62)", transformOrigin: "center top" }}>
              <StatusStamp
                variant="stamp"
                text="OUT"
                subLabel="0 BUILT. BURNED OUT."
                triggerFrame={T.P2_OUT_STAMP}
                accent="crimson"
                rotationDeg={-10}
                slamSpeed="dramatic"
                exitOpacity={endStateOpacity}
              />
            </div>
          </div>
        )}
      </AbsoluteFill>

      {/* =====================================================================
          LAYER 2: FixedHudLayer — Strictly OUTSIDE StageCamera!
          All HUD inside x: 80..900, y: 235..1595. Fades strictly to 0 at f2272..f2280.
         ===================================================================== */}
      <BrandWatermark text="P S Y V I K O" y={122} opacity={0.3 * hudOpacity} />
      <ViewfinderFrame opacity={0.2 * hudOpacity} />

      {hudOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 40,
            opacity: hudOpacity,
          }}
        >
          {/* Global Premise Header & Clean Glowing Timeline Counter (x: 80..900, y: 235..290) */}
          <div
            style={{
              position: "absolute",
              top: L.headerTop,
              left: L.safeLeft,
              width: L.safeWidth,
              height: 55,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <EditorialLabel text={premiseHeader} accent="muted" size={24} />
            <EditorialMetric
              valueText={isLoopClone ? "DAY 1" : getTimelineLabel(frame, T)}
              accent={!isLoopClone && frame >= T.YEAR_5_MARK ? "amber" : "white"}
              size={44}
              glow
            />
          </div>

          {/* 3 Clean Borderless Editorial Panel Labels & Glowing Height Counters */}
          {[
            {
              label: "THE QUITTER",
              topY: 324,
              accent: "white" as const,
              meters: 0,
              op: p1Dim,
              glow: false,
            },
            {
              label: "THE EGO",
              topY: 758,
              accent: !isLoopClone && frame >= T.P2_STRAIN_START ? ("crimson" as const) : ("white" as const),
              meters: 0,
              op: p2Dim,
              glow: !isLoopClone && frame >= T.P2_STRAIN_START && frame < T.P2_OUT_STAMP,
            },
            {
              label: "THE BUILDER",
              topY: 1192,
              accent: "amber" as const,
              meters: p3HeightMeters,
              op: 1,
              glow: !isLoopClone && p3HeightMeters > 0,
            },
          ].map((row) => (
            <div
              key={row.label}
              style={{
                position: "absolute",
                top: row.topY,
                left: 96,
                width: 788,
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                opacity: row.op,
              }}
            >
              <EditorialLabel text={row.label} accent={row.accent} size={30} glow={row.glow} />
              <EditorialMetric
                valueText={`${row.meters}m`}
                unit="HEIGHT"
                accent={row.meters > 0 ? "amber" : "white"}
                size={40}
                glow={row.meters > 0}
              />
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const BuildFromStones: React.FC<BuildFromStonesProps> = ({
  bpm,
  finalTowerMeters,
  premiseHeader,
  punchlineLine1,
  punchlineLine2,
  enableAudio,
  musicSeed,
  bgmStartSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const T = React.useMemo(() => createBuildFromStonesTimeline(bpm, fps), [bpm, fps]);

  // HUD Clearance (f2272..f2280, 8f) -> strictly 0 before Beat 76 Punchline!
  const hudOpacity = interpolate(
    frame,
    [T.HUD_CLEAR_START, T.HUD_CLEAR_DONE],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Stage dims gracefully to 0.35 at Climax (f2280+) keeping Panel 3 Builder & silent crowd readable below
  const climaxStageDim = interpolate(
    frame,
    [T.CLIMAX_HIT, T.CLIMAX_HIT + 10],
    [1, 0.35],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Anti-Ghosting Loop Reset:
  // f2442..f2460 (18f): End state & punchline fade strictly to 0
  // f2460..f2490 (30f): Zero-Ghosting Dark Clearance Window (f2475 = 0% ghosting!)
  // f2490..f2520 (30f): Clean fade-in to exact Frame 0 state
  const endStateOpacity = interpolate(
    frame,
    [T.LOOP_END_FADE_START, T.LOOP_CLEAR_START],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    }
  );
  const loopResetFadeIn = interpolate(
    frame,
    [T.LOOP_RESET_FADE_IN, T.TOTAL_FRAMES - 1],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );

  // StageCamera (Layer 1 ONLY): Smooth push anchored on Panel 3 (Scenarios 5-6) -> Wide Pull-out (1.0) at f2100!
  const cameraScale = interpolate(
    frame,
    [
      T.START,
      T.SCENARIO_2_END,
      T.SCENARIO_4_END,
      T.SCENARIO_5_END,
      T.P3_CRISIS_HIT_3,
      T.CROWD_SILENCE_SNAP,
      T.PAYOFF_HOLD_START,
    ],
    [1.0, 1.01, 1.02, 1.08, 1.11, 1.11, 1.0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );
  const cameraTy = interpolate(
    frame,
    [T.START, T.SCENARIO_4_END, T.SCENARIO_5_END, T.CROWD_SILENCE_SNAP, T.PAYOFF_HOLD_START],
    [0, 0, -24, -24, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );

  // Micro Camera Shakes synced to exact physical impacts & stamp landings
  const sP1Stamp = computeCameraShake(frame, T.P1_OUT_STAMP + 10, { intensity: 6, durationFrames: 3, seed: 11 });
  const sCrack = computeCameraShake(frame, T.P2_MEGAPHONE_CRACK, { intensity: 4, durationFrames: 2, seed: 14 });
  const sCollapse = computeCameraShake(frame, T.P2_COLLAPSE, { intensity: 7, durationFrames: 4, seed: 19 });
  const sP2Stamp = computeCameraShake(frame, T.P2_OUT_STAMP + 10, { intensity: 7, durationFrames: 4, seed: 22 });
  const sCrisis1 = computeCameraShake(frame, T.P3_CRISIS_HIT_1, { intensity: 5, durationFrames: 3, seed: 31 });
  const sCrisis2 = computeCameraShake(frame, T.P3_CRISIS_HIT_2, { intensity: 5, durationFrames: 3, seed: 32 });
  const sCrisis3 = computeCameraShake(frame, T.P3_CRISIS_HIT_3, { intensity: 7, durationFrames: 3, seed: 33 });
  const sClimax = computeCameraShake(frame, T.CLIMAX_HIT, { intensity: 8, durationFrames: 4, seed: 44 });

  const shakeX =
    sP1Stamp.x + sCrack.x + sCollapse.x + sP2Stamp.x + sCrisis1.x + sCrisis2.x + sCrisis3.x + sClimax.x;
  const shakeY =
    sP1Stamp.y + sCrack.y + sCollapse.y + sP2Stamp.y + sCrisis1.y + sCrisis2.y + sCrisis3.y + sClimax.y;

  // 8-Scenario Beat-Synced Audio Choreography (anti-clipping headroom < 0.90)
  const sfxEvents = React.useMemo<SfxEvent[]>(() => {
    return [
      // Scenario 1
      { frame: 15, type: "footstepGroup", volume: 0.25, playbackRate: 0.98 },
      { frame: 35, type: "footstepGroup", volume: 0.25, playbackRate: 1.03 },
      { frame: T.CROWD_MOCK_START, type: "crowdScoff", volume: 0.35 },
      { frame: T.STONE_1_LAUNCH + 25, type: "stoneWhoosh", volume: 0.3 },
      { frame: T.P1_STONE_HIT_1, type: "stoneHit", volume: 0.48, playbackRate: 1.0 },

      // Scenario 2
      { frame: T.P1_STONE_HIT_2, type: "stoneHit", volume: 0.48, playbackRate: 0.96 },
      { frame: T.P1_TOOL_DROP, type: "toolDrop", volume: 0.42 },
      { frame: T.P2_BLAST_1, type: "megaphoneBlast", volume: 0.48, playbackRate: 0.98 },
      { frame: T.P3_BLOCK_1, type: "stoneStack", volume: 0.4, playbackRate: 0.98 },
      { frame: T.P1_OUT_STAMP + 10, type: "stamp", volume: 0.62 },
      { frame: T.P2_BLAST_2, type: "megaphoneBlast", volume: 0.46, playbackRate: 1.02 },

      // Scenario 3
      { frame: T.P2_STONE_1, type: "stoneHit", volume: 0.42, playbackRate: 0.95 },
      { frame: T.P2_STONE_2, type: "stoneHit", volume: 0.42, playbackRate: 1.02 },
      { frame: T.P3_BLOCK_2, type: "stoneStack", volume: 0.36, playbackRate: 1.0 },
      { frame: T.P2_BLAST_MAX, type: "megaphoneBlast", volume: 0.54, playbackRate: 1.06 },
      { frame: T.P2_STONE_3, type: "stoneHit", volume: 0.42, playbackRate: 1.05 },
      { frame: T.P2_MEGAPHONE_CRACK, type: "megaphoneCrack", volume: 0.52 },
      { frame: T.P3_BLOCK_3, type: "stoneStack", volume: 0.36, playbackRate: 1.02 },

      // Scenario 4
      { frame: T.P2_MEGAPHONE_SHATTER, type: "megaphoneShatter", volume: 0.58 },
      { frame: T.P2_COLLAPSE, type: "bodyCollapse", volume: 0.52 },
      { frame: T.P2_OUT_STAMP + 10, type: "stamp", volume: 0.65, playbackRate: 0.96 },
      { frame: T.P3_BLOCK_4, type: "stoneStack", volume: 0.4, playbackRate: 1.03 },

      // Scenario 5: Multi-Year Grind
      { frame: T.P3_GRIND_HIT_1, type: "stoneHit", volume: 0.4, playbackRate: 0.94 },
      { frame: T.P3_GRIND_STACK_1, type: "stoneStack", volume: 0.46, playbackRate: 0.98 },
      { frame: T.P3_GRIND_HIT_2, type: "stoneHit", volume: 0.4, playbackRate: 1.0 },
      { frame: T.P3_GRIND_STACK_2, type: "stoneStack", volume: 0.46, playbackRate: 1.02 },
      { frame: T.P3_GRIND_HIT_3, type: "stoneHit", volume: 0.4, playbackRate: 1.05 },
      { frame: T.P3_GRIND_STACK_3, type: "stoneStack", volume: 0.46, playbackRate: 1.06 },

      // Scenario 6: Near-Quit Crisis & Recovery Breath
      { frame: T.P3_CRISIS_HIT_1, type: "stoneHit", volume: 0.56, playbackRate: 0.94 },
      { frame: T.P3_CRISIS_HIT_2, type: "stoneHit", volume: 0.56, playbackRate: 0.98 },
      { frame: T.P3_CRISIS_HIT_3, type: "stoneHit", volume: 0.58, playbackRate: 0.92 },
      { frame: T.P3_CRISIS_HIT_3 + 2, type: "kneeImpact", volume: 0.48 },
      { frame: T.P3_RECOVERY_BREATH, type: "recoveryBreath", volume: 0.55 },
      { frame: T.P3_STAND_HOIST, type: "heavyLiftRumble", volume: 0.42 },

      // Scenario 7: Keystone Lock & 3.0s Visual Payoff Hold
      { frame: T.P3_KEYSTONE_LOCK, type: "towerIgnite", volume: 0.58 },
      { frame: T.CROWD_SILENCE_SNAP, type: "crowdMurmurStop", volume: 0.32 },
      { frame: T.TENSION_RISER_START, type: "tensionRiser", volume: 0.34 },

      // Scenario 8: Late Punchline Slap (Beat 76 = f2280)
      { frame: T.CLIMAX_HIT, type: "impact", volume: 0.72 },
      { frame: T.CLIMAX_SUB_TICK, type: "punchlineSubTick", volume: 0.38 },
    ];
  }, [T]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack, overflow: "hidden" }}>
      <SoundEngine
        muted={!enableAudio}
        events={sfxEvents}
        bgm={{
          randomFromLibrary: true,
          musicSeed,
          trimBefore: Math.round(bgmStartSec * fps),
          baseVolume: 0.46,
          climaxBoost: {
            frame: T.CLIMAX_HIT,
            volume: 0.65,
            rampFrames: 4,
          },
          fadeInFrames: 24,
          fadeOutFrames: 60,
          duckingZones: [
            {
              startFrame: T.P3_CRISIS_HIT_3, // f1740..f1830 tense breath spotlight
              endFrame: T.P3_RECOVERY_BREATH,
              multiplier: 0.52,
              rampFrames: 12,
            },
            {
              startFrame: T.CROWD_SILENCE_SNAP, // f2040..f2279 Pre-Drop Silence ducking to ~0.10
              endFrame: T.CLIMAX_HIT - 1,
              multiplier: 0.22,
              rampFrames: 12,
            },
          ],
        }}
      />

      {/* Main Episode Layer (unmounted cleanly during f2460..f2490 clearance -> 0% ghosting!) */}
      {endStateOpacity > 0.005 && (
        <AbsoluteFill style={{ opacity: endStateOpacity }}>
          <BuildFromStonesView
            frame={frame}
            fps={fps}
            T={T}
            premiseHeader={premiseHeader}
            finalTowerMeters={finalTowerMeters}
            hudOpacity={hudOpacity}
            climaxStageDim={climaxStageDim}
            endStateOpacity={endStateOpacity}
            cameraScale={cameraScale}
            cameraTy={cameraTy}
            shakeX={shakeX}
            shakeY={shakeY}
          />
        </AbsoluteFill>
      )}

      {/* Late Punchline Overlay (Beat 76 = f2280 = 90.48% duration!)
          Upper-center y: 700..940 (offsetY = -140) leaving Panel 3 Builder & tower unobstructed below! */}
      <PunchlineOverlay
        triggerFrame={T.CLIMAX_HIT}
        line1={punchlineLine1}
        line2={punchlineLine2}
        accentWord="build your floor."
        accent={COLORS.amber}
        backdropOpacity={0.56}
        shakeIntensity={7}
        shakeDurationFrames={4}
        fadeOutStartFrame={T.LOOP_END_FADE_START}
        fadeOutEndFrame={T.LOOP_CLEAR_START}
        offsetY={-140}
      />

      {/* Clean Frame 0 Loop Reset Layer (f2490..f2520 — 0% ghosting!) */}
      {loopResetFadeIn > 0.005 && (
        <AbsoluteFill style={{ opacity: loopResetFadeIn }}>
          <BuildFromStonesView
            frame={0}
            fps={fps}
            T={T}
            premiseHeader={premiseHeader}
            finalTowerMeters={finalTowerMeters}
            hudOpacity={1}
            climaxStageDim={1}
            endStateOpacity={1}
            cameraScale={1}
            cameraTy={0}
            shakeX={0}
            shakeY={0}
            isLoopClone
          />
        </AbsoluteFill>
      )}

      <EnvironmentFX
        mode="none"
        vignetteStrength={0.34}
        filmGrainOpacity={0.04}
        seed={707}
      />
    </AbsoluteFill>
  );
};
