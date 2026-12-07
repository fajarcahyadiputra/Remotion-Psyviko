import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface BreathRingProps {
  frame: number;
  /** Exact inhale-exhale pulse start (f1590) */
  startFrame: number;
  /** Unmount frame (f1635, 45f clean pulse) */
  endFrame: number;
  /** Chest anchor X & Y of THE SHOW-UP */
  cx: number;
  cy: number;
}

/**
 * Concentric Warm Amber (#F59E0B) breathing ring expanding smoothly from chest
 * (r: 8 -> 52px, opacity: 0.85 -> 0) during Winter Fatigue almost-quit moment.
 */
export const BreathRing: React.FC<BreathRingProps> = ({
  frame,
  startFrame,
  endFrame,
  cx,
  cy,
}) => {
  if (frame < startFrame || frame >= endFrame) return null;

  const p = interpolate(frame, [startFrame, endFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  const r1 = interpolate(p, [0, 1], [8, 56]);
  const r2 = interpolate(p, [0.15, 1], [8, 40], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const op1 = interpolate(p, [0, 0.2, 1], [0.25, 0.88, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const op2 = interpolate(p, [0.15, 0.4, 1], [0, 0.65, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle
        cx={0}
        cy={0}
        r={r1}
        fill="none"
        stroke={COLORS.amber}
        strokeWidth={2.8}
        opacity={op1}
      />
      <circle
        cx={0}
        cy={0}
        r={r2}
        fill={COLORS.amber}
        fillOpacity={op2 * 0.14}
        stroke={COLORS.amber}
        strokeWidth={1.8}
        opacity={op2}
      />
    </g>
  );
};
