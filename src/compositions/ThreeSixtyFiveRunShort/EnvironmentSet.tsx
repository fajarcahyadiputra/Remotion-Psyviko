import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import type { ThreeSixtyFiveRunScene, TrackSceneState } from "./scenes";
import { RUN_LAYOUT, TRACK_ORDER, type TrackId } from "./timeline";

interface CityTrackCardProps {
  trackId: TrackId;
  state: TrackSceneState;
  rainIntensity: number;
  blizzardIntensity: number;
}

/**
 * Cinema-Grade 3-Layer Parallax Blueprint Cityscape (`architect_blueprint`, 0 hardcoded hex):
 *  - Layer 1 (Far Skyline 0.14x): Tall distant architectural spires & rooftop water towers
 *  - Layer 2 (Mid City 0.34x): Detailed facades with warm lit windows + volumetric streetlamp cones!
 *  - Layer 3 (Foreground Road 1.0x): Curb, asphalt dashes, wet rain puddle splash rings, snowdrifts & wind gusts
 */
const CityTrackCard: React.FC<CityTrackCardProps> = ({
  trackId,
  state,
  rainIntensity,
  blizzardIntensity,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const layout = RUN_LAYOUT.tracks[trackId];
  const x = RUN_LAYOUT.cardLeftX;
  const y = layout.cardTopY;
  const w = RUN_LAYOUT.cardWidth;
  const h = layout.cardBottomY - layout.cardTopY;
  const roadY = layout.roadGroundY;

  const trackAccent =
    trackId === "motivation"
      ? theme.accentWarm
      : trackId === "discipline"
        ? theme.accentInfo
        : theme.accentDanger;

  // Far Skyline Layer (0.14x scroll — gives deep cinematic parallax!)
  const farCycleW = 1200;
  const farShift = (state.scrollPx * 0.14) % farCycleW;
  const farSpires = [
    { ox: 40, bw: 96, bh: 248, antenna: true },
    { ox: 170, bw: 132, bh: 204, antenna: false },
    { ox: 340, bw: 86, bh: 266, antenna: true },
    { ox: 480, bw: 148, bh: 222, antenna: false },
    { ox: 670, bw: 108, bh: 256, antenna: true },
    { ox: 830, bw: 138, bh: 214, antenna: false },
    { ox: 1010, bw: 118, bh: 244, antenna: true },
  ];

  // Mid City Buildings (0.34x scroll)
  const midCycleW = 1140;
  const midShift = (state.scrollPx * 0.34) % midCycleW;
  const buildings = [
    { ox: 0, bw: 96, bh: 174 },
    { ox: 114, bw: 74, bh: 132 },
    { ox: 204, bw: 118, bh: 196 },
    { ox: 340, bw: 82, bh: 146 },
    { ox: 438, bw: 106, bh: 184 },
    { ox: 562, bw: 76, bh: 124 },
    { ox: 656, bw: 126, bh: 204 },
    { ox: 798, bw: 88, bh: 156 },
    { ox: 904, bw: 100, bh: 178 },
    { ox: 1020, bw: 104, bh: 148 },
  ];

  // Streetlamps with volumetric warm light cones (0.64x scroll)
  const lampSpacing = 310;
  const lampShift = (state.scrollPx * 0.64) % lampSpacing;

  // Ground-locked asphalt speed dashes (1.0x scroll)
  const dashSpacing = 82;
  const dashShift = state.scrollPx % dashSpacing;

  const clipId = `city-card-clip-${trackId}`;
  const lampGradId = `lamp-cone-${trackId}`;

  return (
    <g opacity={state.trackOpacity}>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={y} width={w} height={h} rx={20} />
        </clipPath>
        <linearGradient id={lampGradId} x1="0" y1="0" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={theme.accentWarm}
            stopOpacity={0.26 * state.lampGlow}
          />
          <stop
            offset="100%"
            stopColor={theme.accentWarm}
            stopOpacity={0}
          />
        </linearGradient>
      </defs>

      {/* Card Blueprint Surface Frame */}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={20}
        fill={theme.panelBg}
        stroke={state.trackOpacity > 0.8 ? trackAccent : theme.hudBorder}
        strokeWidth={state.trackOpacity > 0.8 ? 2.2 : 1.5}
      />

      <g clipPath={`url(#${clipId})`}>
        {/* Subtle Atmospheric Sky Gradient Tint per Weather Mode */}
        {(rainIntensity > 0.02 || blizzardIntensity > 0.02) && (
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            fill={blizzardIntensity > 0.1 ? theme.textPrimary : theme.accentInfo}
            opacity={blizzardIntensity * 0.09 + rainIntensity * 0.07}
          />
        )}

        {/* Rolling Storm Clouds across upper card sky during Day 100 Rain & Day 365 Blizzard */}
        {(rainIntensity > 0.05 || blizzardIntensity > 0.05) && (
          <g opacity={Math.max(rainIntensity, blizzardIntensity) * 0.14}>
            {[0, 1, 2, 3].map((ci) => {
              const cx = x + ((ci * 320 - frame * 1.4) % (w + 260) + (w + 260)) % (w + 260) - 100;
              return (
                <ellipse
                  key={`cloud-${trackId}-${ci}`}
                  cx={cx}
                  cy={y + 24 + (ci % 2) * 14}
                  rx={140}
                  ry={34}
                  fill={blizzardIntensity > 0.1 ? theme.textMuted : theme.canvasBg}
                />
              );
            })}
          </g>
        )}

        {/* Subtle Blueprint Drafting Horizon Ticks along top edge */}
        <line
          x1={x + 20}
          y1={roadY - 220}
          x2={x + w - 20}
          y2={roadY - 220}
          stroke={theme.divider}
          strokeWidth={1}
          strokeDasharray="4 10"
          opacity={0.3}
        />

        {/* LAYER 1: Far Distant Architectural Skyline (0.14x parallax) */}
        <g opacity={0.34}>
          {[0, 1].map((tile) =>
            farSpires.map((s, sIdx) => {
              const sx = x + s.ox + tile * farCycleW - farShift;
              if (sx + s.bw < x - 20 || sx > x + w + 20) return null;
              const sy = roadY - 14 - s.bh;
              return (
                <g key={`far-${trackId}-${tile}-${sIdx}`}>
                  <rect
                    x={sx}
                    y={sy}
                    width={s.bw}
                    height={s.bh}
                    fill={theme.canvasBg}
                    stroke={theme.envStroke}
                    strokeWidth={1.1}
                  />
                  {s.antenna && (
                    <line
                      x1={sx + s.bw * 0.5}
                      y1={sy}
                      x2={sx + s.bw * 0.5}
                      y2={sy - 24}
                      stroke={theme.envStroke}
                      strokeWidth={1.2}
                    />
                  )}
                </g>
              );
            })
          )}
        </g>

        {/* LAYER 2: Mid-Ground City Buildings with Warm Windows (0.34x parallax) */}
        {[0, 1].map((tile) =>
          buildings.map((b, bIdx) => {
            const bx = x + b.ox + tile * midCycleW - midShift;
            if (bx + b.bw < x - 20 || bx > x + w + 20) return null;
            const by = roadY - 14 - b.bh;
            return (
              <g key={`bldg-${trackId}-${tile}-${bIdx}`}>
                <rect
                  x={bx}
                  y={by}
                  width={b.bw}
                  height={b.bh}
                  fill={theme.envFill}
                  stroke={theme.envStroke}
                  strokeWidth={1.5}
                />
                {/* Crisp snow cap on building roofs during Day 365 Blizzard! */}
                {blizzardIntensity > 0.08 && (
                  <rect
                    x={bx - 1}
                    y={by - 3}
                    width={b.bw + 2}
                    height={5}
                    rx={2}
                    fill={theme.characterStroke}
                    opacity={blizzardIntensity * 0.42}
                  />
                )}
                {/* Deterministic illuminated apartment windows */}
                {[0, 1, 2, 3].map((row) =>
                  [0, 1, 2].map((col) => {
                    const hash =
                      (bIdx * 7 + row * 13 + col * 5 + trackId.length) % 6;
                    if (hash === 0 || hash === 4) return null;
                    const wx = bx + 12 + col * Math.floor((b.bw - 24) / 3);
                    const wy = by + 16 + row * 32;
                    if (wy + 16 > roadY - 26 || wx + 12 > bx + b.bw - 8) {
                      return null;
                    }
                    return (
                      <rect
                        key={`win-${row}-${col}`}
                        x={wx}
                        y={wy}
                        width={11}
                        height={15}
                        rx={1.5}
                        fill={
                          hash === 1 ? theme.accentWarm : theme.textMuted
                        }
                        opacity={
                          hash === 1
                            ? 0.36 * state.lampGlow
                            : 0.16
                        }
                      />
                    );
                  })
                )}
              </g>
            );
          })
        )}

        {/* Volumetric Streetlamps + Warm Light Cones (0.64x parallax) */}
        {Array.from({ length: 5 }, (_, i) => {
          const lx = x + i * lampSpacing - lampShift + 140;
          if (lx < x - 60 || lx > x + w + 60) return null;
          const poleTopY = roadY - 210;
          const bulbX = lx + 20;
          const bulbY = poleTopY + 10;
          return (
            <g key={`lamp-${trackId}-${i}`} opacity={0.9}>
              {/* Volumetric light cone pooling onto the street */}
              {state.lampGlow > 0.05 && (
                <polygon
                  points={`${bulbX - 6},${bulbY + 4} ${bulbX + 6},${bulbY + 4} ${bulbX + 76},${roadY} ${bulbX - 76},${roadY}`}
                  fill={`url(#${lampGradId})`}
                />
              )}
              <circle
                cx={bulbX}
                cy={bulbY}
                r={28}
                fill={theme.accentWarm}
                opacity={0.14 * state.lampGlow}
              />
              <line
                x1={lx}
                y1={roadY - 14}
                x2={lx}
                y2={poleTopY}
                stroke={theme.envStroke}
                strokeWidth={3.2}
                strokeLinecap="round"
              />
              <polyline
                points={`${lx},${poleTopY} ${bulbX},${poleTopY} ${bulbX},${bulbY}`}
                fill="none"
                stroke={theme.envStroke}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
              <circle
                cx={bulbX}
                cy={bulbY + 1}
                r={4.2}
                fill={state.lampGlow > 0.4 ? theme.accentWarm : theme.textMuted}
              />
            </g>
          );
        })}

        {/* Sweeping Blizzard Wind Gust Splines (Day 365) */}
        {blizzardIntensity > 0.1 && (
          <g opacity={blizzardIntensity * 0.28}>
            {[0, 1, 2].map((wi) => {
              const wy = y + 105 + wi * 88;
              const wx =
                x +
                w -
                ((frame * (11 + wi * 3) + wi * 290) % (w + 340)) +
                160;
              return (
                <path
                  key={`gust-${trackId}-${wi}`}
                  d={`M ${wx} ${wy} Q ${wx - 90} ${wy - 14} ${wx - 180} ${wy} T ${wx - 320} ${wy - 6}`}
                  fill="none"
                  stroke={theme.characterStroke}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeDasharray="60 18 24 14"
                />
              );
            })}
          </g>
        )}

        {/* Sidewalk Curbstone Band */}
        <rect
          x={x}
          y={roadY - 14}
          width={w}
          height={14}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={1.4}
        />

        {/* Sculpted Snowdrifts along Sidewalk on Day 365 */}
        {blizzardIntensity > 0.05 && (
          <path
            d={`M ${x} ${roadY - 12} Q ${x + 140} ${roadY - 24} ${x + 290} ${roadY - 13} T ${x + 620} ${roadY - 18} T ${x + w} ${roadY - 12} L ${x + w} ${roadY} L ${x} ${roadY} Z`}
            fill={theme.characterStroke}
            opacity={blizzardIntensity * 0.28}
          />
        )}

        {/* Asphalt Road Surface & High-Contrast Accent Road Line */}
        <rect
          x={x}
          y={roadY}
          width={w}
          height={layout.cardBottomY - roadY}
          fill={theme.canvasBg}
        />
        <line
          x1={x}
          y1={roadY}
          x2={x + w}
          y2={roadY}
          stroke={trackAccent}
          strokeWidth={2.8}
          opacity={0.85}
        />

        {/* Animated Wet Asphalt Rain Splash Ripples during Day 100 Rainstorm */}
        {rainIntensity > 0.08 && (
          <g opacity={rainIntensity * 0.52}>
            {[0, 1, 2, 3, 4, 5].map((ri) => {
              const local = (frame * 1.4 + ri * 17) % 24;
              const p = local / 24;
              const rx = x + 90 + ((ri * 163 + Math.floor(frame / 24) * 71) % (w - 180));
              const ry = roadY + 12 + (ri % 3) * 10;
              return (
                <ellipse
                  key={`splash-${trackId}-${ri}`}
                  cx={rx}
                  cy={ry}
                  rx={4 + p * 14}
                  ry={1.5 + p * 3.5}
                  fill="none"
                  stroke={theme.accentInfo}
                  strokeWidth={1.3}
                  opacity={1 - p}
                />
              );
            })}
          </g>
        )}

        {/* Ground-Locked Road Dashes */}
        {Array.from({ length: 15 }, (_, i) => {
          const dx = x + i * dashSpacing - dashShift;
          return (
            <line
              key={`dash-${trackId}-${i}`}
              x1={dx}
              y1={roadY + 24}
              x2={dx + 38}
              y2={roadY + 24}
              stroke={theme.textMuted}
              strokeWidth={2.6}
              strokeLinecap="round"
              opacity={0.34}
            />
          );
        })}
      </g>
    </g>
  );
};

interface CityEnvironmentSetProps {
  scene: ThreeSixtyFiveRunScene;
}

export const CityEnvironmentSet: React.FC<CityEnvironmentSetProps> = ({
  scene,
}) => {
  return (
    <g>
      {TRACK_ORDER.map((id) => (
        <CityTrackCard
          key={`track-env-${id}`}
          trackId={id}
          state={scene.tracks[id]}
          rainIntensity={scene.rainIntensity}
          blizzardIntensity={scene.blizzardIntensity}
        />
      ))}
    </g>
  );
};
