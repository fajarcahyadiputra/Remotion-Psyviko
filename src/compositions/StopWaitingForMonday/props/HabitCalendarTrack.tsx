import React from "react";
import { interpolate } from "remotion";
import { COLORS, FONTS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export type DayCellState = "idle" | "done" | "fail" | "blinkRed";

export interface HabitCalendarTrackProps {
  frame: number;
  /** Panel baseline floor Y (820 top / 1480 bottom) */
  groundY: number;
  /** Top Y of the 7-day calendar strip (468 top / 1110 bottom) */
  calendarY: number;
  /** 7-element state array for [M, T, W, T, F, S, S] */
  dayStates: [
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
    DayCellState,
  ];
  /** Current X coordinate of the filled Warm Amber floor track (starts at 200) */
  progressEndX: number;
  /** Show YEAR-END finish marker at x = 800 (Bottom panel) */
  showFinishMarker?: boolean;
  /** Optional slip icon drop animation over day index (2 = W, 3 = T) */
  slipIcon?: {
    dayIndex: number;
    dropStartFrame: number;
    hitFrame: number;
    exitFrame: number;
  } | null;
  opacity?: number;
}

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"] as const;

/**
 * Single clean core prop per panel for StopWaitingForMonday:
 * - Minimalist 7-day calendar strip (M T W T F S S)
 * - Grounded floor progress track (START x=200 -> FINISH x=800) with Warm Amber fill
 * - Optional minimalist crimson slip-alert icon (!) dropping cleanly on contact
 */
export const HabitCalendarTrack: React.FC<HabitCalendarTrackProps> = ({
  frame,
  groundY,
  calendarY,
  dayStates,
  progressEndX,
  showFinishMarker = false,
  slipIcon = null,
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;

  const calLeft = 140;
  const cellSize = 40;
  const cellGap = 8;
  const startX = 200;
  const finishX = 800;

  // Slip icon drop & exit animation (zero permanent clutter)
  let slipNode: React.ReactNode = null;
  if (
    slipIcon &&
    frame >= slipIcon.dropStartFrame &&
    frame <= slipIcon.exitFrame
  ) {
    const cx = calLeft + slipIcon.dayIndex * (cellSize + cellGap) + cellSize / 2;
    const dropP = interpolate(
      frame,
      [slipIcon.dropStartFrame, slipIcon.hitFrame],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeInCubic }
    );
    const fadeOut = interpolate(
      frame,
      [slipIcon.exitFrame - 20, slipIcon.exitFrame],
      [1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const cy = interpolate(dropP, [0, 1], [calendarY - 46, calendarY - 12]);
    slipNode = (
      <g opacity={fadeOut}>
        <circle
          cx={cx}
          cy={cy}
          r={13}
          fill="rgba(9, 9, 11, 0.92)"
          stroke={COLORS.crimson}
          strokeWidth={2.5}
        />
        <line
          x1={cx}
          y1={cy - 6}
          x2={cx}
          y2={cy + 1}
          stroke={COLORS.crimson}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy + 6} r={1.6} fill={COLORS.crimson} />
      </g>
    );
  }

  const clampedProgressX = Math.max(startX, Math.min(finishX, progressEndX));

  return (
    <g opacity={opacity}>
      {/* 1. Minimalist 7-Day Calendar Strip (M T W T F S S) at x: 140..468 */}
      <g>
        {DAY_LETTERS.map((letter, idx) => {
          const state = dayStates[idx];
          const x = calLeft + idx * (cellSize + cellGap);
          const y = calendarY;
          const blink =
            state === "blinkRed"
              ? 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(frame * 0.24))
              : 1;

          const borderColor =
            state === "done"
              ? COLORS.amber
              : state === "fail" || state === "blinkRed"
                ? COLORS.crimson
                : "rgba(250, 250, 250, 0.2)";
          const fillColor =
            state === "done"
              ? "rgba(245, 158, 11, 0.22)"
              : state === "fail"
                ? "rgba(225, 29, 72, 0.16)"
                : state === "blinkRed"
                  ? "rgba(225, 29, 72, 0.14)"
                  : "rgba(250, 250, 250, 0.04)";

          return (
            <g key={idx} opacity={blink}>
              <rect
                x={x}
                y={y}
                width={cellSize}
                height={cellSize}
                rx={7}
                fill={fillColor}
                stroke={borderColor}
                strokeWidth={state === "idle" ? 1.5 : 2.2}
              />
              {state === "fail" ? (
                /* Crisp Crimson X mark */
                <g
                  stroke={COLORS.crimson}
                  strokeWidth={3}
                  strokeLinecap="round"
                >
                  <line x1={x + 11} y1={y + 11} x2={x + cellSize - 11} y2={y + cellSize - 11} />
                  <line x1={x + cellSize - 11} y1={y + 11} x2={x + 11} y2={y + cellSize - 11} />
                </g>
              ) : (
                <text
                  x={x + cellSize / 2}
                  y={y + cellSize / 2 + 6}
                  textAnchor="middle"
                  fill={
                    state === "done"
                      ? COLORS.amber
                      : state === "blinkRed"
                        ? COLORS.crimson
                        : "rgba(250, 250, 250, 0.52)"
                  }
                  fontFamily={FONTS.hud}
                  fontSize={17}
                  fontWeight={800}
                >
                  {letter}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Optional Minimalist Slip Icon dropping onto W / T */}
      {slipNode}

      {/* 2. Grounded Horizontal Progress Track on groundY */}
      <g>
        {/* Base neutral track guide (x: 160..840) */}
        <line
          x1={160}
          y1={groundY}
          x2={840}
          y2={groundY}
          stroke="rgba(250, 250, 250, 0.24)"
          strokeWidth={3}
          strokeLinecap="round"
        />

        {/* Warm Amber solid progress fill growing cleanly with footsteps */}
        {clampedProgressX > startX + 2 && (
          <line
            x1={startX}
            y1={groundY}
            x2={clampedProgressX}
            y2={groundY}
            stroke={COLORS.amber}
            strokeWidth={5.5}
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 10px ${COLORS.amber}88)` }}
          />
        )}

        {/* START Line Tick (x = 200) */}
        <line
          x1={startX}
          y1={groundY - 12}
          x2={startX}
          y2={groundY + 10}
          stroke="rgba(250, 250, 250, 0.55)"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <text
          x={startX}
          y={groundY + 28}
          textAnchor="middle"
          fill={COLORS.textMuted}
          fontFamily={FONTS.hud}
          fontSize={13}
          fontWeight={800}
          letterSpacing="2"
        >
          START
        </text>

        {/* Optional Year-End FINISH Milestone (x = 800) */}
        {showFinishMarker && (
          <g>
            <line
              x1={finishX}
              y1={groundY - 16}
              x2={finishX}
              y2={groundY + 10}
              stroke={clampedProgressX >= finishX - 6 ? COLORS.amber : "rgba(250, 250, 250, 0.35)"}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <text
              x={finishX}
              y={groundY + 28}
              textAnchor="middle"
              fill={clampedProgressX >= finishX - 6 ? COLORS.amber : COLORS.textMuted}
              fontFamily={FONTS.hud}
              fontSize={13}
              fontWeight={800}
              letterSpacing="2"
            >
              WK 52
            </text>
          </g>
        )}
      </g>
    </g>
  );
};
