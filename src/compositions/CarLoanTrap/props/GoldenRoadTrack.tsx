import React from "react";
import { interpolate } from "remotion";
import { COLORS, FONTS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface GoldenRoadTrackProps {
  frame: number;
  /** Safe left x (80) */
  leftX: number;
  /** Safe right x (900) */
  rightX: number;
  /** Bottom panel groundY (1495) */
  groundY: number;
  /** Luminous golden track conversion progress 0..1 */
  progress: number;
  /** Horizon diverging freedom paths expansion 0..1 (Act 4: f1140..f1440) */
  horizonProgress: number;
  /** Opacity of the subtle OPTIONS micro-label (strictly 0 during climax HUD clear) */
  optionsLabelOpacity: number;
  /** Master fade for loop reset */
  opacity?: number;
}

/**
 * Converts gray baseline road left-to-right into a luminous Warm Amber (#F59E0B) track
 * and blooms 3 clean geometric diverging golden paths toward the right horizon in Act 4.
 */
export const GoldenRoadTrack: React.FC<GoldenRoadTrackProps> = ({
  frame,
  leftX,
  rightX,
  groundY,
  progress,
  horizonProgress,
  optionsLabelOpacity,
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;

  const totalW = rightX - leftX;
  const goldenEndX = leftX + totalW * Math.max(0, Math.min(1, progress));

  // Deterministic amber compounding dust particles (<= 12, zero Math.random)
  const dustCount = 10;

  return (
    <g opacity={opacity}>
      {/* Base minimalist gray road line */}
      <line
        x1={leftX}
        y1={groundY}
        x2={rightX}
        y2={groundY}
        stroke="rgba(250, 250, 250, 0.25)"
        strokeWidth={3.5}
        strokeLinecap="round"
      />

      {/* Luminous Golden Track overlay (y = 1491..1501, strictly below PaidOffSedan tires) */}
      {progress > 0.005 && (
        <g>
          {/* Soft ambient golden glow bar */}
          <rect
            x={leftX}
            y={groundY - 4}
            width={Math.max(0, goldenEndX - leftX)}
            height={10}
            rx={5}
            fill={COLORS.amber}
            opacity={0.22}
          />
          {/* Crisp core golden road line */}
          <line
            x1={leftX}
            y1={groundY}
            x2={goldenEndX}
            y2={groundY}
            stroke={COLORS.amber}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Act 4: 3 Clean Geometric Diverging Golden Freedom Paths toward Right Horizon (x: 740..900) */}
      {horizonProgress > 0.01 && (
        <g>
          {[-68, -32, 34].map((dy, idx) => {
            const p = interpolate(horizonProgress, [idx * 0.12, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: easing.easeOutCubic,
            });
            if (p <= 0.01) return null;
            const sx = 720;
            const ex = sx + (rightX - sx) * p;
            const ey = groundY + dy * p;
            const cx = sx + (ex - sx) * 0.55;
            return (
              <path
                key={idx}
                d={`M ${sx} ${groundY} Q ${cx} ${groundY} ${ex} ${ey}`}
                fill="none"
                stroke={COLORS.amber}
                strokeWidth={2.8}
                strokeLinecap="round"
                opacity={0.78 * p}
              />
            );
          })}

          {/* Subtle OPTIONS micro-label strictly inside safe bounds (x: 820, y: 1410) */}
          {optionsLabelOpacity > 0.02 && (
            <text
              x={820}
              y={1410}
              textAnchor="middle"
              fill={COLORS.amber}
              fontFamily={FONTS.hud}
              fontSize={16}
              fontWeight={800}
              letterSpacing="2.2"
              opacity={optionsLabelOpacity * horizonProgress}
            >
              OPTIONS
            </text>
          )}
        </g>
      )}

      {/* <= 10 Deterministic Compounding Amber Dust Particles in Act 4 */}
      {horizonProgress > 0.05 &&
        Array.from({ length: dustCount }, (_, i) => {
          const seed = Math.abs(Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1;
          const phase = ((frame * 0.016 + seed) % 1);
          const dx = leftX + 180 + seed * 560 - phase * 65;
          const dy = groundY - 8 - phase * 42;
          const r = 2 + (i % 3) * 1.1;
          return (
            <circle
              key={i}
              cx={dx}
              cy={dy}
              r={r}
              fill={COLORS.amber}
              opacity={Math.sin(phase * Math.PI) * 0.65 * horizonProgress}
            />
          );
        })}
    </g>
  );
};
