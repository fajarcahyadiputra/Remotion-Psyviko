import React from "react";
import { interpolate, spring } from "remotion";
import { COLORS, FONTS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface PlanningBoardProps {
  frame: number;
  fps: number;
  /** Spawn frame (f270) */
  spawnFrame: number;
  /** Frame when marker drops to floor as planner gives up (f930) */
  dropMarkerFrame: number;
  /** Center X of Column 2 (490) — board strictly clipped within x: 368..612 */
  centerX: number;
  /** Floor baseline (1360) */
  groundY: number;
  opacity?: number;
}

/**
 * Minimalist Cold Blue (#3B82F6) workout planning whiteboard + 3 supplement bottles.
 * Strictly confined inside Col 2 safe bounds (x: 368..612).
 */
export const PlanningBoard: React.FC<PlanningBoardProps> = ({
  frame,
  fps,
  spawnFrame,
  dropMarkerFrame,
  centerX,
  groundY,
  opacity = 1,
}) => {
  if (frame < spawnFrame || opacity <= 0.005) return null;

  const pop = spring({
    frame: frame - spawnFrame,
    fps,
    config: { damping: 16, stiffness: 260, mass: 0.85 },
  });

  const boardW = 198;
  const boardH = 136;
  const boardX = centerX - boardW / 2 + 16; // stays cleanly inside [368, 612]
  const boardY = groundY - 324;

  // Animated chart & plan lines drawing continuously f270..f900
  const drawP = interpolate(frame, [spawnFrame + 10, dropMarkerFrame - 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 3 minimalist supplement bottles stack on side stand (f310..f380)
  const standX = centerX - 112;
  const standY = groundY - 46;

  // Dropped marker on floor after f930
  const markerDropP = interpolate(
    frame,
    [dropMarkerFrame, dropMarkerFrame + 12],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInCubic,
    }
  );

  return (
    <g
      opacity={opacity * Math.min(1, pop * 1.4)}
      transform={`translate(0, ${interpolate(pop, [0, 1], [18, 0])})`}
    >
      {/* Stand Legs */}
      <line
        x1={boardX + 26}
        y1={boardY + boardH}
        x2={boardX + 14}
        y2={groundY}
        stroke={COLORS.textDim}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <line
        x1={boardX + boardW - 26}
        y1={boardY + boardH}
        x2={boardX + boardW - 14}
        y2={groundY}
        stroke={COLORS.textDim}
        strokeWidth={3.5}
        strokeLinecap="round"
      />

      {/* Whiteboard Frame */}
      <rect
        x={boardX}
        y={boardY}
        width={boardW}
        height={boardH}
        rx={7}
        fill="#0B1120"
        stroke={COLORS.coldBlue}
        strokeWidth={3}
        strokeOpacity={0.85}
      />

      {/* Header */}
      <text
        x={boardX + 12}
        y={boardY + 24}
        fill={COLORS.coldBlue}
        fontFamily={FONTS.hud}
        fontSize={12}
        fontWeight={800}
        letterSpacing="1.4"
      >
        SPLIT PLAN v{Math.max(1, Math.round(drawP * 18))}
      </text>
      <line
        x1={boardX + 12}
        y1={boardY + 32}
        x2={boardX + boardW - 12}
        y2={boardY + 32}
        stroke={COLORS.coldBlue}
        strokeOpacity={0.35}
        strokeWidth={1.5}
      />

      {/* Progressive Flowchart & Chart Scribbles */}
      <g
        stroke={COLORS.textPrimary}
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
        opacity={0.78}
      >
        {drawP > 0.08 && (
          <rect x={boardX + 14} y={boardY + 44} width={44} height={20} rx={3} />
        )}
        {drawP > 0.22 && (
          <line x1={boardX + 58} y1={boardY + 54} x2={boardX + 82} y2={boardY + 54} stroke={COLORS.coldBlue} />
        )}
        {drawP > 0.34 && (
          <rect x={boardX + 82} y={boardY + 44} width={48} height={20} rx={3} stroke={COLORS.coldBlue} />
        )}
        {drawP > 0.48 && (
          <line x1={boardX + 130} y1={boardY + 54} x2={boardX + 154} y2={boardY + 54} />
        )}
        {drawP > 0.58 && (
          <circle cx={boardX + 168} cy={boardY + 54} r={12} strokeDasharray="4 3" />
        )}
        {/* Over-complicated macro curve */}
        {drawP > 0.7 && (
          <path
            d={`M ${boardX + 16} ${boardY + 122} Q ${boardX + 54} ${boardY + 84} ${
              boardX + 94
            } ${boardY + 106} T ${boardX + 178} ${boardY + 86}`}
            stroke={COLORS.coldBlue}
            strokeWidth={2.4}
          />
        )}
        {drawP > 0.85 && (
          <path
            d={`M ${boardX + 168} ${boardY + 66} L ${boardX + 168} ${boardY + 132} L ${boardX + 36} ${boardY + 132} L ${boardX + 36} ${boardY + 64}`}
            stroke={COLORS.textMuted}
            strokeDasharray="4 4"
            strokeWidth={1.5}
          />
        )}
      </g>

      {/* 3 Minimalist Supplement Bottles stacking on side stand (f310..f380) */}
      <g>
        <line
          x1={standX - 10}
          y1={standY}
          x2={standX + 56}
          y2={standY}
          stroke={COLORS.textDim}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        <line
          x1={standX + 23}
          y1={standY}
          x2={standX + 23}
          y2={groundY}
          stroke={COLORS.textDim}
          strokeWidth={2.5}
        />
        {[0, 1, 2].map((bIdx) => {
          const bf = spawnFrame + 40 + bIdx * 24;
          if (frame < bf) return null;
          const bp = spring({
            frame: frame - bf,
            fps,
            config: { damping: 16, stiffness: 280 },
          });
          const bx = standX + bIdx * 18;
          const bh = 22 + (bIdx % 2) * 5;
          return (
            <g
              key={bIdx}
              transform={`translate(${bx}, ${standY - bh}) scale(${bp})`}
              opacity={bp}
            >
              <rect
                x={0}
                y={4}
                width={13}
                height={bh - 4}
                rx={2.5}
                fill="#0D1424"
                stroke={COLORS.coldBlue}
                strokeWidth={1.8}
              />
              <rect x={2.5} y={0} width={8} height={4} rx={1} fill={COLORS.textPrimary} />
            </g>
          );
        })}
      </g>

      {/* Dropped Marker on Floor after f930 */}
      {frame >= dropMarkerFrame && (
        <line
          x1={centerX + 34}
          y1={interpolate(markerDropP, [0, 1], [groundY - 120, groundY - 3])}
          x2={centerX + 54}
          y2={interpolate(markerDropP, [0, 1], [groundY - 114, groundY - 3])}
          stroke={COLORS.coldBlue}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      )}
    </g>
  );
};
