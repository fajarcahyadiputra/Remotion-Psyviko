import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface JunkFoodPropProps {
  frame: number;
  /** Target resting X on floor */
  x: number;
  /** Panel floor Y */
  groundY: number;
  /** Frame when burger starts dropping in from above */
  dropStartFrame: number;
  /** Frame when burger lands on groundY */
  landFrame: number;
  /** Optional frame when Bottom hero firmly swats burger off-screen right! */
  pushAwayFrame?: number;
  /** Optional exit frame (if not pushed away) */
  exitFrame?: number;
  /** Subtle crimson danger pulse on slip frame */
  flashFrame?: number;
  opacity?: number;
}

/**
 * Unmistakable minimalist crimson-accented burger icon (cheat meal / temptation).
 * Supports crisp gravity drop, danger flash, and forceful off-screen swat-away physics.
 */
export const JunkFoodProp: React.FC<JunkFoodPropProps> = ({
  frame,
  x,
  groundY,
  dropStartFrame,
  landFrame,
  pushAwayFrame,
  exitFrame,
  flashFrame,
  opacity = 1,
}) => {
  if (frame < dropStartFrame || opacity <= 0.005) return null;
  if (exitFrame !== undefined && frame > exitFrame) return null;

  // Drop-in arc with crisp bounce on landing
  const dropP = interpolate(frame, [dropStartFrame, landFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeInCubic,
  });
  const landBounce =
    frame >= landFrame && frame <= landFrame + 10
      ? Math.sin(((frame - landFrame) / 10) * Math.PI) * 10
      : 0;

  // Swat-away physics (flies right & spins out cleanly)
  const isPushed = pushAwayFrame !== undefined && frame >= pushAwayFrame;
  const pushP =
    isPushed && pushAwayFrame !== undefined
      ? interpolate(frame, [pushAwayFrame, pushAwayFrame + 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        })
      : 0;

  if (isPushed && pushP >= 0.99) return null;

  const exitFade =
    exitFrame !== undefined
      ? interpolate(frame, [exitFrame - 10, exitFrame], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const cx = x + pushP * 380;
  const cy =
    interpolate(dropP, [0, 1], [groundY - 165, groundY - 22]) -
    landBounce -
    Math.sin(pushP * Math.PI) * 55;
  const rot = pushP * 260;

  const isFlashing =
    flashFrame !== undefined && frame >= flashFrame && frame <= flashFrame + 24;
  const glowOp = isFlashing
    ? 0.45 + 0.35 * Math.sin((frame - flashFrame) * 0.7)
    : 0.22;

  return (
    <g
      transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot.toFixed(1)})`}
      opacity={opacity * exitFade * (1 - pushP * 0.85)}
    >
      {/* Subtle crimson temptation halo */}
      <circle cx={0} cy={0} r={30} fill={COLORS.crimson} opacity={glowOp} />

      {/* Top domed burger bun */}
      <path
        d="M -22 -4 C -22 -21, 22 -21, 22 -4 Z"
        fill="#27272A"
        stroke={COLORS.textPrimary}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      {/* Sesame seed ticks */}
      <line x1={-8} y1={-12} x2={-4} y2={-13} stroke={COLORS.textPrimary} strokeWidth={2} strokeLinecap="round" />
      <line x1={1} y1={-14} x2={5} y2={-13} stroke={COLORS.textPrimary} strokeWidth={2} strokeLinecap="round" />
      <line x1={8} y1={-10} x2={11} y2={-11} stroke={COLORS.textPrimary} strokeWidth={2} strokeLinecap="round" />

      {/* Crimson glowing temptation patty + zig-zag cheese/sauce */}
      <rect
        x={-24}
        y={-2}
        width={48}
        height={9}
        rx={4.5}
        fill={COLORS.crimson}
        stroke={COLORS.textPrimary}
        strokeWidth={1.6}
      />
      <polyline
        points="-19,-2 -11,4 -3,-2 5,4 13,-2 19,2"
        fill="none"
        stroke="#FDE68A"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Bottom burger bun */}
      <path
        d="M -21 8 L 21 8 L 19 16 C 17 18, -17 18, -19 16 Z"
        fill="#27272A"
        stroke={COLORS.textPrimary}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
    </g>
  );
};
