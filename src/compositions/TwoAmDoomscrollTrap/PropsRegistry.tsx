import React from "react";
import { spring } from "remotion";
import { COLORS, FONTS } from "../../lib/theme";
import { lerp } from "../../lib/timing";

/**
 * STRICT MAX 4 LITERAL CORE PROPS ONLY:
 * 1. MinimalBed
 * 2. DigitalClock
 * 3. GlowingPhone
 * 4. EnergyBatteryBar
 */

// ============================================================================
// 1. MinimalBed — Clean 300px Swiss-minimalist bed anchored strictly to groundY
// ============================================================================
export const MinimalBed: React.FC<{
  leftX: number;
  rightX: number;
  bedY: number;
  groundY: number;
  pillowX: number;
}> = ({ leftX, rightX, bedY, groundY, pillowX }) => {
  const width = rightX - leftX;
  const legH = groundY - (bedY + 14);
  return (
    <g>
      {/* Subtle under-bed floor shadow */}
      <ellipse
        cx={(leftX + rightX) / 2}
        cy={groundY - 1}
        rx={width * 0.48}
        ry={5}
        fill="rgba(0, 0, 0, 0.55)"
      />
      {/* Headboard thin minimalist post on left */}
      <rect
        x={leftX}
        y={bedY - 42}
        width={8}
        height={42 + 14 + legH}
        rx={3}
        fill="#27272A"
        stroke="#52525B"
        strokeWidth={1.6}
      />
      {/* Right grounded foot leg */}
      <rect
        x={rightX - 10}
        y={bedY + 12}
        width={8}
        height={legH + 2}
        rx={2.5}
        fill="#27272A"
        stroke="#52525B"
        strokeWidth={1.6}
      />
      {/* Horizontal dark slate mattress slab */}
      <rect
        x={leftX + 4}
        y={bedY}
        width={width - 4}
        height={16}
        rx={4}
        fill="#1E293B"
        stroke="#71717A"
        strokeWidth={2}
      />
      {/* Minimalist angled white pillow on left end */}
      <rect
        x={pillowX - 10}
        y={bedY - 22}
        width={68}
        height={22}
        rx={9}
        fill="#E4E4E7"
        stroke="#FAFAFA"
        strokeWidth={1.8}
        transform={`rotate(-8, ${pillowX + 20}, ${bedY - 10})`}
      />
    </g>
  );
};

// ============================================================================
// 2. DigitalClock — Crisp LED bedside/wall clock (tabular-nums)
// ============================================================================
export const DigitalClock: React.FC<{
  cx: number;
  cy: number;
  timeText: string;
  mode: "neutral" | "bluePulse" | "alarmCrimson" | "morningAmber";
  /** Optional trigger frame when clock hour changes — applies crisp spring overshoot pop */
  flipTriggerFrame?: number;
  frame: number;
}> = ({ cx, cy, timeText, mode, flipTriggerFrame, frame }) => {
  const pulse = 0.65 + 0.35 * Math.sin(frame * (mode === "alarmCrimson" ? 0.55 : 0.16));
  const accentColor =
    mode === "alarmCrimson"
      ? COLORS.crimson
      : mode === "bluePulse"
        ? COLORS.coldBlue
        : mode === "morningAmber"
          ? COLORS.amber
          : "#52525B";
  const textColor =
    mode === "alarmCrimson"
      ? COLORS.crimson
      : mode === "bluePulse"
        ? "#93C5FD"
        : mode === "morningAmber"
          ? COLORS.amber
          : COLORS.textPrimary;

  // Tactile spring overshoot pop on hour flip (1.0 -> 1.09 -> 1.0)
  const flipLocal = flipTriggerFrame !== undefined ? frame - flipTriggerFrame : -1;
  const flipPop =
    flipLocal >= 0 && flipLocal < 24
      ? 1 +
        0.09 *
          Math.sin(
            Math.min(
              1,
              spring({
                frame: flipLocal,
                fps: 60,
                config: { damping: 12, stiffness: 260, mass: 0.7 },
              })
            ) * Math.PI
          )
      : 1;

  // Alarm vibration micro-shake
  const vibX = mode === "alarmCrimson" ? Math.sin(frame * 2.4) * 3 : 0;

  return (
    <g
      transform={`translate(${(cx + vibX).toFixed(1)}, ${cy}) scale(${flipPop.toFixed(3)})`}
    >
      {/* Crisp expanding alarm ring when 7:00 AM alarm hits */}
      {mode === "alarmCrimson" && (
        <rect
          x={-98 - pulse * 10}
          y={-40 - pulse * 6}
          width={196 + pulse * 20}
          height={80 + pulse * 12}
          rx={16}
          fill="none"
          stroke={COLORS.crimson}
          strokeWidth={2.5}
          opacity={0.75 * (1 - pulse * 0.4)}
        />
      )}
      <rect
        x={-94}
        y={-36}
        width={188}
        height={72}
        rx={12}
        fill="#141418"
        stroke={accentColor}
        strokeWidth={mode === "neutral" ? 2 : 2.6}
        style={
          mode !== "neutral"
            ? { filter: `drop-shadow(0 0 ${(14 * pulse).toFixed(0)}px ${accentColor}77)` }
            : undefined
        }
      />
      <text
        x={0}
        y={13}
        textAnchor="middle"
        fill={textColor}
        fontFamily={FONTS.display}
        fontSize={38}
        letterSpacing="2"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {timeText}
      </text>
    </g>
  );
};

// ============================================================================
// 3. GlowingPhone — Active Cold-Blue Screen (+ Siphon Dots) OR Dark Face-Down
// ============================================================================
export const GlowingPhone: React.FC<{
  x: number;
  y: number;
  mode: "activeScroll" | "faceDownSleep" | "droppedChest" | "droppedFloor";
  rotationDeg?: number;
  /** Optional battery bar coords to animate 3 deterministic cold-blue siphon dots */
  siphonFrom?: { x: number; y: number } | null;
  frame: number;
}> = ({ x, y, mode, rotationDeg = 0, siphonFrom = null, frame }) => {
  const isGlowing = mode === "activeScroll" || mode === "droppedChest";
  const glowPulse = 0.78 + 0.22 * Math.sin(frame * 0.22);

  return (
    <g>
      {/* 3 deterministic cold-blue energy siphon dots pulling from battery into phone */}
      {mode === "activeScroll" &&
        siphonFrom &&
        [0, 1, 2].map((i) => {
          const p = (((frame * 0.025 + i / 3) % 1) + 1) % 1;
          const dx = lerp(siphonFrom.x, x, p) + Math.sin(p * Math.PI * 2 + i) * 7;
          const dy = lerp(siphonFrom.y + 16, y - 14, p);
          const alpha = Math.sin(p * Math.PI) * 0.92;
          return (
            <circle
              key={i}
              cx={dx.toFixed(1)}
              cy={dy.toFixed(1)}
              r={4.2 - p * 1.2}
              fill={COLORS.coldBlue}
              opacity={alpha}
              style={{ filter: `drop-shadow(0 0 8px ${COLORS.coldBlue})` }}
            />
          );
        })}

      <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rotationDeg.toFixed(1)})`}>
        {/* Directional cold-blue light cone onto face during active scroll */}
        {mode === "activeScroll" && (
          <polygon
            points="-6,-10 -86,-22 -74,48 -6,12"
            fill={COLORS.coldBlue}
            opacity={0.2 * glowPulse}
          />
        )}

        {mode === "faceDownSleep" ? (
          /* Flipped horizontally face-down in matte dark #27272A + tiny mute slash */
          <g>
            <rect
              x={-17}
              y={-6}
              width={34}
              height={11}
              rx={4}
              fill="#27272A"
              stroke="#52525B"
              strokeWidth={1.8}
            />
            {/* Tiny muted icon above face-down phone */}
            <g transform="translate(0, -18)" opacity={0.7}>
              <circle cx={0} cy={0} r={8} fill="none" stroke="#71717A" strokeWidth={1.6} />
              <line x1={-5} y1={-5} x2={5} y2={5} stroke="#71717A" strokeWidth={1.8} />
            </g>
          </g>
        ) : (
          /* Upright 18x34 minimalist smartphone silhouette */
          <g>
            <rect
              x={-9}
              y={-17}
              width={18}
              height={34}
              rx={4}
              fill={isGlowing ? "#1D4ED8" : "#27272A"}
              stroke={isGlowing ? "#60A5FA" : "#52525B"}
              strokeWidth={2.2}
              style={
                isGlowing
                  ? { filter: `drop-shadow(0 0 ${(14 * glowPulse).toFixed(0)}px ${COLORS.coldBlue})` }
                  : undefined
              }
            />
            {isGlowing && (
              <rect
                x={-5}
                y={-11}
                width={10}
                height={20}
                rx={2}
                fill="#93C5FD"
                opacity={0.85}
              />
            )}
          </g>
        )}
      </g>
    </g>
  );
};

// ============================================================================
// 4. EnergyBatteryBar — Literal horizontal battery (86x30px) + tabular-nums %
// ============================================================================
export const EnergyBatteryBar: React.FC<{
  cx: number;
  cy: number;
  percent: number; // 0..100
  charging?: boolean;
  blinkCritical?: boolean;
  /** Optional trigger frame when battery hits milestone — applies tactile spring bounce (1.0 -> 1.15 -> 1.0) */
  popTriggerFrame?: number;
  frame: number;
}> = ({ cx, cy, percent, charging = false, blinkCritical = false, popTriggerFrame, frame }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const isCritical = clamped <= 20;
  const isFull = clamped >= 100;
  const fillColor = isCritical ? COLORS.crimson : COLORS.amber;

  const blinkAlpha =
    blinkCritical && isCritical
      ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.42))
      : 1;

  const popLocal = popTriggerFrame !== undefined ? frame - popTriggerFrame : -1;
  const popScale =
    popLocal >= 0 && popLocal < 28
      ? 1 +
        0.15 *
          Math.sin(
            Math.min(
              1,
              spring({
                frame: popLocal,
                fps: 60,
                config: { damping: 11, stiffness: 250, mass: 0.75 },
              })
            ) * Math.PI
          )
      : 1;

  const w = 86;
  const h = 30;
  const innerW = w - 10;
  const fillW = Math.round((innerW * clamped) / 100);

  return (
    <g
      transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${popScale.toFixed(3)})`}
      opacity={blinkAlpha}
    >
      {/* Battery outer shell */}
      <rect
        x={-w / 2 - 22}
        y={-h / 2}
        width={w}
        height={h}
        rx={6}
        fill="rgba(9, 9, 11, 0.88)"
        stroke={isFull ? COLORS.amber : "#E4E4E7"}
        strokeWidth={2.4}
        style={
          isFull || isCritical
            ? { filter: `drop-shadow(0 0 12px ${fillColor}88)` }
            : undefined
        }
      />
      {/* Positive terminal cap */}
      <rect
        x={w / 2 - 22}
        y={-7}
        width={6}
        height={14}
        rx={2}
        fill={isFull ? COLORS.amber : "#E4E4E7"}
      />

      {/* Segmented fill bar */}
      {fillW > 0 && (
        <rect
          x={-w / 2 - 17}
          y={-h / 2 + 5}
          width={Math.max(4, fillW)}
          height={h - 10}
          rx={3}
          fill={fillColor}
        />
      )}

      {/* Subtle segment divider lines */}
      {[1, 2, 3].map((k) => (
        <line
          key={k}
          x1={-w / 2 - 17 + (innerW * k) / 4}
          y1={-h / 2 + 5}
          x2={-w / 2 - 17 + (innerW * k) / 4}
          y2={h / 2 - 5}
          stroke="#09090B"
          strokeWidth={1.8}
          opacity={0.55}
        />
      ))}

      {/* Charging lightning bolt emblem */}
      {charging && (
        <polygon
          points="-24,-10 -31,1 -25,1 -28,10 -19,-1 -25,-1"
          fill="#FAFAFA"
          stroke="#09090B"
          strokeWidth={1}
        />
      )}

      {/* Bold tabular-nums percentage readout directly beside battery */}
      <text
        x={w / 2 - 8}
        y={9}
        textAnchor="start"
        fill={fillColor}
        fontFamily={FONTS.display}
        fontSize={28}
        letterSpacing="1"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {clamped}%
      </text>
    </g>
  );
};
