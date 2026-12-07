import React from "react";
import { interpolate, spring } from "remotion";
import { COLORS } from "../../../lib/theme";

export interface StoneTowerProps {
  frame: number;
  fps: number;
  /** Left X of tower footprint (560) */
  leftX: number;
  /** Width of tower footprint (150 -> x: 560..710) */
  width: number;
  /** Base ground Y (1545) */
  groundY: number;
  /** Target summit Y at 100% height (1285 -> 260px tall) */
  summitY: number;
  /** Frame milestones when each course locks into place */
  courseFrames: number[];
  /** Frame when final keystone locks & ignites subtle warm architectural glow (f1980) */
  keystoneFrame: number;
  opacity?: number;
}

/**
 * Compounding Warm Amber (#F59E0B) architectural stone tower rising from y: 1545 -> 1285.
 * Each course snaps cleanly via spring(), culminating in a restrained architectural edge-glow.
 */
export const StoneTower: React.FC<StoneTowerProps> = ({
  frame,
  fps,
  leftX,
  width,
  groundY,
  summitY,
  courseFrames,
  keystoneFrame,
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;

  const totalCourses = courseFrames.length;
  const totalHeight = groundY - summitY; // 260px
  const courseH = totalHeight / totalCourses;

  const isIgnited = frame >= keystoneFrame;
  const glowP = isIgnited
    ? interpolate(frame, [keystoneFrame, keystoneFrame + 24], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id="stone-block-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#78716C" />
          <stop offset="45%" stopColor="#57534E" />
          <stop offset="100%" stopColor="#292524" />
        </linearGradient>
        <linearGradient id="stone-block-lit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="50%" stopColor="#78350F" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
      </defs>

      {/* Soft ground contact shadow under tower base */}
      <ellipse
        cx={leftX + width / 2}
        cy={groundY + 3}
        rx={width * 0.58}
        ry={8}
        fill="rgba(0, 0, 0, 0.65)"
      />

      {/* Subtle architectural Warm Amber edge-glow upon Keystone Lock (<= 12% screen area) */}
      {glowP > 0.01 && (
        <rect
          x={leftX - 18}
          y={summitY - 14}
          width={width + 36}
          height={totalHeight + 18}
          rx={10}
          fill={COLORS.amber}
          opacity={0.14 * glowP}
        />
      )}

      {courseFrames.map((cf, idx) => {
        if (frame < cf) return null;
        const pop = spring({
          frame: frame - cf,
          fps,
          config: { damping: 15, stiffness: 260, mass: 0.8 },
        });

        // Subtle architectural taper from wide base (100%) to crisp summit (82%)
        const taper = 1 - (idx / Math.max(1, totalCourses - 1)) * 0.16;
        const w = width * taper;
        const x = leftX + (width - w) / 2;
        const y = groundY - (idx + 1) * courseH;
        const dropOffset = interpolate(pop, [0, 1], [-18, 0]);
        const isKeystone = idx === totalCourses - 1;

        return (
          <g
            key={cf}
            transform={`translate(0, ${dropOffset.toFixed(2)})`}
            opacity={Math.min(1, pop * 1.4)}
          >
            {/* Shaded 2.5D concrete/amber stone block */}
            <rect
              x={x}
              y={y + 1.5}
              width={w}
              height={courseH - 3}
              rx={3}
              fill={isIgnited || isKeystone ? "url(#stone-block-lit)" : "url(#stone-block-grad)"}
              stroke={isIgnited ? COLORS.amber : "#D6D3D1"}
              strokeOpacity={isIgnited ? 0.9 : 0.42}
              strokeWidth={isKeystone ? 2.6 : 1.8}
            />
            {/* Top-lit specular highlight bevel */}
            <line
              x1={x + 4}
              y1={y + 3.5}
              x2={x + w - 4}
              y2={y + 3.5}
              stroke={isIgnited ? "#FDE68A" : "rgba(255, 255, 255, 0.35)"}
              strokeWidth={1.4}
              strokeLinecap="round"
            />
            {/* Architectural masonry seam + subtle tactile crack */}
            <line
              x1={x + w * (idx % 2 === 0 ? 0.38 : 0.62)}
              y1={y + 2}
              x2={x + w * (idx % 2 === 0 ? 0.38 : 0.62)}
              y2={y + courseH - 2}
              stroke="rgba(9, 9, 11, 0.55)"
              strokeWidth={1.8}
            />
            <circle
              cx={x + w * (idx % 2 === 0 ? 0.76 : 0.22)}
              cy={y + courseH * 0.52}
              r={1.6}
              fill="rgba(9, 9, 11, 0.45)"
            />
          </g>
        );
      })}
    </g>
  );
};
