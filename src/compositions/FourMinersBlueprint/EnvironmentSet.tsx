import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import type { FourMinersSceneState } from "./scenes";
import { BLUEPRINT_LAYOUT, LANE_ORDER, metersToX } from "./timeline";

/**
 * Layer A — Multi-Theme 4-Card Underground Excavation Blueprint Set (100% useTheme()):
 *  - Keeps the bold 4-card reference layout, large tunnel cavities, organic rock cobbles,
 *    jagged excavation rock faces, and warm hanging tungsten bulbs
 *  - Styled 100% via active ThemeTokens (architect_blueprint default: deep blueprint navy,
 *    subtle strata gridlines, crisp drafting borders, cyan diamond breakthrough wash,
 *    and bottom 0m..100m engineering depth ruler — ZERO hardcoded hex!).
 */
export interface BlueprintEnvironmentProps {
  scene: FourMinersSceneState;
}

/** Deterministic organic rock cobbles scattered inside each unexcavated geological card */
const SOIL_COBBLES = Array.from({ length: 34 }, (_, i) => {
  const sx = ((i * 197 + 43) % 940) + 64;
  const sy = ((i * 73 + 29) % 270) + 18;
  const rx = 10 + (i % 5) * 4.5;
  const ry = 7 + ((i + 2) % 4) * 3.2;
  const rot = ((i * 47) % 180) - 90;
  const variant = i % 3;
  return { sx, sy, rx, ry, rot, variant };
});

const buildJaggedEarthEdge = (
  wallX: number,
  topY: number,
  bottomY: number,
  seed: number
): string => {
  const steps = 8;
  const stepH = (bottomY - topY) / steps;
  let d = `M ${(wallX + 4).toFixed(1)} ${topY.toFixed(1)}`;
  for (let i = 1; i < steps; i++) {
    const jag =
      Math.sin(i * 2.3 + seed) * 6.5 + Math.cos(i * 1.4 + seed) * 3.5;
    d += ` L ${(wallX + jag).toFixed(1)} ${(topY + i * stepH).toFixed(1)}`;
  }
  d += ` L ${(wallX + 4).toFixed(1)} ${bottomY.toFixed(1)}`;
  return d;
};

const buildExcavatedCavityPolygon = (
  leftX: number,
  wallX: number,
  topY: number,
  bottomY: number,
  seed: number
): string => {
  const steps = 8;
  const stepH = (bottomY - topY) / steps;
  let d = `M ${leftX.toFixed(1)} ${topY.toFixed(1)} L ${(wallX + 4).toFixed(1)} ${topY.toFixed(1)}`;
  for (let i = 1; i < steps; i++) {
    const jag =
      Math.sin(i * 2.3 + seed) * 6.5 + Math.cos(i * 1.4 + seed) * 3.5;
    d += ` L ${(wallX + jag).toFixed(1)} ${(topY + i * stepH).toFixed(1)}`;
  }
  d += ` L ${(wallX + 4).toFixed(1)} ${bottomY.toFixed(1)} L ${leftX.toFixed(1)} ${bottomY.toFixed(1)} Z`;
  return d;
};

const RULER_MARKS = [0, 25, 50, 75, 100];

export const BlueprintEnvironmentSet: React.FC<BlueprintEnvironmentProps> = ({
  scene,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const { cardLeftX, cardRightX, xDiamondWall, rulerY, lanes } =
    BLUEPRINT_LAYOUT;
  const cardW = cardRightX - cardLeftX;

  return (
    <g>
      <defs>
        {/* Warm hanging mine bulb radial glow (100% theme-driven) */}
        <radialGradient id="mine-lantern-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.characterStroke} stopOpacity="0.92" />
          <stop offset="20%" stopColor={theme.accentWarm} stopOpacity="0.48" />
          <stop offset="58%" stopColor={theme.accentWarm} stopOpacity="0.14" />
          <stop offset="100%" stopColor={theme.canvasBg} stopOpacity="0" />
        </radialGradient>

        {/* Cyan diamond breakthrough tunnel light wash */}
        <linearGradient
          id="diamond-tunnel-wash"
          x1="100%"
          y1="50%"
          x2="0%"
          y2="50%"
        >
          <stop
            offset="0%"
            stopColor={theme.accentSuccess}
            stopOpacity="0.34"
          />
          <stop
            offset="48%"
            stopColor={theme.accentSuccess}
            stopOpacity="0.12"
          />
          <stop offset="100%" stopColor={theme.canvasBg} stopOpacity="0" />
        </linearGradient>

        {/* Per-card clip paths so rock cobbles & cavities stay cleanly inside rounded cards */}
        {LANE_ORDER.map((id) => {
          const lane = lanes[id];
          return (
            <clipPath key={`clip-${id}`} id={`earth-card-clip-${id}`}>
              <rect
                x={cardLeftX}
                y={lane.cardTopY}
                width={cardW}
                height={lane.cardBottomY - lane.cardTopY}
                rx={16}
              />
            </clipPath>
          );
        })}
      </defs>

      {/* Subtle architectural vertical depth guide lines spanning all 4 geological strata */}
      {RULER_MARKS.map((m) => {
        const gx = metersToX(m);
        return (
          <line
            key={`guide-${m}`}
            x1={gx}
            y1={lanes.discipline.cardTopY - 8}
            x2={gx}
            y2={rulerY - 10}
            stroke={theme.envStroke}
            strokeWidth={m === 100 ? 1.8 : 1}
            strokeDasharray={m === 100 ? "6 6" : "3 9"}
            opacity={m === 100 ? 0.55 : 0.28}
          />
        );
      })}

      {/* 4 Stacked Rounded Geological Blueprint Cards */}
      {LANE_ORDER.map((id, idx) => {
        const lane = lanes[id];
        const miner = scene.miners[id];
        const cardH = lane.cardBottomY - lane.cardTopY;
        const isBrokenThrough =
          id === "discipline" && scene.diamondBreakProgress > 0.25;
        const effectiveWallX = isBrokenThrough
          ? cardRightX - 18
          : Math.min(xDiamondWall + 14, miner.wallX + 26);

        // Warm hanging mine bulb anchored near first timber post
        const bulbX = 148;
        const bulbY = lane.ceilingY + 28;
        const bulbFlicker =
          miner.lanternGlow > 0.05
            ? miner.lanternGlow *
              (0.94 + 0.06 * Math.sin(frame * 0.17 + idx * 3))
            : 0;

        const cavityPath = buildExcavatedCavityPolygon(
          cardLeftX,
          effectiveWallX,
          lane.ceilingY,
          lane.groundY,
          idx * 9 + 5
        );

        return (
          <g key={id} opacity={miner.laneOpacity}>
            <g clipPath={`url(#earth-card-clip-${id})`}>
              {/* Unexcavated Blueprint Soil Stratum Base */}
              <rect
                x={cardLeftX}
                y={lane.cardTopY}
                width={cardW}
                height={cardH}
                fill={theme.panelBg}
              />

              {/* Subtle layered earth tint */}
              <rect
                x={cardLeftX}
                y={lane.cardTopY}
                width={cardW}
                height={cardH}
                fill={theme.envFill}
                opacity={0.55}
              />

              {/* Deterministic Scattered Organic Rock Cobbles in Unexcavated Soil */}
              {SOIL_COBBLES.map((c, cIdx) => {
                const cx =
                  cardLeftX + ((c.sx + idx * 137) % (cardW - 20)) + 10;
                const cy =
                  lane.cardTopY + ((c.sy + idx * 53) % (cardH - 20)) + 10;
                const fill =
                  c.variant === 0
                    ? theme.canvasBg
                    : c.variant === 1
                      ? theme.envFill
                      : theme.envStroke;
                const opacity =
                  c.variant === 0 ? 0.36 : c.variant === 1 ? 0.65 : 0.16;
                return (
                  <ellipse
                    key={cIdx}
                    cx={cx}
                    cy={cy}
                    rx={c.rx}
                    ry={c.ry}
                    transform={`rotate(${c.rot}, ${cx}, ${cy})`}
                    fill={fill}
                    stroke={theme.envStroke}
                    strokeWidth={0.8}
                    opacity={opacity}
                  />
                );
              })}

              {/* Technical Geological Strata Contour Line */}
              <path
                d={`M ${cardLeftX + 120} ${lane.cardTopY + 56} Q ${cardLeftX + 420} ${lane.cardTopY + 46} ${cardRightX - 80} ${lane.cardTopY + 62}`}
                fill="none"
                stroke={theme.envStroke}
                strokeWidth={1.4}
                strokeDasharray="8 6"
                opacity={0.5}
              />

              {/* Carved Deeper Excavated Tunnel Cavity */}
              <path d={cavityPath} fill={theme.canvasBg} />
              <path d={cavityPath} fill={theme.contactShadow} opacity={0.78} />

              {/* Warm Hanging Mine Bulb Glow inside carved tunnel */}
              {bulbFlicker > 0.04 && (
                <g opacity={bulbFlicker}>
                  <circle
                    cx={bulbX}
                    cy={bulbY}
                    r={94}
                    fill="url(#mine-lantern-glow)"
                  />
                  <line
                    x1={bulbX}
                    y1={lane.ceilingY}
                    x2={bulbX}
                    y2={bulbY - 4}
                    stroke={theme.envStroke}
                    strokeWidth={1.8}
                  />
                  <circle
                    cx={bulbX}
                    cy={bulbY}
                    r={4.2}
                    fill={theme.characterStroke}
                    stroke={theme.accentWarm}
                    strokeWidth={1.4}
                  />
                </g>
              )}

              {/* Cyan Diamond Breakthrough Glow Wash flooding Lane 1 upon 100m win */}
              {id === "discipline" && scene.diamondBreakProgress > 0.02 && (
                <rect
                  x={cardLeftX}
                  y={lane.ceilingY}
                  width={cardW}
                  height={lane.groundY - lane.ceilingY}
                  fill="url(#diamond-tunnel-wash)"
                  opacity={scene.diamondBreakProgress}
                />
              )}

              {/* Crisp Technical Outline of Carved Tunnel Ceiling, Rock Face & Floor */}
              <line
                x1={cardLeftX}
                y1={lane.ceilingY}
                x2={effectiveWallX + 4}
                y2={lane.ceilingY}
                stroke={theme.envStroke}
                strokeWidth={2.2}
              />
              {!isBrokenThrough && (
                <path
                  d={buildJaggedEarthEdge(
                    effectiveWallX,
                    lane.ceilingY,
                    lane.groundY,
                    idx * 9 + 5
                  )}
                  fill="none"
                  stroke={theme.textMuted}
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                  opacity={0.68}
                />
              )}
              <line
                x1={cardLeftX}
                y1={lane.groundY}
                x2={effectiveWallX + 4}
                y2={lane.groundY}
                stroke={theme.textMuted}
                strokeWidth={2.4}
                opacity={0.72}
              />

              {/* Fine excavated gravel specks along the tunnel floor */}
              {Array.from({ length: 16 }, (_, gIdx) => {
                const gx = cardLeftX + 18 + gIdx * 36;
                if (gx >= effectiveWallX - 10) return null;
                return (
                  <circle
                    key={gIdx}
                    cx={gx + ((gIdx * 13) % 11)}
                    cy={lane.groundY - 2 - (gIdx % 3)}
                    r={1.4 + (gIdx % 2) * 0.8}
                    fill={theme.textMuted}
                    opacity={0.45}
                  />
                );
              })}
            </g>

            {/* Crisp Blueprint Frame Border around each underground stratum card */}
            <rect
              x={cardLeftX}
              y={lane.cardTopY}
              width={cardW}
              height={cardH}
              rx={16}
              fill="none"
              stroke={
                isBrokenThrough ? theme.accentSuccess : theme.divider
              }
              strokeWidth={isBrokenThrough ? 2.6 : 2}
              opacity={0.92}
            />
          </g>
        );
      })}

      {/* Bottom Engineering Depth Ruler (0m .. 100m) inside Safe Zone */}
      <g opacity={0.78}>
        <line
          x1={metersToX(0)}
          y1={rulerY - 8}
          x2={metersToX(100)}
          y2={rulerY - 8}
          stroke={theme.envStroke}
          strokeWidth={1.6}
        />
        {RULER_MARKS.map((m) => {
          const rx = metersToX(m);
          return (
            <g key={`ruler-${m}`}>
              <line
                x1={rx}
                y1={rulerY - 13}
                x2={rx}
                y2={rulerY - 4}
                stroke={m === 100 ? theme.accentSuccess : theme.textMuted}
                strokeWidth={m === 100 ? 2.2 : 1.6}
              />
              <text
                x={rx}
                y={rulerY + 12}
                textAnchor="middle"
                fill={m === 100 ? theme.accentSuccess : theme.textMuted}
                fontFamily={FONTS.hud}
                fontSize={14}
                fontWeight={800}
              >
                {`${m}m`}
              </text>
            </g>
          );
        })}
      </g>
    </g>
  );
};
