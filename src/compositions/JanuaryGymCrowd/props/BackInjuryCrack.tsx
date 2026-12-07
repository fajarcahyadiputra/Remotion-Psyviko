import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";

export interface BackInjuryCrackProps {
  frame: number;
  /** Exact snap frame (f714) */
  triggerFrame: number;
  /** Unmount frame (f740) so OUT stamp stays uncluttered */
  endFrame: number;
  x: number;
  y: number;
}

/**
 * Sharp crimson lightning crack on Col 1 lower spine with 3f flash peak (f714-f717),
 * unmounting cleanly by f740 before OUT stamp settles.
 */
export const BackInjuryCrack: React.FC<BackInjuryCrackProps> = ({
  frame,
  triggerFrame,
  endFrame,
  x,
  y,
}) => {
  if (frame < triggerFrame || frame >= endFrame) return null;

  const rel = frame - triggerFrame;
  const opacity = interpolate(
    frame,
    [triggerFrame, triggerFrame + 3, endFrame - 8, endFrame],
    [1, 0.95, 0.7, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const flashR = interpolate(rel, [0, 4, 14], [14, 48, 62], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <g transform={`translate(${x}, ${y})`} opacity={opacity}>
      {/* Brief crimson impact burst */}
      <circle
        cx={0}
        cy={0}
        r={flashR}
        fill={COLORS.crimson}
        opacity={interpolate(rel, [0, 4, 12], [0.45, 0.25, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })}
      />
      {/* Sharp crimson spine lightning bolt */}
      <polyline
        points="-24,-28 -4,-10 -14,2 10,20 0,34 22,12 10,-2 24,-20"
        fill="none"
        stroke={COLORS.crimson}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Radiating snap ticks */}
      <g stroke={COLORS.textPrimary} strokeWidth={2.5} strokeLinecap="round">
        <line x1={-34} y1={-4} x2={-46} y2={-8} />
        <line x1={32} y1={-6} x2={44} y2={-12} />
        <line x1={0} y1={-36} x2={0} y2={-48} />
      </g>
    </g>
  );
};
