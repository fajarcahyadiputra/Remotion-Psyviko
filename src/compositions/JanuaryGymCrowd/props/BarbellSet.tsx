import React from "react";
import { interpolate, spring } from "remotion";
import { COLORS, resolveAccentHex, type SemanticAccent } from "../../../lib/theme";

export interface BarbellSetProps {
  frame: number;
  fps: number;
  /** Center X of barbell (COL1_X, COL2_X, or COL3_X) */
  x: number;
  /** Exact Y of the barbell shaft (when resting on floor: groundY - maxPlateRadius) */
  barY: number;
  /** Number of plates per side (1..4) */
  platesPerSide: number;
  /** Optional trigger frames for each added plate (index 0 = plate 2, index 1 = plate 3, index 2 = plate 4) for 8f slide-on spring */
  plateAddFrames?: number[];
  /** Rim accent color for plates */
  accent?: SemanticAccent | string;
  /** Optional subtle tremor jitter when straining */
  tremorPx?: number;
  /** Master opacity */
  opacity?: number;
  /** Total bar shaft width (kept safely inside 273px column: default 174px) */
  barWidth?: number;
}

/**
 * Modular Swiss-Minimalist Barbell anchored cleanly inside a 273px column.
 * Supports progressive overload (1 -> 4 plates per side) with smooth 8f sleeve slide-on.
 */
export const BarbellSet: React.FC<BarbellSetProps> = ({
  frame,
  fps,
  x,
  barY,
  platesPerSide,
  plateAddFrames = [],
  accent = "white",
  tremorPx = 0,
  opacity = 1,
  barWidth = 176,
}) => {
  if (opacity <= 0.005) return null;

  const accentHex = resolveAccentHex(accent);
  const halfBar = barWidth / 2;
  const innerCollarOffset = 48; // distance from center to innermost plate
  const plateThickness = 8.5;
  const plateGap = 3.5;

  // Deterministic plate heights (gradually larger for heavier plates, crisp silhouette)
  const plateHeights = [30, 42, 50, 56];

  const jx = tremorPx > 0 ? Math.sin(frame * 2.1) * tremorPx : 0;
  const jy = tremorPx > 0 ? Math.cos(frame * 1.7) * tremorPx * 0.6 : 0;

  return (
    <g transform={`translate(${x + jx}, ${barY + jy})`} opacity={opacity}>
      {/* Main Steel Barbell Shaft */}
      <line
        x1={-halfBar}
        y1={0}
        x2={halfBar}
        y2={0}
        stroke={COLORS.textPrimary}
        strokeWidth={4.5}
        strokeLinecap="round"
      />

      {/* Center knurl indicator */}
      <line
        x1={-14}
        y1={0}
        x2={14}
        y2={0}
        stroke={COLORS.textMuted}
        strokeWidth={2}
        strokeDasharray="2 3"
      />

      {/* Plates on Left & Right Sleeves */}
      {Array.from({ length: Math.min(4, Math.max(1, platesPerSide)) }, (_, idx) => {
        const addF = idx > 0 ? plateAddFrames[idx - 1] : undefined;
        let slideOffset = 0;
        let plateAlpha = 1;
        if (addF !== undefined) {
          if (frame < addF) return null;
          const sp = spring({
            frame: frame - addF,
            fps,
            config: { damping: 16, stiffness: 320, mass: 0.7 },
          });
          slideOffset = interpolate(sp, [0, 1], [22, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          plateAlpha = interpolate(frame - addF, [0, 4], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
        }

        const h = plateHeights[idx] ?? 52;
        const offsetFromCenter =
          innerCollarOffset + idx * (plateThickness + plateGap) + slideOffset;
        const isAccented = accent !== "white";

        return (
          <g key={idx} opacity={plateAlpha}>
            {/* Left Plate */}
            <rect
              x={-offsetFromCenter - plateThickness}
              y={-h / 2}
              width={plateThickness}
              height={h}
              rx={2.5}
              fill="#121216"
              stroke={isAccented ? accentHex : COLORS.textPrimary}
              strokeWidth={2.4}
            />
            {/* Right Plate */}
            <rect
              x={offsetFromCenter}
              y={-h / 2}
              width={plateThickness}
              height={h}
              rx={2.5}
              fill="#121216"
              stroke={isAccented ? accentHex : COLORS.textPrimary}
              strokeWidth={2.4}
            />
          </g>
        );
      })}
    </g>
  );
};

export const getBarbellRestY = (groundY: number, platesPerSide: number): number => {
  const plateHeights = [30, 42, 50, 56];
  const maxH = plateHeights[Math.min(3, Math.max(0, platesPerSide - 1))];
  return groundY - maxH / 2 - 1;
};
