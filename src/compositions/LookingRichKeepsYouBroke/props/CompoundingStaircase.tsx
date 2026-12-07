import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface StairStepCoord {
  x: number;
  topY: number;
  width: number;
  height: number;
}

export const STAIR_STEP_COUNT = 5;

/**
 * Pure deterministic geometry helper so StickmanRig's feet lock onto the exact
 * top surface (step.topY) of every golden step without floating or sinking.
 */
export const getStairStepsLayout = (
  originX: number,
  groundY: number,
  totalRise = 365
): StairStepCoord[] => {
  // Exponential-feel visual rise from groundY up through ceiling (topY ~ groundY - 365)
  const stepWidth = 76;
  const stepGapX = 64;
  const riseRatios = [0.14, 0.31, 0.51, 0.74, 1.0];

  return riseRatios.map((ratio, idx) => {
    const height = Math.round(totalRise * ratio);
    const topY = groundY - height;
    const x = originX + idx * stepGapX;
    return {
      x,
      topY,
      width: idx === riseRatios.length - 1 ? 116 : stepWidth,
      height,
    };
  });
};

export interface CompoundingStaircaseProps {
  frame: number;
  /** Seed / sprout origin x on groundY */
  originX: number;
  /** Floor y (groundY) */
  groundY: number;
  /** Slow sapling growth phase 0..1 (0 = unplanted, 0.25 = tiny 18px sprout, 1 = knee-height stem) */
  seedGrowth: number;
  /** Glowing inflection crack intensity at Age 35 (0..1) */
  crackGlow: number;
  /** Exponential staircase expansion 0..1 (grows step-by-step breaking through the ceiling) */
  stairExpansion: number;
  /** Total staircase vertical rise in px (must match getStairStepsLayout) */
  totalRise?: number;
}

export const CompoundingStaircase: React.FC<CompoundingStaircaseProps> = ({
  frame,
  originX,
  groundY,
  seedGrowth,
  crackGlow,
  stairExpansion,
  totalRise = 365,
}) => {
  const steps = React.useMemo(
    () => getStairStepsLayout(originX - 24, groundY, totalRise),
    [originX, groundY, totalRise]
  );

  // Phase A: Tiny Amber Seed -> Slow Knee-Height Sapling
  const showSeed = seedGrowth > 0.01 && stairExpansion < 0.35;
  const seedFade = interpolate(stairExpansion, [0, 0.3], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Sprout height: starts at 18px in Cycle 1 -> grows slowly to 66px (knee height) in Cycle 2
  const stemHeight = interpolate(seedGrowth, [0, 0.35, 1], [0, 18, 66], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const leafSpan = interpolate(seedGrowth, [0.1, 1], [0, 20], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <g>
      {/* Golden Seed / Slow Sapling */}
      {showSeed && (
        <g opacity={seedFade}>
          {/* Subtle soil mound */}
          <path
            d={`M ${originX - 24} ${groundY} Q ${originX} ${groundY - 12} ${originX + 24} ${groundY}`}
            fill="#191610"
            stroke={COLORS.amber}
            strokeWidth={2.5}
            opacity={0.75}
          />

          {/* Glowing Age 35 inflection pulse */}
          {crackGlow > 0.02 && (
            <>
              <circle
                cx={originX}
                cy={groundY - 16}
                r={18 + crackGlow * 48 + Math.sin(frame / 5) * 4}
                fill={COLORS.amber}
                opacity={crackGlow * 0.24}
              />
              <circle
                cx={originX}
                cy={groundY - 16}
                r={10 + crackGlow * 36}
                fill="none"
                stroke={COLORS.amber}
                strokeWidth={2.5}
                opacity={crackGlow * 0.75}
              />
            </>
          )}

          {/* Stem */}
          {stemHeight > 1 && (
            <line
              x1={originX}
              y1={groundY - 4}
              x2={originX}
              y2={groundY - 4 - stemHeight}
              stroke={COLORS.amber}
              strokeWidth={4.5}
              strokeLinecap="round"
            />
          )}

          {/* Minimalist geometric leaves */}
          {leafSpan > 2 && (
            <g
              stroke={COLORS.amber}
              strokeWidth={3.5}
              strokeLinecap="round"
              fill="none"
            >
              <path
                d={`M ${originX} ${groundY - 4 - stemHeight * 0.72} Q ${
                  originX - leafSpan
                } ${groundY - 4 - stemHeight - 4} ${originX - leafSpan * 1.1} ${
                  groundY - 4 - stemHeight * 0.95
                }`}
              />
              <path
                d={`M ${originX} ${groundY - 4 - stemHeight * 0.82} Q ${
                  originX + leafSpan
                } ${groundY - 4 - stemHeight - 6} ${originX + leafSpan * 1.15} ${
                  groundY - 4 - stemHeight * 1.02
                }`}
              />
            </g>
          )}
        </g>
      )}

      {/* Phase B: Exponential Golden Compounding Staircase (Swiss Architectural Minimalism) */}
      {stairExpansion > 0.01 && (
        <g>
          <defs>
            <linearGradient id="stair-amber-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.amber} stopOpacity={0.16} />
              <stop offset="100%" stopColor={COLORS.amber} stopOpacity={0.02} />
            </linearGradient>
            <filter id="stair-tread-glow" x="-20%" y="-80%" width="140%" height="260%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {steps.map((step, idx) => {
            const segStart = idx * 0.15;
            const segEnd = Math.min(1, segStart + 0.32);
            const p = interpolate(stairExpansion, [segStart, segEnd], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: easing.easeOutExpo,
            });
            if (p <= 0.01) return null;

            const currentH = step.height * p;
            const currentTopY = groundY - currentH;

            return (
              <g key={idx}>
                {/* Minimalist transparent vertical amber gradient column */}
                <rect
                  x={step.x}
                  y={currentTopY}
                  width={step.width}
                  height={currentH}
                  rx={2}
                  fill="url(#stair-amber-grad)"
                  stroke={COLORS.amber}
                  strokeWidth={2}
                  strokeOpacity={0.35}
                  strokeLinejoin="round"
                />
                {/* Crisp glowing architectural top tread (#F59E0B) */}
                <line
                  x1={step.x}
                  y1={currentTopY + 1}
                  x2={step.x + step.width}
                  y2={currentTopY + 1}
                  stroke={COLORS.amber}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  filter="url(#stair-tread-glow)"
                />
                {/* Subtle bright top highlight hairline */}
                <line
                  x1={step.x + 3}
                  y1={currentTopY + 0.5}
                  x2={step.x + step.width - 3}
                  y2={currentTopY + 0.5}
                  stroke={COLORS.textPrimary}
                  strokeWidth={1.4}
                  strokeLinecap="round"
                  opacity={0.7}
                />
              </g>
            );
          })}
        </g>
      )}
    </g>
  );
};
