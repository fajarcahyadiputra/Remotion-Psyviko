import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";

export interface DustCobwebProps {
  frame: number;
  startFrame: number;
  endGrowFrame: number;
  /** Col 2 barbell center X (490) */
  x: number;
  /** Col 2 groundY (1360) */
  groundY: number;
  opacity?: number;
}

/**
 * Thin minimalist cobweb lines + 6 deterministic dust motes settling over Col 2's
 * untouched barbell between FEB 1 (f720) and MAR 2 (f960).
 */
export const DustCobweb: React.FC<DustCobwebProps> = ({
  frame,
  startFrame,
  endGrowFrame,
  x,
  groundY,
  opacity = 1,
}) => {
  if (frame < startFrame || opacity <= 0.005) return null;

  const progress = interpolate(frame, [startFrame, endGrowFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <g transform={`translate(${x}, ${groundY - 16})`} opacity={opacity * progress}>
      {/* Thin cobweb filaments draped over left & right plates */}
      <g
        stroke={COLORS.textMuted}
        strokeWidth={1.3}
        fill="none"
        opacity={0.55}
        strokeLinecap="round"
      >
        <path d="M -78 -14 Q -52 2 -24 -2" />
        <path d="M -74 -6 Q -48 10 -20 4" />
        <path d="M -64 -16 L -50 14" />
        <path d="M 78 -14 Q 52 2 24 -2" />
        <path d="M 74 -6 Q 48 10 20 4" />
        <path d="M 64 -16 L 50 14" />
      </g>

      {/* 6 Deterministic settling dust motes (zero Math.random) */}
      {Array.from({ length: 6 }, (_, i) => {
        const seed = Math.abs(Math.sin(i * 12.9898 + 1.23) * 43758.5453) % 1;
        const dx = -70 + seed * 140;
        const drift = ((frame - startFrame) * 0.18 + seed * 40) % 42;
        const dy = -48 + drift;
        const moteAlpha = Math.sin((drift / 42) * Math.PI) * 0.65;
        return (
          <circle
            key={i}
            cx={dx}
            cy={dy}
            r={1.8 + (i % 2) * 0.8}
            fill={COLORS.textMuted}
            opacity={moteAlpha}
          />
        );
      })}
    </g>
  );
};
