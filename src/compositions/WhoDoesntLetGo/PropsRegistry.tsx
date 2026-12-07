import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { CLIFF_LAYOUT, feetToWorldY } from "./timeline";

// ============================================================================
// HERO PROP #1: Summit Flag at 1,000 FT (touches Discipline's palm at 0px!)
// ============================================================================
export interface SummitFlagPropProps {
  poleX: number;
  groundY: number;
  touchPulse: number;
}

export const SummitFlagProp: React.FC<SummitFlagPropProps> = ({
  poleX,
  groundY,
  touchPulse,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const poleH = 128;
  const topY = groundY - poleH;

  // Deterministic wind wave on pennant cloth
  const wave1 = Math.sin(frame * 0.16) * 5;
  const wave2 = Math.cos(frame * 0.22) * 4;
  const flagPath = `M ${poleX} ${topY + 4} Q ${poleX + 32} ${topY + 12 + wave1} ${poleX + 68} ${topY + 22 + wave2} Q ${poleX + 34} ${topY + 36 + wave1 * 0.6} ${poleX} ${topY + 44} Z`;

  return (
    <g>
      {/* Subtle glowing beacon behind flag when touched */}
      <circle
        cx={poleX + 12}
        cy={topY + 24}
        r={34 + touchPulse * 24}
        fill={theme.accentSuccess}
        opacity={0.14 + touchPulse * 0.24}
      />

      {/* Base anchor socket flush on summitLedgeY */}
      <rect
        x={poleX - 8}
        y={groundY - 5}
        width={16}
        height={6}
        rx={2}
        fill={theme.textPrimary}
      />

      {/* Crisp Blueprint Flagpole */}
      <line
        x1={poleX}
        y1={groundY}
        x2={poleX}
        y2={topY}
        stroke={theme.textPrimary}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <circle cx={poleX} cy={topY} r={4.5} fill={theme.accentSuccess} />

      {/* Waving Cyan Summit Pennant */}
      <path
        d={flagPath}
        fill={theme.accentSuccess}
        stroke={theme.textPrimary}
        strokeWidth={2}
        strokeLinejoin="round"
      />

      {/* Crisp 1,000 FT Flag Badge */}
      <text
        x={poleX + 10}
        y={topY + 29 + wave1 * 0.35}
        fill={theme.canvasBg}
        fontFamily={FONTS.hud}
        fontSize={12}
        fontWeight={900}
        letterSpacing="0.5"
      >
        1K
      </text>
    </g>
  );
};

// ============================================================================
// HERO PROP #2: Breakable Rock Handhold at 860 FT (Lane 2 — Obsession)
// ============================================================================
export interface BreakableRockHoldPropProps {
  wallX: number;
  holdY: number;
  crackProgress: number;
  breakProgress: number;
  opacity: number;
}

export const BreakableRockHoldProp: React.FC<BreakableRockHoldPropProps> = ({
  wallX,
  holdY,
  crackProgress,
  breakProgress,
  opacity,
}) => {
  const theme = useTheme();
  const isBroken = breakProgress > 0.02;

  // Falling fragments when rock hold snaps!
  const fallY1 = breakProgress * breakProgress * 210;
  const fallY2 = breakProgress * breakProgress * 165;
  const fallY3 = breakProgress * breakProgress * 245;
  const fragAlpha = interpolate(breakProgress, [0, 0.72, 1], [1, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <g opacity={opacity}>
      {/* Fractured socket left behind on wall once broken */}
      {isBroken ? (
        <g>
          <path
            d={`M ${wallX + 2} ${holdY - 12} L ${wallX + 10} ${holdY - 4} L ${wallX + 6} ${holdY + 3} L ${wallX + 12} ${holdY + 11} L ${wallX + 2} ${holdY + 13}`}
            fill={theme.canvasBg}
            stroke={theme.accentDanger}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          {/* 3 Tumbling Rock Shards */}
          {fragAlpha > 0.01 && (
            <g opacity={fragAlpha}>
              <polygon
                points={`${wallX - 14},${holdY - 4 + fallY1} ${wallX - 4},${holdY - 8 + fallY1} ${wallX - 6},${holdY + 4 + fallY1}`}
                fill={theme.envFill}
                stroke={theme.textPrimary}
                strokeWidth={1.6}
                transform={`rotate(${(breakProgress * 220).toFixed(0)} ${wallX - 8} ${holdY + fallY1})`}
              />
              <polygon
                points={`${wallX - 24 - breakProgress * 28},${holdY + 6 + fallY2} ${wallX - 14 - breakProgress * 28},${holdY + 2 + fallY2} ${wallX - 18 - breakProgress * 28},${holdY + 12 + fallY2}`}
                fill={theme.envFill}
                stroke={theme.accentDanger}
                strokeWidth={1.5}
                transform={`rotate(${(-breakProgress * 290).toFixed(0)} ${wallX - 18 - breakProgress * 28} ${holdY + 6 + fallY2})`}
              />
              <polygon
                points={`${wallX - 8 - breakProgress * 14},${holdY + 12 + fallY3} ${wallX + 1 - breakProgress * 14},${holdY + 9 + fallY3} ${wallX - 2 - breakProgress * 14},${holdY + 18 + fallY3}`}
                fill={theme.envFill}
                stroke={theme.textMuted}
                strokeWidth={1.4}
              />
            </g>
          )}
        </g>
      ) : (
        <g>
          {/* Intact prominent hold with glowing crimson stress cracks as Obsession pulls too hard */}
          <path
            d={`M ${wallX + 3} ${holdY - 10} L ${wallX - 15} ${holdY - 3} L ${wallX - 12} ${holdY + 9} L ${wallX + 3} ${holdY + 11} Z`}
            fill={theme.envFill}
            stroke={crackProgress > 0.25 ? theme.accentDanger : theme.textPrimary}
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          {crackProgress > 0.05 && (
            <polyline
              points={`${wallX + 2},${holdY - 9} ${wallX - 4},${holdY - 2} ${wallX + 1},${holdY + 4} ${wallX - 5},${holdY + 10}`}
              fill="none"
              stroke={theme.accentDanger}
              strokeWidth={2.4}
              strokeLinecap="round"
              opacity={crackProgress}
            />
          )}
        </g>
      )}
    </g>
  );
};

// ============================================================================
// HERO PROP #3: Anger Heat Aura & Emotional Fuel Ring (Lane 3 — Anger)
// ============================================================================
export interface AngerHeatAuraPropProps {
  cx: number;
  cy: number;
  wallX: number;
  fuel: number; // 0..1
  visible: boolean;
  opacity: number;
}

export const AngerHeatAuraProp: React.FC<AngerHeatAuraPropProps> = ({
  cx,
  cy,
  wallX,
  fuel,
  visible,
  opacity,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();

  if (!visible || opacity <= 0.01) return null;

  const pulse = 1 + Math.sin(frame * 0.28) * 0.08 * fuel;
  const r = (22 + fuel * 30) * pulse;
  const ringRadius = 21;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, fuel)));

  return (
    <g opacity={opacity}>
      {/* Warm orange rage glow shrinking as fuel drains */}
      {fuel > 0.02 && (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={theme.accentWarm}
          opacity={0.14 + fuel * 0.16}
        />
      )}

      {/* Embedded blueprint circular fuel gauge centered cleanly inside Anger's cliff pillar */}
      <g transform={`translate(${wallX + 28}, ${cy + 6})`}>
        <circle
          cx={0}
          cy={0}
          r={ringRadius}
          fill={theme.hudBg}
          stroke={theme.divider}
          strokeWidth={2.6}
        />
        <circle
          cx={0}
          cy={0}
          r={ringRadius}
          fill="none"
          stroke={fuel > 0.25 ? theme.accentWarm : theme.accentDanger}
          strokeWidth={3.6}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90)"
        />
        <text
          x={0}
          y={4}
          textAnchor="middle"
          fill={fuel > 0.05 ? theme.accentWarm : theme.accentDanger}
          fontFamily={FONTS.hud}
          fontSize={11}
          fontWeight={900}
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {`${Math.round(fuel * 100)}%`}
        </text>
      </g>

      {/* Thin fading steam wisps when emotional fuel hits 0% */}
      {fuel <= 0.08 && (
        <g opacity={0.55}>
          {[0, 1, 2].map((i) => {
            const lift = ((frame * 1.4 + i * 16) % 44);
            const sx = cx - 10 + i * 12 + Math.sin(frame * 0.15 + i) * 5;
            const sy = cy - 42 - lift;
            return (
              <circle
                key={`steam-${i}`}
                cx={sx}
                cy={sy}
                r={4 + i * 1.5}
                fill="none"
                stroke={theme.textMuted}
                strokeWidth={1.6}
                opacity={1 - lift / 44}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};

// ============================================================================
// HERO PROP #4: Dotted Fall Altitude Markers (Act 6 Wide Panorama Payoff)
// ============================================================================
export interface AltitudeFallMarkersPropProps {
  revealOpacity: number;
}

export const AltitudeFallMarkersProp: React.FC<AltitudeFallMarkersPropProps> = ({
  revealOpacity,
}) => {
  const theme = useTheme();
  if (revealOpacity <= 0.01) return null;

  const markers = [
    {
      id: "obsession",
      label: "OBSESSION • 860 FT",
      sub: "SNAPPED",
      wallX: CLIFF_LAYOUT.lanes.obsession.wallX,
      y: feetToWorldY(860),
      color: theme.textMuted,
    },
    {
      id: "anger",
      label: "ANGER • 610 FT",
      sub: "BURNED OUT",
      wallX: CLIFF_LAYOUT.lanes.anger.wallX,
      y: feetToWorldY(610),
      color: theme.accentWarm,
    },
    {
      id: "motivation",
      label: "MOTIVATION • 380 FT",
      sub: "QUIT IN RAIN",
      wallX: CLIFF_LAYOUT.lanes.motivation.wallX,
      y: feetToWorldY(380),
      color: theme.accentDanger,
    },
  ];

  return (
    <g opacity={revealOpacity}>
      {markers.map((m) => {
        const badgeW = 196;
        const badgeX = Math.max(164, Math.min(722, m.wallX - badgeW - 14));
        return (
          <g key={`fall-marker-${m.id}`}>
            {/* Crisp horizontal dotted blueprint leader line */}
            <line
              x1={badgeX + badgeW}
              y1={m.y}
              x2={m.wallX + 52}
              y2={m.y}
              stroke={m.color}
              strokeWidth={2.2}
              strokeDasharray="5 5"
            />
            {/* Exact X mark on the rock face where climber let go */}
            <g transform={`translate(${m.wallX}, ${m.y})`}>
              <circle
                cx={0}
                cy={0}
                r={9}
                fill={theme.canvasBg}
                stroke={m.color}
                strokeWidth={2.4}
              />
              <line x1={-4} y1={-4} x2={4} y2={4} stroke={m.color} strokeWidth={2.2} />
              <line x1={4} y1={-4} x2={-4} y2={4} stroke={m.color} strokeWidth={2.2} />
            </g>

            {/* Clean Editorial Blueprint Tag */}
            <rect
              x={badgeX}
              y={m.y - 24}
              width={badgeW}
              height={46}
              rx={8}
              fill={theme.hudBg}
              stroke={m.color}
              strokeWidth={1.8}
            />
            <text
              x={badgeX + 12}
              y={m.y - 4}
              fill={theme.textPrimary}
              fontFamily={FONTS.hud}
              fontSize={13}
              fontWeight={900}
              letterSpacing="0.5"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {m.label}
            </text>
            <text
              x={badgeX + 12}
              y={m.y + 14}
              fill={m.color}
              fontFamily={FONTS.hud}
              fontSize={12}
              fontWeight={800}
              letterSpacing="1.2"
            >
              {m.sub}
            </text>
          </g>
        );
      })}
    </g>
  );
};
