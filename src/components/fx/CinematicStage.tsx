import React from "react";
import { COLORS } from "../../lib/theme";

/**
 * Reusable Cinematic Dark-Stage Atmosphere System
 * Inspired by high-retention viral stickman motivation visuals:
 * - Volumetric overhead hanging lamps & streetlamps casting soft light cones
 * - Ground floor strip with warm light pool & subtle surface grit
 * - Distant silhouette horizon + faint industrial fence for 2.5D depth
 * - Subtle 4-corner documentary viewfinder brackets
 *
 * 100% deterministic SVG, zero CSS transitions/animations.
 */

export interface OverheadLampConeProps {
  /** Horizontal center X of the hanging lamp */
  x: number;
  /** Top ceiling/mount Y of the lamp cord */
  topY: number;
  /** Floor baseline Y where the light cone lands */
  groundY: number;
  /** Width of the light cone at floor level (default 280) */
  spreadWidth?: number;
  /** Semantic light tint (default warm tungsten "#FDE68A") */
  color?: string;
  /** Lamp brightness intensity 0..1 (dim smoothly when a character is OUT!) */
  intensity?: number;
  /** Unique SVG gradient ID */
  id: string;
}

export const OverheadLampCone: React.FC<OverheadLampConeProps> = ({
  x,
  topY,
  groundY,
  spreadWidth = 280,
  color = "#FDE68A",
  intensity = 1,
  id,
}) => {
  const safeI = Math.max(0, Math.min(1, intensity));
  if (safeI <= 0.01) return null;

  const fixtureY = topY + 28;
  const halfSpread = spreadWidth / 2;

  return (
    <g opacity={safeI}>
      <defs>
        <linearGradient id={`cone-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="55%" stopColor={color} stopOpacity={0.11} />
          <stop offset="100%" stopColor={color} stopOpacity={0.02} />
        </linearGradient>
        <radialGradient id={`bulb-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
          <stop offset="45%" stopColor={color} stopOpacity={0.45} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`pool-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={color} stopOpacity={0.26} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Volumetric light cone */}
      <polygon
        points={`${x - 16},${fixtureY + 6} ${x + 16},${fixtureY + 6} ${x + halfSpread},${groundY} ${
          x - halfSpread
        },${groundY}`}
        fill={`url(#cone-${id})`}
      />

      {/* Warm floor light pool on groundY */}
      <ellipse
        cx={x}
        cy={groundY}
        rx={halfSpread * 0.82}
        ry={12}
        fill={`url(#pool-${id})`}
      />

      {/* Minimalist hanging cord + industrial shade */}
      <line
        x1={x}
        y1={topY}
        x2={x}
        y2={fixtureY - 6}
        stroke="rgba(250, 250, 250, 0.28)"
        strokeWidth={2}
      />
      <path
        d={`M ${x - 20} ${fixtureY + 4} Q ${x} ${fixtureY - 12} ${x + 20} ${fixtureY + 4} Z`}
        fill="#27272A"
        stroke="rgba(250, 250, 250, 0.35)"
        strokeWidth={1.5}
      />
      {/* Glowing bulb halo */}
      <circle cx={x} cy={fixtureY + 6} r={24} fill={`url(#bulb-${id})`} />
      <ellipse cx={x} cy={fixtureY + 5} rx={11} ry={3.5} fill="#FFFBEB" opacity={0.92} />
    </g>
  );
};

export interface GroundFloorStripProps {
  leftX: number;
  rightX: number;
  groundY: number;
  /** Optional warm highlight center X (e.g. under hero character) */
  highlightX?: number;
  /** Highlight tint (default warm amber/tungsten) */
  highlightColor?: string;
  opacity?: number;
  id: string;
}

/**
 * Shaded dark concrete/asphalt floor strip with soft overhead reflection + subtle grit speckles.
 */
export const GroundFloorStrip: React.FC<GroundFloorStripProps> = ({
  leftX,
  rightX,
  groundY,
  highlightX,
  highlightColor = "#FDE68A",
  opacity = 1,
  id,
}) => {
  if (opacity <= 0.005) return null;
  const width = rightX - leftX;
  const hx = highlightX ?? leftX + width * 0.55;
  const hPct = Math.max(10, Math.min(90, ((hx - leftX) / width) * 100));

  return (
    <g opacity={opacity}>
      <defs>
        <linearGradient id={`floor-line-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(250,250,250,0.08)" />
          <stop offset={`${hPct.toFixed(0)}%`} stopColor={highlightColor} stopOpacity={0.55} />
          <stop offset="100%" stopColor="rgba(250,250,250,0.08)" />
        </linearGradient>
        <linearGradient id={`floor-slab-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1C1917" stopOpacity={0.85} />
          <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* Shaded ground slab */}
      <rect x={leftX} y={groundY} width={width} height={24} fill={`url(#floor-slab-${id})`} />

      {/* Crisp lit floor top edge */}
      <line
        x1={leftX}
        y1={groundY}
        x2={rightX}
        y2={groundY}
        stroke={`url(#floor-line-${id})`}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* Subtle deterministic grit/pebble speckles along the floor */}
      {[0.12, 0.28, 0.44, 0.59, 0.72, 0.86].map((frac, idx) => (
        <rect
          key={idx}
          x={leftX + width * frac}
          y={groundY + 5 + (idx % 2) * 4}
          width={4 + (idx % 3) * 3}
          height={2}
          rx={1}
          fill="rgba(250, 250, 250, 0.16)"
        />
      ))}
    </g>
  );
};

export interface AtmosphericBackdropProps {
  leftX: number;
  rightX: number;
  groundY: number;
  height?: number;
  showFence?: boolean;
  opacity?: number;
}

/**
 * Subtle dark silhouette mountain ridge + optional faint chain-link/rail fence for 2.5D depth.
 */
export const AtmosphericBackdrop: React.FC<AtmosphericBackdropProps> = ({
  leftX,
  rightX,
  groundY,
  height = 140,
  showFence = true,
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;
  const w = rightX - leftX;
  const fenceY = groundY - 64;

  return (
    <g opacity={opacity}>
      {/* Soft distant dark ridge silhouette */}
      <path
        d={`M ${leftX} ${groundY} L ${leftX} ${groundY - height * 0.42} Q ${leftX + w * 0.18} ${
          groundY - height * 0.68
        } ${leftX + w * 0.35} ${groundY - height * 0.48} Q ${leftX + w * 0.58} ${
          groundY - height * 0.76
        } ${leftX + w * 0.78} ${groundY - height * 0.52} Q ${leftX + w * 0.92} ${
          groundY - height * 0.64
        } ${rightX} ${groundY - height * 0.44} L ${rightX} ${groundY} Z`}
        fill="#141418"
        opacity={0.75}
      />

      {/* Faint industrial fence / railing posts */}
      {showFence && (
        <g stroke="rgba(250, 250, 250, 0.08)" strokeWidth={1.2}>
          <line x1={leftX} y1={fenceY} x2={rightX} y2={fenceY} />
          {Array.from({ length: 14 }, (_, i) => {
            const px = leftX + (w / 13) * i;
            return <line key={i} x1={px} y1={fenceY} x2={px} y2={groundY} />;
          })}
        </g>
      )}
    </g>
  );
};

/**
 * Subtle 4-corner documentary viewfinder brackets (inspired by viral dark-gym shorts).
 */
export const ViewfinderFrame: React.FC<{ opacity?: number }> = ({ opacity = 0.22 }) => {
  if (opacity <= 0.005) return null;
  const m = 42;
  const len = 28;
  return (
    <svg
      width={1080}
      height={1920}
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 45 }}
    >
      <g
        stroke="rgba(250, 250, 250, 0.45)"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        opacity={opacity}
      >
        {/* Top-left */}
        <polyline points={`${m},${m + len} ${m},${m} ${m + len},${m}`} />
        {/* Top-right */}
        <polyline points={`${1080 - m - len},${m} ${1080 - m},${m} ${1080 - m},${m + len}`} />
        {/* Bottom-left */}
        <polyline points={`${m},${1920 - m - len} ${m},${1920 - m} ${m + len},${1920 - m}`} />
        {/* Bottom-right */}
        <polyline
          points={`${1080 - m - len},${1920 - m} ${1080 - m},${1920 - m} ${1080 - m},${1920 - m - len}`}
        />
      </g>
    </svg>
  );
};
