import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing, seededRange } from "../../../lib/timing";

export interface ConfinedBoxProps {
  /** Left wall x */
  x: number;
  /** Ceiling y */
  topY: number;
  /** Box width */
  width: number;
  /** Floor y (must match groundY) */
  groundY: number;
  /** Wall squeeze amount in px on each side (used on STATUS panel for claustrophobic pressure) */
  squeezePx?: number;
  /** Cold blue pressure tint intensity 0..1 */
  coldPressure?: number;
  /** Hairline crack build-up right as upper steps contact ceiling (0..1) */
  ceilingCrackProgress?: number;
  /** Ceiling shatter progress 0..1 (0 = intact, >0 = breaks cleanly into minimalist shards) */
  ceilingBreakProgress?: number;
  /** Optional x coordinate where staircase punches through the ceiling */
  breakCenterX?: number;
  /** Gap width opened in the ceiling once broken */
  breakGapWidth?: number;
}

export const ConfinedBox: React.FC<ConfinedBoxProps> = ({
  x,
  topY,
  width,
  groundY,
  squeezePx = 0,
  coldPressure = 0,
  ceilingCrackProgress = 0,
  ceilingBreakProgress = 0,
  breakCenterX,
  breakGapWidth = 240,
}) => {
  const leftX = x + squeezePx;
  const rightX = x + width - squeezePx;
  const centerX = breakCenterX ?? (leftX + rightX) / 2;
  const boxHeight = groundY - topY;
  const isBroken = ceilingBreakProgress > 0.005;

  const gapHalf = (breakGapWidth / 2) * Math.min(1, ceilingBreakProgress * 1.4);
  const gapLeft = Math.max(leftX + 18, centerX - gapHalf);
  const gapRight = Math.min(rightX - 18, centerX + gapHalf);

  // Cold pressure border color blend
  const wallStroke =
    coldPressure > 0.05 ? COLORS.coldBlue : COLORS.textPrimary;
  const wallOpacity = 0.25 + coldPressure * 0.28;

  // Deterministic minimalist glass/ceiling shards flying outward when shattered
  const shards = React.useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => ({
      id: i,
      offsetX: seededRange(700 + i * 13, -breakGapWidth * 0.48, breakGapWidth * 0.48),
      vx: seededRange(700 + i * 29, -155, 155),
      vy: seededRange(700 + i * 43, -240, -65),
      rotSpeed: seededRange(700 + i * 61, -240, 240),
      length: seededRange(700 + i * 79, 14, 34),
      thickness: seededRange(700 + i * 97, 2.2, 4.2),
    }));
  }, [breakGapWidth]);

  return (
    <g>
      {/* Subtle Cold Blue interior compression wash when walls tighten */}
      {coldPressure > 0.02 && (
        <rect
          x={leftX}
          y={topY}
          width={Math.max(10, rightX - leftX)}
          height={boxHeight}
          fill={COLORS.coldBlue}
          opacity={coldPressure * 0.09}
        />
      )}

      {/* Subtle architectural corner ticks (Swiss-minimalist precision) */}
      <g
        stroke={wallStroke}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={wallOpacity}
      >
        {/* Left wall */}
        <line x1={leftX} y1={topY} x2={leftX} y2={groundY} />
        {/* Right wall */}
        <line x1={rightX} y1={topY} x2={rightX} y2={groundY} />

        {/* Ceiling — intact or cleanly breached around staircase */}
        {!isBroken ? (
          <line x1={leftX} y1={topY} x2={rightX} y2={topY} />
        ) : (
          <>
            <line x1={leftX} y1={topY} x2={gapLeft} y2={topY} />
            <line x1={gapRight} y1={topY} x2={rightX} y2={topY} />
          </>
        )}
      </g>

      {/* Crisp baseline groundY */}
      <line
        x1={leftX - 24}
        y1={groundY}
        x2={rightX + 24}
        y2={groundY}
        stroke={COLORS.textPrimary}
        strokeWidth={3.5}
        strokeLinecap="round"
        opacity={0.42}
      />

      {/* Crisp hairline stress cracks right before shatter (~15.8s) */}
      {!isBroken && ceilingCrackProgress > 0.02 && (
        <g
          stroke={COLORS.amber}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={ceilingCrackProgress * 0.92}
        >
          <polyline
            points={`${centerX},${topY} ${centerX - 18 * ceilingCrackProgress},${
              topY - 14 * ceilingCrackProgress
            } ${centerX - 38 * ceilingCrackProgress},${topY - 6 * ceilingCrackProgress}`}
            fill="none"
          />
          <polyline
            points={`${centerX},${topY} ${centerX + 22 * ceilingCrackProgress},${
              topY - 18 * ceilingCrackProgress
            } ${centerX + 46 * ceilingCrackProgress},${topY - 8 * ceilingCrackProgress}`}
            fill="none"
          />
          <polyline
            points={`${centerX - 6},${topY} ${centerX + 8 * ceilingCrackProgress},${
              topY + 14 * ceilingCrackProgress
            }`}
            fill="none"
            stroke={COLORS.textPrimary}
          />
        </g>
      )}

      {/* Minimalist shattered ceiling shards */}
      {isBroken && ceilingBreakProgress < 0.99 && (
        <g>
          {shards.map((s) => {
            const p = ceilingBreakProgress;
            const easedP = interpolate(p, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: easing.easeOutCubic,
            });
            const sx = centerX + s.offsetX + s.vx * easedP;
            const sy = topY + s.vy * easedP + 310 * p * p; // parabolic gravity arc
            const rot = s.rotSpeed * p;
            const alpha = interpolate(p, [0, 0.15, 0.75, 1], [0, 0.95, 0.65, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <line
                key={s.id}
                x1={-s.length / 2}
                y1={0}
                x2={s.length / 2}
                y2={0}
                stroke={s.id % 3 === 0 ? COLORS.amber : COLORS.textPrimary}
                strokeWidth={s.thickness}
                strokeLinecap="round"
                opacity={alpha}
                transform={`translate(${sx}, ${sy}) rotate(${rot})`}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
