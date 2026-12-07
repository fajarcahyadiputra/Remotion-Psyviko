import React from "react";
import { useCurrentFrame } from "remotion";
import type { Point2D } from "../../components/stickman/StickmanRig";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { RUN_LAYOUT, type TrackId } from "./timeline";

// ============================================================================
// HERO PROP #1: Telemetry Mile Counter Badge (Top-Left inside Safe Zone)
// ============================================================================
export interface MileCounterBadgeProps {
  trackId: TrackId;
  miles: number;
  statusTag: string | null;
  opacity: number;
}

export const MileCounterBadge: React.FC<MileCounterBadgeProps> = ({
  trackId,
  miles,
  statusTag,
  opacity,
}) => {
  const theme = useTheme();
  const layout = RUN_LAYOUT.tracks[trackId];
  const accent =
    trackId === "motivation"
      ? theme.accentWarm
      : trackId === "discipline"
        ? theme.accentInfo
        : theme.accentDanger;

  // Kept strictly inside x >= 76 mobile safe zone!
  const bx = RUN_LAYOUT.cardLeftX + 28;
  const by = layout.cardTopY + 18;

  return (
    <g opacity={opacity}>
      <rect
        x={bx}
        y={by}
        width={284}
        height={72}
        rx={12}
        fill={theme.hudBg}
        stroke={accent}
        strokeWidth={1.8}
      />
      <circle cx={bx + 18} cy={by + 22} r={5} fill={accent} />
      <text
        x={bx + 32}
        y={by + 28}
        fill={theme.textPrimary}
        fontFamily={FONTS.display}
        fontSize={23}
        letterSpacing="1.6"
      >
        {layout.label}
      </text>

      <text
        x={bx + 16}
        y={by + 58}
        fill={accent}
        fontFamily={FONTS.hud}
        fontSize={23}
        fontWeight={900}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {`${miles.toLocaleString("en-US")} MI`}
      </text>

      {statusTag && (
        <g transform={`translate(${bx + 164}, ${by + 39})`}>
          <rect
            x={0}
            y={0}
            width={108}
            height={23}
            rx={6}
            fill={theme.panelBg}
            stroke={accent}
            strokeWidth={1.3}
          />
          <text
            x={54}
            y={15.5}
            textAnchor="middle"
            fill={accent}
            fontFamily={FONTS.hud}
            fontSize={10.5}
            fontWeight={900}
            letterSpacing="0.5"
          >
            {statusTag}
          </text>
        </g>
      )}
    </g>
  );
};

// ============================================================================
// CONTEXTUAL STORY PROPS: Park Bench + Dropped Cap, Daily Goal Post, Obstacles
// ============================================================================
export const MotivationQuitBenchProp: React.FC<{
  benchX: number;
  hipY: number;
  roadY: number;
  showDroppedCap: boolean;
  opacity: number;
}> = ({ benchX, hipY, roadY, showDroppedCap, opacity }) => {
  const theme = useTheme();
  const seatTopY = hipY + 5;
  const legH = Math.max(18, roadY - seatTopY);

  return (
    <g opacity={opacity}>
      {/* Blueprint Roadside Park Bench (backrest + slat seat + grounded steel legs) */}
      <rect
        x={benchX - 42}
        y={seatTopY - 40}
        width={12}
        height={38}
        rx={3}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={1.8}
      />
      <rect
        x={benchX - 40}
        y={seatTopY}
        width={76}
        height={10}
        rx={3}
        fill={theme.envFill}
        stroke={theme.accentWarm}
        strokeWidth={1.8}
      />
      <line
        x1={benchX - 30}
        y1={seatTopY + 10}
        x2={benchX - 32}
        y2={roadY}
        stroke={theme.envStroke}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <line
        x1={benchX + 24}
        y1={seatTopY + 10}
        x2={benchX + 26}
        y2={roadY}
        stroke={theme.envStroke}
        strokeWidth={4}
        strokeLinecap="round"
      />
      {/* Subtle cross brace */}
      <line
        x1={benchX - 30}
        y1={seatTopY + legH * 0.55}
        x2={benchX + 25}
        y2={seatTopY + legH * 0.55}
        stroke={theme.envStroke}
        strokeWidth={2}
      />

      {/* Dropped Orange Sporty Cap resting on asphalt after Motivation quits! */}
      {showDroppedCap && (
        <g transform={`translate(${benchX + 78}, ${roadY - 1})`}>
          <path
            d="M -14 0 Q -12 -13 2 -13 Q 13 -13 14 0 Z"
            fill={theme.accentWarm}
            stroke={theme.characterStroke}
            strokeWidth={1.6}
          />
          <line
            x1={10}
            y1={-1}
            x2={23}
            y2={-2}
            stroke={theme.accentWarm}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
};

export const DisciplineGoalCheckpointProp: React.FC<{
  x: number;
  roadY: number;
  label: string;
  opacity: number;
}> = ({ x, roadY, label, opacity }) => {
  const theme = useTheme();
  const postTopY = roadY - 154;

  return (
    <g opacity={opacity}>
      {/* Glowing Cyan System Checkpoint Pillar */}
      <line
        x1={x}
        y1={roadY}
        x2={x}
        y2={postTopY}
        stroke={theme.accentInfo}
        strokeWidth={3.6}
        strokeLinecap="round"
      />
      <rect
        x={x - 10}
        y={roadY - 5}
        width={20}
        height={6}
        rx={2}
        fill={theme.accentInfo}
      />
      {/* Crisp Daily Quota Banner */}
      <rect
        x={x - 4}
        y={postTopY}
        width={118}
        height={32}
        rx={7}
        fill={theme.hudBg}
        stroke={theme.accentInfo}
        strokeWidth={2}
      />
      <text
        x={x + 55}
        y={postTopY + 21}
        textAnchor="middle"
        fill={theme.accentInfo}
        fontFamily={FONTS.hud}
        fontSize={14}
        fontWeight={900}
        letterSpacing="0.8"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {label}
      </text>
    </g>
  );
};

export const ObsessionObstacleProp: React.FC<{
  x: number;
  roadY: number;
  opacity: number;
}> = ({ x, roadY, opacity }) => {
  const theme = useTheme();
  return (
    <g opacity={opacity} transform={`translate(${x.toFixed(1)}, ${roadY})`}>
      {/* Jagged Cracked Concrete Curb Block causing Day 30 Stumble */}
      <polygon
        points="-24,0 -16,-24 8,-28 24,-10 28,0"
        fill={theme.envFill}
        stroke={theme.accentDanger}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <polyline
        points="-6,-25 -2,-12 5,-8 10,0"
        fill="none"
        stroke={theme.accentDanger}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
};

export const RainPuddleSplashProp: React.FC<{
  x: number;
  roadY: number;
  progress: number;
  opacity: number;
}> = ({ x, roadY, progress, opacity }) => {
  const theme = useTheme();
  if (progress <= 0.01 || progress >= 0.99) return null;
  const alpha = (1 - progress) * opacity;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${roadY})`} opacity={alpha}>
      <ellipse
        cx={0}
        cy={2}
        rx={34 + progress * 32}
        ry={5 + progress * 3}
        fill={theme.accentInfo}
        opacity={0.32}
      />
      {[-34, -18, 0, 18, 34].map((dx, i) => {
        const arcH = (26 + (i % 2) * 16) * Math.sin(progress * Math.PI);
        return (
          <line
            key={`spray-${i}`}
            x1={dx * 0.4}
            y1={0}
            x2={dx * (0.8 + progress * 0.7)}
            y2={-arcH}
            stroke={theme.accentInfo}
            strokeWidth={2.6}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

// ============================================================================
// HERO PROP #2: Athletic Ankle Tape & Strain Pulse (Obsession — Exact FK)
// ============================================================================
export interface AnkleTapeWrapProps {
  frontAnkle: Point2D;
  backAnkle: Point2D;
  frontHand: Point2D;
  strainPulse: number;
  tapeProgress: number;
  holdingTapeRoll: boolean;
  opacity: number;
}

export const AnkleTapeWrap: React.FC<AnkleTapeWrapProps> = ({
  frontAnkle,
  backAnkle,
  frontHand,
  strainPulse,
  tapeProgress,
  holdingTapeRoll,
  opacity,
}) => {
  const theme = useTheme();
  if (opacity <= 0.01) return null;

  return (
    <g opacity={opacity}>
      {/* Safety Red impact strain telemetry on Day 30 & Day 100 */}
      {strainPulse > 0.04 && (
        <g
          transform={`translate(${frontAnkle.x.toFixed(1)}, ${frontAnkle.y.toFixed(1)})`}
          opacity={strainPulse}
        >
          <circle
            cx={0}
            cy={0}
            r={16 + strainPulse * 7}
            fill="none"
            stroke={theme.accentDanger}
            strokeWidth={2.6}
            strokeDasharray="6 5"
          />
          <polyline
            points="-22,-12 -14,-16 -16,-6"
            fill="none"
            stroke={theme.accentDanger}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="22,-10 14,-14 16,-4"
            fill="none"
            stroke={theme.accentDanger}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* White + Safety Red Athletic Ankle Tape Wraps locked 0px on BOTH ankles */}
      {tapeProgress > 0.05 && (
        <>
          {[frontAnkle, backAnkle].map((pt, i) => (
            <g
              key={`ankle-wrap-${i}`}
              transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}
              opacity={tapeProgress}
            >
              <rect
                x={-8}
                y={-10}
                width={16}
                height={18}
                rx={3.5}
                fill={theme.characterStroke}
                stroke={theme.accentDanger}
                strokeWidth={2.2}
              />
              <line
                x1={-6.5}
                y1={-2.5}
                x2={6.5}
                y2={-2.5}
                stroke={theme.accentDanger}
                strokeWidth={2.4}
              />
              <line
                x1={-6.5}
                y1={4}
                x2={6.5}
                y2={4}
                stroke={theme.accentDanger}
                strokeWidth={2.4}
              />
            </g>
          ))}
        </>
      )}

      {/* Detailed Athletic Tape Spool + Unwinding Bandage Ribbon directly from hand to ankle */}
      {holdingTapeRoll && (
        <g>
          <path
            d={`M ${frontHand.x} ${frontHand.y} Q ${(frontHand.x + frontAnkle.x) * 0.5 + 10} ${(frontHand.y + frontAnkle.y) * 0.5} ${frontAnkle.x} ${frontAnkle.y}`}
            fill="none"
            stroke={theme.characterStroke}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle
            cx={frontHand.x}
            cy={frontHand.y}
            r={9.5}
            fill={theme.characterStroke}
            stroke={theme.accentDanger}
            strokeWidth={2.4}
          />
          <circle cx={frontHand.x} cy={frontHand.y} r={3.6} fill={theme.panelBg} />
        </g>
      )}
    </g>
  );
};

// ============================================================================
// HERO PROP #3: Iconic Architectural Heavy Boat Hull ("CARRY THE BOATS"!)
// ============================================================================
export interface OverheadHullBoatProps {
  x: number;
  keelY: number;
  tiltDeg: number;
  isCarriedOverhead: boolean;
  opacity: number;
}

export const OverheadHullBoat: React.FC<OverheadHullBoatProps> = ({
  x,
  keelY,
  tiltDeg,
  isCarriedOverhead,
  opacity,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  if (opacity <= 0.01) return null;

  // When resting on ground: upright hull sitting on bottom keel; when hoisted overhead: inverted military skiff held by bottom gunwales!
  const windOffset = (frame * 5) % 44;

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${keelY.toFixed(1)}) rotate(${tiltDeg.toFixed(2)})`}
      opacity={opacity}
    >
      {/* Heroic warm ambient rim halo */}
      <ellipse
        cx={0}
        cy={-34}
        rx={144}
        ry={38}
        fill={theme.accentWarm}
        opacity={isCarriedOverhead ? 0.16 : 0.08}
      />

      {/* Inverted Heavy Rowing Skiff / Lifeboat Hull: gunwale rail rests at y = 0 directly on palms! */}
      <path
        d="M -134 0 L 138 0 L 154 -14 Q 112 -64 12 -68 L -96 -62 Q -132 -46 -134 0 Z"
        fill={theme.panelBg}
        stroke={theme.characterStroke}
        strokeWidth={3.6}
        strokeLinejoin="round"
      />
      {/* Upper keel ridge accent in bold Signal Orange */}
      <path
        d="M -96 -62 L 12 -68 Q 92 -64 146 -22"
        fill="none"
        stroke={theme.accentWarm}
        strokeWidth={4.2}
        strokeLinecap="round"
      />
      {/* Heavy wooden gunwale grab-rail resting 0px flush on Obsession's hands */}
      <line
        x1={-136}
        y1={0}
        x2={140}
        y2={0}
        stroke={theme.accentWarm}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {/* Sculpted curved wooden/blueprint planking strakes */}
      <path
        d="M -124 -22 Q 10 -34 142 -16"
        fill="none"
        stroke={theme.textMuted}
        strokeWidth={1.8}
        opacity={0.72}
      />
      <path
        d="M -112 -42 Q 10 -50 120 -34"
        fill="none"
        stroke={theme.textMuted}
        strokeWidth={1.6}
        opacity={0.55}
      />
      {/* Structural timber ribs */}
      {[-90, -48, -6, 36, 78, 114].map((rx) => (
        <line
          key={`hull-rib-${rx}`}
          x1={rx}
          y1={-2}
          x2={rx * 0.92}
          y2={rx > 80 ? -36 : -62}
          stroke={theme.envStroke}
          strokeWidth={1.8}
          opacity={0.72}
        />
      ))}

      {/* Upright Readable Blueprint Spec Tag ("350 LBS") */}
      <g transform="translate(-44, -46)">
        <rect
          x={0}
          y={0}
          width={86}
          height={22}
          rx={5}
          fill={theme.hudBg}
          stroke={theme.accentWarm}
          strokeWidth={1.4}
        />
        <text
          x={43}
          y={15}
          textAnchor="middle"
          fill={theme.accentWarm}
          fontFamily={FONTS.hud}
          fontSize={12}
          fontWeight={900}
          letterSpacing="1"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          350 LBS
        </text>
      </g>

      {/* Wind-Whipped Blizzard Snow Streaks streaming off the pointed bow when running! */}
      {isCarriedOverhead && (
        <g opacity={0.62}>
          <line
            x1={154}
            y1={-18}
            x2={154 - 46 - windOffset * 0.6}
            y2={-28}
            stroke={theme.characterStroke}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <line
            x1={142}
            y1={-34}
            x2={142 - 58 + windOffset * 0.4}
            y2={-44}
            stroke={theme.characterStroke}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  );
};

// ============================================================================
// HERO PROP #4: Multi-Depth Weather Particle Layer (Rain & Driving Blizzard)
// ============================================================================
export interface WeatherParticleLayerProps {
  rainIntensity: number;
  blizzardIntensity: number;
}

export const WeatherParticleLayer: React.FC<WeatherParticleLayerProps> = ({
  rainIntensity,
  blizzardIntensity,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();

  if (rainIntensity <= 0.01 && blizzardIntensity <= 0.01) return null;

  const leftX = RUN_LAYOUT.cardLeftX;
  const width = RUN_LAYOUT.cardWidth;
  const topY = RUN_LAYOUT.tracks.motivation.cardTopY;
  const totalH =
    RUN_LAYOUT.tracks.obsession.cardBottomY -
    RUN_LAYOUT.tracks.motivation.cardTopY;

  return (
    <g style={{ pointerEvents: "none" }}>
      {/* Day 100 Heavy Diagonal Rainstorm Sheets */}
      {rainIntensity > 0.01 && (
        <g opacity={rainIntensity * 0.56}>
          {Array.from({ length: 72 }, (_, i) => {
            const rx = leftX + ((i * 157 + 29) % width);
            const speed = 30 + (i % 5) * 7;
            const len = 30 + (i % 4) * 12;
            const ry = topY + ((frame * speed + i * 191) % totalH);
            return (
              <line
                key={`run-rain-${i}`}
                x1={rx}
                y1={ry}
                x2={rx - len * 0.36}
                y2={ry + len}
                stroke={theme.accentInfo}
                strokeWidth={i % 3 === 0 ? 2.0 : 1.2}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}

      {/* Day 365 Multi-Depth Driving Chalk Blizzard Snowflakes */}
      {blizzardIntensity > 0.01 && (
        <g opacity={blizzardIntensity * 0.78}>
          {Array.from({ length: 92 }, (_, i) => {
            const depth = i % 3; // 0 = far, 1 = mid, 2 = near fast flakes!
            const speedX = depth === 2 ? 14 : depth === 1 ? 9 : 5.5;
            const speedY = depth === 2 ? 7.5 : depth === 1 ? 5 : 3;
            const rawX = (i * 139 + 41 - frame * speedX) % width;
            const sx = leftX + (rawX < 0 ? rawX + width : rawX);
            const sy = topY + ((i * 173 + frame * speedY) % totalH);
            const r = depth === 2 ? 3.8 : depth === 1 ? 2.5 : 1.5;
            return (
              <circle
                key={`run-snow-${i}`}
                cx={sx}
                cy={sy}
                r={r}
                fill={theme.characterStroke}
                opacity={depth === 2 ? 0.85 : depth === 1 ? 0.6 : 0.35}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
