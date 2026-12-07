import React from "react";
import { COLORS, FONTS } from "../../../lib/theme";

export type DayCellState = "idle" | "done" | "fail" | "blinkRed";

export interface HabitCalendarStripProps {
  frame: number;
  /** Panel baseline floor Y (820 top / 1480 bottom) */
  groundY: number;
  /** Top Y of the 7-day calendar strip (445 top / 1080 bottom) */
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
  /** Current X coordinate of the Warm Amber floor progress line (starts at 200) */
  progressEndX: number;
  /** Show WK 52 milestone tick at x = 800 (Bottom panel) */
  showFinishMarker?: boolean;
  /** Curved dashed crimson LoopBackArrow pulling Top panel back to START x = 200 */
  loopBackArrowOpacity?: number;
  opacity?: number;
}

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"] as const;

/**
 * Clean 7-day calendar strip (M T W T F S S — box M centered at x = 155, ZERO lamp cone clutter),
 * grounded floor progress track (START x=200 -> WK 52 x=800), and crimson LoopBackArrow.
 */
export const HabitCalendarStrip: React.FC<HabitCalendarStripProps> = ({
  frame,
  groundY,
  calendarY,
  dayStates,
  progressEndX,
  showFinishMarker = false,
  loopBackArrowOpacity = 0,
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;

  // Box M centered cleanly at x = 155 (calLeft = 135, cellSize = 40 -> 135..463)
  const calLeft = 135;
  const cellSize = 40;
  const cellGap = 8;
  const startX = 200;
  const finishX = 800;
  const clampedProgressX = Math.max(startX, Math.min(finishX, progressEndX));

  return (
    <g opacity={opacity}>
      {/* 1. Clean 7-Day Calendar Strip (M T W T F S S) */}
      <g>
        {DAY_LETTERS.map((letter, idx) => {
          const state = dayStates[idx];
          const x = calLeft + idx * (cellSize + cellGap);
          const y = calendarY;
          const blink =
            state === "blinkRed"
              ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.26))
              : 1;

          const borderColor =
            state === "done"
              ? COLORS.amber
              : state === "fail" || state === "blinkRed"
                ? COLORS.crimson
                : "rgba(250, 250, 250, 0.24)";
          const fillColor =
            state === "done"
              ? "rgba(245, 158, 11, 0.22)"
              : state === "fail"
                ? "rgba(225, 29, 72, 0.16)"
                : state === "blinkRed"
                  ? "rgba(225, 29, 72, 0.2)"
                  : "rgba(250, 250, 250, 0.05)";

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
                strokeWidth={state === "idle" ? 1.6 : 2.3}
              />
              {state === "fail" ? (
                <g stroke={COLORS.crimson} strokeWidth={3} strokeLinecap="round">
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
                        : "rgba(250, 250, 250, 0.65)"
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

      {/* 2. Curved Dashed Crimson LoopBackArrow pulling Top Panel back to START x = 200 */}
      {loopBackArrowOpacity > 0.01 && (
        <g opacity={loopBackArrowOpacity}>
          <path
            d={`M 385 ${groundY - 48} C 385 ${groundY - 175}, 198 ${groundY - 195}, 198 ${groundY - 128}`}
            fill="none"
            stroke={COLORS.crimson}
            strokeWidth={3.5}
            strokeDasharray="10 8"
            strokeDashoffset={-(frame * 1.4) % 36}
            strokeLinecap="round"
          />
          {/* Arrowhead pointing back into START */}
          <polyline
            points={`187,${groundY - 142} 198,${groundY - 124} 210,${groundY - 141}`}
            fill="none"
            stroke={COLORS.crimson}
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x={354}
            y={groundY - 166}
            textAnchor="middle"
            fill={COLORS.crimson}
            fontFamily={FONTS.hud}
            fontSize={13}
            fontWeight={800}
            letterSpacing="1.8"
          >
            RESET TO DAY 1
          </text>
        </g>
      )}

      {/* 3. Grounded Floor Track (START x=200 -> WK 52 x=800) */}
      <g>
        <line
          x1={150}
          y1={groundY}
          x2={850}
          y2={groundY}
          stroke="rgba(250, 250, 250, 0.28)"
          strokeWidth={3}
          strokeLinecap="round"
        />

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

        {/* START tick */}
        <line
          x1={startX}
          y1={groundY - 11}
          x2={startX}
          y2={groundY + 10}
          stroke="rgba(250, 250, 250, 0.6)"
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

        {/* WK 52 Finish Milestone (Bottom panel) */}
        {showFinishMarker && (
          <g>
            <line
              x1={finishX}
              y1={groundY - 15}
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
