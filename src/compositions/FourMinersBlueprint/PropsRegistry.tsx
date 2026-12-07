import React from "react";
import { useCurrentFrame } from "remotion";
import { ContactShadow } from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { BLUEPRINT_LAYOUT, LANE_ORDER, metersToX } from "./timeline";

/**
 * Layer B — Multi-Theme Underground Blueprint Props (100% useTheme(), zero hardcoded hex):
 *  1. HandPickaxeProp / RestingPickaxeProp — Long-handled mining shovel in technical chalk style
 *  2. TimberSupportBeamsProp — Structural T-beam tunnel supports in warm blueprint accent
 *  3. DiamondVeinProp & EarlyGemProp — Dense glowing faceted Cyan diamond cluster + single Talent gem
 *  4. CollapseRubbleProp — Danger ceiling cracks + rocky boulders blocking Lane 3
 */

// ============================================================================
// 1. Long-Handled Mining Shovel (Crisp Technical Chalk Handle + Spade Blade)
// ============================================================================
export const HandPickaxeProp: React.FC<{
  x: number;
  y: number;
  accentColor?: string;
}> = ({ x, y }) => {
  const theme = useTheme();
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(22)`}>
      {/* Long diagonal shovel handle */}
      <line
        x1={-56}
        y1={-4}
        x2={34}
        y2={-4}
        stroke={theme.characterStroke}
        strokeWidth={4.4}
        strokeLinecap="round"
      />
      {/* Crisp technical spade blade */}
      <path
        d="M 30 -15 L 44 -14 Q 60 -4 44 7 L 30 8 Z"
        fill={theme.textMuted}
        stroke={theme.characterStroke}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {/* Subtle center blade rib */}
      <line
        x1={32}
        y1={-4}
        x2={48}
        y2={-4}
        stroke={theme.canvasBg}
        strokeWidth={1.6}
        opacity={0.7}
      />
    </g>
  );
};

export const RestingPickaxeProp: React.FC<{
  x: number;
  groundY: number;
  mode: "wall" | "dropped";
  accentColor?: string;
}> = ({ x, groundY, mode }) => {
  const theme = useTheme();
  if (mode === "dropped") {
    return (
      <g transform={`translate(${x.toFixed(1)}, ${(groundY - 5).toFixed(1)})`}>
        <ContactShadow cx={0} groundY={5} rx={36} ry={4} />
        <line
          x1={-44}
          y1={0}
          x2={26}
          y2={-3}
          stroke={theme.characterStroke}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d="M 24 -12 L 38 -11 Q 50 -3 38 6 L 24 7 Z"
          fill={theme.textMuted}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </g>
    );
  }
  // Vertical resting shovel leaned cleanly beside Talent or Discipline
  return (
    <g transform={`translate(${x.toFixed(1)}, ${groundY.toFixed(1)}) rotate(12)`}>
      <line
        x1={0}
        y1={-16}
        x2={0}
        y2={-106}
        stroke={theme.characterStroke}
        strokeWidth={4.2}
        strokeLinecap="round"
      />
      <path
        d="M -11 -22 L 11 -22 L 9 -6 Q 0 2 -9 -6 Z"
        fill={theme.textMuted}
        stroke={theme.characterStroke}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </g>
  );
};

// ============================================================================
// 2. Structural Blueprint Timber Support Beams (groundY -> ceilingY)
// ============================================================================
export const TimberSupportBeamsProp: React.FC<{
  beamMeters: number[];
  ceilingY: number;
  groundY: number;
  highlightColor?: string;
}> = ({ beamMeters, ceilingY, groundY }) => {
  const theme = useTheme();
  if (beamMeters.length === 0) return null;

  return (
    <g>
      {beamMeters.map((m) => {
        const bx = metersToX(m);
        return (
          <g key={m}>
            {/* Structural vertical timber post */}
            <rect
              x={bx - 6}
              y={ceilingY + 10}
              width={12}
              height={groundY - ceilingY - 10}
              fill={theme.accentWarm}
              fillOpacity={0.34}
              stroke={theme.accentWarm}
              strokeWidth={1.8}
            />
            {/* Crisp chalk edge highlight */}
            <line
              x1={bx - 2}
              y1={ceilingY + 12}
              x2={bx - 2}
              y2={groundY - 2}
              stroke={theme.characterStroke}
              strokeWidth={1.4}
              opacity={0.45}
            />
            {/* Top T-cap crossbeam flush under tunnel ceiling */}
            <rect
              x={bx - 26}
              y={ceilingY + 1}
              width={52}
              height={11}
              rx={1.5}
              fill={theme.accentWarm}
              fillOpacity={0.52}
              stroke={theme.accentWarm}
              strokeWidth={1.8}
            />
            {/* Blueprint diagonal brace */}
            <line
              x1={bx - 6}
              y1={ceilingY + 26}
              x2={bx - 18}
              y2={ceilingY + 12}
              stroke={theme.accentWarm}
              strokeWidth={2}
              opacity={0.85}
            />
            <line
              x1={bx + 6}
              y1={ceilingY + 26}
              x2={bx + 18}
              y2={ceilingY + 12}
              stroke={theme.accentWarm}
              strokeWidth={2}
              opacity={0.85}
            />
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// 3. Dense Glowing Faceted Cyan Diamond Cluster & Single Talent Gem
// ============================================================================
const DIAMOND_CLUSTER_POINTS = [
  { dx: 18, dy: 34, s: 0.92, rot: -8 },
  { dx: 76, dy: 28, s: 1.05, rot: 6 },
  { dx: 142, dy: 38, s: 0.96, rot: -5 },
  { dx: 205, dy: 26, s: 1.12, rot: 8 },
  { dx: 274, dy: 42, s: 0.95, rot: -6 },
  { dx: 42, dy: 82, s: 1.15, rot: 4 },
  { dx: 108, dy: 76, s: 0.98, rot: -9 },
  { dx: 174, dy: 84, s: 1.18, rot: 5 },
  { dx: 242, dy: 78, s: 1.04, rot: -4 },
  { dx: 294, dy: 90, s: 0.9, rot: 7 },
  { dx: 16, dy: 132, s: 1.04, rot: 6 },
  { dx: 78, dy: 126, s: 1.12, rot: -7 },
  { dx: 144, dy: 136, s: 0.96, rot: 4 },
  { dx: 212, dy: 128, s: 1.16, rot: -6 },
  { dx: 278, dy: 138, s: 1.0, rot: 5 },
  { dx: 50, dy: 178, s: 1.02, rot: -4 },
  { dx: 118, dy: 174, s: 1.1, rot: 8 },
  { dx: 188, dy: 180, s: 0.98, rot: -8 },
  { dx: 256, dy: 176, s: 1.08, rot: 6 },
];

const FacetedDiamondIcon: React.FC<{
  size: number;
  glowOpacity: number;
  showSparkle?: boolean;
}> = ({ size, glowOpacity, showSparkle = false }) => {
  const theme = useTheme();
  const w = size;
  const h = size * 0.86;
  return (
    <g>
      {/* Luminous Cyan outer halo */}
      <circle
        cx={0}
        cy={0}
        r={size * 1.45}
        fill={theme.accentSuccess}
        opacity={glowOpacity * 0.22}
      />
      {/* Classic brilliant-cut faceted diamond body */}
      <polygon
        points={`${(-w * 0.56).toFixed(1)},${(-h * 0.58).toFixed(1)} ${(w * 0.56).toFixed(1)},${(-h * 0.58).toFixed(1)} ${w.toFixed(1)},${(-h * 0.08).toFixed(1)} 0,${(h * 0.86).toFixed(1)} ${(-w).toFixed(1)},${(-h * 0.08).toFixed(1)}`}
        fill={theme.accentSuccess}
        fillOpacity={0.34}
        stroke={theme.accentSuccess}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Crisp bright chalk top crown highlight */}
      <polygon
        points={`${(-w * 0.52).toFixed(1)},${(-h * 0.54).toFixed(1)} ${(w * 0.52).toFixed(1)},${(-h * 0.54).toFixed(1)} ${(w * 0.34).toFixed(1)},${(-h * 0.1).toFixed(1)} ${(-w * 0.34).toFixed(1)},${(-h * 0.1).toFixed(1)}`}
        fill={theme.characterStroke}
        opacity={0.92}
      />
      {/* Shaded Cyan lower right facet */}
      <polygon
        points={`0,${(-h * 0.08).toFixed(1)} ${w.toFixed(1)},${(-h * 0.08).toFixed(1)} 0,${(h * 0.84).toFixed(1)}`}
        fill={theme.accentSuccess}
        opacity={0.62}
      />
      <line
        x1={-w}
        y1={-h * 0.08}
        x2={w}
        y2={-h * 0.08}
        stroke={theme.characterStroke}
        strokeWidth={1.1}
        opacity={0.75}
      />
      {showSparkle && (
        <path
          transform={`translate(${(w * 0.65).toFixed(1)}, ${(-h * 0.72).toFixed(1)})`}
          d="M 0 -5.5 L 1.4 -1.4 L 5.5 0 L 1.4 1.4 L 0 5.5 L -1.4 1.4 L -5.5 0 L -1.4 -1.4 Z"
          fill={theme.characterStroke}
          opacity={0.92}
        />
      )}
    </g>
  );
};

export const DiamondVeinProp: React.FC<{
  breakProgress: number;
}> = ({ breakProgress }) => {
  const frame = useCurrentFrame();
  const { diamondVaultLeftX, lanes } = BLUEPRINT_LAYOUT;

  return (
    <g>
      {LANE_ORDER.map((id, laneIdx) => {
        const lane = lanes[id];
        const isWonLane = id === "discipline" && breakProgress > 0.1;
        return (
          <g key={id}>
            {DIAMOND_CLUSTER_POINTS.map((d, dIdx) => {
              const gx = diamondVaultLeftX + d.dx;
              const gy = lane.ceilingY + d.dy;
              const shimmer =
                0.7 +
                0.3 * Math.sin(frame * 0.09 + laneIdx * 1.3 + dIdx * 1.7);
              const size =
                13.5 * d.s * (isWonLane ? 1 + breakProgress * 0.15 : 1);
              return (
                <g
                  key={dIdx}
                  transform={`translate(${gx.toFixed(1)}, ${gy.toFixed(1)}) rotate(${d.rot})`}
                >
                  <FacetedDiamondIcon
                    size={size}
                    glowOpacity={shimmer * (isWonLane ? 1.35 : 0.95)}
                    showSparkle={dIdx % 4 === 0}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
};

export const EarlyGemProp: React.FC<{
  x: number;
  y: number;
  scale?: number;
}> = ({ x, y, scale = 1 }) => {
  const frame = useCurrentFrame();
  const shimmer = 0.8 + 0.2 * Math.sin(frame * 0.15);
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <FacetedDiamondIcon
        size={13 * scale}
        glowOpacity={shimmer * 1.2}
        showSparkle={true}
      />
    </g>
  );
};

// ============================================================================
// 4. Mine Ceiling Collapse Rubble (Lane 3) & Rock Chip Burst
// ============================================================================
export const CollapseRubbleProp: React.FC<{
  ceilingY: number;
  groundY: number;
  wallX: number;
  crackProgress: number;
  collapseProgress: number;
}> = ({ ceilingY, groundY, wallX, crackProgress, collapseProgress }) => {
  const theme = useTheme();
  const boulders = [
    { dx: -16, r: 28, hFrac: 0.1 },
    { dx: -54, r: 32, hFrac: 0.14 },
    { dx: -94, r: 24, hFrac: 0.09 },
    { dx: -34, r: 29, hFrac: 0.34 },
    { dx: -72, r: 26, hFrac: 0.36 },
    { dx: -48, r: 24, hFrac: 0.56 },
  ];

  return (
    <g>
      {/* Spreading Danger Cracks in Upper Ceiling */}
      {crackProgress > 0.02 && (
        <g
          stroke={theme.accentDanger}
          fill="none"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={Math.min(1, crackProgress * 1.4)}
        >
          <polyline
            points={`${(wallX - 210).toFixed(1)},${ceilingY} ${(wallX - 175).toFixed(1)},${ceilingY + 22 * crackProgress} ${(wallX - 140).toFixed(1)},${ceilingY + 10 * crackProgress} ${(wallX - 108).toFixed(1)},${ceilingY + 30 * crackProgress}`}
          />
          <polyline
            points={`${(wallX - 105).toFixed(1)},${ceilingY} ${(wallX - 72).toFixed(1)},${ceilingY + 28 * crackProgress} ${(wallX - 42).toFixed(1)},${ceilingY + 14 * crackProgress} ${(wallX - 16).toFixed(1)},${ceilingY + 36 * crackProgress}`}
          />
        </g>
      )}

      {/* Fallen Rubble Boulders Blocking Lane 3 Tunnel */}
      {collapseProgress > 0.02 && (
        <g>
          <polygon
            points={`${(wallX - 115).toFixed(1)},${ceilingY} ${(wallX - 74).toFixed(1)},${ceilingY - 18} ${(wallX - 30).toFixed(1)},${ceilingY - 14} ${(wallX - 4).toFixed(1)},${ceilingY}`}
            fill={theme.canvasBg}
            stroke={theme.accentDanger}
            strokeWidth={2.2}
          />
          {boulders.map((b, idx) => {
            const startY = ceilingY + 22;
            const targetY = groundY - b.r * 0.8 - b.hFrac * 112;
            const cy = startY + (targetY - startY) * collapseProgress;
            const cx = wallX + b.dx;
            return (
              <polygon
                key={idx}
                points={`${(cx - b.r).toFixed(1)},${(cy + b.r * 0.6).toFixed(1)} ${(cx - b.r * 0.6).toFixed(1)},${(cy - b.r * 0.72).toFixed(1)} ${(cx + b.r * 0.5).toFixed(1)},${(cy - b.r * 0.8).toFixed(1)} ${(cx + b.r).toFixed(1)},${(cy + b.r * 0.52).toFixed(1)}`}
                fill={idx % 2 === 0 ? theme.panelBg : theme.envFill}
                stroke={theme.accentDanger}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      )}
    </g>
  );
};

// ============================================================================
// Deterministic Rock Chip Burst on Shovel Strike
// ============================================================================
export const RockChipBurst: React.FC<{
  x: number;
  y: number;
  intensity: number;
  color?: string;
  seed: number;
}> = ({ x, y, intensity, color, seed }) => {
  const theme = useTheme();
  if (intensity <= 0.12) return null;
  const fill = color ?? theme.characterStroke;
  const p = 1 - intensity;
  return (
    <g opacity={intensity * 0.92}>
      {[0, 1, 2, 3, 4].map((i) => {
        const ang = -2.4 + i * 0.42 + (seed % 3) * 0.08;
        const dist = 12 + p * (28 + (i % 3) * 10);
        const cx = x + Math.cos(ang) * dist;
        const cy = y + Math.sin(ang) * dist + p * p * 14;
        return (
          <circle key={i} cx={cx} cy={cy} r={2.6 + (i % 2)} fill={fill} />
        );
      })}
    </g>
  );
};
