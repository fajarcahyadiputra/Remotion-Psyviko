import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";

/**
 * Strictly 4 Literal Hero Props for IntrovertsHateSmallTalk (100% Theme-Aware via useTheme()):
 * 1. SocialBatteryMeter — Core single metaphor (5 segmented bars + % readout)
 * 2. LoungeCup — Shield cup held awkwardly in chest, then placed gently on side table
 * 3. ConversationAura — Tense stress zigzags vs. warm calm expanding halo
 * 4. WallClockDial — Literal analog clock spinning from 8:00 to 12:00 across 3.5 hours
 */

// ============================================================================
// 1. SocialBatteryMeter
// ============================================================================
export interface SocialBatteryMeterProps {
  x: number;
  y: number;
  pct: number;
  opacity?: number;
}

export const SocialBatteryMeter: React.FC<SocialBatteryMeterProps> = ({
  x,
  y,
  pct,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));

  const isCritical = clamped <= 24;
  const isWarmMid = clamped > 24 && clamped <= 60;
  const activeColor = isCritical
    ? theme.accentDanger
    : isWarmMid
      ? theme.accentWarm
      : theme.accentSuccess;

  // Deterministic subtle low-battery blink when <= 12%
  const lowPulse =
    clamped <= 12 ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.28)) : 1;

  // 5 discrete segmented bars (1..5)
  const filledBars =
    clamped <= 15
      ? 1
      : clamped <= 35
        ? 2
        : clamped <= 62
          ? 3
          : clamped <= 88
            ? 4
            : 5;

  const boxW = 46;
  const boxH = 74;

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
      opacity={opacity}
    >
      {/* Subtle warm halo when battery hits 100% */}
      {clamped >= 98 && (
        <circle
          cx={0}
          cy={0}
          r={48}
          fill={theme.accentSuccess}
          opacity={0.12 + 0.04 * Math.sin(frame * 0.14)}
        />
      )}

      {/* Battery cap nub */}
      <rect
        x={-10}
        y={-boxH / 2 - 8}
        width={20}
        height={8}
        rx={3}
        fill={theme.characterStroke}
      />

      {/* Crisp battery outer frame */}
      <rect
        x={-boxW / 2}
        y={-boxH / 2}
        width={boxW}
        height={boxH}
        rx={8}
        fill={theme.bubbleBg}
        stroke={isCritical ? theme.accentDanger : theme.characterStroke}
        strokeWidth={3}
      />

      {/* 5 segmented horizontal bars (bottom to top) */}
      {[0, 1, 2, 3, 4].map((idx) => {
        const isLit = idx < filledBars;
        const barY = boxH / 2 - 14 - idx * 12.2;
        return (
          <rect
            key={idx}
            x={-boxW / 2 + 7}
            y={barY}
            width={boxW - 14}
            height={8.5}
            rx={2.5}
            fill={isLit ? activeColor : theme.divider}
            opacity={isLit ? (idx === 0 && clamped <= 12 ? lowPulse : 0.96) : 0.35}
          />
        );
      })}

      {/* Crisp tabular-nums percentage pill below */}
      <rect
        x={-30}
        y={boxH / 2 + 8}
        width={60}
        height={24}
        rx={12}
        fill={theme.hudBg}
        stroke={isCritical ? theme.accentDanger : theme.hudBorder}
        strokeWidth={1.6}
      />
      <text
        x={0}
        y={boxH / 2 + 25}
        textAnchor="middle"
        fill={isCritical ? theme.accentDanger : theme.textPrimary}
        fontFamily={FONTS.hud}
        fontSize={15}
        fontWeight={900}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {`${clamped}%`}
      </text>
    </g>
  );
};

// ============================================================================
// 2. LoungeCup
// ============================================================================
export interface LoungeCupProps {
  x: number;
  y: number;
  scale?: number;
  /** "hand" centers cup grip at (x, y); "surface" rests cup base flush on y */
  anchor?: "hand" | "surface";
}

export const LoungeCup: React.FC<LoungeCupProps> = ({
  x,
  y,
  scale = 1,
  anchor = "hand",
}) => {
  const theme = useTheme();
  const offsetY = anchor === "surface" ? -24 * scale : -10 * scale;

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${(y + offsetY).toFixed(1)}) scale(${scale.toFixed(2)})`}
    >
      {/* Cup body */}
      <path
        d="M -9,0 L -7,24 L 7,24 L 9,0 Z"
        fill={theme.bubbleBg}
        stroke={theme.characterStroke}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      {/* Drink fill level */}
      <path
        d="M -7.6,7 L -6.5,22.5 L 6.5,22.5 L 7.6,7 Z"
        fill={theme.accentWarm}
        opacity={0.42}
      />
      {/* Rim accent line */}
      <line
        x1={-10}
        y1={0}
        x2={10}
        y2={0}
        stroke={theme.characterStroke}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </g>
  );
};

// ============================================================================
// 3. ConversationAura
// ============================================================================
export interface ConversationAuraProps {
  mode: "none" | "stress" | "warm";
  intensity: number;
  x: number;
  y: number;
}

export const ConversationAura: React.FC<ConversationAuraProps> = ({
  mode,
  intensity,
  x,
  y,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();

  if (mode === "none" || intensity <= 0.01) return null;

  if (mode === "stress") {
    const jitter = Math.sin(frame * 0.55) * 2.4;
    const alpha = Math.min(0.28, intensity * 0.28);
    return (
      <g
        transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
        opacity={alpha}
        stroke={theme.accentDanger}
        fill="none"
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Tense radiating zigzag ticks around Introvert head */}
        <polyline
          points={`${-46 + jitter},-30 ${-58 + jitter},-38 ${-52 + jitter},-46 ${-66 + jitter},-54`}
        />
        <polyline
          points={`${46 - jitter},-28 ${58 - jitter},-36 ${52 - jitter},-44 ${66 - jitter},-52`}
        />
        <polyline
          points={`${-12},${-54 + jitter} ${0},${-66 + jitter} ${12},${-54 + jitter}`}
        />
      </g>
    );
  }

  // Warm calm expanding concentric rings around the deep conversation bench (opacity <= 0.15)
  const pulse = 0.85 + 0.15 * Math.sin(frame * 0.08);
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <circle
        cx={0}
        cy={0}
        r={140 * pulse}
        fill={theme.accentWarm}
        opacity={intensity * 0.09}
      />
      <circle
        cx={0}
        cy={0}
        r={195 * pulse}
        fill="none"
        stroke={theme.accentSuccess}
        strokeWidth={2.5}
        strokeDasharray="10 10"
        opacity={intensity * 0.15}
      />
    </g>
  );
};

// ============================================================================
// 4. WallClockDial
// ============================================================================
export interface WallClockDialProps {
  cx: number;
  cy: number;
  radius?: number;
  /** Minutes elapsed since 8:00 PM (0 -> 240 for 12:00 AM) */
  clockMinutes: number;
}

export const WallClockDial: React.FC<WallClockDialProps> = ({
  cx,
  cy,
  radius = 44,
  clockMinutes,
}) => {
  const theme = useTheme();

  // 8:00 = 8 * 30 deg = 240 deg (0 deg = 12 o'clock)
  const minuteDeg = (clockMinutes % 60) * 6;
  const hourDeg = ((8 + clockMinutes / 60) % 12) * 30;

  const handPoint = (deg: number, len: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + Math.cos(rad) * len,
      y: cy + Math.sin(rad) * len,
    };
  };

  const hourTip = handPoint(hourDeg, radius * 0.52);
  const minTip = handPoint(minuteDeg, radius * 0.74);

  return (
    <g>
      {/* Dial background */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={theme.bubbleBg}
        stroke={theme.characterStroke}
        strokeWidth={3}
      />

      {/* 12 crisp hour tick marks */}
      {Array.from({ length: 12 }, (_, i) => {
        const deg = i * 30;
        const isCardinal = i % 3 === 0;
        const p1 = handPoint(deg, radius - (isCardinal ? 11 : 7));
        const p2 = handPoint(deg, radius - 3);
        return (
          <line
            key={i}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={theme.characterStroke}
            strokeWidth={isCardinal ? 2.6 : 1.4}
            strokeLinecap="round"
            opacity={isCardinal ? 0.9 : 0.45}
          />
        );
      })}

      {/* Hour hand */}
      <line
        x1={cx}
        y1={cy}
        x2={hourTip.x}
        y2={hourTip.y}
        stroke={theme.characterStroke}
        strokeWidth={3.6}
        strokeLinecap="round"
      />
      {/* Minute hand */}
      <line
        x1={cx}
        y1={cy}
        x2={minTip.x}
        y2={minTip.y}
        stroke={theme.accentSuccess}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      {/* Center pivot pin */}
      <circle cx={cx} cy={cy} r={3.5} fill={theme.characterStroke} />
    </g>
  );
};
