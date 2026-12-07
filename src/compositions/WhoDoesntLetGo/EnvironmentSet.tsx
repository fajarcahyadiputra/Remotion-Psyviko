import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import type { WhoDoesntLetGoScene } from "./scenes";
import { CLIFF_LAYOUT, CLIMBER_ORDER, feetToWorldY } from "./timeline";

interface CliffEnvironmentSetProps {
  scene: WhoDoesntLetGoScene;
  worldOffsetY: number;
}

/**
 * Layer A — Living Blueprint Cliff Environment Set (`architect_blueprint`, 0 hardcoded hex):
 *  - Dynamic sky mood: blueprint sunrise beams -> diagonal rainstorm streaks -> golden summit rays
 *  - Subtle topographic elevation contours & horizontal altitude gridlines (200/400/600/800/1000 FT)
 *  - 4 sculptural blueprint rock pillars with geological cross-hatching and physical holds every 44px
 *  - Solid flat Summit Plateau at summitLedgeY = 620 (1,000 FT)
 */
export const CliffEnvironmentSet: React.FC<CliffEnvironmentSetProps> = ({
  scene,
  worldOffsetY,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();

  // Deterministic rain streaks in viewport space (scrolls smoothly across sky during Acts 2-3)
  const rainCount = 44;
  const rainOpacity = scene.rainIntensity * 0.42;

  // Altitude reference gridlines inside the world
  const altitudeTicks = [0, 200, 400, 600, 800, 1000];

  // Sculpted rock holds along each cliff wall (every 44px from baseGroundY up to summitLedgeY + 24)
  const holdYs: number[] = [];
  for (
    let y = CLIFF_LAYOUT.baseGroundY - 26;
    y >= CLIFF_LAYOUT.summitLedgeY + 26;
    y -= CLIFF_LAYOUT.holdSpacingY
  ) {
    holdYs.push(y);
  }

  return (
    <g>
      <defs>
        {/* Soft radial glow for sunrise / summit golden clarity */}
        <radialGradient id="blueprintSummitGlow" cx="35%" cy="18%" r="55%">
          <stop
            offset="0%"
            stopColor={theme.accentWarm}
            stopOpacity={0.28 * scene.goldenDawnProgress}
          />
          <stop
            offset="55%"
            stopColor={theme.accentSuccess}
            stopOpacity={0.14 * (0.35 + scene.goldenDawnProgress * 0.65)}
          />
          <stop offset="100%" stopColor={theme.canvasBg} stopOpacity={0} />
        </radialGradient>

        {/* Subtle storm cloud depth wash */}
        <linearGradient id="blueprintStormWash" x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={theme.panelBg}
            stopOpacity={0.55 * scene.rainIntensity}
          />
          <stop
            offset="100%"
            stopColor={theme.canvasBg}
            stopOpacity={0.1 * scene.rainIntensity}
          />
        </linearGradient>

        {/* Subtle architectural diagonal rock hatch pattern */}
        <pattern
          id="cliffBlueprintHatch"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="16"
            stroke={theme.envStroke}
            strokeWidth="1.1"
            opacity="0.34"
          />
        </pattern>
      </defs>

      {/* Ambient Sky Glow & Storm Wash (viewport-covering with generous overscan) */}
      <rect
        x={-120}
        y={-120}
        width={1320}
        height={2160}
        fill="url(#blueprintSummitGlow)"
      />
      {scene.rainIntensity > 0.01 && (
        <rect
          x={-120}
          y={-120}
          width={1320}
          height={2160}
          fill="url(#blueprintStormWash)"
        />
      )}

      {/* ================================================================= */}
      {/* WORLD-SPACE CLIFF ARCHITECTURE (Translated vertically by camera)  */}
      {/* ================================================================= */}
      <g transform={`translate(0, ${worldOffsetY.toFixed(2)})`}>
        {/* Topographic Background Mountain Contours (low-contrast architectural depth) */}
        <g opacity={0.24}>
          <path
            d="M 120 1980 L 240 1420 L 390 1560 L 560 1120 L 720 1320 L 920 960 L 1060 1980 Z"
            fill={theme.panelBg}
            stroke={theme.envStroke}
            strokeWidth={1.4}
          />
          <path
            d="M 140 1620 Q 380 1500 580 1560 T 980 1440"
            fill="none"
            stroke={theme.envStroke}
            strokeWidth={1.1}
            strokeDasharray="6 8"
          />
          <path
            d="M 140 1140 Q 420 1040 620 1090 T 980 990"
            fill="none"
            stroke={theme.envStroke}
            strokeWidth={1.1}
            strokeDasharray="6 8"
          />
        </g>

        {/* Golden Summit Horizon Rays above 1,000 FT (blooms across Acts 4..6) */}
        {scene.goldenDawnProgress > 0.02 && (
          <g
            transform={`translate(${CLIFF_LAYOUT.summitFlagX}, ${CLIFF_LAYOUT.summitLedgeY - 120})`}
            opacity={scene.goldenDawnProgress * 0.42}
          >
            {[0, 1, 2, 3, 4, 5, 6].map((i) => {
              const deg = -148 + i * 24;
              const rad = (deg * Math.PI) / 180;
              const r1 = 36;
              const r2 = 240 + (i % 2) * 55;
              return (
                <line
                  key={`ray-${i}`}
                  x1={Math.cos(rad) * r1}
                  y1={Math.sin(rad) * r1}
                  x2={Math.cos(rad) * r2}
                  y2={Math.sin(rad) * r2}
                  stroke={i % 2 === 0 ? theme.accentWarm : theme.accentSuccess}
                  strokeWidth={2}
                  strokeDasharray="10 8"
                  strokeLinecap="round"
                />
              );
            })}
            <circle
              cx={0}
              cy={0}
              r={26}
              fill={theme.accentWarm}
              opacity={0.32}
            />
          </g>
        )}

        {/* Horizontal Blueprint Altitude Contour Lines (200..1,000 FT) */}
        {altitudeTicks.map((ft) => {
          const y = feetToWorldY(ft);
          const isSummit = ft === 1000;
          return (
            <g key={`alt-grid-${ft}`}>
              <line
                x1={154}
                y1={y}
                x2={932}
                y2={y}
                stroke={isSummit ? theme.accentSuccess : theme.divider}
                strokeWidth={isSummit ? 2 : 1.2}
                strokeDasharray={isSummit ? "10 6" : "4 8"}
                opacity={isSummit ? 0.65 : 0.42}
              />
              {isSummit && (
                <text
                  x={924}
                  y={y - 10}
                  textAnchor="end"
                  fill={theme.accentSuccess}
                  fontFamily={FONTS.hud}
                  fontSize={16}
                  fontWeight={900}
                  letterSpacing="2"
                  opacity={0.85}
                >
                  SUMMIT • 1,000 FT
                </text>
              )}
            </g>
          );
        })}

        {/* =============================================================== */}
        {/* 4 PARALLEL BLUEPRINT CLIFF PILLARS + SCULPTED ROCK HOLDS        */}
        {/* =============================================================== */}
        {CLIMBER_ORDER.map((id, laneIdx) => {
          const lane = CLIFF_LAYOUT.lanes[id];
          const climber = scene.climbers[id];
          const isDiscipline = id === "discipline";
          const xL = lane.wallX;
          const xR = lane.wallX + lane.pillarWidth;
          const topY = CLIFF_LAYOUT.summitLedgeY;
          const bottomY = CLIFF_LAYOUT.baseGroundY;

          // Build clean polygonal blueprint cliff face on the climbable left edge
          const jagPoints: string[] = [];
          const stepY = 88;
          for (let y = topY; y <= bottomY; y += stepY) {
            const jitter =
              y === topY || y >= CLIFF_LAYOUT.baseGroundY
                ? 0
                : ((Math.sin(y * 0.045 + laneIdx * 2.1) > 0 ? 1 : -1) * 3.5);
            jagPoints.push(`${(xL + jitter).toFixed(1)},${y}`);
          }

          // Discipline's pillar widens cleanly at the top into the flat Summit Ledge plateau!
          const plateauRightX = isDiscipline ? xR + 96 : xR;
          const polyPoints = isDiscipline
            ? `${xL},${topY} ${plateauRightX},${topY} ${plateauRightX},${topY + 34} ${xR + 18},${topY + 86} ${xR},${topY + 136} ${xR},${bottomY} ${xL},${bottomY} ${jagPoints.reverse().join(" ")}`
            : `${xL},${topY} ${xR},${topY} ${xR},${bottomY} ${xL},${bottomY} ${jagPoints.reverse().join(" ")}`;

          const accentStroke =
            id === "discipline"
              ? theme.accentSuccess
              : id === "anger"
                ? theme.accentWarm
                : id === "motivation"
                  ? theme.accentDanger
                  : theme.textMuted;

          return (
            <g key={`cliff-pillar-${id}`} opacity={climber.laneOpacity}>
              {/* Solid dark-navy blueprint rock column */}
              <polygon
                points={polyPoints}
                fill={theme.panelBg}
                stroke={theme.envStroke}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
              {/* Architectural cross-hatch overlay inside rock column */}
              <polygon
                points={polyPoints}
                fill="url(#cliffBlueprintHatch)"
                opacity={0.75}
              />

              {/* Crisp accented climb-face guide rail along wallX */}
              <line
                x1={xL}
                y1={topY}
                x2={xL}
                y2={CLIFF_LAYOUT.baseGroundY}
                stroke={accentStroke}
                strokeWidth={2.4}
                opacity={0.72}
              />

              {/* Flat Summit Ledge Top Highlight on Discipline's Peak */}
              {isDiscipline && (
                <>
                  <line
                    x1={xL - 2}
                    y1={topY}
                    x2={plateauRightX + 2}
                    y2={topY}
                    stroke={theme.accentSuccess}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  {/* Subtle drafting dimension ticks beneath plateau */}
                  <line
                    x1={xL + 8}
                    y1={topY + 14}
                    x2={plateauRightX - 10}
                    y2={topY + 14}
                    stroke={theme.textMuted}
                    strokeWidth={1.2}
                    strokeDasharray="4 6"
                    opacity={0.55}
                  />
                </>
              )}

              {/* Sculpted Rock Handholds & Footholds protruding left from wallX */}
              {holdYs.map((hy, hIdx) => {
                // Skip Obsession's breakable hold at 860 FT hand reach (rendered interactively by PropsRegistry)
                if (
                  id === "obsession" &&
                  Math.abs(hy - (feetToWorldY(860) - 134)) < 26
                ) {
                  return null;
                }
                const holdW = hIdx % 2 === 0 ? 11 : 8;
                const holdH = hIdx % 3 === 0 ? 9 : 7;
                return (
                  <path
                    key={`hold-${id}-${hIdx}`}
                    d={`M ${xL + 2} ${hy - holdH / 2} L ${xL - holdW} ${hy - 1} L ${xL - holdW + 2} ${hy + holdH / 2} L ${xL + 2} ${hy + holdH / 2 + 1} Z`}
                    fill={theme.envFill}
                    stroke={theme.textMuted}
                    strokeWidth={1.4}
                    strokeLinejoin="round"
                    opacity={0.85}
                  />
                );
              })}

              {/* Subtle vertical rock strata lines inside the pillar */}
              <line
                x1={xL + lane.pillarWidth * 0.48}
                y1={topY + 40}
                x2={xL + lane.pillarWidth * 0.42}
                y2={CLIFF_LAYOUT.baseGroundY - 20}
                stroke={theme.envStroke}
                strokeWidth={1.2}
                strokeDasharray="14 10"
                opacity={0.45}
              />
            </g>
          );
        })}

        {/* Solid Ground Base Floor at 0 FT (baseGroundY = 1980) */}
        <g>
          <rect
            x={140}
            y={CLIFF_LAYOUT.baseGroundY}
            width={800}
            height={220}
            fill={theme.panelBg}
            stroke={theme.envStroke}
            strokeWidth={2}
          />
          <line
            x1={140}
            y1={CLIFF_LAYOUT.baseGroundY}
            x2={940}
            y2={CLIFF_LAYOUT.baseGroundY}
            stroke={theme.textMuted}
            strokeWidth={3}
          />
          <text
            x={540}
            y={CLIFF_LAYOUT.baseGroundY + 34}
            textAnchor="middle"
            fill={theme.textMuted}
            fontFamily={FONTS.hud}
            fontSize={16}
            fontWeight={800}
            letterSpacing="4"
            opacity={0.75}
          >
            BASE CAMP • 0 FT
          </text>
        </g>
      </g>

      {/* ================================================================= */}
      {/* DETERMINISTIC DIAGONAL RAINSTORM STREAKS (Acts 2 - 4)             */}
      {/* ================================================================= */}
      {rainOpacity > 0.01 && (
        <g opacity={rainOpacity} style={{ pointerEvents: "none" }}>
          {Array.from({ length: rainCount }, (_, i) => {
            const seedX = ((i * 197 + 43) % 980) + 50;
            const speed = 26 + (i % 5) * 6;
            const len = 34 + (i % 4) * 14;
            const cycleY = (frame * speed + i * 173) % 2100;
            const y1 = cycleY - 120;
            const x1 = seedX - (cycleY * 0.22) % 220;
            return (
              <line
                key={`rain-${i}`}
                x1={x1}
                y1={y1}
                x2={x1 - len * 0.24}
                y2={y1 + len}
                stroke={theme.textMuted}
                strokeWidth={i % 3 === 0 ? 1.9 : 1.2}
                strokeLinecap="round"
                opacity={0.55 + (i % 3) * 0.15}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
