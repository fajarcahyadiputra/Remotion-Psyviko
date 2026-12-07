import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface DebtShackleProps {
  frame: number;
  /** Exact snap lock frame (f1080) */
  lockFrame: number;
  /** Start-line anchor pylon X (110) */
  pylonX: number;
  /** Road baseline groundY (845) */
  groundY: number;
  /** New SUV rear axle X (175) & Y (823) */
  axleX: number;
  axleY: number;
  /** Opacity multiplier for loop reset */
  opacity?: number;
}

/**
 * Heavy Crimson link chain & start-line pylon snapping taut onto the New SUV rear axle
 * at f1080, vibrating under tension every time the wheels spin futilely in place.
 */
export const DebtShackle: React.FC<DebtShackleProps> = ({
  frame,
  lockFrame,
  pylonX,
  groundY,
  axleX,
  axleY,
  opacity = 1,
}) => {
  const rel = frame - lockFrame;
  if (rel < 0 || opacity <= 0.005) return null;

  const snapIn = interpolate(rel, [0, 5], [0.88, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  // High-tension vibration while wheels spin futilely
  const tensionVibe = Math.sin(frame * 1.45) * 2.2;
  const startX = pylonX + 8;
  const startY = groundY - 18;
  const links = 6;

  return (
    <g opacity={snapIn * opacity}>
      {/* Start-line Crimson Anchor Pylon bolted at groundY */}
      <rect
        x={pylonX - 10}
        y={groundY - 34}
        width={20}
        height={34}
        rx={4}
        fill="#1B0A10"
        stroke={COLORS.crimson}
        strokeWidth={3.5}
      />
      <circle cx={pylonX} cy={groundY - 18} r={4} fill={COLORS.crimson} />

      {/* Taut Crimson Chain Links from Pylon to Rear Axle */}
      {Array.from({ length: links }, (_, i) => {
        const t = (i + 0.5) / links;
        const lx = startX + (axleX - startX) * t;
        const ly = startY + (axleY - startY) * t + Math.sin(t * Math.PI) * (4 + tensionVibe);
        return (
          <rect
            key={i}
            x={-8}
            y={-4.5}
            width={16}
            height={9}
            rx={4.5}
            fill="none"
            stroke={COLORS.crimson}
            strokeWidth={3.4}
            transform={`translate(${lx.toFixed(1)}, ${ly.toFixed(1)}) rotate(${(
              tensionVibe * 2.5
            ).toFixed(1)})`}
          />
        );
      })}

      {/* Rear Axle Lock Cuff */}
      <circle
        cx={axleX}
        cy={axleY}
        r={9}
        fill="#1B0A10"
        stroke={COLORS.crimson}
        strokeWidth={3.5}
      />
    </g>
  );
};
