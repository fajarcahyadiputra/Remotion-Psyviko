import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface BreathRingProps {
  frame: number;
  startFrame: number;
  endFrame: number;
  cx: number;
  cy: number;
  opacity?: number;
}

/**
 * Calm concentric Warm Amber (#F59E0B) breathing ring expanding from the character's chest.
 */
export const BreathRing: React.FC<BreathRingProps> = ({
  frame,
  startFrame,
  endFrame,
  cx,
  cy,
  opacity = 1,
}) => {
  if (frame < startFrame || frame > endFrame || opacity <= 0.005) return null;

  const p = interpolate(frame, [startFrame, endFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const alpha = Math.sin(p * Math.PI) * 0.85 * opacity;

  return (
    <g opacity={alpha}>
      <circle
        cx={cx}
        cy={cy}
        r={22 + p * 74}
        fill="none"
        stroke={COLORS.amber}
        strokeWidth={3.2 * (1 - p * 0.45)}
      />
      <circle
        cx={cx}
        cy={cy}
        r={10 + p * 44}
        fill="none"
        stroke="#FDE68A"
        strokeWidth={1.8 * (1 - p * 0.4)}
        opacity={0.7}
      />
    </g>
  );
};
