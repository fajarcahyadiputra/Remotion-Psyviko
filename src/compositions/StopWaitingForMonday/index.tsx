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
  ViewfinderFrame,
} from "../../components/fx/CinematicStage";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { ImpactBurst } from "../../components/fx/InteractiveFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { EditorialLabel, EditorialMetric } from "../../components/hud/EditorialHud";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { SpeechBubble } from "../../components/hud/SpeechBubble";
import { StatusStamp } from "../../components/hud/StatusStamp";
import {
  StickmanRig,
  type Point2D,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
  type StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../lib/theme";
import { computeCameraShake, easing } from "../../lib/timing";
import { createMondayCues } from "./cues";
import { BreathRing } from "./props/BreathRing";
import { CouchPhoneProp } from "./props/CouchPhoneProp";
import {
  HabitCalendarStrip,
  type DayCellState,
} from "./props/HabitCalendarStrip";
import { JunkFoodProp } from "./props/JunkFoodProp";
import { WorkoutDumbbell } from "./props/WorkoutDumbbell";
import type { StopWaitingForMondayProps } from "./schema";
import {
  createMondayTimeline,
  MONDAY_LAYOUT,
  type MondayTimeline,
} from "./timeline";

/** Rhythmic 2-phase dumbbell curl overlay (elbows flex smoothly up & down) */
const curlOffset = (frame: number, speed = 0.2): Partial<StickmanPose> => {
  const c = 0.5 + 0.5 * Math.sin(frame * speed);
  return {
    frontForearm: -42 + c * 52,
    backForearm: -38 + c * 46,
    frontUpperArm: -6 + c * 14,
    backUpperArm: -6 + c * 12,
  };
};

/** Rhythmic 2-phase forward walking stride overlay */
const walkOffset = (frame: number, speed = 0.26): Partial<StickmanPose> => {
  const s = Math.sin(frame * speed);
  return {
    hipOffsetY: Math.abs(s) * 4,
    frontThigh: s * 18,
    backThigh: -s * 18,
    frontShin: s > 0 ? -8 : -20,
    backShin: s < 0 ? -8 : -20,
    frontUpperArm: -s * 14,
    backUpperArm: s * 14,
  };
};

/** Subtle casual wave animation for waveDismissClean */
const waveOffset = (frame: number): Partial<StickmanPose> => ({
  frontForearm: Math.sin(frame * 0.28) * 18,
});

/** Tactile recoil envelope (0..1..0) */
const pulseAt = (frame: number, triggerFrames: number[], dur = 14): number => {
  let peak = 0;
  for (const tf of triggerFrames) {
    const local = frame - tf;
    if (local >= 0 && local <= dur) {
      const v = Math.sin((local / dur) * Math.PI);
      if (v > peak) peak = v;
    }
  }
  return peak;
};

interface MondayConcreteViewProps {
  frame: number;
  T: MondayTimeline;
  topLabel: string;
  bottomLabel: string;
  totalWeeks: number;
  hudOpacity: number;
  climaxStageDim: number;
  endStateOpacity: number;
  cameraScale: number;
  shakeX: number;
  shakeY: number;
  isLoopClone?: boolean;
}

const MondayConcreteView: React.FC<MondayConcreteViewProps> = ({
  frame,
  T,
  topLabel,
  bottomLabel,
  totalWeeks,
  hudOpacity,
  climaxStageDim,
  endStateOpacity,
  cameraScale,
  shakeX,
  shakeY,
  isLoopClone = false,
}) => {
  const L = MONDAY_LAYOUT;
  const cues = React.useMemo(() => createMondayCues(T), [T]);

  // =========================================================================
  // GLOBAL WEEK COUNTER (WEEK 1 -> WEEK 52) & DECOUPLED PHASE HEADER
  // =========================================================================
  const currentWeek = isLoopClone
    ? 1
    : Math.round(
        interpolate(
          frame,
          [
            T.START,
            T.S4_END, // Hold WEEK 1 through S1-S4
            T.LOOP2_START, // WEEK 16
            T.TRAPPED_STAMP, // WEEK 26
            T.S6_END, // WEEK 43
            T.S7_END, // WEEK 49
            T.PAYOFF_HOLD_START, // WEEK 52
          ],
          [1, 1, 16, 26, 43, 49, totalWeeks],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      );

  const activePhaseHeader = isLoopClone
    ? null
    : cues.phaseHeaders.find((p) => frame >= p.startFrame && frame < p.endFrame)?.text ?? null;

  // =========================================================================
  // ONE ACTIVE FOCUS AT A TIME (Panel Dimming)
  // =========================================================================
  const topDim = isLoopClone
    ? 1
    : frame >= T.PRE_DROP_SILENCE
      ? 0.55 // S8 Visual Payoff contrast
      : frame >= T.TRAPPED_STAMP + 12
        ? interpolate(frame, [T.TRAPPED_STAMP + 12, T.TRAPPED_STAMP + 30], [1, 0.38], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : frame >= T.S4_START && frame < T.S5_START
          ? 0.45
          : 1;

  const botDim = isLoopClone
    ? 1
    : (frame >= T.S3_START && frame < T.S4_START) ||
        (frame >= T.S5_START && frame < T.TRAPPED_STAMP + 20)
      ? 0.48
      : 1;

  const topOp = topDim * climaxStageDim;
  const botOp = botDim * climaxStageDim;

  // =========================================================================
  // PANEL TOP — MONDAY ONLY (Concrete Reps -> Burger Slip -> Couch + Phone -> LoopBack -> TRAPPED)
  // =========================================================================
  // Counter Logic: STREAK repeatedly resets to 0! (0 -> 1 -> 2 -> 0 -> 1 -> 0 -> 1 -> 0)
  const topStreak = isLoopClone
    ? 0
    : frame < T.DAY_MON_DONE
      ? 0
      : frame < T.DAY_TUE_DONE
        ? 1
        : frame < T.TOP_X_THU
          ? 2
          : frame < T.S5_START
            ? 0
            : frame < T.LOOP1_BURGER
              ? 1
              : frame < T.LOOP2_START
                ? 0
                : frame < T.LOOP2_SNAP
                  ? 1
                  : 0;

  let topX: number = L.startX;
  let topY: number = L.topGroundY;
  let topAnchor: "ground" | "pelvis" = "ground";
  let topPose: StickmanPoseName = "dumbbellCurl";
  let topOffset: Partial<StickmanPose> | undefined;
  let topExpr: StickmanExpression = "focused";
  let topIcon: StickmanHeadIcon = "none";
  let topFacing: "right" | "left" = "right";
  let topStrain = 0;
  let topLook = 0;
  let topHoldingDb = true;
  let topShowCouch = false;
  let topCouchPhoneActive = false;

  if (isLoopClone) {
    topX = L.startX;
    topPose = "dumbbellCurl";
    topOffset = curlOffset(0);
    topHoldingDb = true;
  } else if (frame < T.S1_END) {
    // S1: Concrete dumbbell curls Mon (x=200) -> Tue step (x=200..250)
    topX = interpolate(frame, [T.S1_STEP_START, T.DAY_TUE_DONE + 24], [L.startX, 250], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    topPose = "dumbbellCurl";
    topOffset = curlOffset(frame, 0.22);
    topExpr = "focused";
    topHoldingDb = true;
  } else if (frame < T.SLIP1_IMPACT) {
    // S2 Beat 1: Burger drops -> drops dumbbell -> bends grabbing temptation
    topX = 262;
    topPose = frame >= T.DUMBBELL_DROP ? "grabTemptation" : "dumbbellCurl";
    topExpr = "smug";
    topHoldingDb = frame < T.DUMBBELL_DROP;
  } else if (frame < T.S3_START) {
    // S2 Beat 2-3: Kneels on groundY in regret, then glances up at red W
    topX = 264;
    topPose = "kneelRegret";
    topExpr = frame >= T.S2_PAUSE ? "neutral" : "pain";
    topIcon = frame >= T.S2_PAUSE ? "none" : "sweat";
    topLook = frame >= T.S2_PAUSE ? -18 : 0;
    topHoldingDb = false;
  } else if (frame < T.COUCH_PLOP) {
    // S3 Beat 1: Stands upright, kicks dumbbell away, natural waveDismissClean ("Week's ruined.")
    topX = 272;
    topPose = "waveDismissClean";
    topOffset = waveOffset(frame);
    topExpr = "smug";
    topHoldingDb = false;
    topShowCouch = frame >= T.COUCH_SPAWN;
  } else if (frame < T.S5_START) {
    // S3-S4: Seated ACTUALLY ON COUCH (pelvis locked to seatY = groundY - 38) scrolling blue phone!
    topX = 356;
    topY = L.topGroundY - 38;
    topAnchor = "pelvis";
    topPose = "couchLounge";
    topOffset = { frontForearm: Math.sin(frame * 0.16) * 5 }; // alive thumb-scroll!
    topExpr = "tired";
    topIcon = "zzz";
    topHoldingDb = false;
    topShowCouch = true;
    topCouchPhoneActive = true;
  } else if (frame < T.LOOP1_COUCH) {
    // S5 Cycle 1: Monday burst -> curls once -> burger drops
    topX = interpolate(frame, [T.S5_START, T.LOOP1_BURGER], [L.startX, 265], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    topPose = frame >= T.LOOP1_BURGER ? "grabTemptation" : "dumbbellCurl";
    topOffset = frame >= T.LOOP1_BURGER ? undefined : curlOffset(frame, 0.3);
    topExpr = frame >= T.LOOP1_BURGER ? "pain" : "smug";
    topHoldingDb = frame < T.LOOP1_BURGER;
    topShowCouch = true;
  } else if (frame < T.LOOP1_SNAP_START) {
    // S5 Cycle 1 brief couch plop
    topX = 356;
    topY = L.topGroundY - 38;
    topAnchor = "pelvis";
    topPose = "couchLounge";
    topExpr = "tired";
    topIcon = "zzz";
    topHoldingDb = false;
    topShowCouch = true;
    topCouchPhoneActive = true;
  } else if (frame < T.LOOP1_SNAP_END) {
    // Snapped back along LoopBackArrow to START x = 200!
    topX = interpolate(frame, [T.LOOP1_SNAP_START, T.LOOP1_SNAP_END], [350, L.startX], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    });
    topFacing = "left";
    topPose = "walkStride";
    topOffset = walkOffset(frame, 0.34);
    topExpr = "tired";
    topIcon = "sweat";
    topHoldingDb = false;
    topShowCouch = true;
  } else if (frame < T.LOOP2_SNAP) {
    // Cycle 2 quick failed step -> snapped back
    topX = interpolate(frame, [T.LOOP2_START, T.LOOP2_SNAP], [L.startX, 250], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    topPose = "dumbbellCurl";
    topOffset = curlOffset(frame, 0.28);
    topExpr = "strained";
    topHoldingDb = true;
    topShowCouch = true;
  } else {
    // S5-S8: Trapped at START x = 200 facing LEFT pointing diagonally UP-LEFT directly at box M!
    topX = L.startX;
    topFacing = "left";
    topPose = "pointUpMonday";
    topExpr = "tired";
    topIcon = "sweat";
    topStrain = frame >= T.HOLD_START && frame < T.TRAPPED_STAMP ? 0.65 : 0;
    topHoldingDb = false;
    topShowCouch = true;
  }

  // Top Dropped Dumbbell resting on floor when not in hands
  const topFloorDbX =
    frame >= T.TOP_KICK_DB
      ? interpolate(frame, [T.TOP_KICK_DB, T.TOP_KICK_DB + 18], [248, 152], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        })
      : 248;

  const topDayStates: [
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
  ] = isLoopClone
    ? ["idle", "idle", "idle", "idle", "idle", "idle", "idle"]
    : frame >= T.S5_START
      ? [
          "blinkRed",
          frame >= T.LOOP1_BURGER ? "fail" : "done",
          "fail",
          "fail",
          "fail",
          "fail",
          "fail",
        ]
      : [
          frame >= T.DAY_MON_DONE ? "done" : "idle",
          frame >= T.DAY_TUE_DONE ? "done" : "idle",
          frame >= T.SLIP1_IMPACT ? "fail" : "idle",
          frame >= T.TOP_X_THU ? "fail" : "idle",
          frame >= T.TOP_X_FRI ? "fail" : "idle",
          frame >= T.TOP_X_SAT ? "fail" : "idle",
          frame >= T.TOP_X_SUN ? "fail" : "idle",
        ];

  const topProgressX = isLoopClone
    ? L.startX
    : frame >= T.TOP_X_THU
      ? L.startX
      : Math.min(255, topX);

  const loopArrowOp = isLoopClone
    ? 0
    : frame >= T.LOOP1_SNAP_START
      ? interpolate(frame, [T.LOOP1_SNAP_START, T.LOOP1_SNAP_START + 14], [0, 0.88], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  // =========================================================================
  // PANEL BOTTOM — SAME-DAY RESET (Concrete Reps -> Slip -> Swat Burger -> Reps -> Swat #2 -> WK 52!)
  // =========================================================================
  const botSavedDays = isLoopClone
    ? 0
    : frame < T.DAY_MON_DONE
      ? 0
      : frame < T.DAY_TUE_DONE
        ? 1
        : frame < T.BOT_THU_DONE
          ? 2
          : frame < T.S4_END
            ? Math.round(
                interpolate(frame, [T.BOT_THU_DONE, T.BOT_SUN_DONE], [3, 6], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })
              )
            : frame < T.S6_START
              ? Math.round(
                  interpolate(frame, [T.S5_START, T.S6_START], [6, 135], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })
                )
              : frame < T.S7_START
                ? Math.round(
                    interpolate(frame, [T.S6_START, T.S7_START], [135, 264], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    })
                  )
                : frame < T.BOT_FINAL_GRIP
                  ? 264
                  : Math.round(
                      interpolate(frame, [T.BOT_FINAL_GRIP, T.PAYOFF_HOLD_START], [264, 312], {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                      })
                    );

  const botShoulderScale = isLoopClone
    ? 1.0
    : interpolate(frame, [T.S6_START, T.PAYOFF_HOLD_START], [1.0, 1.12], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  let botX: number = L.startX;
  let botPose: StickmanPoseName = "dumbbellCurl";
  let botOffset: Partial<StickmanPose> | undefined;
  let botExpr: StickmanExpression = "focused";
  let botIcon: StickmanHeadIcon = "none";
  let botStrain = 0;
  let botHoldingDb = true;

  if (isLoopClone) {
    botX = L.startX;
    botPose = "dumbbellCurl";
    botOffset = curlOffset(0);
    botHoldingDb = true;
  } else if (frame < T.S1_END) {
    botX = interpolate(frame, [T.S1_STEP_START, T.DAY_TUE_DONE + 24], [L.startX, 250], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    botPose = "dumbbellCurl";
    botOffset = curlOffset(frame, 0.22);
    botExpr = "focused";
    botHoldingDb = true;
  } else if (frame < T.SLIP1_IMPACT) {
    botX = 262;
    botPose = frame >= T.DUMBBELL_DROP ? "grabTemptation" : "dumbbellCurl";
    botExpr = "strained";
    botHoldingDb = frame < T.DUMBBELL_DROP;
  } else if (frame < T.BOT_BREATH1_START) {
    // S2-S4: Kneeling in frustration looking at dropped dumbbell ("I blew it...")
    botX = 264;
    botPose = "kneelRegret";
    botExpr = frame < T.S2_PAUSE ? "pain" : "strained";
    botIcon = "sweat";
    botHoldingDb = false;
  } else if (frame < T.BOT_PUSH_BURGER1) {
    // S4: Stands tall, deep breathReset + BreathRing ("Reset tonight.")
    botX = 268;
    botPose = "breathReset";
    botExpr = "calm";
    botHoldingDb = false;
  } else if (frame < T.BOT_PICKUP_DB) {
    // S4: Firmly swats burger off-screen right! (f830 QA!)
    botX = 272;
    botPose = "pushAway";
    botExpr = "focused";
    botIcon = "spark";
    botHoldingDb = false;
  } else if (frame < T.S5_START) {
    // S4 Thursday comeback reps marching 272 -> 330
    botX = interpolate(frame, [T.BOT_PICKUP_DB, T.S5_START], [272, 330], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    botPose = "dumbbellCurl";
    botOffset = curlOffset(frame, 0.26);
    botExpr = "focused";
    botIcon = "spark";
    botHoldingDb = true;
  } else if (frame < T.S6_START) {
    // S5: Steadily advancing & curling in background (330 -> 500)
    botX = interpolate(frame, [T.S5_START, T.S6_START], [330, 500], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    botPose = "dumbbellCurl";
    botOffset = { ...walkOffset(frame, 0.22), ...curlOffset(frame, 0.2) };
    botExpr = "focused";
    botHoldingDb = true;
  } else if (frame < T.BURGER2_LAND) {
    // S6 Beat 1: Visible habit reps along track (500 -> 600)
    botX = interpolate(frame, [T.S6_START, T.BURGER2_LAND], [500, 600], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    botPose = "dumbbellCurl";
    botOffset = curlOffset(frame, 0.24);
    botExpr = "focused";
    botHoldingDb = true;
  } else if (frame < T.S6_MOMENTUM) {
    // S6 Beat 2: Effortlessly swats SECOND burger off-screen at WK 38! (f1475 QA!)
    botX = 606;
    botPose = frame >= T.BOT_PUSH_BURGER2 ? "pushAway" : "dumbbellCurl";
    botExpr = "calm";
    botIcon = "spark";
    botHoldingDb = frame < T.BOT_PUSH_BURGER2;
  } else if (frame < T.S7_START) {
    // S6 Beat 3: Momentum toward late year (606 -> 690)
    botX = interpolate(frame, [T.S6_MOMENTUM, T.S7_START], [606, 690], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    botPose = "walkStride";
    botOffset = walkOffset(frame, 0.22);
    botExpr = "focused";
    botStrain = 0.35;
    botHoldingDb = true;
  } else if (frame < T.BOT_BREATH2_START) {
    // S7 Beat 1: Near-Quit fatigue in rain ("Almost quit...")
    botX = 690;
    botPose = "kneesTired";
    botExpr = "tired";
    botIcon = "sweat";
    botStrain = 0.7;
    botHoldingDb = false;
  } else if (frame < T.BOT_FINAL_GRIP) {
    // S7 Beat 2: Upright One Breath Reset ("Just today.")
    botX = 690;
    botPose = "breathReset";
    botExpr = "calm";
    botIcon = "spark";
    botHoldingDb = false;
  } else if (frame < T.PRE_DROP_SILENCE) {
    // S7 Beat 3: Final push with dumbbell to WK 52 (690 -> 800)
    botX = interpolate(frame, [T.BOT_FINAL_GRIP, T.PRE_DROP_SILENCE], [690, L.finishX], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    botPose = "dumbbellCurl";
    botOffset = { ...walkOffset(frame, 0.24), ...curlOffset(frame, 0.24) };
    botExpr = "focused";
    botIcon = "spark";
    botHoldingDb = true;
  } else {
    // S8-S9: Calm upright triumphHold raising dumbbell at WK 52 (x = 800)!
    botX = L.finishX;
    botPose = "triumphHold";
    botExpr = "calm";
    botIcon = "spark";
    botHoldingDb = true;
  }

  const botFloorDbX = frame >= T.S7_START ? 656 : frame >= T.S6_START ? 574 : 244;

  const botDayStates: [
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
  ] = isLoopClone
    ? ["idle", "idle", "idle", "idle", "idle", "idle", "idle"]
    : frame >= T.BOT_PUSH_BURGER2
      ? ["done", "done", "done", "done", "done", "done", "done"]
      : [
          frame >= T.DAY_MON_DONE ? "done" : "idle",
          frame >= T.DAY_TUE_DONE ? "done" : "idle",
          frame >= T.SLIP1_IMPACT ? "fail" : "idle",
          frame >= T.BOT_THU_DONE ? "done" : "idle",
          frame >= T.BOT_FRI_DONE ? "done" : "idle",
          frame >= T.BOT_SAT_DONE ? "done" : "idle",
          frame >= T.BOT_SUN_DONE ? "done" : "idle",
        ];

  // Subtle Cold Blue rain tint ONLY in S7 Near-Quit (<= 0.10)
  const rainTintOp = isLoopClone
    ? 0
    : interpolate(
        frame,
        [T.S7_START, T.S7_START + 16, T.BOT_BREATH2_START, T.BOT_BREATH2_START + 22],
        [0, 0.1, 0.1, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      ) * climaxStageDim;

  // Clamped SpeechBubble X helper (strictly inside x: 220..735 so never touches right margin 900!)
  const clampBubbleX = (cx: number) => Math.max(230, Math.min(735, cx));

  const renderHandDumbbell = (accent: "white" | "amber") => (hand: Point2D) => (
    <WorkoutDumbbell x={hand.x} y={hand.y} scale={0.92} accent={accent} />
  );

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
      {/* =====================================================================
          LAYER 1: StageCamera — Concrete props, characters, decoupled cues
          NO overhead lamp cones cutting through calendars! Only soft radial character glow!
         ===================================================================== */}
      <AbsoluteFill
        style={{
          transform: `translate(${shakeX.toFixed(2)}px, ${shakeY.toFixed(2)}px) scale(${cameraScale.toFixed(
            4
          )})`,
          transformOrigin: "50% 60%",
        }}
      >
        <svg
          width={1080}
          height={1920}
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            <radialGradient id="soft-glow-white" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FAFAFA" stopOpacity={0.14} />
              <stop offset="100%" stopColor="#FAFAFA" stopOpacity={0} />
            </radialGradient>
            <radialGradient id="soft-glow-crimson" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={COLORS.crimson} stopOpacity={0.18} />
              <stop offset="100%" stopColor={COLORS.crimson} stopOpacity={0} />
            </radialGradient>
            <radialGradient id="soft-glow-amber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={COLORS.amber} stopOpacity={0.28} />
              <stop offset="100%" stopColor={COLORS.amber} stopOpacity={0} />
            </radialGradient>
          </defs>
          {/* Center Split Divider (y = 950) */}
          <line
            x1={L.safeLeft}
            y1={L.dividerY}
            x2={L.safeRight}
            y2={L.dividerY}
            stroke="rgba(250, 250, 250, 0.14)"
            strokeWidth={1.5}
            opacity={climaxStageDim}
          />

          {/* Subtle Cold Rain Tint & <= 14 Deterministic Rain Streaks ONLY during S7 Near-Quit */}
          {rainTintOp > 0.005 && (
            <g>
              <rect
                x={L.safeLeft}
                y={L.dividerY + 8}
                width={L.safeWidth}
                height={595}
                fill={COLORS.coldBlue}
                opacity={rainTintOp}
              />
              {Array.from({ length: 12 }, (_, i) => {
                const rx = 140 + ((i * 63 - frame * 2.2 + 8000) % 700);
                const ry = 1040 + ((frame * (10 + (i % 3) * 3) + i * 79) % 420);
                return (
                  <line
                    key={i}
                    x1={rx}
                    y1={ry}
                    x2={rx - 4}
                    y2={ry + 22}
                    stroke={COLORS.coldBlue}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                    opacity={rainTintOp * 3.5}
                  />
                );
              })}
            </g>
          )}

          {/* Subtle Atmospheric Silhouette Ridges & Shaded Floor Strips (Zero Lamp Cone Clutter!) */}
          <AtmosphericBackdrop
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.topGroundY}
            height={110}
            opacity={topOp * 0.65}
          />
          <GroundFloorStrip
            id="mon-c-top-floor"
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.topGroundY}
            highlightX={topX}
            highlightColor={!isLoopClone && frame >= T.TRAPPED_STAMP ? COLORS.crimson : "#FDE68A"}
            opacity={topOp}
          />

          <AtmosphericBackdrop
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.botGroundY}
            height={115}
            opacity={botOp * 0.7}
          />
          <GroundFloorStrip
            id="mon-c-bot-floor"
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.botGroundY}
            highlightX={botX}
            highlightColor={COLORS.amber}
            opacity={botOp}
          />

          {/* ==================== PANEL TOP: MONDAY ONLY ==================== */}
          <g opacity={topOp}>
            {/* Soft radial backlight glow behind character ONLY (feathered edge, never touches calendar!) */}
            <ellipse
              cx={topX}
              cy={L.topGroundY - 95}
              rx={125}
              ry={130}
              fill={!isLoopClone && frame >= T.SLIP1_IMPACT ? "url(#soft-glow-crimson)" : "url(#soft-glow-white)"}
            />

            <HabitCalendarStrip
              frame={isLoopClone ? 0 : frame}
              groundY={L.topGroundY}
              calendarY={L.topCalendarY}
              dayStates={topDayStates}
              progressEndX={topProgressX}
              loopBackArrowOpacity={loopArrowOp}
              opacity={endStateOpacity}
            />

            {/* Concrete Couch + Glowing Blue Phone + Wrappers (S3-S8) */}
            {!isLoopClone && topShowCouch && (
              <CouchPhoneProp
                frame={frame}
                x={365}
                groundY={L.topGroundY}
                spawnFrame={T.COUCH_SPAWN}
                showPhoneGlow={topCouchPhoneActive}
                opacity={endStateOpacity}
              />
            )}

            {/* Concrete Dropped Dumbbell on Floor when not held */}
            {!topHoldingDb && (
              <WorkoutDumbbell
                x={topFloorDbX}
                y={L.topGroundY - 11}
                rotationDeg={frame >= T.TOP_KICK_DB ? -12 : 0}
                accent="white"
                opacity={endStateOpacity * (frame >= T.S5_START ? 0.45 : 0.85)}
              />
            )}

            {/* Concrete Red Temptation Burgers (S2 & S5) */}
            {!isLoopClone && (
              <>
                <JunkFoodProp
                  frame={frame}
                  x={306}
                  groundY={L.topGroundY}
                  dropStartFrame={T.BURGER1_DROP}
                  landFrame={T.BURGER1_LAND}
                  flashFrame={T.SLIP1_IMPACT}
                  exitFrame={T.COUCH_SPAWN + 10}
                  opacity={endStateOpacity}
                />
                <JunkFoodProp
                  frame={frame}
                  x={306}
                  groundY={L.topGroundY}
                  dropStartFrame={T.LOOP1_BURGER - 12}
                  landFrame={T.LOOP1_BURGER}
                  flashFrame={T.LOOP1_BURGER}
                  exitFrame={T.LOOP1_SNAP_START}
                  opacity={endStateOpacity}
                />
              </>
            )}

            <StickmanRig
              pose={topPose}
              poseOffset={topOffset}
              x={topX}
              y={topY}
              anchorMode={topAnchor}
              scale={0.86}
              facing={topFacing}
              strokeColor={COLORS.textPrimary}
              accent={COLORS.crimson}
              expression={topExpr}
              headIcon={topIcon}
              strainLevel={topStrain}
              headLookTarget={topLook}
              renderStyle="cinematic"
              actionPulse={
                isLoopClone
                  ? 0
                  : pulseAt(frame, [T.S1_REP1_PEAK, T.S1_REP2_PEAK, T.SLIP1_IMPACT, T.COUCH_PLOP])
              }
              renderFrontHandProp={topHoldingDb ? renderHandDumbbell("white") : undefined}
              idleSeed={11}
              filterId="mon-c-top"
            />

            {!isLoopClone && (
              <>
                <ImpactBurst
                  variant="dust"
                  x={248}
                  y={L.topGroundY}
                  triggerFrame={T.DUMBBELL_DROP}
                  accent="white"
                  scale={0.9}
                  seed={11}
                />
                <ImpactBurst
                  variant="dust"
                  x={264}
                  y={L.topGroundY}
                  triggerFrame={T.SLIP1_IMPACT}
                  accent="crimson"
                  scale={1.0}
                  seed={12}
                />
                <ImpactBurst
                  variant="crack"
                  x={600}
                  y={640}
                  triggerFrame={T.TRAPPED_STAMP + 10}
                  accent="crimson"
                  scale={1.2}
                  seed={15}
                />
              </>
            )}
          </g>

          {/* ==================== PANEL BOTTOM: SAME-DAY RESET ==================== */}
          <g opacity={botOp}>
            {/* Soft Warm Amber radial glow behind Bottom character ONLY (feathered edge, never clips calendar!) */}
            <ellipse
              cx={botX}
              cy={L.botGroundY - 102}
              rx={!isLoopClone && frame >= T.PRE_DROP_SILENCE ? 170 : 125}
              ry={!isLoopClone && frame >= T.PRE_DROP_SILENCE ? 175 : 130}
              fill="url(#soft-glow-amber)"
              opacity={!isLoopClone && frame >= T.PRE_DROP_SILENCE ? 1 : 0.65}
            />

            <HabitCalendarStrip
              frame={isLoopClone ? 0 : frame}
              groundY={L.botGroundY}
              calendarY={L.botCalendarY}
              dayStates={botDayStates}
              progressEndX={botX}
              showFinishMarker
              opacity={endStateOpacity}
            />

            {/* Concrete Dropped Dumbbell on Floor when not held */}
            {!botHoldingDb && (
              <WorkoutDumbbell
                x={botFloorDbX}
                y={L.botGroundY - 11}
                accent={!isLoopClone && frame >= T.BOT_PICKUP_DB ? "amber" : "white"}
                opacity={endStateOpacity}
              />
            )}

            {/* Concrete Temptation Burgers #1 (S2->Swatted S4!) & #2 (WK 38->Swatted S6!) */}
            {!isLoopClone && (
              <>
                <JunkFoodProp
                  frame={frame}
                  x={306}
                  groundY={L.botGroundY}
                  dropStartFrame={T.BURGER1_DROP}
                  landFrame={T.BURGER1_LAND}
                  flashFrame={T.SLIP1_IMPACT}
                  pushAwayFrame={T.BOT_PUSH_BURGER1}
                  opacity={endStateOpacity}
                />
                <JunkFoodProp
                  frame={frame}
                  x={646}
                  groundY={L.botGroundY}
                  dropStartFrame={T.BURGER2_DROP}
                  landFrame={T.BURGER2_LAND}
                  pushAwayFrame={T.BOT_PUSH_BURGER2}
                  opacity={endStateOpacity}
                />
              </>
            )}

            {/* Warm Amber BreathRings during S4 Reset & S7 Recovery */}
            {!isLoopClone && (
              <>
                <BreathRing
                  frame={frame}
                  startFrame={T.BOT_BREATH1_START}
                  endFrame={T.BOT_PUSH_BURGER1}
                  cx={botX}
                  cy={L.botGroundY - 118}
                  opacity={endStateOpacity}
                />
                <BreathRing
                  frame={frame}
                  startFrame={T.BOT_BREATH2_START}
                  endFrame={T.BOT_FINAL_GRIP}
                  cx={botX}
                  cy={L.botGroundY - 118}
                  opacity={endStateOpacity}
                />
              </>
            )}

            <StickmanRig
              pose={botPose}
              poseOffset={botOffset}
              x={botX}
              y={L.botGroundY}
              scale={0.86}
              shoulderScale={botShoulderScale}
              facing="right"
              strokeColor={COLORS.textPrimary}
              accent={COLORS.amber}
              auraIntensity={
                !isLoopClone && frame >= T.PRE_DROP_SILENCE
                  ? 0.58
                  : !isLoopClone && frame >= T.BOT_PUSH_BURGER2
                    ? 0.25
                    : 0
              }
              expression={botExpr}
              headIcon={botIcon}
              strainLevel={botStrain}
              renderStyle="cinematic"
              actionPulse={
                isLoopClone
                  ? 0
                  : pulseAt(frame, [
                      T.S1_REP1_PEAK,
                      T.S1_REP2_PEAK,
                      T.SLIP1_IMPACT,
                      T.BOT_PUSH_BURGER1,
                      T.S6_REP1,
                      T.S6_REP2,
                      T.BOT_PUSH_BURGER2,
                      T.BOT_FINAL_GRIP,
                    ])
              }
              renderFrontHandProp={
                botHoldingDb
                  ? renderHandDumbbell(!isLoopClone && frame >= T.BOT_PICKUP_DB ? "amber" : "white")
                  : undefined
              }
              idleSeed={22}
              filterId="mon-c-bot"
            />

            {!isLoopClone && (
              <>
                <ImpactBurst
                  variant="dust"
                  x={244}
                  y={L.botGroundY}
                  triggerFrame={T.DUMBBELL_DROP}
                  accent="white"
                  scale={0.9}
                  seed={21}
                />
                <ImpactBurst
                  variant="spark"
                  x={318}
                  y={L.botGroundY - 78}
                  triggerFrame={T.BOT_PUSH_BURGER1}
                  accent="amber"
                  scale={1.05}
                  seed={22}
                />
                <ImpactBurst
                  variant="spark"
                  x={656}
                  y={L.botGroundY - 78}
                  triggerFrame={T.BOT_PUSH_BURGER2}
                  accent="amber"
                  scale={1.15}
                  seed={23}
                />
                <ImpactBurst
                  variant="spark"
                  x={680}
                  y={L.botGroundY - 40}
                  triggerFrame={T.BOT_FINAL_GRIP}
                  accent="amber"
                  scale={1.1}
                  seed={24}
                />
              </>
            )}
          </g>
        </svg>

        {/* ===================================================================
            SECTION B — DECOUPLED EARNED STAMP ("TRAPPED" + "LOOPING DAY 1")
            Positioned strictly in right space (x: 420..820, y: 580) away from head & calendar!
           =================================================================== */}
        {!isLoopClone && frame >= T.TRAPPED_STAMP && endStateOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              top: 575,
              left: 410,
              width: 420,
              display: "flex",
              justifyContent: "center",
              opacity: climaxStageDim * (frame >= T.TRAPPED_STAMP + 36 ? 0.8 : 1),
              zIndex: 28,
            }}
          >
            <div style={{ transform: "scale(0.62)", transformOrigin: "center top" }}>
              <StatusStamp
                variant="stamp"
                text="TRAPPED"
                subLabel="LOOPING DAY 1"
                triggerFrame={T.TRAPPED_STAMP}
                accent="crimson"
                rotationDeg={-8}
                slamSpeed="dramatic"
                exitOpacity={endStateOpacity}
              />
            </div>
          </div>
        )}

        {/* ===================================================================
            SECTION B — DECOUPLED SPEECH BUBBLES (STRICTLY 0 OVERLAP, MAX 1 ACTIVE!)
           =================================================================== */}
        {!isLoopClone &&
          cues.speechBubbles.map((b) => {
            const isTop = b.target === "top";
            const anchorX = isTop
              ? clampBubbleX(topAnchor === "pelvis" ? topX + 10 : topX + 36)
              : clampBubbleX(botX + 12);
            const anchorY = isTop
              ? topAnchor === "pelvis"
                ? L.topGroundY - 220
                : L.topGroundY - 246
              : L.botGroundY - 246;
            return (
              <SpeechBubble
                key={b.id}
                text={b.text}
                x={anchorX}
                y={anchorY}
                startFrame={b.startFrame}
                endFrame={b.endFrame}
                tailPosition={b.tailPosition}
                fontSize={28}
                exitOpacity={endStateOpacity * hudOpacity}
              />
            );
          })}
      </AbsoluteFill>

      {/* =====================================================================
          LAYER 2: FixedHudLayer — Strictly OUTSIDE StageCamera!
          Top shows STREAK (resets to 0!), Bottom shows SAVED DAYS (climbs to 312!).
         ===================================================================== */}
      <BrandWatermark text="P S Y V I K O" y={122} opacity={0.3 * hudOpacity} />
      <ViewfinderFrame opacity={0.18 * hudOpacity} />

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
          {/* Global WEEK Header (y = 245, x: 80..900) */}
          <div
            style={{
              position: "absolute",
              top: L.headerY,
              left: L.safeLeft,
              width: L.safeWidth,
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
            }}
          >
            <EditorialMetric
              valueText={`WEEK ${currentWeek}`}
              accent={currentWeek >= totalWeeks ? "amber" : "white"}
              size={44}
              glow
            />
            {activePhaseHeader && (
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 20,
                  fontWeight: 800,
                  letterSpacing: "0.18em",
                  color: currentWeek >= totalWeeks ? COLORS.amber : COLORS.textMuted,
                  textTransform: "uppercase",
                }}
              >
                {activePhaseHeader}
              </span>
            )}
          </div>

          {/* Panel Top Label & Resetting STREAK Counter (y = 370) */}
          <div
            style={{
              position: "absolute",
              top: L.topLabelY,
              left: 90,
              width: 790,
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              opacity: topDim,
            }}
          >
            <EditorialLabel
              text={topLabel}
              accent={!isLoopClone && frame >= T.TRAPPED_STAMP ? "crimson" : "white"}
              size={30}
            />
            <EditorialMetric
              valueText={`${topStreak}`}
              unit="DAY STREAK"
              accent={!isLoopClone && frame >= T.TOP_X_THU && topStreak === 0 ? "crimson" : "white"}
              size={38}
            />
          </div>

          {/* Panel Bottom Label & Compounding SAVED DAYS Counter (y = 1005) */}
          <div
            style={{
              position: "absolute",
              top: L.botLabelY,
              left: 90,
              width: 790,
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              opacity: botDim,
            }}
          >
            <EditorialLabel
              text={bottomLabel}
              accent="amber"
              size={30}
              glow={!isLoopClone && frame >= T.PAYOFF_HOLD_START}
            />
            <EditorialMetric
              valueText={String(botSavedDays)}
              unit="SAVED DAYS"
              accent={botSavedDays > 2 ? "amber" : "white"}
              size={38}
              glow={botSavedDays > 2}
            />
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const StopWaitingForMonday: React.FC<StopWaitingForMondayProps> = ({
  bpm,
  topLabel,
  bottomLabel,
  totalWeeks,
  punchlineLine1,
  punchlineLine2,
  enableFilmGrain,
  enableAudio,
  musicSeed,
  bgmStartSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const T = React.useMemo(() => createMondayTimeline(bpm, fps), [bpm, fps]);

  // HUD Clearance (f2152..f2160, 8f) -> strictly 0 before Beat 72 Punchline!
  const hudOpacity = interpolate(
    frame,
    [T.HUD_CLEAR_START, T.HUD_CLEAR_DONE],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Stage dims cleanly to 0.35 beneath Late Punchline (f2160+)
  const climaxStageDim = interpolate(
    frame,
    [T.CLIMAX_HIT, T.CLIMAX_HIT + 10],
    [1, 0.35],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Zero-Ghosting Loop Reset (f2322..f2337 fade out -> f2337..f2367 dark -> f2367..f2400 clean f0 fade-in)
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

  // Restrained camera push & wide pull-out
  const cameraScale = interpolate(
    frame,
    [T.START, T.S3_START, T.S4_START, T.S6_START, T.PRE_DROP_SILENCE, T.PAYOFF_HOLD_START],
    [1.0, 1.0, 1.02, 1.0, 1.03, 0.99],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );

  // Tactile micro-shakes synced to exact physical impacts
  const sSlip = computeCameraShake(frame, T.SLIP1_IMPACT, { intensity: 5, durationFrames: 3, seed: 11 });
  const sTrap = computeCameraShake(frame, T.TRAPPED_STAMP + 10, { intensity: 7.5, durationFrames: 3, seed: 22 });
  const sClimax = computeCameraShake(frame, T.CLIMAX_HIT, { intensity: 8, durationFrames: 3, seed: 44 });

  const shakeX = sSlip.x + sTrap.x + sClimax.x;
  const shakeY = sSlip.y + sTrap.y + sClimax.y;

  // Concrete Beat-Synced Audio Choreography (headroom < 0.90, varied playbackRate 0.94..1.06)
  const sfxEvents = React.useMemo<SfxEvent[]>(() => {
    return [
      // S1
      { frame: T.S1_REP1_PEAK, type: "repLift", volume: 0.4, playbackRate: 0.98 },
      { frame: T.DAY_MON_DONE, type: "dayTick", volume: 0.4, playbackRate: 0.98 },
      { frame: T.S1_REP2_PEAK, type: "repLift", volume: 0.4, playbackRate: 1.03 },
      { frame: T.DAY_TUE_DONE, type: "dayTick", volume: 0.4, playbackRate: 1.04 },

      // S2
      { frame: T.BURGER1_DROP + 5, type: "whooshDrop", volume: 0.36 },
      { frame: T.DUMBBELL_DROP, type: "dumbbellDrop", volume: 0.55 },
      { frame: T.SLIP1_IMPACT, type: "slipThud", volume: 0.62 },
      { frame: T.SLIP1_IMPACT + 3, type: "stampX", volume: 0.44 },

      // S3
      { frame: T.BUBBLE1_START, type: "bubblePop", volume: 0.34, playbackRate: 0.96 },
      { frame: T.TOP_KICK_DB, type: "dustPuff", volume: 0.34 },
      { frame: T.COUCH_PLOP, type: "couchPlop", volume: 0.48 },
      { frame: T.BUBBLE2_START, type: "bubblePop", volume: 0.34, playbackRate: 1.02 },
      { frame: T.TOP_X_THU, type: "stampX", volume: 0.42, playbackRate: 0.94 },
      { frame: T.TOP_X_FRI, type: "stampX", volume: 0.42, playbackRate: 0.98 },
      { frame: T.TOP_X_SAT, type: "stampX", volume: 0.42, playbackRate: 1.02 },
      { frame: T.TOP_X_SUN, type: "stampX", volume: 0.42, playbackRate: 1.05 },

      // S4
      { frame: T.BUBBLE3_START, type: "bubblePop", volume: 0.34, playbackRate: 0.98 },
      { frame: T.BOT_BREATH1_START, type: "breathIn", volume: 0.4 },
      { frame: T.BUBBLE4_START + 5, type: "bubblePop", volume: 0.34, playbackRate: 1.04 },
      { frame: T.BOT_PUSH_BURGER1, type: "swipeReject", volume: 0.48 },
      { frame: T.BOT_THU_DONE, type: "dayTick", volume: 0.38, playbackRate: 0.98 },
      { frame: T.BOT_THU_DONE + 5, type: "repLift", volume: 0.4, playbackRate: 1.0 },
      { frame: T.BOT_FRI_DONE, type: "dayTick", volume: 0.38, playbackRate: 1.01 },
      { frame: T.BOT_SAT_DONE, type: "dayTick", volume: 0.38, playbackRate: 1.04 },
      { frame: T.BOT_SAT_DONE + 2, type: "repLift", volume: 0.4, playbackRate: 1.05 },
      { frame: T.BOT_SUN_DONE, type: "dayTick", volume: 0.38, playbackRate: 1.06 },

      // S5
      { frame: T.S5_START + 15, type: "repLift", volume: 0.38, playbackRate: 1.02 },
      { frame: T.LOOP1_BURGER, type: "slipThud", volume: 0.56, playbackRate: 0.95 },
      { frame: T.LOOP1_SNAP_START, type: "rewindSnap", volume: 0.5 },
      { frame: T.LOOP2_SNAP, type: "rewindSnap", volume: 0.52, playbackRate: 1.04 },
      { frame: T.BUBBLE5_START + 2, type: "bubblePop", volume: 0.34, playbackRate: 0.95 },
      { frame: T.HOLD_START + 5, type: "strainCreak", volume: 0.36 },
      { frame: T.TRAPPED_STAMP + 10, type: "stampSlam", volume: 0.78 },

      // S6
      { frame: T.S6_REP1, type: "repLift", volume: 0.4, playbackRate: 0.98 },
      { frame: T.S6_REP2, type: "repLift", volume: 0.4, playbackRate: 1.04 },
      { frame: T.BURGER2_DROP, type: "whooshDrop", volume: 0.36, playbackRate: 1.04 },
      { frame: T.BOT_PUSH_BURGER2, type: "swipeReject", volume: 0.5, playbackRate: 1.05 },
      { frame: T.BOT_PUSH_BURGER2 + 15, type: "dayTick", volume: 0.42, playbackRate: 1.06 },
      { frame: T.S6_MOMENTUM + 30, type: "stepSteady", volume: 0.36 },

      // S7
      { frame: T.BOT_DB_SET_DOWN, type: "dumbbellDrop", volume: 0.38, playbackRate: 0.92 },
      { frame: T.BUBBLE6_START, type: "bubblePop", volume: 0.34, playbackRate: 0.96 },
      { frame: T.BOT_BREATH2_START, type: "breathIn", volume: 0.44 },
      { frame: T.BUBBLE7_START, type: "bubblePop", volume: 0.35, playbackRate: 1.04 },
      { frame: T.BOT_FINAL_REP, type: "repLift", volume: 0.44, playbackRate: 1.06 },
      { frame: T.BOT_FINAL_REP + 40, type: "stepSteady", volume: 0.38, playbackRate: 1.02 },

      // S8-S9
      { frame: T.CLIMAX_HIT, type: "impact", volume: 0.82 },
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
              startFrame: T.S7_START, // S7 near-quit soft vol (~0.32)
              endFrame: T.BOT_BREATH2_START,
              multiplier: 0.7,
              rampFrames: 12,
            },
            {
              startFrame: T.PRE_DROP_SILENCE, // S8 2-beat Pre-Drop Silence (vol ~0.10!)
              endFrame: T.PAYOFF_HOLD_START - 1,
              multiplier: 0.22,
              rampFrames: 10,
            },
          ],
        }}
      />

      {/* Main Episode Layer (unmounted cleanly during f2337..f2367 -> 0% ghosting!) */}
      {endStateOpacity > 0.005 && (
        <AbsoluteFill style={{ opacity: endStateOpacity }}>
          <MondayConcreteView
            frame={frame}
            T={T}
            topLabel={topLabel}
            bottomLabel={bottomLabel}
            totalWeeks={totalWeeks}
            hudOpacity={hudOpacity}
            climaxStageDim={climaxStageDim}
            endStateOpacity={endStateOpacity}
            cameraScale={cameraScale}
            shakeX={shakeX}
            shakeY={shakeY}
          />
        </AbsoluteFill>
      )}

      {/* Late Punchline Overlay (Beat 72 = f2160 = 90.0% duration!) */}
      <PunchlineOverlay
        triggerFrame={T.CLIMAX_HIT}
        line1={punchlineLine1}
        line2={punchlineLine2}
        accentWord="RESTART."
        accent={COLORS.amber}
        backdropOpacity={0.56}
        shakeIntensity={7}
        shakeDurationFrames={3}
        fadeOutStartFrame={T.LOOP_END_FADE_START}
        fadeOutEndFrame={T.LOOP_CLEAR_START}
        offsetY={-125}
      />

      {/* Clean Frame 0 Loop Reset Layer (f2367..f2400 — 0% ghosting!) */}
      {loopResetFadeIn > 0.005 && (
        <AbsoluteFill style={{ opacity: loopResetFadeIn }}>
          <MondayConcreteView
            frame={0}
            T={T}
            topLabel={topLabel}
            bottomLabel={bottomLabel}
            totalWeeks={totalWeeks}
            hudOpacity={1}
            climaxStageDim={1}
            endStateOpacity={1}
            cameraScale={1}
            shakeX={0}
            shakeY={0}
            isLoopClone
          />
        </AbsoluteFill>
      )}

      <EnvironmentFX
        mode="none"
        vignetteStrength={0.32}
        filmGrainOpacity={enableFilmGrain ? 0.04 : 0}
        seed={515}
      />
    </AbsoluteFill>
  );
};
