import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { SoundEngine, type SfxEvent } from "../../components/audio/SoundEngine";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { MetricCounter } from "../../components/hud/MetricCounter";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { StatusStamp } from "../../components/hud/StatusStamp";
import {
  StickmanRig,
  type StickmanExpression,
  type StickmanPoseName,
} from "../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../lib/theme";
import { computeCameraShake, easing } from "../../lib/timing";
import { DebtShackle } from "./props/DebtShackle";
import { FinancedSuv } from "./props/FinancedSuv";
import { GoldenRoadTrack } from "./props/GoldenRoadTrack";
import { PaidOffSedan } from "./props/PaidOffSedan";
import { SiphonStream } from "./props/SiphonStream";
import type { CarLoanTrapProps } from "./schema";
import {
  CAR_LOAN_LAYOUT,
  createCarLoanTimeline,
  type CarLoanTimeline,
} from "./timeline";

const formatUsd = (amount: number): string => {
  const rounded = Math.round(amount);
  if (rounded === 0) return "$0";
  const sign = rounded < 0 ? "-" : "";
  return `${sign}$${Math.abs(rounded).toLocaleString("en-US")}`;
};

/**
 * Reusable Core Visual Stage renderer so Frame 0 state can also be rendered
 * cleanly during the Seamless Loop Reset (f1875..f1920) with 1:1 visual parity.
 */
const CarLoanStageView: React.FC<{
  frame: number;
  fps: number;
  T: CarLoanTimeline;
  monthlyPayment: number;
  finalSavings: number;
  finalDebtReset: number;
  hudOpacity: number;
  topPanelDimOpacity: number;
  bottomPanelDimOpacity: number;
  endStateOpacity: number;
  isLoopResetClone?: boolean;
}> = ({
  frame,
  fps,
  T,
  monthlyPayment,
  finalSavings,
  finalDebtReset,
  hudOpacity,
  topPanelDimOpacity,
  bottomPanelDimOpacity,
  endStateOpacity,
  isLoopResetClone = false,
}) => {
  const L = CAR_LOAN_LAYOUT;

  // YEAR 0 -> YEAR 6 progression
  const currentYear = Math.round(
    interpolate(
      frame,
      [T.START, T.YEAR_1, T.ACT2_END, T.YEAR_3, T.YEAR_4, T.YEAR_5, T.SUV_BREAKDOWN],
      [0, 1, 2, 3, 4, 5, 6],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    )
  );

  // Top NET WORTH ($0 -> -$6,800 -> -$18,400 -> -$52,000 reset shock at f1080)
  const topNetWorth =
    frame >= T.TRAP_SWAP_LOCK
      ? finalDebtReset
      : interpolate(
          frame,
          [T.START, T.ACT2_START, T.ACT2_END, T.SUV_BREAKDOWN],
          [0, 0, -6800, -18400],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );

  // Bottom SAVINGS ($0 -> $10,200 -> $48,600 -> $78,200)
  const bottomSavings = interpolate(
    frame,
    [T.START, T.ACT2_START, T.ACT2_END, T.ACT3_END, T.PRE_DROP_START],
    [0, 0, 10200, 48600, finalSavings],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // =========================================================================
  // TOP PANEL: FINANCED SUV (Phase 1 Wreck -> 4f Pop-Out -> Phase 2 New SUV)
  // =========================================================================
  const isPhase1Alive = frame < T.TRAP_SWAP_LOCK;
  const isPhase2Alive = frame >= T.TRAP_SWAP_LOCK;

  // Phase 1 SUV X trajectory (starts x: 240, surges to x: 580 in Act 2, slows to halt at x: 640 by f1020)
  const phase1SuvX = interpolate(
    frame,
    [T.START, T.ACT2_START, T.ACT2_END, T.SUV_BREAKDOWN],
    [240, 240, 580, 640],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    }
  );

  // Phase 1 Depreciation Shrink (scale 1.0 -> 0.72 across f600..f1020, anchored strictly at groundY = 845)
  const phase1BaseScale = interpolate(
    frame,
    [T.ACT3_START, T.SUV_BREAKDOWN],
    [1.0, 0.72],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 4-frame clean pop-out (f1076..f1080) so wrecked SUV is strictly 0 at f1080 (zero overlap!)
  const phase1PopOut = interpolate(
    frame,
    [T.WRECK_POPOUT_START, T.TRAP_SWAP_LOCK],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const phase1Scale = phase1BaseScale * phase1PopOut;

  // Cold blue showroom shimmer (Act 1-2 only, fades out cleanly by f360)
  const shimmerIntensity =
    frame <= T.SHIMMER_2 + 30
      ? Math.max(
          interpolate(frame, [T.START, T.ACT1_END, T.SHIMMER_1 + 30], [0.55, 0.9, 0.2], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          interpolate(frame, [T.SHIMMER_2 - 15, T.SHIMMER_2, T.SHIMMER_2 + 30], [0, 0.85, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        )
      : 0;

  // 3 Exact Crack Layers (f660 INSURANCE, f780 REPAIRS, f900 INTEREST)
  const crackStage =
    frame >= T.CRACK_3_INTEREST
      ? 3
      : frame >= T.CRACK_2_REPAIRS
        ? 2
        : frame >= T.CRACK_1_INSURANCE
          ? 1
          : 0;

  let activeCrackTag: string | null = null;
  let activeCrackTagOpacity = 0;
  if (frame >= T.CRACK_1_INSURANCE && frame < T.CRACK_2_REPAIRS - 12) {
    activeCrackTag = "INSURANCE";
    activeCrackTagOpacity = interpolate(
      frame,
      [T.CRACK_1_INSURANCE, T.CRACK_1_INSURANCE + 4, T.CRACK_2_REPAIRS - 24, T.CRACK_2_REPAIRS - 12],
      [0.88, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (frame >= T.CRACK_2_REPAIRS && frame < T.CRACK_3_INTEREST - 12) {
    activeCrackTag = "REPAIRS";
    activeCrackTagOpacity = interpolate(
      frame,
      [T.CRACK_2_REPAIRS, T.CRACK_2_REPAIRS + 4, T.CRACK_3_INTEREST - 24, T.CRACK_3_INTEREST - 12],
      [0.88, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (frame >= T.CRACK_3_INTEREST && frame < T.SUV_BREAKDOWN) {
    activeCrackTag = "INTEREST";
    activeCrackTagOpacity = interpolate(
      frame,
      [T.CRACK_3_INTEREST, T.CRACK_3_INTEREST + 4, T.SUV_BREAKDOWN - 16, T.SUV_BREAKDOWN],
      [0.88, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }

  // Phase 2 New Loan Replacement SUV spring pop-in at exact f1080 (visible immediately on f1080 with crisp pop!)
  const phase2PopIn = isPhase2Alive
    ? interpolate(
        spring({
          frame: frame - T.TRAP_SWAP_LOCK,
          fps,
          config: { damping: 14, stiffness: 280, mass: 0.8 },
        }),
        [0, 1],
        [0.78, 1.0]
      )
    : 0;

  // Chassis bounce: engine ignition at f60, sputtering at breakdown, frantic futile wheel spin in Phase 2
  const topChassisBounce =
    frame >= T.ENGINE_IGNITE_SUV && frame < T.ENGINE_IGNITE_SUV + 16
      ? Math.sin((frame - T.ENGINE_IGNITE_SUV) * 0.8) * 2
      : isPhase2Alive
        ? Math.sin(frame * 1.1) * 1.6
        : frame >= T.ACT3_START && frame < T.SUV_BREAKDOWN
          ? Math.sin(frame * 0.7) * 1.2
          : 0;

  // Top Wheel Spin
  const phase1WheelRot =
    frame < T.ACT2_START
      ? 0
      : interpolate(frame, [T.ACT2_START, T.SUV_BREAKDOWN], [0, 2600], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const phase2WheelRot = isPhase2Alive ? (frame - T.TRAP_SWAP_LOCK) * 14 : 0;

  // Top Driver Pose: boarding_car (f0..f44) -> driving_smug (f45..f599) -> driving_strained (f600+)
  const topDriverSeated = frame >= T.BOARDING_DONE;
  const topDriverPose: StickmanPoseName | null = !topDriverSeated
    ? null
    : frame < T.ACT3_START
      ? "driving_smug"
      : "driving_strained";
  const topDriverExpr: StickmanExpression =
    frame < T.ACT3_START
      ? "relieved"
      : frame >= T.TRAP_SWAP_LOCK
        ? "panicked"
        : "annoyed";

  // =========================================================================
  // BOTTOM PANEL: PAID-OFF SEDAN + GOLDEN ROAD TRACK
  // =========================================================================
  // Sedan X trajectory: starts x: 220, putters to x: 310 (f600), reaches x: 380 (f1140),
  // then surges smoothly right to x: 760 across Act 4 (f1140..f1440), slowing to 0.15x glide in pre-drop
  const sedanX = interpolate(
    frame,
    [T.START, T.ACT2_START, T.ACT2_END, T.ACT4_START, T.PRE_DROP_START, T.CLIMAX_HIT],
    [220, 220, 310, 380, 745, 760],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );

  const sedanWheelRot =
    frame < T.ACT2_START
      ? 0
      : interpolate(frame, [T.ACT2_START, T.CLIMAX_HIT], [0, 3200], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  const bottomChassisBounce =
    frame >= T.ENGINE_IGNITE_SEDAN && frame < T.ENGINE_IGNITE_SEDAN + 18
      ? Math.sin((frame - T.ENGINE_IGNITE_SEDAN) * 0.9) * 1.8
      : frame >= T.ACT2_START && frame < T.PRE_DROP_START
        ? Math.sin(frame * 0.45) * 0.8
        : 0;

  const bottomDriverSeated = frame >= T.BOARDING_DONE;
  const bottomDriverPose: StickmanPoseName | null = bottomDriverSeated
    ? "driving_focused"
    : null;
  const bottomDriverExpr: StickmanExpression =
    frame >= T.ACT4_START ? "relieved" : "neutral";

  // Golden road conversion: 0 -> 0.12 at f540 -> 0.65 by f1140 -> 1.0 at f1320
  const goldenRoadProgress = interpolate(
    frame,
    [T.FIRST_COIN_DROP - 1, T.FIRST_COIN_DROP + 30, T.ACT4_START, T.GOLDEN_ROAD_FULL],
    [0, 0.14, 0.65, 1.0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const horizonProgress = interpolate(
    frame,
    [T.ACT4_START, T.PRE_DROP_START],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
  );

  const sedanGoldenGlow = interpolate(
    frame,
    [T.ACT4_START - 30, T.ACT4_START + 60],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Boarding outside stickmen during f0..f45 (strictly grounded on groundY)
  const boardingProgress = interpolate(frame, [T.START, T.BOARDING_DONE], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  const spectatorTurnFrames = [T.SPECTATOR_1_TURN, T.SPECTATOR_2_TURN, T.SPECTATOR_3_TURN];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
      {/* Subtle Swiss-Noir Radial Spotlight centered at (490, 900) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 68% 58% at 45.4% 46.8%, rgba(255, 255, 255, 0.04) 0%, transparent 72%)",
          pointerEvents: "none",
        }}
      />

      {/* Upper Safe-Margin Brand Watermark (clear of Shorts bottom dead zone) */}
      <BrandWatermark text="P S Y V I K O" y={122} opacity={0.3 * Math.max(0.35, hudOpacity)} />

      {/* =====================================================================
          GLOBAL HEADER HUD (x: 80..900, y: 235..295) — strictly fades to 0 at f1488..f1496
         ===================================================================== */}
      {hudOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            top: L.headerTopY,
            left: L.safeLeft,
            width: L.safeWidth,
            height: 60,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: hudOpacity,
            zIndex: 30,
          }}
        >
          {/* Left: 6-YEAR TEST */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 18px",
              borderRadius: 6,
              backgroundColor: "rgba(250, 250, 250, 0.06)",
              border: "1.5px solid rgba(250, 250, 250, 0.22)",
            }}
          >
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.16em",
                color: COLORS.textPrimary,
                textTransform: "uppercase",
              }}
            >
              6-YEAR TEST
            </span>
          </div>

          {/* Right: YEAR 0 - YEAR 6 right-aligned strictly to x = 900 */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 12,
              padding: "8px 22px",
              borderRadius: 9999,
              backgroundColor: "rgba(9, 9, 11, 0.94)",
              border: `2px solid ${
                currentYear >= 6 ? COLORS.amber : "rgba(250, 250, 250, 0.28)"
              }`,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 20,
                fontWeight: 800,
                letterSpacing: "0.18em",
                color: COLORS.textMuted,
              }}
            >
              YEAR
            </span>
            <span
              style={{
                fontFamily: FONTS.display,
                fontSize: 40,
                lineHeight: 1,
                color: currentYear >= 6 ? COLORS.amber : COLORS.textPrimary,
                fontVariantNumeric: "tabular-nums",
                minWidth: "0.7em",
                textAlign: "right",
              }}
            >
              {currentYear}
            </span>
          </div>
        </div>
      )}

      {/* =====================================================================
          TOP PANEL HUD (FINANCED / -$850/MO / NET WORTH) — x: 80..900, y: 344
         ===================================================================== */}
      {hudOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            top: 340,
            left: 96,
            width: 788, // right edge = 884 (strictly inside x <= 900)
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            opacity: hudOpacity * topPanelDimOpacity,
            zIndex: 25,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "9999px",
                  backgroundColor: COLORS.crimson,
                  boxShadow: `0 0 12px ${COLORS.crimson}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 38,
                  lineHeight: 1,
                  letterSpacing: "0.08em",
                  color: COLORS.textPrimary,
                }}
              >
                FINANCED
              </span>
            </div>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: COLORS.crimson,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              -${monthlyPayment}/MO
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: "0.16em",
                color: COLORS.textMuted,
              }}
            >
              NET WORTH
            </span>
            <MetricCounter
              mode="currency"
              value={topNetWorth}
              formattedText={formatUsd(topNetWorth)}
              accent={topNetWorth < 0 ? COLORS.crimson : COLORS.textPrimary}
            />
          </div>
        </div>
      )}

      {/* =====================================================================
          BOTTOM PANEL HUD (PAID OFF / $0/MO DEBT / SAVINGS) — x: 80..900, y: 994
         ===================================================================== */}
      {hudOpacity > 0.005 && (
        <div
          style={{
            position: "absolute",
            top: 990,
            left: 96,
            width: 788, // right edge = 884
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            opacity: hudOpacity * bottomPanelDimOpacity,
            zIndex: 25,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "9999px",
                  backgroundColor: COLORS.amber,
                  boxShadow: `0 0 12px ${COLORS.amber}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 38,
                  lineHeight: 1,
                  letterSpacing: "0.08em",
                  color: COLORS.textPrimary,
                }}
              >
                PAID OFF
              </span>
            </div>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: COLORS.amber,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              $0/MO DEBT
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 15,
                fontWeight: 800,
                letterSpacing: "0.16em",
                color: COLORS.textMuted,
              }}
            >
              SAVINGS
            </span>
            <MetricCounter
              mode="currency"
              value={bottomSavings}
              formattedText={formatUsd(bottomSavings)}
              accent={bottomSavings > 0 ? COLORS.amber : COLORS.textPrimary}
            />
          </div>
        </div>
      )}

      {/* =====================================================================
          MASTER VECTOR STAGE (1080 x 1920) — Strictly inside x: 80..900
         ===================================================================== */}
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0 }}
      >
        {/* Center Panel Divider (x: 80..900, y: 950) */}
        <line
          x1={L.safeLeft}
          y1={L.dividerY}
          x2={L.safeRight}
          y2={L.dividerY}
          stroke="rgba(250, 250, 250, 0.14)"
          strokeWidth={1.5}
          opacity={Math.max(topPanelDimOpacity, bottomPanelDimOpacity)}
        />

        {/* ==================== TOP PANEL VECTOR GROUP ==================== */}
        <g opacity={topPanelDimOpacity}>
          {/* Top Curb Line (curbY = 795) */}
          <line
            x1={L.safeLeft}
            y1={L.topCurbY}
            x2={L.safeRight}
            y2={L.topCurbY}
            stroke="rgba(250, 250, 250, 0.12)"
            strokeWidth={1.5}
          />

          {/* Top Sidewalk Spectators grounded strictly on curbY = 795 */}
          {L.spectatorXs.map((sx, idx) => {
            const turnF = spectatorTurnFrames[idx];
            const hasTurned = frame >= turnF && frame < T.ACT3_START + 60;
            const facingDir = phase1SuvX >= sx ? "right" : "left";
            return (
              <StickmanRig
                key={`top-spec-${idx}`}
                pose={hasTurned ? "spectator_admire" : "idle"}
                x={sx}
                y={L.topCurbY}
                scale={0.58}
                facing={hasTurned ? facingDir : "left"}
                strokeColor="rgba(250, 250, 250, 0.65)"
                strokeWidth={10}
                expression={hasTurned ? "relieved" : "neutral"}
                idleSeed={10 + idx}
                filterId={`top-spec-${idx}`}
              />
            );
          })}

          {/* Top Road Baseline (groundY = 845) */}
          <line
            x1={L.safeLeft}
            y1={L.topGroundY}
            x2={L.safeRight}
            y2={L.topGroundY}
            stroke="rgba(250, 250, 250, 0.25)"
            strokeWidth={3}
            strokeLinecap="round"
          />

          {/* Boarding Stickman outside SUV (f0..f44, grounded strictly on groundY = 845) */}
          {!topDriverSeated && (
            <StickmanRig
              pose="boarding_car"
              x={150 + boardingProgress * 65}
              y={L.topGroundY}
              scale={0.62}
              facing="right"
              strokeColor={COLORS.textPrimary}
              expression="relieved"
              idleSeed={1}
              filterId="top-board"
            />
          )}

          {/* Phase 1 Financed SUV (f0..f1079 — cleanly pops out at f1076..f1080, 0% overlap!) */}
          {isPhase1Alive && (
            <FinancedSuv
              frame={frame}
              x={phase1SuvX}
              groundY={L.topGroundY}
              scale={phase1Scale}
              wheelRotDeg={phase1WheelRot}
              chassisBounceY={topChassisBounce}
              shimmerIntensity={shimmerIntensity}
              crackStage={crackStage}
              crackTag={activeCrackTag}
              crackTagOpacity={activeCrackTagOpacity * hudOpacity}
              smokeIntensity={interpolate(
                frame,
                [T.SUV_BREAKDOWN, T.SUV_BREAKDOWN + 14, T.WRECK_POPOUT_START],
                [0, 1, 1],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              )}
              driverPose={topDriverPose}
              driverExpression={topDriverExpr}
              opacity={phase1PopOut}
              filterIdPrefix="suv-p1"
            />
          )}

          {/* Crimson Siphon Drain Stream (f600..f1020) */}
          {!isLoopResetClone && (
            <SiphonStream
              frame={frame}
              carX={phase1SuvX}
              groundY={L.topGroundY}
              carScale={phase1BaseScale}
              pulseFrames={[
                T.SIPHON_1,
                T.CRACK_1_INSURANCE,
                T.YEAR_3,
                T.CRACK_2_REPAIRS,
                T.YEAR_4,
                T.CRACK_3_INTEREST,
              ]}
              endFrame={T.SUV_BREAKDOWN}
            />
          )}

          {/* Phase 2 New Loan Replacement SUV (spawns at exact f1080, locked at x = 240) */}
          {isPhase2Alive && endStateOpacity > 0.01 && (
            <>
              <DebtShackle
                frame={frame}
                lockFrame={T.TRAP_SWAP_LOCK}
                pylonX={110}
                groundY={L.topGroundY}
                axleX={175}
                axleY={L.topGroundY - 22}
                opacity={endStateOpacity}
              />
              <FinancedSuv
                frame={frame}
                x={240}
                groundY={L.topGroundY}
                scale={phase2PopIn}
                wheelRotDeg={phase2WheelRot}
                chassisBounceY={topChassisBounce}
                newLoanBadgeOpacity={hudOpacity * endStateOpacity}
                driverPose="driving_strained"
                driverExpression="panicked"
                opacity={endStateOpacity}
                filterIdPrefix="suv-p2"
              />
            </>
          )}
        </g>

        {/* ==================== BOTTOM PANEL VECTOR GROUP ==================== */}
        <g opacity={bottomPanelDimOpacity}>
          {/* Bottom Curb Line (curbY = 1445) */}
          <line
            x1={L.safeLeft}
            y1={L.bottomCurbY}
            x2={L.safeRight}
            y2={L.bottomCurbY}
            stroke="rgba(250, 250, 250, 0.12)"
            strokeWidth={1.5}
          />

          {/* Bottom Sidewalk Spectators grounded strictly on curbY = 1445 — staring down at phones */}
          {L.spectatorXs.map((sx, idx) => (
            <StickmanRig
              key={`bot-spec-${idx}`}
              pose="spectator_ignore"
              x={sx}
              y={L.bottomCurbY}
              scale={0.58}
              facing="left"
              strokeColor="rgba(250, 250, 250, 0.55)"
              strokeWidth={10}
              expression="deadpan"
              idleSeed={20 + idx}
              renderFrontHandProp={(hand) => (
                <rect
                  x={hand.x - 4}
                  y={hand.y - 7}
                  width={8}
                  height={13}
                  rx={1.5}
                  fill="#09090B"
                  stroke="rgba(250, 250, 250, 0.75)"
                  strokeWidth={2}
                />
              )}
              filterId={`bot-spec-${idx}`}
            />
          ))}

          {/* Golden Compounding Road + Horizon Freedom Lanes (zIndex strictly below Sedan tires) */}
          <GoldenRoadTrack
            frame={frame}
            leftX={L.safeLeft}
            rightX={L.safeRight}
            groundY={L.bottomGroundY}
            progress={isLoopResetClone ? 0 : goldenRoadProgress}
            horizonProgress={isLoopResetClone ? 0 : horizonProgress}
            optionsLabelOpacity={hudOpacity}
            opacity={isLoopResetClone ? 1 : endStateOpacity}
          />

          {/* Boarding Stickman outside Sedan (f0..f44, grounded strictly on groundY = 1495) */}
          {!bottomDriverSeated && (
            <StickmanRig
              pose="boarding_car"
              x={136 + boardingProgress * 60}
              y={L.bottomGroundY}
              scale={0.58}
              facing="right"
              strokeColor={COLORS.textPrimary}
              expression="neutral"
              idleSeed={2}
              filterId="bot-board"
            />
          )}

          {/* Modest Paid-Off Sedan */}
          <PaidOffSedan
            frame={frame}
            x={sedanX}
            groundY={L.bottomGroundY}
            wheelRotDeg={sedanWheelRot}
            chassisBounceY={bottomChassisBounce}
            goldenGlow={isLoopResetClone ? 0 : sedanGoldenGlow}
            fuelDropFrames={
              isLoopResetClone
                ? []
                : [
                    T.FIRST_COIN_DROP,
                    T.CRACK_1_INSURANCE,
                    T.CRACK_2_REPAIRS,
                    T.CRACK_3_INTEREST,
                    T.SUV_BREAKDOWN,
                  ]
            }
            driverPose={bottomDriverPose}
            driverExpression={bottomDriverExpr}
            opacity={isLoopResetClone ? 1 : endStateOpacity}
          />
        </g>
      </svg>

      {/* Top Panel Status Stamp ("TRAPPED") at (660, 610) — scaled cleanly inside x <= 860 */}
      {!isLoopResetClone && frame >= T.TRAP_SWAP_LOCK && endStateOpacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 560,
            left: 485,
            width: 350,
            display: "flex",
            justifyContent: "center",
            transform: "scale(0.68)",
            transformOrigin: "center center",
            opacity: endStateOpacity * topPanelDimOpacity,
            zIndex: 28,
          }}
        >
          <StatusStamp
            variant="stamp"
            text="TRAPPED"
            triggerFrame={T.TRAP_SWAP_LOCK - 10}
            accent="crimson"
            rotationDeg={-12}
          />
        </div>
      )}
    </AbsoluteFill>
  );
};

export const CarLoanTrap: React.FC<CarLoanTrapProps> = ({
  bpm,
  monthlyPayment,
  finalSavings,
  finalDebtReset,
  punchlineTop,
  punchlineBottom,
  enableAudio,
  musicSeed,
  bgmStartSec,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const T = React.useMemo(() => createCarLoanTimeline(bpm, fps), [bpm, fps]);

  // =========================================================================
  // CLIMAX HUD CLEARANCE & ANTI-GHOSTING LOOP RESET CONTRACT
  // =========================================================================
  // 1. Climax HUD Clearance (f1488..f1496, 8 frames) -> strictly 0 before f1500!
  const hudOpacity = interpolate(
    frame,
    [T.HUD_CLEAR_START, T.HUD_CLEAR_DONE],
    [1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // 2. End-state fade out (f1800..f1830, 30 frames) -> strictly 0 during f1830..f1875!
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

  // 3. Clean Frame 0 Loop Fade-In (f1875..f1920, 45 frames AFTER 45f zero-ghosting clearance)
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

  // Panel Focus Dimming:
  // Top panel dims to 0.32 at f1080..f1110; both panels hold dimmed at 0.32 during Climax (f1500+)
  const topPanelDim = interpolate(
    frame,
    [T.TRAP_SWAP_LOCK, T.TOP_DIM_DONE],
    [1, 0.32],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const bottomPanelDim = interpolate(
    frame,
    [T.CLIMAX_HIT, T.CLIMAX_HIT + 12],
    [1, 0.32],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Restrained Virtual Camera Push-In (1.0 -> 1.015 -> 1.05 -> 1.02)
  const cameraScale = interpolate(
    frame,
    [T.START, T.ACT2_START, T.ACT2_END, T.ACT4_START, T.PRE_DROP_START, T.CLIMAX_HIT + 24],
    [1.0, 1.0, 1.015, 1.015, 1.05, 1.02],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Purposeful Micro Camera Shakes (3f on cracks, 4f on trap & climax hit)
  const s1 = computeCameraShake(frame, T.CRACK_1_INSURANCE, { intensity: 5, durationFrames: 3, seed: 11 });
  const s2 = computeCameraShake(frame, T.CRACK_2_REPAIRS, { intensity: 5.5, durationFrames: 3, seed: 22 });
  const s3 = computeCameraShake(frame, T.CRACK_3_INTEREST, { intensity: 6, durationFrames: 3, seed: 33 });
  const sTrap = computeCameraShake(frame, T.TRAP_SWAP_LOCK, { intensity: 8.5, durationFrames: 4, seed: 44 });
  const sClimax = computeCameraShake(frame, T.CLIMAX_HIT, { intensity: 8, durationFrames: 4, seed: 55 });

  const shakeX = s1.x + s2.x + s3.x + sTrap.x + sClimax.x;
  const shakeY = s1.y + s2.y + s3.y + sTrap.y + sClimax.y;

  // =========================================================================
  // BEAT-SYNCED AUDIO CHOREOGRAPHY (anti-robotic pitch rates + headroom < 0.9)
  // =========================================================================
  const sfxEvents = React.useMemo<SfxEvent[]>(() => {
    const list: SfxEvent[] = [
      // Act 1
      { frame: T.DOOR_CLOSE, type: "carDoorHeavy", volume: 0.45 },
      { frame: T.ENGINE_IGNITE_SUV, type: "engineRevSuv", volume: 0.5 },
      { frame: T.ENGINE_IGNITE_SEDAN, type: "engineHumOld", volume: 0.3 },

      // Act 2
      { frame: T.WHOOSH_PASS, type: "whooshPass", volume: 0.4 },
      { frame: T.SPECTATOR_1_TURN, type: "headTurnPop", volume: 0.35, playbackRate: 0.96 },
      { frame: T.SPECTATOR_2_TURN, type: "headTurnPop", volume: 0.35, playbackRate: 1.0 },
      { frame: T.SPECTATOR_3_TURN, type: "headTurnPop", volume: 0.35, playbackRate: 1.05 },
      { frame: T.FIRST_COIN_DROP, type: "coinCompound", volume: 0.4, playbackRate: 1.0 },

      // Act 3
      { frame: T.SIPHON_1, type: "siphonDrain", volume: 0.38, playbackRate: 0.95 },
      { frame: T.YEAR_3, type: "siphonDrain", volume: 0.38, playbackRate: 1.0 },
      { frame: T.YEAR_4, type: "siphonDrain", volume: 0.38, playbackRate: 1.04 },

      { frame: T.CRACK_1_INSURANCE, type: "crackSnap", volume: 0.52, playbackRate: 0.94 },
      { frame: T.CRACK_2_REPAIRS, type: "crackSnap", volume: 0.52, playbackRate: 1.0 },
      { frame: T.CRACK_3_INTEREST, type: "crackSnap", volume: 0.52, playbackRate: 1.06 },

      { frame: T.CRACK_1_INSURANCE + 4, type: "coinCompound", volume: 0.35, playbackRate: 1.0 },
      { frame: T.CRACK_2_REPAIRS + 4, type: "coinCompound", volume: 0.35, playbackRate: 1.02 },
      { frame: T.CRACK_3_INTEREST + 4, type: "coinCompound", volume: 0.35, playbackRate: 1.04 },
      { frame: T.SUV_BREAKDOWN + 4, type: "coinCompound", volume: 0.35, playbackRate: 1.06 },

      { frame: T.SUV_BREAKDOWN, type: "engineStall", volume: 0.45 },
      { frame: T.TRAP_SWAP_LOCK, type: "stamp", volume: 0.65 },
      { frame: T.TRAP_SWAP_LOCK + 2, type: "chainLock", volume: 0.55 },

      // Act 4
      { frame: T.ACT4_START, type: "goldenShimmerRise", volume: 0.42 },
      { frame: T.PRE_DROP_START, type: "tensionRiser", volume: 0.35 },

      // Act 5
      { frame: T.CLIMAX_HIT, type: "impact", volume: 0.72 },
      { frame: T.CLIMAX_LINE2, type: "punchlineSubTick", volume: 0.42 },
    ];

    // Counter ticks in Act 4 (f1170..f1410 every 15f, deterministic pitch variation 0.96..1.06)
    let stepIdx = 0;
    for (let f = T.ACT4_START + 30; f <= T.PRE_DROP_START - 30; f += 15) {
      const rate = Number((0.96 + (stepIdx % 6) * 0.02).toFixed(2));
      list.push({ frame: f, type: "counterTick", volume: 0.22, playbackRate: rate });
      stepIdx++;
    }

    return list;
  }, [T]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack, overflow: "hidden" }}>
      {/* Audio Layer: Random BGM with Pre-Drop Silence Ducking (vol 0.10 at f1440..f1499) -> Climax Drop (0.65 at f1500) */}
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
              startFrame: T.PRE_DROP_START, // f1440
              endFrame: T.CLIMAX_HIT - 1, // f1499
              multiplier: 0.208, // 0.48 * 0.208 = 0.10 pre-drop silence
              rampFrames: 12,
            },
          ],
        }}
      />

      {/* MAIN EPISODE STAGE (unmounts completely during 45f clearance window f1830..f1875) */}
      {endStateOpacity > 0.005 && (
        <AbsoluteFill
          style={{
            opacity: endStateOpacity,
            transform: `translate(${shakeX}px, ${shakeY}px) scale(${cameraScale})`,
            transformOrigin: "45.4% 46.8%",
          }}
        >
          <CarLoanStageView
            frame={frame}
            fps={fps}
            T={T}
            monthlyPayment={monthlyPayment}
            finalSavings={finalSavings}
            finalDebtReset={finalDebtReset}
            hudOpacity={hudOpacity}
            topPanelDimOpacity={topPanelDim}
            bottomPanelDimOpacity={bottomPanelDim}
            endStateOpacity={endStateOpacity}
          />
        </AbsoluteFill>
      )}

      {/* CLIMAX PUNCHLINE OVERLAY (f1500..f1830, fades cleanly to 0 before clearance window) */}
      <PunchlineOverlay
        triggerFrame={T.CLIMAX_HIT}
        line1={punchlineTop}
        line2={punchlineBottom}
        accentWord="empty bank account."
        accent={COLORS.crimson}
        backdropOpacity={0.62}
        shakeIntensity={7}
        shakeDurationFrames={4}
        fadeOutStartFrame={T.LOOP_END_FADE_START}
        fadeOutEndFrame={T.LOOP_CLEAR_START}
        offsetY={-20}
      />

      {/* CLEAN FRAME 0 SEAMLESS LOOP RESET LAYER (f1875..f1920 — 0% ghosting!) */}
      {loopResetFadeIn > 0.005 && (
        <AbsoluteFill style={{ opacity: loopResetFadeIn }}>
          <CarLoanStageView
            frame={0}
            fps={fps}
            T={T}
            monthlyPayment={monthlyPayment}
            finalSavings={finalSavings}
            finalDebtReset={finalDebtReset}
            hudOpacity={1}
            topPanelDimOpacity={1}
            bottomPanelDimOpacity={1}
            endStateOpacity={1}
            isLoopResetClone
          />
        </AbsoluteFill>
      )}

      {/* Fine Monochrome Film Grain & Vignette via reusable EnvironmentFX */}
      <EnvironmentFX
        mode="none"
        vignetteStrength={0.34}
        filmGrainOpacity={0.045}
        seed={606}
      />
    </AbsoluteFill>
  );
};
