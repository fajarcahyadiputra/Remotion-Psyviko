import React from "react";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { seededRandom } from "../../lib/timing";
import { HILL_LAYOUT } from "./timeline";

/**
 * Layer B — Literal Hero Interactive Props (`editorial_paper`, 100% useTheme(), zero hardcoded hex):
 *  1. LifeBoulderProp: Giant ink-editorial rotating boulder labeled "LIFE" with exact contact shadow
 *  2. AllyTraitTagProp: Crisp editorial trait pill above sprinting allies (DISCIPLINE..COURAGE)
 *  3. FrictionSparksProp: Terracotta heel-skid sparks & bouncing pebbles during Act 2 slip
 *  4. MergeGlowParticlesProp: Warm golden/emerald inner-light absorption aura & particles at Summit
 */

// ============================================================================
// 1. Giant Rotating Editorial "LIFE" Boulder
// ============================================================================
const BOULDER_FACETS = [
  "M -82 -26 L -58 -68 L -10 -86 L 46 -76 L 80 -34 L 86 18 L 62 66 L 12 86 L -44 76 L -80 34 Z",
];

export const LifeBoulderProp: React.FC<{
  contactX: number;
  contactY: number;
  centerX: number;
  centerY: number;
  rotationDeg: number;
  slopeDeg: number;
  opacity: number;
  rainIntensity: number;
  frame: number;
}> = ({
  contactX,
  contactY,
  centerX,
  centerY,
  rotationDeg,
  slopeDeg,
  opacity,
  rainIntensity,
  frame,
}) => {
  const theme = useTheme();
  if (opacity <= 0.01) return null;
  const r = HILL_LAYOUT.boulderRadius;

  return (
    <g opacity={opacity}>
      {/* Slope-aligned Ground ContactShadow right under tangent contact point */}
      <ellipse
        cx={contactX}
        cy={contactY + 2}
        rx={r * 0.62}
        ry={8}
        transform={`rotate(${slopeDeg.toFixed(1)}, ${contactX.toFixed(1)}, ${(contactY + 2).toFixed(1)})`}
        fill={theme.contactShadow}
      />

      {/* Rotating Boulder Body (rock silhouette & hatches roll physically while LIFE stays upright!) */}
      <g transform={`translate(${centerX.toFixed(1)}, ${centerY.toFixed(1)})`}>
        <g transform={`rotate(${rotationDeg.toFixed(1)})`}>
          {/* Main faceted rock silhouette */}
          <path
            d={BOULDER_FACETS[0]}
            fill={theme.envFill}
            stroke={theme.characterStroke}
            strokeWidth={3.6}
            strokeLinejoin="round"
          />
          {/* Lower shaded facet band for print-editorial weight */}
          <path
            d="M -78 32 L -44 74 L 12 84 L 62 64 L 84 18 Q 16 44 -78 32 Z"
            fill={theme.envStroke}
            opacity={0.46}
          />
          {/* Crisp editorial ink cross-hatch & surface rock notch marks */}
          <g stroke={theme.characterStroke} strokeWidth={1.8} opacity={0.4} strokeLinecap="round">
            <line x1={-56} y1={-46} x2={-28} y2={-64} />
            <line x1={-46} y1={-34} x2={-18} y2={-54} />
            <line x1={34} y1={42} x2={60} y2={22} />
            <line x1={22} y1={54} x2={52} y2={34} />
            <circle cx={-48} cy={18} r={4.5} fill={theme.envStroke} stroke="none" />
            <circle cx={46} cy={-26} r={5.5} fill={theme.envStroke} stroke="none" />
          </g>
        </g>

        {/* Bold Editorial Typography "LIFE" gently rocking (±12 deg) so it is ALWAYS upright & readable! */}
        <text
          x={0}
          y={17}
          textAnchor="middle"
          transform={`rotate(${(Math.sin((rotationDeg * Math.PI) / 180) * 12).toFixed(1)})`}
          fill={theme.textPrimary}
          fontFamily={FONTS.display}
          fontSize={52}
          letterSpacing="3"
        >
          LIFE
        </text>
      </g>

      {/* Subtle Rain Splashes bouncing off top of boulder during Act 3 storm */}
      {rainIntensity > 0.25 &&
        [0, 1, 2].map((i) => {
          const p = ((frame * 0.08 + i * 0.33) % 1 + 1) % 1;
          const sx = centerX - 30 + i * 30;
          const sy = centerY - r + 4 - Math.sin(p * Math.PI) * 10;
          return (
            <circle
              key={`splash-${i}`}
              cx={sx}
              cy={sy}
              r={2.2}
              fill={theme.accentInfo}
              opacity={Math.sin(p * Math.PI) * rainIntensity * 0.75}
            />
          );
        })}
    </g>
  );
};

// ============================================================================
// 2. Clean Trait Tag Pill Above Sprinting Inner Ally
// ============================================================================
export const AllyTraitTagProp: React.FC<{
  x: number;
  y: number;
  label: string;
  tone: "info" | "success" | "warm";
  opacity: number;
}> = ({ x, y, label, tone, opacity }) => {
  const theme = useTheme();
  if (opacity <= 0.02) return null;
  const accent =
    tone === "info"
      ? theme.accentInfo
      : tone === "success"
        ? theme.accentSuccess
        : theme.accentWarm;
  const pillW = Math.max(88, label.length * 9.6 + 20);

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${(y - 188).toFixed(1)})`}
      opacity={opacity}
    >
      <rect
        x={-pillW / 2}
        y={-15}
        width={pillW}
        height={24}
        rx={12}
        fill={theme.canvasBg}
        stroke={accent}
        strokeWidth={2}
      />
      <text
        x={0}
        y={1.5}
        textAnchor="middle"
        fill={accent}
        fontFamily={FONTS.hud}
        fontSize={12}
        fontWeight={900}
        letterSpacing="1"
      >
        {label}
      </text>
    </g>
  );
};

// ============================================================================
// 3. Terracotta Slip Skid Friction Sparks & Flying Pebbles (Act 2)
// ============================================================================
export const FrictionSparksProp: React.FC<{
  x: number;
  y: number;
  intensity: number;
  frame: number;
}> = ({ x, y, intensity, frame }) => {
  const theme = useTheme();
  if (intensity <= 0.05) return null;

  return (
    <g opacity={intensity}>
      {/* Terracotta friction skid lines under Hero's heels */}
      <line
        x1={x - 24}
        y1={y + 2}
        x2={x + 14}
        y2={y - 14}
        stroke={theme.accentDanger}
        strokeWidth={3.2}
        strokeLinecap="round"
        opacity={0.78}
      />
      {[0, 1, 2, 3].map((i) => {
        const cycle = ((frame * 0.09 + i * 0.25) % 1 + 1) % 1;
        const px = x - 14 - cycle * (32 + i * 8);
        const py = y - 6 - Math.sin(cycle * Math.PI) * (16 + i * 4);
        return (
          <circle
            key={i}
            cx={px}
            cy={py}
            r={2.8 + (i % 2)}
            fill={i % 2 === 0 ? theme.accentDanger : theme.characterStroke}
            opacity={Math.sin(cycle * Math.PI)}
          />
        );
      })}
    </g>
  );
};

// ============================================================================
// 4. Inner-Self Golden Merge Aura & Absorbed Light Particles (Act 5-6)
// ============================================================================
export const MergeGlowParticlesProp: React.FC<{
  heroX: number;
  heroY: number;
  intensity: number;
  mergingActive: boolean;
  frame: number;
}> = ({ heroX, heroY, intensity, mergingActive, frame }) => {
  const theme = useTheme();
  if (intensity <= 0.02) return null;

  const chestX = heroX;
  const chestY = heroY - 122;
  const pulse = 0.92 + 0.08 * Math.sin(frame * 0.12);

  return (
    <g>
      <defs>
        <radialGradient id="wol-heart-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.accentWarm} stopOpacity={0.72 * intensity} />
          <stop offset="48%" stopColor={theme.accentSuccess} stopOpacity={0.28 * intensity} />
          <stop offset="100%" stopColor={theme.accentWarm} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Calm Warm Radiance Inside Hero's Chest */}
      <circle
        cx={chestX}
        cy={chestY}
        r={(38 + intensity * 18) * pulse}
        fill="url(#wol-heart-glow)"
      />
      <circle
        cx={chestX}
        cy={chestY}
        r={7 * pulse}
        fill={theme.accentWarm}
        opacity={0.75 * intensity}
      />

      {/* Swirling Absorbed Light Particles during Act 5 Summit Embrace */}
      {mergingActive &&
        Array.from({ length: 12 }, (_, i) => {
          const cycle = ((frame * 0.035 + seededRandom(i * 19 + 3)) % 1 + 1) % 1;
          const ang = seededRandom(i * 37 + 9) * Math.PI * 2 + cycle * 2.2;
          const dist = (1 - cycle) * 86;
          const px = chestX + Math.cos(ang) * dist;
          const py = chestY + Math.sin(ang) * dist * 0.72;
          return (
            <circle
              key={`orb-${i}`}
              cx={px}
              cy={py}
              r={3 + (i % 3) * 1.2}
              fill={i % 2 === 0 ? theme.accentWarm : theme.accentSuccess}
              opacity={Math.sin(cycle * Math.PI) * 0.9}
            />
          );
        })}
    </g>
  );
};
