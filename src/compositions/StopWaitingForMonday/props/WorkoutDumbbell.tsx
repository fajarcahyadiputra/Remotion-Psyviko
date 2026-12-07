import React from "react";
import { COLORS, resolveAccentHex, type SemanticAccent } from "../../../lib/theme";

export interface WorkoutDumbbellProps {
  /** Center X in SVG coordinates */
  x: number;
  /** Center Y in SVG coordinates (when resting on floor, pass groundY - 11) */
  y: number;
  /** Rotation angle in degrees (default 0) */
  rotationDeg?: number;
  /** Scale multiplier (default 1.0) */
  scale?: number;
  /** Accent tint for outer weight plates ("white" | "amber" | "crimson") */
  accent?: SemanticAccent | string;
  opacity?: number;
}

/**
 * Concrete crisp minimalist workout dumbbell.
 * Can be rendered inside StickmanRig's renderFrontHandProp (exact hand contact)
 * OR resting flat on groundY when dropped/kicked aside.
 */
export const WorkoutDumbbell: React.FC<WorkoutDumbbellProps> = ({
  x,
  y,
  rotationDeg = 0,
  scale = 1,
  accent = "white",
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;
  const plateColor = resolveAccentHex(accent);

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rotationDeg.toFixed(
        1
      )}) scale(${scale})`}
      opacity={opacity}
    >
      {/* Center steel handle */}
      <line
        x1={-22}
        y1={0}
        x2={22}
        y2={0}
        stroke={COLORS.textPrimary}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      {/* Left outer & inner plates */}
      <rect
        x={-26}
        y={-12}
        width={7}
        height={24}
        rx={2.5}
        fill="#18181B"
        stroke={plateColor}
        strokeWidth={2.5}
      />
      <rect
        x={-17}
        y={-9}
        width={6}
        height={18}
        rx={2}
        fill={plateColor}
        opacity={0.85}
      />
      {/* Right inner & outer plates */}
      <rect
        x={11}
        y={-9}
        width={6}
        height={18}
        rx={2}
        fill={plateColor}
        opacity={0.85}
      />
      <rect
        x={19}
        y={-12}
        width={7}
        height={24}
        rx={2.5}
        fill="#18181B"
        stroke={plateColor}
        strokeWidth={2.5}
      />
    </g>
  );
};
