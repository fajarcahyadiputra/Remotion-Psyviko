import React from "react";
import { interpolate } from "remotion";
import {
  StickmanRig,
  type StickmanExpression,
  type StickmanPoseName,
} from "../../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../../lib/theme";

export interface FinancedSuvProps {
  frame: number;
  /** Center X of vehicle (tires rest strictly tangentially on groundY) */
  x: number;
  /** Baseline road Y (TOP_GROUND_Y = 845) */
  groundY: number;
  /** Scale anchored strictly at bottom-center (x, groundY) — 1.0 -> 0.72 during depreciation */
  scale: number;
  /** Wheel spin angle in degrees */
  wheelRotDeg: number;
  /** Subtle chassis bounce/vibration in px */
  chassisBounceY?: number;
  /** Cold blue showroom specular shimmer intensity 0..1 (f0-f360 only) */
  shimmerIntensity?: number;
  /** 0 = pristine, 1 = INSURANCE, 2 = REPAIRS, 3 = INTEREST */
  crackStage?: number;
  /** Optional single-word micro crack tag opacity (fades out cleanly before climax) */
  crackTag?: string | null;
  crackTagOpacity?: number;
  /** Show dark breakdown smoke puff at hood (f1020..f1076) */
  smokeIntensity?: number;
  /** Show crisp "NEW 6-YR LOAN" micro-tag on Phase 2 replacement SUV */
  newLoanBadgeOpacity?: number;
  /** Seated driver pose inside cabin (null when driver is boarding outside) */
  driverPose: StickmanPoseName | null;
  driverExpression?: StickmanExpression;
  /** Opacity multiplier for clean pop-out / loop fade */
  opacity?: number;
  filterIdPrefix?: string;
}

/**
 * Swiss-Minimalist Financed SUV anchored strictly at bottom-center (x, groundY).
 * Tires have radius = 22px centered at local y = -22 so they rest tangentially on groundY (0).
 */
export const FinancedSuv: React.FC<FinancedSuvProps> = ({
  frame,
  x,
  groundY,
  scale,
  wheelRotDeg,
  chassisBounceY = 0,
  shimmerIntensity = 0,
  crackStage = 0,
  crackTag,
  crackTagOpacity = 0,
  smokeIntensity = 0,
  newLoanBadgeOpacity = 0,
  driverPose,
  driverExpression = "neutral",
  opacity = 1,
  filterIdPrefix = "suv",
}) => {
  if (opacity <= 0.005 || scale <= 0.01) return null;

  const wheelR = 22;
  const rearWheelX = -62;
  const frontWheelX = 64;
  const seatLocalX = -8;

  return (
    <g
      transform={`translate(${x}, ${groundY}) scale(${scale})`}
      opacity={opacity}
    >
      {/* Subtle contact shadow on road baseline */}
      <ellipse cx={0} cy={0} rx={104} ry={5} fill="#000000" opacity={0.65} />

      {/* SUV Body Chassis */}
      <g transform={`translate(0, ${chassisBounceY})`}>
        {/* Cold blue showroom specular glow (Act 1-2 only, <= 8% area) */}
        {shimmerIntensity > 0.02 && (
          <path
            d="M -102 -36 L -96 -68 L -52 -106 L 34 -106 L 76 -72 L 106 -64 L 108 -30 L -102 -30 Z"
            fill={COLORS.coldBlue}
            opacity={0.12 * shimmerIntensity}
          />
        )}

        {/* Main Crisp White SUV Silhouette */}
        <path
          d="M -102 -32 L -96 -66 L -54 -106 L 34 -106 L 76 -70 L 108 -62 L 108 -28 L -102 -28 Z"
          fill="#0E0E12"
          stroke={COLORS.textPrimary}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Cabin Window Interior */}
        <path
          d="M -46 -98 L 28 -98 L 62 -68 L -54 -68 Z"
          fill="#09090B"
          stroke={COLORS.textPrimary}
          strokeWidth={2.5}
          strokeOpacity={0.65}
          strokeLinejoin="round"
        />

        {/* Seated Driver visible cleanly inside the cabin window */}
        {driverPose && (
          <StickmanRig
            pose={driverPose}
            x={seatLocalX}
            y={-56}
            scale={0.34}
            facing="right"
            anchorMode="pelvis"
            hideLegs
            strokeColor={COLORS.textPrimary}
            strokeWidth={13}
            expression={driverExpression}
            livingIdle={false}
            filterId={`${filterIdPrefix}-driver`}
          />
        )}

        {/* B-pillar */}
        <line
          x1={-12}
          y1={-98}
          x2={-12}
          y2={-68}
          stroke={COLORS.textPrimary}
          strokeWidth={2.2}
          strokeOpacity={0.5}
        />

        {/* Steering wheel */}
        <line
          x1={32}
          y1={-68}
          x2={20}
          y2={-82}
          stroke={COLORS.textPrimary}
          strokeWidth={3}
          strokeLinecap="round"
        />

        {/* Specular shimmer glint streak */}
        {shimmerIntensity > 0.05 && (
          <line
            x1={-36}
            y1={-100}
            x2={-14}
            y2={-74}
            stroke={COLORS.coldBlue}
            strokeWidth={3.5}
            strokeLinecap="round"
            opacity={shimmerIntensity * 0.85}
          />
        )}

        {/* LED Headlight & Taillight */}
        <line
          x1={98}
          y1={-56}
          x2={108}
          y2={-54}
          stroke={shimmerIntensity > 0.1 ? COLORS.coldBlue : COLORS.textPrimary}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <line
          x1={-101}
          y1={-56}
          x2={-94}
          y2={-56}
          stroke={COLORS.crimson}
          strokeWidth={4}
          strokeLinecap="round"
        />

        {/* 3 Crimson Depreciation/Expense Crack Layers */}
        {crackStage >= 1 && (
          <polyline
            points="-78,-62 -62,-50 -68,-38 -52,-32"
            fill="none"
            stroke={COLORS.crimson}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {crackStage >= 2 && (
          <polyline
            points="16,-64 26,-48 12,-38 30,-30"
            fill="none"
            stroke={COLORS.crimson}
            strokeWidth={3.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {crackStage >= 3 && (
          <polyline
            points="72,-64 58,-52 76,-42 64,-30"
            fill="none"
            stroke={COLORS.crimson}
            strokeWidth={3.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Breakdown Dark Smoke Puff at Hood (f1020..f1076) */}
        {smokeIntensity > 0.02 && (
          <g opacity={smokeIntensity}>
            {[0, 1, 2].map((i) => {
              const p = ((frame * 0.04 + i * 0.33) % 1);
              const sx = 92 + Math.sin(p * Math.PI * 2 + i) * 14;
              const sy = -70 - p * 62;
              const r = 8 + p * 14;
              return (
                <circle
                  key={i}
                  cx={sx}
                  cy={sy}
                  r={r}
                  fill="none"
                  stroke={COLORS.textMuted}
                  strokeWidth={2.4}
                  opacity={(1 - p) * 0.75}
                />
              );
            })}
          </g>
        )}

        {/* Single-Word Micro Crack Tag (INSURANCE / REPAIRS / INTEREST) */}
        {crackTag && crackTagOpacity > 0.02 && (
          <g opacity={crackTagOpacity} transform="translate(18, -124)">
            <rect
              x={-68}
              y={-18}
              width={136}
              height={28}
              rx={5}
              fill="rgba(9, 9, 11, 0.9)"
              stroke={COLORS.crimson}
              strokeWidth={1.8}
            />
            <text
              x={0}
              y={2}
              textAnchor="middle"
              fill={COLORS.crimson}
              fontFamily={FONTS.hud}
              fontSize={16}
              fontWeight={800}
              letterSpacing="1.6"
            >
              {crackTag}
            </text>
          </g>
        )}

        {/* Phase 2 Replacement Sub-Badge ("NEW 6-YR LOAN") */}
        {newLoanBadgeOpacity > 0.02 && (
          <g opacity={newLoanBadgeOpacity} transform="translate(0, -128)">
            <rect
              x={-84}
              y={-16}
              width={168}
              height={28}
              rx={5}
              fill="rgba(9, 9, 11, 0.92)"
              stroke={COLORS.crimson}
              strokeWidth={1.8}
            />
            <text
              x={0}
              y={3}
              textAnchor="middle"
              fill={COLORS.crimson}
              fontFamily={FONTS.hud}
              fontSize={15}
              fontWeight={800}
              letterSpacing="1.5"
            >
              NEW 6-YR LOAN
            </text>
          </g>
        )}
      </g>

      {/* Rear & Front Tires — Resting strictly tangentially on local y = 0 (groundY) */}
      {[rearWheelX, frontWheelX].map((wx, idx) => (
        <g key={idx} transform={`translate(${wx}, ${-wheelR}) rotate(${wheelRotDeg})`}>
          <circle
            cx={0}
            cy={0}
            r={wheelR}
            fill="#09090B"
            stroke={COLORS.textPrimary}
            strokeWidth={4.5}
          />
          <circle
            cx={0}
            cy={0}
            r={8}
            fill="none"
            stroke={crackStage >= 1 || newLoanBadgeOpacity > 0.1 ? COLORS.crimson : COLORS.textMuted}
            strokeWidth={2.5}
          />
          <line x1={-wheelR + 6} y1={0} x2={wheelR - 6} y2={0} stroke={COLORS.textDim} strokeWidth={2.2} />
          <line x1={0} y1={-wheelR + 6} x2={0} y2={wheelR - 6} stroke={COLORS.textDim} strokeWidth={2.2} />
        </g>
      ))}
    </g>
  );
};

export const computeSuvWheelSpin = (frame: number, startF: number, endF: number, speed = 8) =>
  interpolate(frame, [startF, endF], [0, (endF - startF) * speed], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
