import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SoundEngine, type SfxEvent } from "../../components/audio/SoundEngine";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import {
  DeltaPopup,
  FocusSpotlight,
  ImpactBurst,
  StrainGauge,
} from "../../components/fx/InteractiveFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { StatusStamp } from "../../components/hud/StatusStamp";
import {
  StickmanRig,
  type StickmanExpression,
  type StickmanPose,
  type StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../lib/theme";
import { computeCameraShake, easing } from "../../lib/timing";
import { BackInjuryCrack } from "./props/BackInjuryCrack";
import { BarbellSet, getBarbellRestY } from "./props/BarbellSet";
import { BreathRing } from "./props/BreathRing";
import { DustCobweb } from "./props/DustCobweb";
import {
  PlateUpgradePulseFX,
  RepChalkBurstFX,
  SighVaporFX,
  TriumphBurstFX,
} from "./props/KineticFX";
import { MicroCallout } from "./props/MicroCallout";
import { PlanningBoard } from "./props/PlanningBoard";
import { SeasonBackdrop } from "./props/SeasonBackdrop";
import type { JanuaryGymCrowdProps } from "./schema";
import {
  createGymCrowdTimeline,
  GYM_LAYOUT,
  type GymCrowdTimeline,
} from "./timeline";

/**
 * Converts day-of-year (1..365) deterministically to "JAN 1" .. "DEC 31"
 */
const formatDayOfYear = (dayFloat: number): string => {
  const day = Math.max(1, Math.min(365, Math.round(dayFloat)));
  const months: [string, number][] = [
    ["JAN", 31],
    ["FEB", 28],
    ["MAR", 31],
    ["APR", 30],
    ["MAY", 31],
    ["JUN", 30],
    ["JUL", 31],
    ["AUG", 31],
    ["SEP", 30],
    ["OCT", 31],
    ["NOV", 30],
    ["DEC", 31],
  ];
  let rem = day;
  for (const [name, count] of months) {
    if (rem <= count) return `${name} ${rem}`;
    rem -= count;
  }
  return "DEC 31";
};

/** Helper for short tactile actionPulse envelope (0..1..0) */
const pulseEnvelope = (frame: number, triggerFrame: number, dur = 16): number => {
  const local = frame - triggerFrame;
  if (local < 0 || local > dur) return 0;
  return Math.sin((local / dur) * Math.PI);
};

interface GymCrowdViewProps {
  frame: number;
  fps: number;
  T: GymCrowdTimeline;
  premiseHeader: string;
  col1Label: string;
  col2Label: string;
  col3Label: string;
  hudOpacity: number;
  climaxStageDim: number;
  endStateOpacity: number;
  cameraScale: number;
  cameraTx: number;
  shakeX: number;
  shakeY: number;
  isLoopClone?: boolean;
}

const GymCrowdView: React.FC<GymCrowdViewProps> = ({
  frame,
  fps,
  T,
  premiseHeader,
  col1Label,
  col2Label,
  col3Label,
  hudOpacity,
  climaxStageDim,
  endStateOpacity,
  cameraScale,
  cameraTx,
  shakeX,
  shakeY,
  isLoopClone = false,
}) => {
  const L = GYM_LAYOUT;

  // =========================================================================
  // GLOBAL CALENDAR (JAN 1 -> DEC 31 across 8 Scenarios)
  // =========================================================================
  const dayOfYear = interpolate(
    frame,
    [
      T.START,
      T.SCENARIO_1_END, // Hold JAN 1 through Scenario 1
      T.SPOT_ALL_RETURN, // JAN 9 (day 9)
      T.ELIM_1_STAMP, // JAN 18 (day 18)
      T.PLAN_V2_START, // FEB 1 (day 32)
      T.ELIM_2_STAMP, // MAR 2 (day 61)
      T.SEASON_RAIN, // APR 1 (day 91)
      T.SEASON_SUMMER, // JUL 1 (day 182)
      T.SEASON_AUTUMN, // OCT 1 (day 274)
      T.SEASON_WINTER, // DEC 1 (day 335)
      T.WINTER_FAIL_CRASH, // DEC 15 (day 349)
      T.BREATH_RING_START, // DEC 20 (day 354)
      T.PRE_DROP_SILENCE, // DEC 31 (day 365)
    ],
    [1, 1, 9, 18, 32, 61, 91, 182, 274, 335, 349, 354, 365],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const calendarText = formatDayOfYear(dayOfYear);
  const yearProgress = (dayOfYear - 1) / 364;

  // Opening Premise Header ("365 DAYS. 3 MINDSETS.") visible f0..f165, fades cleanly f165..f180
  const premiseOpacity =
    interpolate(frame, [T.PREMISE_FADE_START, T.SCENARIO_1_END], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) * hudOpacity;

  // Active Spotlight index during Scenario 2 staggered focus (f180..f510)
  const spotlightIdx: number | null =
    isLoopClone || frame < T.SPOT_COL1_START || frame >= T.SPOT_ALL_RETURN
      ? null
      : frame < T.SPOT_COL2_START
        ? 0
        : frame < T.SPOT_COL3_START
          ? 1
          : 2;

  // Per-column opacity (dimming after earned OUT stamps)
  const getColOpacity = (col: 1 | 2 | 3): number => {
    if (isLoopClone) return 1;
    if (col === 1 && frame >= T.ELIM_1_STAMP + 12) {
      return interpolate(frame, [T.ELIM_1_STAMP + 12, T.ELIM_1_STAMP + 32], [1, 0.28], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
    if (col === 2 && frame >= T.ELIM_2_STAMP + 12) {
      return interpolate(frame, [T.ELIM_2_STAMP + 12, T.ELIM_2_STAMP + 32], [1, 0.28], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
    }
    if (spotlightIdx !== null) {
      return col - 1 === spotlightIdx ? 1.0 : 0.52;
    }
    return 1;
  };

  const col1Op = getColOpacity(1) * climaxStageDim;
  const col2Op = getColOpacity(2) * climaxStageDim;
  const col3Op = getColOpacity(3) * climaxStageDim;

  // Opening ready clap pulse for all 3 characters (f48)
  const readyPulse = isLoopClone ? 0 : pulseEnvelope(frame, T.READY_CLAP, 16) * 0.75;

  // =========================================================================
  // COLUMN 1: THE HYPE (Ego 225 LBS -> Warning -> Failed Comeback -> Break -> Hold -> OUT)
  // =========================================================================
  const col1Plates =
    frame < T.PLATE_CLANK_1
      ? 1
      : frame < T.PLATE_CLANK_2
        ? 2
        : frame < T.PLATE_CLANK_3
          ? 3
          : 4;
  const col1Lbs = col1Plates === 1 ? 65 : col1Plates === 2 ? 115 : col1Plates === 3 ? 175 : 225;
  const col1Sessions = Math.round(
    interpolate(frame, [T.SCENARIO_1_END, T.COL1_WARN_START, T.BACK_SNAP], [0, 5, 7], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  const col1RestY = getBarbellRestY(L.groundY, col1Plates);
  let col1BarY = col1RestY;
  let col1Pose: StickmanPoseName = "idle";
  let col1Expr: StickmanExpression = "neutral";
  let col1Strain = 0;
  let col1Look = 0;
  let col1Pulse = readyPulse;
  let col1Tremor = 0;

  if (frame >= T.HYPE_LIFT_START && frame < T.COL1_WARN_START) {
    // Scenario 2: Smug ego overhead lift glancing right at rivals (+18deg)
    const liftUp = interpolate(frame, [T.HYPE_LIFT_START, T.HYPE_LIFT_START + 22], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    col1BarY = interpolate(liftUp, [0, 1], [col1RestY, 1146]);
    col1Pose = "barbell_overlift";
    col1Expr = "annoyed";
    col1Look = interpolate(frame, [T.HYPE_LIFT_START + 20, T.HYPE_LIFT_START + 42], [0, 18], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    col1Strain = 0.25;
    col1Pulse = pulseEnvelope(frame, T.HYPE_LIFT_START + 22, 14) * 0.65;
  } else if (frame >= T.COL1_WARN_START && frame < T.COL1_COMEBACK_START) {
    // Scenario 3 Stage 1 (Warning): StrainGauge 78% -> 95%, tremor + sweat
    col1Pose = "barbell_overlift";
    col1BarY = 1148 + Math.sin(frame * 0.4) * 4;
    col1Expr = "angry";
    col1Strain = interpolate(frame, [T.COL1_WARN_START, T.COL1_COMEBACK_START], [0.65, 0.88], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    col1Tremor = 2.4;
  } else if (frame >= T.COL1_COMEBACK_START && frame < T.BACK_SNAP) {
    // Scenario 3 Stage 2 (Struggle & Failed Comeback): Bar dips to shoulders, forces push back up!
    const dipAndPush = interpolate(
      frame,
      [T.COL1_COMEBACK_START, T.COL1_COMEBACK_START + 34, T.COL1_COMEBACK_PEAK],
      [1150, 1206, 1148],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeInOutCubic }
    );
    col1BarY = dipAndPush;
    col1Pose = "barbell_overlift";
    col1Expr = "angry";
    col1Strain = 0.96;
    col1Tremor = 3.2;
    col1Pulse = pulseEnvelope(frame, T.COL1_COMEBACK_START + 34, 18) * 0.85;
  } else if (frame >= T.BACK_SNAP) {
    // Scenario 3 Stage 3-4: Back snaps f714 -> barbell crashes f726 -> 54f hold -> OUT f780!
    const fallP = interpolate(frame, [T.BACK_SNAP, T.BARBELL_CRASH], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInCubic,
    });
    const bounce =
      frame >= T.BARBELL_CRASH && frame <= T.BARBELL_CRASH + 10
        ? Math.sin(((frame - T.BARBELL_CRASH) / 10) * Math.PI) * 14
        : 0;
    col1BarY = interpolate(fallP, [0, 1], [1148, col1RestY]) - bounce;
    col1Pose = "injury_collapse";
    col1Expr = "panicked";
    col1Pulse = pulseEnvelope(frame, T.BACK_SNAP, 14) * 0.9;
  }

  const col1GaugeVal = interpolate(
    frame,
    [T.COL1_WARN_START, T.COL1_COMEBACK_START, T.BACK_SNAP],
    [0.76, 0.92, 0.99],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // =========================================================================
  // COLUMN 2: THE PLANNER (Board -> Plan V2 -> Struggle -> Drop -> 110f Hold -> OUT)
  // =========================================================================
  const col2Pose: StickmanPoseName =
    frame < T.SPOT_COL2_START
      ? "idle"
      : frame < T.PLANNER_DROP_SIT
        ? "planning_obsess"
        : "planner_giveup";
  const col2Expr: StickmanExpression =
    frame < T.SPOT_COL2_START
      ? "neutral"
      : frame < T.COL2_STRUGGLE_START
        ? "deadpan"
        : frame < T.PLANNER_DROP_SIT
          ? "annoyed"
          : "annoyed";
  // Glances down at dusty barbell during struggle (f960..f1060)
  const col2Look =
    frame >= T.COL2_STRUGGLE_START && frame < T.PLANNER_DROP_SIT
      ? interpolate(
          frame,
          [T.COL2_STRUGGLE_START, T.COL2_STRUGGLE_START + 30, T.COL2_STRUGGLE_START + 65, T.PLANNER_DROP_SIT],
          [0, 22, 22, -8],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;
  const col2Strain =
    frame >= T.COL2_STRUGGLE_START && frame < T.PLANNER_DROP_SIT
      ? interpolate(frame, [T.COL2_STRUGGLE_START, T.PLANNER_DROP_SIT], [0.5, 0.88], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;
  const col2GaugeVal = interpolate(
    frame,
    [T.COL2_STRUGGLE_START, T.PLANNER_DROP_SIT],
    [0.72, 0.97],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // =========================================================================
  // COLUMN 3: THE SHOW-UP (65 -> 225 LBS, 4 Seasons, Failed Lift -> One Breath -> Triumph)
  // =========================================================================
  const col3Plates =
    frame < T.PLATE_UPGRADE_1
      ? 1
      : frame < T.PLATE_UPGRADE_2
        ? 2
        : frame < T.SEASON_WINTER
          ? 3
          : 4;
  const col3Lbs =
    frame < T.PLATE_UPGRADE_1
      ? Math.round(
          interpolate(frame, [T.PLAN_V2_START, T.SEASON_RAIN], [65, 95], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        )
      : frame < T.PLATE_UPGRADE_2
        ? 135
        : frame < T.PLATE_UPGRADE_3
          ? 165
          : frame < T.SEASON_WINTER
            ? 195
            : 225;

  const col3Sessions = Math.round(
    interpolate(
      frame,
      [
        T.SCENARIO_1_END,
        T.PLAN_V2_START,
        T.SEASON_RAIN,
        T.SEASON_SUMMER,
        T.SEASON_AUTUMN,
        T.SEASON_WINTER,
        T.PRE_DROP_SILENCE,
      ],
      [0, 22, 48, 130, 175, 205, 220],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    )
  );

  const col3ShoulderScale = interpolate(
    frame,
    [T.SPOT_ALL_RETURN, T.PRE_DROP_SILENCE],
    [1.0, 1.14],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const col3RestY = getBarbellRestY(L.groundY, col3Plates);
  let col3Pose: StickmanPoseName = "idle";
  let col3PoseOffset: Partial<StickmanPose> | undefined;
  let col3BarY = col3RestY;
  let col3Expr: StickmanExpression = "neutral";
  let col3Strain = 0;
  let col3Look = 0;
  let col3Pulse = readyPulse;
  let col3Tremor = 0;

  if (frame < T.SPOT_COL3_START) {
    col3Pose = "idle";
    col3BarY = col3RestY;
  } else if (frame >= T.WINTER_ATTEMPT && frame < T.WINTER_FAIL_CRASH) {
    // Scenario 6: Winter Failed 225 LBS Attempt — lifts midway, stalls, strains 95%!
    const attemptP = interpolate(frame, [T.WINTER_ATTEMPT, T.WINTER_ATTEMPT + 36], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    col3Pose = "barbell_steady_lift";
    col3BarY = interpolate(attemptP, [0, 1], [col3RestY, 1218]);
    col3PoseOffset = {
      hipOffsetY: 16,
      torsoLean: 10,
      backUpperArm: -28,
      frontUpperArm: -28,
    };
    col3Expr = "angry";
    col3Strain = interpolate(frame, [T.WINTER_ATTEMPT, T.WINTER_FAIL_CRASH], [0.65, 0.96], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    col3Tremor = 2.8;
  } else if (frame >= T.WINTER_FAIL_CRASH && frame < T.BREATH_RING_START) {
    // Barbell drops back to floor (f1830..f1890) — tense pause where viewer wonders if Col 3 is OUT!
    const dropP = interpolate(frame, [T.WINTER_FAIL_CRASH, T.WINTER_FAIL_CRASH + 10], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInCubic,
    });
    const bounce =
      frame >= T.WINTER_FAIL_CRASH + 10 && frame <= T.WINTER_FAIL_CRASH + 18
        ? Math.sin(((frame - (T.WINTER_FAIL_CRASH + 10)) / 8) * Math.PI) * 8
        : 0;
    col3BarY = interpolate(dropP, [0, 1], [1218, col3RestY]) - bounce;
    col3Pose = "exhausted_breathe";
    col3Expr = "annoyed";
    col3Strain = 0.72;
    col3Pulse = pulseEnvelope(frame, T.WINTER_FAIL_CRASH + 10, 14) * 0.85;
  } else if (frame >= T.BREATH_RING_START && frame < T.FINAL_GRIP) {
    // Scenario 7 Part 1: ONE BREATH recovery — hunched, amber BreathRing expands, calms down
    col3Pose = "exhausted_breathe";
    col3BarY = col3RestY;
    const headLift = interpolate(frame, [T.BREATH_RING_START + 55, T.FINAL_GRIP], [0, -24], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    col3PoseOffset = { headTilt: headLift };
    col3Expr = frame >= T.BREATH_RING_START + 45 ? "relieved" : "annoyed";
    col3Strain = interpolate(frame, [T.BREATH_RING_START, T.FINAL_GRIP], [0.55, 0.1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (frame >= T.FINAL_GRIP && frame < T.PRE_DROP_SILENCE) {
    // Scenario 7 Part 2: Grips 225 LBS (f2010) -> gritty slow ascent (f2050..f2160) floor -> overhead!
    const ascentP = interpolate(frame, [T.FINAL_ASCENT_START, T.PRE_DROP_SILENCE], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });
    col3Pose = ascentP > 0.75 ? "barbell_triumph_hold" : "barbell_steady_lift";
    col3BarY = interpolate(ascentP, [0, 0.45, 1], [col3RestY, 1206, 1130]);
    col3Expr = ascentP > 0.85 ? "relieved" : "neutral";
    col3Look = ascentP < 0.2 ? -10 : 0;
    col3Strain = ascentP > 0.1 && ascentP < 0.82 ? 0.52 : 0;
    col3Pulse = pulseEnvelope(frame, T.FINAL_GRIP, 14) * 0.7;
  } else if (frame >= T.PRE_DROP_SILENCE) {
    // Scenario 8: DEC 31 Triumph Hold — rock-solid 225 LBS overhead lockout!
    col3Pose = "barbell_triumph_hold";
    col3BarY = 1130;
    col3Expr = "relieved";
    col3Pulse = pulseEnvelope(frame, T.PRE_DROP_SILENCE, 16) * 0.6;
  } else {
    // Scenarios 2-6 steady clean-and-press cycles (with brief slip in Rain & strain in Heat)
    const speedDiv = frame >= T.SEASON_SUMMER && frame < T.SEASON_AUTUMN ? 36 : 28;
    const repCycle = 0.5 - 0.5 * Math.cos(((frame - T.SPOT_COL3_START) / speedDiv) * Math.PI);
    const slipOffset = pulseEnvelope(frame, T.RAIN_SLIP, 20);
    col3Pose = "barbell_steady_lift";
    col3PoseOffset = {
      hipOffsetY: (1 - repCycle) * 10 + slipOffset * 14,
      torsoLean: slipOffset * 12,
      backUpperArm: -18 + repCycle * 22,
      frontUpperArm: -18 + repCycle * 22,
      backForearm: 16 - repCycle * 14,
      frontForearm: 16 - repCycle * 14,
    };
    col3BarY = interpolate(repCycle, [0, 1], [1204, 1126]) + slipOffset * 18;
    col3Expr = slipOffset > 0.2 ? "panicked" : "neutral";
    col3Strain =
      frame >= T.SEASON_SUMMER && frame < T.SEASON_AUTUMN
        ? 0.55
        : slipOffset > 0.1
          ? 0.6
          : 0;
    col3Pulse = Math.max(readyPulse, slipOffset * 0.85);
  }

  // Col 3 Winter StrainGauge (pulses crimson 92% on failed lift -> calms to amber 42% on ONE BREATH)
  const col3WinterGaugeVal = interpolate(
    frame,
    [T.WINTER_ATTEMPT, T.WINTER_FAIL_CRASH, T.BREATH_RING_START, T.FINAL_GRIP],
    [0.72, 0.94, 0.9, 0.42],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Active Season Micro-Callout for Col 3
  const col3SeasonCallout =
    frame >= T.SEASON_RAIN && frame < T.SEASON_SUMMER
      ? { text: "APR • RAIN", accent: "coldBlue" as const, s: T.SEASON_RAIN, e: T.SEASON_SUMMER }
      : frame >= T.SEASON_SUMMER && frame < T.SEASON_AUTUMN
        ? { text: "JUL • HEAT", accent: "amber" as const, s: T.SEASON_SUMMER, e: T.SEASON_AUTUMN }
        : frame >= T.SEASON_AUTUMN && frame < T.SEASON_WINTER
          ? { text: "OCT • WIND", accent: "white" as const, s: T.SEASON_AUTUMN, e: T.SEASON_WINTER }
          : frame >= T.SEASON_WINTER && frame < T.BREATH_RING_START
            ? { text: "DEC • STORM", accent: "coldBlue" as const, s: T.SEASON_WINTER, e: T.BREATH_RING_START }
            : null;

  // Warm amber triumph halo behind Col 3 at DEC 31 (f2160+)
  const triumphHaloOp =
    interpolate(frame, [T.PRE_DROP_SILENCE, T.PRE_DROP_SILENCE + 24], [0, 0.26], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) * endStateOpacity;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
      {/* =====================================================================
          LAYER 1: StageCamera — Wraps 3 columns, stickmen, barbells, InteractiveFX, OUT stamps
          Zooms & pans smoothly toward Col 3 in Scenarios 5-7, pulls wide in Scenario 8!
         ===================================================================== */}
      <AbsoluteFill
        style={{
          transform: `translate(${(cameraTx + shakeX).toFixed(2)}px, ${shakeY.toFixed(
            2
          )}px) scale(${cameraScale.toFixed(4)})`,
          transformOrigin: "50% 62%",
        }}
      >
        {/* Subtle FocusSpotlight during Scenario 2 staggered introduction */}
        <FocusSpotlight
          activePanelIndex={spotlightIdx}
          panelCount={3}
          layout="horizontal"
          dimOpacity={0.34}
          bounds={{ left: L.safeLeft, top: 468, width: L.safeWidth, height: 960 }}
          accent={spotlightIdx === 0 ? "crimson" : spotlightIdx === 1 ? "coldBlue" : "amber"}
          exitOpacity={endStateOpacity * climaxStageDim}
        />

        <svg
          width={1080}
          height={1920}
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0 }}
        >
          {/* 3-Column Hairline Dividers inside Safe Bounds (x: 80..900) */}
          <g stroke="rgba(250, 250, 250, 0.14)" strokeWidth={1.5} opacity={climaxStageDim}>
            <line x1={L.col2Left} y1={468} x2={L.col2Left} y2={1425} />
            <line x1={L.col3Left} y1={468} x2={L.col3Left} y2={1425} />
          </g>

          {/* Identical Locked Floor Baseline GROUND_Y = 1360 across all 3 columns */}
          <line
            x1={L.safeLeft}
            y1={L.groundY}
            x2={L.safeRight}
            y2={L.groundY}
            stroke="rgba(250, 250, 250, 0.3)"
            strokeWidth={3}
            strokeLinecap="round"
            opacity={climaxStageDim}
          />

          {/* ==================== COL 1: THE HYPE ==================== */}
          <g opacity={col1Op}>
            <StickmanRig
              pose={isLoopClone ? "idle" : col1Pose}
              x={L.col1X}
              y={L.groundY}
              scale={0.86}
              facing="right"
              strokeColor={COLORS.textPrimary}
              accent={COLORS.crimson}
              auraIntensity={
                !isLoopClone && frame >= T.HYPE_LIFT_START && frame < T.ELIM_1_STAMP ? 0.35 : 0
              }
              expression={isLoopClone ? "neutral" : col1Expr}
              strainLevel={isLoopClone ? 0 : col1Strain}
              actionPulse={col1Pulse}
              headLookTarget={isLoopClone ? 0 : col1Look}
              idleSeed={1}
              filterId="gym-col1"
            />
            <BarbellSet
              frame={frame}
              fps={fps}
              x={L.col1X}
              barY={isLoopClone ? getBarbellRestY(L.groundY, 1) : col1BarY}
              platesPerSide={isLoopClone ? 1 : col1Plates}
              plateAddFrames={
                isLoopClone ? [] : [T.PLATE_CLANK_1, T.PLATE_CLANK_2, T.PLATE_CLANK_3]
              }
              accent={!isLoopClone && col1Plates >= 2 ? "crimson" : "white"}
              tremorPx={isLoopClone ? 0 : col1Tremor}
              opacity={endStateOpacity}
            />
            {!isLoopClone && (
              <>
                <ImpactBurst
                  variant="dust"
                  x={L.col1X}
                  y={L.groundY}
                  triggerFrame={T.READY_CLAP}
                  accent="white"
                  scale={0.7}
                  seed={11}
                />
                {frame >= T.COL1_WARN_START && frame < T.ELIM_1_STAMP && (
                  <StrainGauge
                    value={col1GaugeVal}
                    x={L.col1X}
                    y={1084}
                    width={118}
                    label="LOAD"
                    snapFrame={T.BACK_SNAP}
                    exitOpacity={endStateOpacity}
                  />
                )}
                <BackInjuryCrack
                  frame={frame}
                  triggerFrame={T.BACK_SNAP}
                  endFrame={T.CRACK_UNMOUNT}
                  x={L.col1X}
                  y={1265}
                />
                <ImpactBurst
                  variant="dust"
                  x={L.col1X}
                  y={L.groundY}
                  triggerFrame={T.BARBELL_CRASH}
                  accent="crimson"
                  scale={1.25}
                  seed={31}
                />
                <DeltaPopup
                  text="EGO LIFT"
                  x={L.col1X}
                  y={1068}
                  triggerFrame={T.HYPE_LIFT_START + 8}
                  durationFrames={44}
                  accent="crimson"
                  fontSize={22}
                />
                <MicroCallout
                  frame={frame}
                  startFrame={T.BACK_SNAP}
                  endFrame={T.ELIM_1_STAMP + 30}
                  x={L.col1X}
                  y={L.calloutY}
                  text="INJURED"
                  accent="crimson"
                  masterOpacity={hudOpacity}
                />
              </>
            )}
          </g>

          {/* ==================== COL 2: THE PLANNER ==================== */}
          <g opacity={col2Op}>
            {!isLoopClone && (
              <PlanningBoard
                frame={frame}
                fps={fps}
                spawnFrame={T.SPOT_COL2_START}
                dropMarkerFrame={T.PLANNER_DROP_SIT}
                centerX={L.col2X}
                groundY={L.groundY}
                opacity={endStateOpacity}
              />
            )}
            <StickmanRig
              pose={isLoopClone ? "idle" : col2Pose}
              x={L.col2X - (col2Pose === "planning_obsess" && !isLoopClone ? 38 : 0)}
              y={L.groundY}
              scale={0.86}
              facing="right"
              strokeColor={COLORS.textPrimary}
              accent={COLORS.coldBlue}
              auraIntensity={
                !isLoopClone && frame >= T.SPOT_COL2_START && frame < T.ELIM_2_STAMP ? 0.25 : 0
              }
              expression={isLoopClone ? "neutral" : col2Expr}
              strainLevel={isLoopClone ? 0 : col2Strain}
              actionPulse={readyPulse}
              headLookTarget={isLoopClone ? 0 : col2Look}
              idleSeed={2}
              filterId="gym-col2"
            />
            <BarbellSet
              frame={frame}
              fps={fps}
              x={L.col2X}
              barY={getBarbellRestY(L.groundY, 1)}
              platesPerSide={1}
              accent="white"
              opacity={
                !isLoopClone && frame >= T.PLAN_V2_START
                  ? 0.4 * endStateOpacity
                  : endStateOpacity
              }
            />
            {!isLoopClone && (
              <>
                <ImpactBurst
                  variant="dust"
                  x={L.col2X}
                  y={L.groundY}
                  triggerFrame={T.READY_CLAP}
                  accent="white"
                  scale={0.7}
                  seed={22}
                />
                <DustCobweb
                  frame={frame}
                  startFrame={T.PLAN_V2_START}
                  endGrowFrame={T.ELIM_2_STAMP}
                  x={L.col2X}
                  groundY={L.groundY}
                  opacity={endStateOpacity}
                />
                {frame >= T.COL2_STRUGGLE_START && frame < T.ELIM_2_STAMP && (
                  <StrainGauge
                    value={col2GaugeVal}
                    x={L.col2X}
                    y={1006}
                    width={118}
                    label="OVERTHINK"
                    snapFrame={T.PLANNER_DROP_SIT}
                    exitOpacity={endStateOpacity}
                  />
                )}
                <ImpactBurst
                  variant="dust"
                  x={L.col2X + 14}
                  y={L.groundY}
                  triggerFrame={T.PLANNER_DROP_SIT + 10}
                  accent="coldBlue"
                  scale={0.85}
                  seed={44}
                />
                <SighVaporFX
                  frame={frame}
                  startFrame={T.PLANNER_DROP_SIT + 14}
                  x={L.col2X + 8}
                  y={1232}
                  color={COLORS.coldBlue}
                />
                <DeltaPopup
                  text="0 REPS"
                  x={L.col2X}
                  y={1016}
                  triggerFrame={T.PLANNER_CALLOUT_START}
                  durationFrames={44}
                  accent="coldBlue"
                  fontSize={22}
                />
                <DeltaPopup
                  text="PLAN V2"
                  x={L.col2X}
                  y={1016}
                  triggerFrame={T.PLAN_V2_START + 12}
                  durationFrames={44}
                  accent="coldBlue"
                  fontSize={22}
                />
              </>
            )}
          </g>

          {/* ==================== COL 3: THE SHOW-UP ==================== */}
          <g opacity={col3Op}>
            {/* Clipped 4-Season Weather Backdrop inside Col 3 (x: 626..900) */}
            {!isLoopClone && (
              <SeasonBackdrop
                frame={frame}
                colLeft={L.col3Left}
                colWidth={L.colWidth}
                topY={470}
                groundY={L.groundY}
                rainStart={T.SEASON_RAIN}
                summerStart={T.SEASON_SUMMER}
                autumnStart={T.SEASON_AUTUMN}
                winterStart={T.SEASON_WINTER}
                clearFrame={T.PRE_DROP_SILENCE}
                opacity={endStateOpacity}
              />
            )}

            {/* DEC 31 Warm Amber Triumph Halo & Geometric Burst behind Col 3 */}
            {!isLoopClone && triumphHaloOp > 0.005 && (
              <ellipse
                cx={L.col3X}
                cy={L.groundY - 125}
                rx={110}
                ry={175}
                fill={COLORS.amber}
                opacity={triumphHaloOp}
              />
            )}
            {!isLoopClone && (
              <>
                <TriumphBurstFX
                  frame={frame}
                  triggerFrame={T.VICTORY_REVEAL}
                  x={L.col3X}
                  y={L.groundY - 160}
                />
                <PlateUpgradePulseFX
                  frame={frame}
                  upgradeFrames={[
                    T.PLATE_UPGRADE_1,
                    T.PLATE_UPGRADE_2,
                    T.PLATE_UPGRADE_3,
                    T.SEASON_WINTER,
                  ]}
                  x={L.col3X}
                  barY={col3BarY}
                />
                {frame >= T.SPOT_COL3_START && frame < T.WINTER_ATTEMPT && (
                  <RepChalkBurstFX
                    frame={frame}
                    startFrame={T.SPOT_COL3_START}
                    endFrame={T.WINTER_ATTEMPT}
                    repPeriodFrames={28}
                    x={L.col3X}
                    barTopY={1126}
                  />
                )}
              </>
            )}

            <StickmanRig
              pose={isLoopClone ? "idle" : col3Pose}
              poseOffset={isLoopClone ? undefined : col3PoseOffset}
              x={L.col3X}
              y={L.groundY}
              scale={0.86}
              shoulderScale={isLoopClone ? 1.0 : col3ShoulderScale}
              facing="right"
              strokeColor={COLORS.textPrimary}
              accent={COLORS.amber}
              auraIntensity={
                !isLoopClone && frame >= T.SEASON_RAIN
                  ? interpolate(frame, [T.SEASON_RAIN, T.PRE_DROP_SILENCE], [0.22, 0.85], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    })
                  : 0
              }
              expression={isLoopClone ? "neutral" : col3Expr}
              strainLevel={isLoopClone ? 0 : col3Strain}
              actionPulse={col3Pulse}
              headLookTarget={isLoopClone ? 0 : col3Look}
              idleSeed={3}
              filterId="gym-col3"
            />
            <BarbellSet
              frame={frame}
              fps={fps}
              x={L.col3X}
              barY={isLoopClone ? getBarbellRestY(L.groundY, 1) : col3BarY}
              platesPerSide={isLoopClone ? 1 : col3Plates}
              plateAddFrames={
                isLoopClone
                  ? []
                  : [T.PLATE_UPGRADE_1, T.PLATE_UPGRADE_2, T.PLATE_UPGRADE_3, T.SEASON_WINTER]
              }
              accent={!isLoopClone && col3Plates >= 2 ? "amber" : "white"}
              tremorPx={isLoopClone ? 0 : col3Tremor}
              opacity={endStateOpacity}
            />

            {/* Col 3 InteractiveFX: Dust, Rain Slip, Winter Fail Crash, StrainGauge, BreathRing, Final Spark */}
            {!isLoopClone && (
              <>
                <ImpactBurst
                  variant="dust"
                  x={L.col3X}
                  y={L.groundY}
                  triggerFrame={T.READY_CLAP}
                  accent="white"
                  scale={0.7}
                  seed={33}
                />
                <ImpactBurst
                  variant="dust"
                  x={L.col3X}
                  y={L.groundY}
                  triggerFrame={T.RAIN_SLIP}
                  accent="coldBlue"
                  scale={0.9}
                  seed={55}
                />
                <ImpactBurst
                  variant="dust"
                  x={L.col3X}
                  y={L.groundY}
                  triggerFrame={T.WINTER_FAIL_CRASH + 8}
                  accent="crimson"
                  scale={1.15}
                  seed={66}
                />
                <ImpactBurst
                  variant="spark"
                  x={L.col3X}
                  y={col3RestY}
                  triggerFrame={T.FINAL_GRIP}
                  accent="amber"
                  scale={1.1}
                  seed={77}
                />
                {frame >= T.WINTER_ATTEMPT && frame < T.FINAL_GRIP && (
                  <StrainGauge
                    value={col3WinterGaugeVal}
                    x={L.col3X}
                    y={1094}
                    width={118}
                    label={frame >= T.BREATH_RING_START ? "FOCUS" : "MAX LOAD"}
                    exitOpacity={endStateOpacity}
                  />
                )}
                <BreathRing
                  frame={frame}
                  startFrame={T.BREATH_RING_START}
                  endFrame={T.FINAL_GRIP}
                  cx={L.col3X}
                  cy={L.groundY - 122}
                />
                <SighVaporFX
                  frame={frame}
                  startFrame={T.BREATH_RING_START + 10}
                  x={L.col3X + 12}
                  y={1188}
                  color={COLORS.amber}
                />

                {/* Col 3 DeltaPopups & Season MicroCallouts */}
                <DeltaPopup
                  text="+1 REP"
                  x={L.col3X}
                  y={1070}
                  triggerFrame={T.SHOWUP_CALLOUT_START}
                  durationFrames={44}
                  accent="amber"
                  fontSize={22}
                />
                <DeltaPopup
                  text="+40 LBS"
                  x={L.col3X}
                  y={1070}
                  triggerFrame={T.PLATE_UPGRADE_1}
                  durationFrames={42}
                  accent="amber"
                  fontSize={22}
                />
                <DeltaPopup
                  text="+30 LBS"
                  x={L.col3X}
                  y={1070}
                  triggerFrame={T.PLATE_UPGRADE_2}
                  durationFrames={42}
                  accent="amber"
                  fontSize={22}
                />
                <DeltaPopup
                  text="ONE BREATH"
                  x={L.col3X}
                  y={1064}
                  triggerFrame={T.BREATH_RING_START + 8}
                  durationFrames={45}
                  accent="amber"
                  fontSize={22}
                />
                {col3SeasonCallout && (
                  <MicroCallout
                    frame={frame}
                    startFrame={col3SeasonCallout.s}
                    endFrame={col3SeasonCallout.e}
                    x={L.col3X}
                    y={L.calloutY}
                    text={col3SeasonCallout.text}
                    accent={col3SeasonCallout.accent}
                    masterOpacity={hudOpacity}
                  />
                )}
                <MicroCallout
                  frame={frame}
                  startFrame={T.VICTORY_REVEAL}
                  endFrame={T.HUD_CLEAR_START}
                  x={L.col3X}
                  y={L.calloutY}
                  text="225 LBS • CLEAN"
                  accent="amber"
                  masterOpacity={hudOpacity}
                />
              </>
            )}
          </g>

          {/* Barbell Weight Badges cleanly below floor baseline (y = 1398) */}
          {hudOpacity > 0.005 && (
            <g opacity={hudOpacity}>
              <text
                x={L.col1X}
                y={L.weightBadgeY}
                textAnchor="middle"
                fill={col1Lbs >= 225 && !isLoopClone ? COLORS.crimson : COLORS.textMuted}
                fontFamily={FONTS.hud}
                fontSize={18}
                fontWeight={800}
                letterSpacing="1.5"
                opacity={col1Op}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {isLoopClone ? "65 LBS" : `${col1Lbs} LBS`}
              </text>
              <text
                x={L.col2X}
                y={L.weightBadgeY}
                textAnchor="middle"
                fill={COLORS.textMuted}
                fontFamily={FONTS.hud}
                fontSize={18}
                fontWeight={800}
                letterSpacing="1.5"
                opacity={col2Op}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {isLoopClone || frame < T.SPOT_COL2_START ? "65 LBS" : "0 LBS"}
              </text>
              <text
                x={L.col3X}
                y={L.weightBadgeY}
                textAnchor="middle"
                fill={!isLoopClone && col3Lbs >= 135 ? COLORS.amber : COLORS.textMuted}
                fontFamily={FONTS.hud}
                fontSize={18}
                fontWeight={800}
                letterSpacing="1.5"
                opacity={col3Op}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {isLoopClone ? "65 LBS" : `${col3Lbs} LBS`}
              </text>
            </g>
          )}
        </svg>

        {/* Col 1 Earned Elimination Stamp ("OUT" + subLabel="INJURED • JAN 18") */}
        {!isLoopClone && frame >= T.ELIM_1_STAMP && endStateOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 1094,
              left: L.col1Left,
              width: L.colWidth,
              display: "flex",
              justifyContent: "center",
              opacity: climaxStageDim * (frame >= T.ELIM_1_STAMP + 36 ? 0.68 : 1),
              zIndex: 24,
            }}
          >
            <div style={{ transform: "scale(0.56)", transformOrigin: "center top" }}>
              <StatusStamp
                variant="stamp"
                text="OUT"
                subLabel="INJURED • JAN 18"
                triggerFrame={T.ELIM_1_STAMP}
                accent="crimson"
                rotationDeg={-8}
                slamSpeed="dramatic"
                exitOpacity={endStateOpacity}
              />
            </div>
          </div>
        )}

        {/* Col 2 Earned Elimination Stamp ("OUT" + subLabel="0 REPS • MAR 2") */}
        {!isLoopClone && frame >= T.ELIM_2_STAMP && endStateOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 1060,
              left: L.col2Left,
              width: L.colWidth,
              display: "flex",
              justifyContent: "center",
              opacity: climaxStageDim * (frame >= T.ELIM_2_STAMP + 36 ? 0.68 : 1),
              zIndex: 24,
            }}
          >
            <div style={{ transform: "scale(0.56)", transformOrigin: "center top" }}>
              <StatusStamp
                variant="stamp"
                text="OUT"
                subLabel="0 REPS • MAR 2"
                triggerFrame={T.ELIM_2_STAMP}
                accent="crimson"
                rotationDeg={-8}
                slamSpeed="dramatic"
                exitOpacity={endStateOpacity}
              />
            </div>
          </div>
        )}
      </AbsoluteFill>

      {/* =====================================================================
          LAYER 2: FixedHudLayer — OUTSIDE StageCamera (never clips or pans out!)
          Fades to strictly 0 at f2390..f2398 before Late Punchline at f2400!
         ===================================================================== */}
      <BrandWatermark text="P S Y V I K O" y={122} opacity={0.3 * hudOpacity} />

      {hudOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: L.safeLeft,
            width: L.safeWidth,
            height: 520,
            pointerEvents: "none",
            zIndex: 40,
            opacity: hudOpacity,
          }}
        >
          {/* Opening Premise Header (f0..f180) */}
          {premiseOpacity > 0.01 && (
            <div
              style={{
                position: "absolute",
                top: L.premiseY,
                left: 0,
                width: "100%",
                textAlign: "center",
                opacity: premiseOpacity,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.22em",
                  color: COLORS.textMuted,
                  textTransform: "uppercase",
                }}
              >
                {premiseHeader}
              </span>
            </div>
          )}

          {/* Global Calendar Pill (JAN 1 -> DEC 31) + Thin 365-day Progress Bar */}
          <div
            style={{
              position: "absolute",
              top: L.calendarY,
              left: 0,
              width: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                padding: "6px 26px",
                borderRadius: 9999,
                backgroundColor: "rgba(9, 9, 11, 0.92)",
                border: `1.8px solid ${
                  frame >= T.PRE_DROP_SILENCE && !isLoopClone
                    ? COLORS.amber
                    : "rgba(250, 250, 250, 0.25)"
                }`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 38,
                  lineHeight: 1,
                  letterSpacing: "0.08em",
                  color:
                    frame >= T.PRE_DROP_SILENCE && !isLoopClone
                      ? COLORS.amber
                      : COLORS.textPrimary,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {isLoopClone ? "JAN 1" : calendarText}
              </span>
            </div>
            <div
              style={{
                width: 340,
                height: 3.5,
                borderRadius: 9999,
                backgroundColor: "rgba(250, 250, 250, 0.14)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${(isLoopClone ? 0 : yearProgress) * 100}%`,
                  height: "100%",
                  backgroundColor: COLORS.amber,
                }}
              />
            </div>
          </div>

          {/* 3-Column Archetype Labels (y = 368) & Live Sessions Metrics (y = 416) */}
          {[
            {
              label: col1Label,
              sessions: isLoopClone ? 0 : col1Sessions,
              accent: COLORS.crimson,
              op: col1Op / Math.max(0.01, climaxStageDim),
              colIdx: 0,
            },
            {
              label: col2Label,
              sessions: 0,
              accent: COLORS.coldBlue,
              op: col2Op / Math.max(0.01, climaxStageDim),
              colIdx: 1,
            },
            {
              label: col3Label,
              sessions: isLoopClone ? 0 : col3Sessions,
              accent: COLORS.amber,
              op: col3Op / Math.max(0.01, climaxStageDim),
              colIdx: 2,
            },
          ].map((c) => (
            <div
              key={c.label}
              style={{
                position: "absolute",
                top: L.labelY,
                left: c.colIdx * L.colWidth,
                width: L.colWidth,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
                opacity: c.op,
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 14px",
                  borderRadius: 6,
                  backgroundColor: "rgba(9, 9, 11, 0.85)",
                  border: `1.5px solid ${c.accent}66`,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "9999px",
                    backgroundColor: c.accent,
                  }}
                />
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 27,
                    lineHeight: 1,
                    letterSpacing: "0.06em",
                    color: COLORS.textPrimary,
                  }}
                >
                  {c.label}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 2,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 40,
                    lineHeight: 1,
                    color: c.sessions > 0 ? c.accent : COLORS.textMuted,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {c.sessions}
                </span>
                <span
                  style={{
                    fontFamily: FONTS.hud,
                    fontSize: 13,
                    fontWeight: 800,
                    letterSpacing: "0.14em",
                    color: COLORS.textMuted,
                  }}
                >
                  SESSIONS
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const JanuaryGymCrowd: React.FC<JanuaryGymCrowdProps> = ({
  bpm,
  premiseHeader,
  col1Label,
  col2Label,
  col3Label,
  punchlineTop,
  punchlineBottom,
  enableFilmGrain,
  enableAudio,
  musicSeed,
  bgmStartSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const T = React.useMemo(() => createGymCrowdTimeline(bpm, fps), [bpm, fps]);

  // Late HUD Fade-Out (f2390..f2398, 8f) -> strictly 0 before Punchline at f2400!
  const hudOpacity = interpolate(
    frame,
    [T.HUD_CLEAR_START, T.HUD_CLEAR_DONE],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Stage keeps silhouettes readable (~0.36) beneath Late Punchline (f2400+)
  const climaxStageDim = interpolate(
    frame,
    [T.CLIMAX_HIT, T.CLIMAX_HIT + 10],
    [1, 0.38],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Clean Anti-Ghosting Loop Reset:
  // f2565..f2590 (25f): End state & punchline fade cleanly to 0
  // f2590..f2615 (25f): Pure zero-ghosting dark matte #09090B (f2600 = 0% ghosting!)
  // f2615..f2640 (25f): Frame 0 state fades in cleanly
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

  // StageCamera (Layer 1 ONLY): Gentle zoom/pan to Col 3 (Scenarios 5-7) -> Pull-out wide at Scenario 8 (f2220)!
  const cameraScale = interpolate(
    frame,
    [T.START, T.SEASON_RAIN, T.FINAL_GRIP, T.VICTORY_REVEAL],
    [1.0, 1.0, 1.09, 1.02],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );
  const cameraTx = interpolate(
    frame,
    [T.START, T.SEASON_RAIN, T.FINAL_GRIP, T.VICTORY_REVEAL],
    [0, 0, -55, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );

  // Micro camera shakes (back snap, crashes, earned stamp landings at +10f, climax hit)
  const sSnap = computeCameraShake(frame, T.BACK_SNAP, { intensity: 5, durationFrames: 3, seed: 11 });
  const sCrash1 = computeCameraShake(frame, T.BARBELL_CRASH, { intensity: 7, durationFrames: 4, seed: 17 });
  const sE1 = computeCameraShake(frame, T.ELIM_1_STAMP + 10, { intensity: 8, durationFrames: 5, seed: 22 });
  const sE2 = computeCameraShake(frame, T.ELIM_2_STAMP + 10, { intensity: 7, durationFrames: 5, seed: 33 });
  const sFail3 = computeCameraShake(frame, T.WINTER_FAIL_CRASH + 8, { intensity: 6, durationFrames: 4, seed: 41 });
  const sClimax = computeCameraShake(frame, T.CLIMAX_HIT, { intensity: 8, durationFrames: 4, seed: 44 });

  const shakeX = sSnap.x + sCrash1.x + sE1.x + sE2.x + sFail3.x + sClimax.x;
  const shakeY = sSnap.y + sCrash1.y + sE1.y + sE2.y + sFail3.y + sClimax.y;

  // 8-Scenario Beat-Synced Interactive Audio Choreography
  const sfxEvents = React.useMemo<SfxEvent[]>(() => {
    return [
      // Scenario 1
      { frame: T.START, type: "counterTick", volume: 0.28 },
      { frame: T.READY_CLAP, type: "dustPuff", volume: 0.36 },

      // Scenario 2
      { frame: T.PLATE_CLANK_1, type: "plateClank", volume: 0.42, playbackRate: 0.95 },
      { frame: T.PLATE_CLANK_2, type: "plateClank", volume: 0.42, playbackRate: 1.0 },
      { frame: T.PLATE_CLANK_3, type: "plateClank", volume: 0.42, playbackRate: 1.05 },
      { frame: T.HYPE_LIFT_START + 8, type: "deltaPop", volume: 0.32 },
      { frame: T.SCRIBBLE_1, type: "markerScribble", volume: 0.28, playbackRate: 0.98 },
      { frame: T.PLANNER_CALLOUT_START, type: "deltaPop", volume: 0.3, playbackRate: 0.95 },
      { frame: T.SCRIBBLE_2, type: "markerScribble", volume: 0.28, playbackRate: 1.04 },
      { frame: T.SHOWUP_CALLOUT_START, type: "deltaPop", volume: 0.32, playbackRate: 1.04 },

      // Scenario 3: Col 1 4-Stage Earned Elimination
      { frame: T.COL1_WARN_START + 10, type: "strainCreak", volume: 0.38 },
      { frame: T.COL1_COMEBACK_START + 12, type: "strainCreak", volume: 0.46, playbackRate: 1.06 },
      { frame: T.BACK_SNAP, type: "backSnap", volume: 0.58 },
      { frame: T.BARBELL_CRASH, type: "barbellCrash", volume: 0.62 },
      { frame: T.ELIM_1_STAMP + 10, type: "stamp", volume: 0.62 },

      // Scenario 4: Col 2 4-Stage Earned Elimination
      { frame: T.PLAN_V2_START + 4, type: "dustPoof", volume: 0.3 },
      { frame: T.SCRIBBLE_3, type: "markerScribble", volume: 0.28, playbackRate: 0.96 },
      { frame: T.PLANNER_DROP_SIT + 10, type: "dustPuff", volume: 0.36 },
      { frame: T.PLANNER_DROP_SIT + 16, type: "breathExhale", volume: 0.34, playbackRate: 0.92 },
      { frame: T.ELIM_2_STAMP + 10, type: "stamp", volume: 0.62, playbackRate: 0.96 },

      // Scenario 5: Rain & Heat Grind
      { frame: T.SEASON_RAIN, type: "weatherShift", volume: 0.34, playbackRate: 0.98 },
      { frame: T.RAIN_SLIP, type: "slipWarning", volume: 0.46 },
      { frame: T.PLATE_UPGRADE_1, type: "plateUpgrade", volume: 0.42, playbackRate: 0.98 },
      { frame: T.PLATE_UPGRADE_1 + 4, type: "deltaPop", volume: 0.3 },
      { frame: T.SEASON_SUMMER, type: "weatherShift", volume: 0.34, playbackRate: 1.02 },
      { frame: T.PLATE_UPGRADE_2, type: "plateUpgrade", volume: 0.42, playbackRate: 1.02 },
      { frame: T.PLATE_UPGRADE_2 + 4, type: "deltaPop", volume: 0.3, playbackRate: 1.04 },

      // Scenario 6: Wind & Winter Failed 225 LBS Attempt
      { frame: T.SEASON_AUTUMN, type: "weatherShift", volume: 0.34, playbackRate: 1.04 },
      { frame: T.PLATE_UPGRADE_3, type: "plateUpgrade", volume: 0.42, playbackRate: 1.05 },
      { frame: T.SEASON_WINTER, type: "weatherShift", volume: 0.36, playbackRate: 0.94 },
      { frame: T.WINTER_ATTEMPT + 12, type: "strainCreak", volume: 0.46 },
      { frame: T.WINTER_FAIL_CRASH + 8, type: "barbellCrash", volume: 0.48, playbackRate: 0.92 },

      // Scenario 7: ONE BREATH & Final Ascent
      { frame: T.BREATH_RING_START + 6, type: "recoveryBreath", volume: 0.5 },
      { frame: T.FINAL_GRIP, type: "plateUpgrade", volume: 0.46, playbackRate: 1.06 },

      // Scenario 8: Visual Payoff Hold -> Late Punchline
      { frame: T.PRE_DROP_SILENCE, type: "tensionRiser", volume: 0.36 },
      { frame: T.VICTORY_REVEAL, type: "deltaPop", volume: 0.36, playbackRate: 1.08 },
      { frame: T.CLIMAX_HIT, type: "impact", volume: 0.76 },
      { frame: T.CLIMAX_LINE2, type: "punchlineSubTick", volume: 0.42 },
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
          baseVolume: 0.48,
          climaxBoost: {
            frame: T.CLIMAX_HIT,
            volume: 0.65,
            rampFrames: 4,
          },
          fadeInFrames: 24,
          fadeOutFrames: 60,
          duckingZones: [
            {
              startFrame: T.PRE_DROP_SILENCE, // f2160..f2220 pre-drop silence
              endFrame: T.VICTORY_REVEAL - 1,
              multiplier: 0.208, // ~0.10
              rampFrames: 12,
            },
          ],
        }}
      />

      {/* Main Episode Layer (unmounted cleanly during f2590..f2615 clearance -> 0% ghosting!) */}
      {endStateOpacity > 0.005 && (
        <AbsoluteFill style={{ opacity: endStateOpacity }}>
          <GymCrowdView
            frame={frame}
            fps={fps}
            T={T}
            premiseHeader={premiseHeader}
            col1Label={col1Label}
            col2Label={col2Label}
            col3Label={col3Label}
            hudOpacity={hudOpacity}
            climaxStageDim={climaxStageDim}
            endStateOpacity={endStateOpacity}
            cameraScale={cameraScale}
            cameraTx={cameraTx}
            shakeX={shakeX}
            shakeY={shakeY}
          />
        </AbsoluteFill>
      )}

      {/* Late Climax Punchline Overlay (f2400..f2590 = 40.0s..43.1s — 90.9% duration!) */}
      <PunchlineOverlay
        triggerFrame={T.CLIMAX_HIT}
        line1={punchlineTop}
        line2={punchlineBottom}
        accentWord="January."
        accent={COLORS.crimson}
        backdropOpacity={0.56}
        shakeIntensity={7}
        shakeDurationFrames={4}
        fadeOutStartFrame={T.LOOP_END_FADE_START}
        fadeOutEndFrame={T.LOOP_CLEAR_START}
        offsetY={-110}
      />

      {/* Clean Frame 0 Loop Reset Layer (f2615..f2640 — 0% ghosting!) */}
      {loopResetFadeIn > 0.005 && (
        <AbsoluteFill style={{ opacity: loopResetFadeIn }}>
          <GymCrowdView
            frame={0}
            fps={fps}
            T={T}
            premiseHeader={premiseHeader}
            col1Label={col1Label}
            col2Label={col2Label}
            col3Label={col3Label}
            hudOpacity={1}
            climaxStageDim={1}
            endStateOpacity={1}
            cameraScale={1}
            cameraTx={0}
            shakeX={0}
            shakeY={0}
            isLoopClone
          />
        </AbsoluteFill>
      )}

      <EnvironmentFX
        mode="none"
        vignetteStrength={0.34}
        filmGrainOpacity={enableFilmGrain ? 0.045 : 0}
        seed={909}
      />
    </AbsoluteFill>
  );
};
