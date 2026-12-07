import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface DebtChainProps {
  frame: number;
  /** Number of active chain layers (0..3) */
  layers: number;
  /** Ankle anchor x (matches stickman foot position) */
  ankleX: number;
  /** Floor y (groundY) */
  groundY: number;
  /** Heavy debt anchor x on the left floor */
  anchorX: number;
  /** Optional pulse frame when a new chain snaps taut */
  latestLockFrame?: number;
}

/**
 * Procedural Crimson Red (#E11D48) debt chains locked onto the STATUS stickman's ankle.
 * Scales from 1 thin chain -> 3 thick overlapping heavy chains with subtle physical sway.
 */
export const DebtChain: React.FC<DebtChainProps> = ({
  frame,
  layers,
  ankleX,
  groundY,
  anchorX,
  latestLockFrame = 0,
}) => {
  if (layers <= 0.02) return null;

  const lockRel = frame - latestLockFrame;
  const snapTension =
    lockRel >= 0 && lockRel < 24
      ? interpolate(lockRel, [0, 6, 24], [1, 0.3, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        })
      : 0;

  const activeCount = Math.min(3, Math.ceil(layers));
  const ballRadius = 22 + Math.min(3, layers) * 7;
  const ballX = anchorX;
  const ballY = groundY - ballRadius;

  // Render individual procedural chain link ellipses along a catenary curve
  const renderChainStrand = (
    strandIdx: number,
    strandOpacity: number,
    sagBase: number,
    strokeW: number
  ) => {
    const startX = ballX + ballRadius * 0.65;
    const startY = ballY + (strandIdx - 1) * 7;
    const endX = ankleX - 4;
    const endY = groundY - 12 - strandIdx * 6;

    // Subtle organic sway + lock snap recoil
    const sway =
      Math.sin(frame / 14 + strandIdx * 1.4) * (2.5 + strandIdx) * (1 - snapTension * 0.7);
    const sag = sagBase * (1 - snapTension * 0.55) + sway;

    const links = 10;
    const elements: React.ReactNode[] = [];
    for (let i = 0; i <= links; i++) {
      const t = i / links;
      const lx = startX + (endX - startX) * t;
      // Parabolic catenary droop
      const droop = 4 * t * (1 - t) * sag;
      const ly = startY + (endY - startY) * t + droop;

      // Tangent angle
      const nextT = Math.min(1, t + 0.05);
      const nx = startX + (endX - startX) * nextT;
      const ny =
        startY +
        (endY - startY) * nextT +
        4 * nextT * (1 - nextT) * sag;
      const angleDeg = (Math.atan2(ny - ly, nx - lx) * 180) / Math.PI;

      elements.push(
        <rect
          key={`${strandIdx}-${i}`}
          x={-9}
          y={-4.5}
          width={18}
          height={9}
          rx={4.5}
          fill="none"
          stroke={COLORS.crimson}
          strokeWidth={strokeW}
          opacity={strandOpacity}
          transform={`translate(${lx.toFixed(1)}, ${ly.toFixed(1)}) rotate(${angleDeg.toFixed(
            1
          )})`}
        />
      );
    }

    return <g key={strandIdx}>{elements}</g>;
  };

  return (
    <g>
      {/* Subtle Crimson ground glow under heavy debt weight */}
      <ellipse
        cx={ballX}
        cy={groundY}
        rx={ballRadius * 1.4}
        ry={10}
        fill={COLORS.crimson}
        opacity={0.22 * Math.min(1, layers)}
      />

      {/* Chain Strands (1 to 3 layers) */}
      {Array.from({ length: activeCount }, (_, idx) => {
        const layerProgress = Math.max(0, Math.min(1, layers - idx));
        return renderChainStrand(
          idx,
          layerProgress * (idx === 0 ? 0.95 : idx === 1 ? 0.85 : 0.78),
          28 + idx * 14,
          idx === 0 ? 3.2 : 3.6
        );
      })}

      {/* Weighted Debt Shackle Ball anchored to floor */}
      <g>
        <circle
          cx={ballX}
          cy={ballY}
          r={ballRadius}
          fill="#1A0A10"
          stroke={COLORS.crimson}
          strokeWidth={4.5}
        />
        {/* Inner minimalist lock mark */}
        <line
          x1={ballX - ballRadius * 0.35}
          y1={ballY}
          x2={ballX + ballRadius * 0.35}
          y2={ballY}
          stroke={COLORS.crimson}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      </g>

      {/* Ankle Shackle Cuff locked at groundY */}
      <rect
        x={ankleX - 10}
        y={groundY - 22}
        width={20}
        height={16}
        rx={4}
        fill="#1A0A10"
        stroke={COLORS.crimson}
        strokeWidth={3.5}
      />
    </g>
  );
};
