import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import type { MindsetRailRaceSceneState } from "./scenes";
import {
  LANE_ORDER,
  metersToRulerX,
  RAIL_LAYOUT,
  type LaneId,
} from "./timeline";

export interface RailEnvironmentProps {
  scene: MindsetRailRaceSceneState;
}

const RULER_MARKS = [0, 25, 50, 75, 100];

const SLEEPER_POSITIONS = Array.from({ length: 24 }, (_, i) => {
  const x = RAIL_LAYOUT.cardLeftX + 26 + i * 40;
  return x;
});

/**
 * Layer A — FourMinersBlueprint-Style 4-Card Architectural Rail Telemetry Set (100% useTheme()):
 *  - 4 large rounded dark-navy blueprint cards (y: 256..1534) matching FourMinersBlueprint.mp4
 *  - Double steel rail beams + evenly spaced steel/timber sleepers grounded at railGroundY
 *  - Subtle ambient warm bay spotlight + glowing milestone markers (25m, 50m, 75m, 100m)
 *  - Minimalist Finish Gate at x=838 (safely inside YouTube Shorts <= 900 safe margin)
 *  - Crisp per-card telemetry header (dot + label top-left; tabular-nums meters + bar + pill top-right)
 *  - Bottom 0m..100m engineering distance ruler (ZERO hardcoded hex literals!)
 */
export const RailEnvironmentSet: React.FC<RailEnvironmentProps> = ({
  scene,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const { cardLeftX, cardRightX, finishGateX, rulerY, lanes } = RAIL_LAYOUT;
  const cardW = cardRightX - cardLeftX;

  const laneAccent = (id: LaneId): string => {
    if (id === "obsession") return theme.accentDanger;
    if (id === "discipline") return theme.accentSuccess;
    if (id === "motivation") return theme.accentWarm;
    return theme.textMuted;
  };

  return (
    <g>
      <defs>
        {/* Soft overhead blueprint bay ambient spotlight */}
        <radialGradient id="rail-bay-lamp" cx="50%" cy="0%" r="75%">
          <stop offset="0%" stopColor={theme.accentWarm} stopOpacity="0.16" />
          <stop offset="55%" stopColor={theme.accentInfo} stopOpacity="0.05" />
          <stop offset="100%" stopColor={theme.canvasBg} stopOpacity="0" />
        </radialGradient>

        {/* Cyan finish breakthrough ambient wash for winning Discipline lane */}
        <linearGradient id="rail-win-wash" x1="100%" y1="50%" x2="0%" y2="50%">
          <stop offset="0%" stopColor={theme.accentSuccess} stopOpacity="0.28" />
          <stop offset="52%" stopColor={theme.accentSuccess} stopOpacity="0.08" />
          <stop offset="100%" stopColor={theme.canvasBg} stopOpacity="0" />
        </linearGradient>

        {LANE_ORDER.map((id) => {
          const lane = lanes[id];
          return (
            <clipPath key={`clip-${id}`} id={`rail-card-clip-${id}`}>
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

      {/* Subtle architectural vertical distance guide lines spanning all 4 bays */}
      {RULER_MARKS.map((m) => {
        const gx = metersToRulerX(m);
        return (
          <line
            key={`guide-${m}`}
            x1={gx}
            y1={lanes.obsession.cardTopY - 8}
            x2={gx}
            y2={rulerY - 8}
            stroke={m === 100 ? theme.accentSuccess : theme.envStroke}
            strokeWidth={m === 100 ? 1.8 : 1}
            strokeDasharray={m === 100 ? "6 6" : "3 9"}
            opacity={m === 100 ? 0.55 : 0.25}
          />
        );
      })}

      {/* 4 Stacked Rounded Blueprint Rail Bay Cards */}
      {LANE_ORDER.map((id, idx) => {
        const lane = lanes[id];
        const state = scene.lanes[id];
        const accent = laneAccent(id);
        const cardH = lane.cardBottomY - lane.cardTopY;
        const winWash =
          id === "discipline" ? state.finishFlagProgress * 0.95 : 0;

        // Subtle warm bay ceiling fixture pulse
        const lampPulse = 0.88 + 0.12 * Math.sin(frame * 0.11 + idx * 1.9);
        const metersText =
          id === "overthinking"
            ? "0.0m"
            : `${Math.round(state.meters)}m`;
        const barFillW = Math.max(0, Math.min(1, state.meters / 100)) * 96;

        return (
          <g key={id} opacity={state.laneOpacity}>
            <g clipPath={`url(#rail-card-clip-${id})`}>
              {/* Base Blueprint Navy Panel Card */}
              <rect
                x={cardLeftX}
                y={lane.cardTopY}
                width={cardW}
                height={cardH}
                fill={theme.panelBg}
              />

              {/* Subtle darker track chamber interior */}
              <rect
                x={cardLeftX}
                y={lane.cardTopY + 52}
                width={cardW}
                height={lane.railGroundY - (lane.cardTopY + 52)}
                fill={theme.canvasBg}
                opacity={0.58}
              />

              {/* Subtle warm ambient overhead light cone (FourMinersBlueprint depth!) */}
              <ellipse
                cx={cardLeftX + 185}
                cy={lane.cardTopY + 62}
                rx={240}
                ry={115}
                fill="url(#rail-bay-lamp)"
                opacity={lampPulse}
              />

              {/* Winning lane cyan glow wash once 100m is reached */}
              {winWash > 0.02 && (
                <rect
                  x={cardLeftX}
                  y={lane.cardTopY}
                  width={cardW}
                  height={cardH}
                  fill="url(#rail-win-wash)"
                  opacity={winWash}
                />
              )}

              {/* Subtle horizontal blueprint drafting mid-line */}
              <line
                x1={cardLeftX + 18}
                y1={lane.cardTopY + 124}
                x2={cardRightX - 18}
                y2={lane.cardTopY + 124}
                stroke={theme.envStroke}
                strokeWidth={1}
                strokeDasharray="6 10"
                opacity={0.28}
              />

              {/* Milestone Posts along track (25m, 50m, 75m) that illuminate as cart passes */}
              {[25, 50, 75].map((m) => {
                const px = metersToRulerX(m);
                const passed = state.meters >= m;
                return (
                  <g key={`post-${id}-${m}`} opacity={passed ? 0.92 : 0.34}>
                    <line
                      x1={px}
                      y1={lane.railGroundY}
                      x2={px}
                      y2={lane.railGroundY - 30}
                      stroke={passed ? accent : theme.envStroke}
                      strokeWidth={passed ? 2.2 : 1.5}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={px}
                      cy={lane.railGroundY - 32}
                      r={passed ? 4 : 2.8}
                      fill={passed ? accent : theme.panelBg}
                      stroke={passed ? accent : theme.envStroke}
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })}

              {/* Finish Gate Post at x = 838 (100m line, safely inside right margin!) */}
              <g>
                <line
                  x1={finishGateX}
                  y1={lane.cardTopY + 62}
                  x2={finishGateX}
                  y2={lane.railGroundY}
                  stroke={
                    state.meters >= 99.5 ? theme.accentSuccess : theme.envStroke
                  }
                  strokeWidth={state.meters >= 99.5 ? 3 : 2}
                  strokeDasharray={state.meters >= 99.5 ? undefined : "5 5"}
                  opacity={state.meters >= 99.5 ? 0.95 : 0.55}
                />
                {/* Vertical finish gate post base */}
                <rect
                  x={finishGateX - 5}
                  y={lane.railGroundY - 8}
                  width={10}
                  height={8}
                  rx={2}
                  fill={
                    state.meters >= 99.5 ? theme.accentSuccess : theme.envStroke
                  }
                />
              </g>

              {/* Sub-rail Ballast Bed below railGroundY */}
              <rect
                x={cardLeftX}
                y={lane.railGroundY}
                width={cardW}
                height={lane.cardBottomY - lane.railGroundY}
                fill={theme.envFill}
                opacity={0.92}
              />

              {/* Evenly spaced rail sleepers beneath the steel rail beam */}
              {SLEEPER_POSITIONS.map((sx, sIdx) => (
                <rect
                  key={sIdx}
                  x={sx}
                  y={lane.railGroundY + 4}
                  width={16}
                  height={8}
                  rx={2}
                  fill={theme.canvasBg}
                  stroke={theme.envStroke}
                  strokeWidth={1}
                  opacity={0.72}
                />
              ))}

              {/* Double Steel Rail Beams (exact top surface = railGroundY!) */}
              <line
                x1={cardLeftX + 12}
                y1={lane.railGroundY + 1}
                x2={cardRightX - 12}
                y2={lane.railGroundY + 1}
                stroke={theme.characterStroke}
                strokeWidth={3}
                opacity={0.85}
              />
              <line
                x1={cardLeftX + 12}
                y1={lane.railGroundY + 6}
                x2={cardRightX - 12}
                y2={lane.railGroundY + 6}
                stroke={theme.envStroke}
                strokeWidth={1.6}
                opacity={0.65}
              />

              {/* Subtle hanging ceiling bulb on left start of each bay */}
              <line
                x1={cardLeftX + 94}
                y1={lane.cardTopY + 52}
                x2={cardLeftX + 94}
                y2={lane.cardTopY + 68}
                stroke={theme.envStroke}
                strokeWidth={1.5}
              />
              <circle
                cx={cardLeftX + 94}
                cy={lane.cardTopY + 71}
                r={3.8}
                fill={theme.accentWarm}
                opacity={0.9 * lampPulse}
              />
            </g>

            {/* Crisp Rounded Blueprint Card Border */}
            <rect
              x={cardLeftX}
              y={lane.cardTopY}
              width={cardW}
              height={cardH}
              rx={16}
              fill="none"
              stroke={state.isFocused ? accent : theme.hudBorder}
              strokeWidth={state.isFocused ? 2.1 : 1.4}
              opacity={state.isFocused ? 0.88 : 0.65}
            />

            {/* Top-Left Compact Archetype Dot + Label (FourMinersBlueprint HUD Grammar) */}
            <circle
              cx={cardLeftX + 28}
              cy={lane.hudLabelY - 6}
              r={6}
              fill={accent}
            />
            <text
              x={cardLeftX + 44}
              y={lane.hudLabelY + 2}
              fill={theme.textPrimary}
              fontFamily={FONTS.display}
              fontSize={24}
              letterSpacing="0.06em"
            >
              {lane.label}
            </text>

            {/* Top-Right Compact Real-Metric Telemetry (inside safe x <= 900!) */}
            <g transform={`translate(718, ${lane.hudLabelY - 18})`}>
              {/* Mini Status Micro-Pill when lane reaches outcome (BURNED OUT / WINNER / STUCK / QUIT) */}
              {state.statusTag && (
                <g transform="translate(-148, 0)">
                  <rect
                    x={0}
                    y={0}
                    width={134}
                    height={24}
                    rx={6}
                    fill={theme.canvasBg}
                    stroke={accent}
                    strokeWidth={1.6}
                  />
                  <text
                    x={67}
                    y={16.5}
                    textAnchor="middle"
                    fill={accent}
                    fontFamily={FONTS.hud}
                    fontWeight={800}
                    fontSize={12.5}
                    letterSpacing="0.08em"
                  >
                    {state.statusTag}
                  </text>
                </g>
              )}

              {/* Tabular-nums Real Distance Readout */}
              <text
                x={68}
                y={18}
                textAnchor="end"
                fill={accent}
                fontFamily={FONTS.hud}
                fontWeight={900}
                fontSize={21}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {metersText}
              </text>

              {/* Compact Horizontal Progress Track */}
              <rect
                x={80}
                y={8}
                width={96}
                height={8}
                rx={4}
                fill={theme.canvasBg}
                stroke={theme.hudBorder}
                strokeWidth={1}
              />
              {barFillW > 0.5 && (
                <rect
                  x={80}
                  y={8}
                  width={barFillW}
                  height={8}
                  rx={4}
                  fill={accent}
                />
              )}
            </g>
          </g>
        );
      })}

      {/* Bottom Engineering Distance Ruler (0m -> 100m, matching FourMinersBlueprint) */}
      <g>
        <line
          x1={metersToRulerX(0)}
          y1={rulerY}
          x2={metersToRulerX(100)}
          y2={rulerY}
          stroke={theme.textMuted}
          strokeWidth={1.6}
          opacity={0.72}
        />
        {RULER_MARKS.map((m) => {
          const rx = metersToRulerX(m);
          return (
            <g key={`ruler-${m}`}>
              <line
                x1={rx}
                y1={rulerY - 6}
                x2={rx}
                y2={rulerY + 6}
                stroke={m === 100 ? theme.accentSuccess : theme.textMuted}
                strokeWidth={m === 100 ? 2.2 : 1.4}
              />
              <text
                x={rx}
                y={rulerY + 23}
                textAnchor="middle"
                fill={m === 100 ? theme.accentSuccess : theme.textMuted}
                fontFamily={FONTS.hud}
                fontWeight={800}
                fontSize={14}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {m}m
              </text>
            </g>
          );
        })}
      </g>
    </g>
  );
};
