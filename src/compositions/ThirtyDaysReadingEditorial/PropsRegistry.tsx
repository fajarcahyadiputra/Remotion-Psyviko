import React from "react";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";

/**
 * Layer B — 4 Literal Editorial Hero Props (100% useTheme(), zero hardcoded hex):
 *  1. DeskBookProp: Open hardcover book with animated turning page OR closed book with bookmark ribbon
 *  2. FinishedBookStackProp: Physical growing stack of finished books (0 vs 1 vs 9!) with spring drop & compression
 *  3. DeskTimerProp: Minimal 30:00 analog/digital study timer on Discipline's desk
 *  4. StudyDeskLampProp: Classic banker/architect study lamp with warm radial reading cone
 */

// ============================================================================
// 1. Interactive Open / Closed Hardcover Book (flush on surfaceY)
// ============================================================================
export const DeskBookProp: React.FC<{
  x: number;
  surfaceY: number;
  mode: "open" | "closed";
  pageFlipPhase: number;
  accentColor: string;
  compressionPx?: number;
}> = ({
  x,
  surfaceY,
  mode,
  pageFlipPhase,
  accentColor,
  compressionPx = 0,
}) => {
  const theme = useTheme();
  const comp = Math.max(0, Math.min(3.5, compressionPx));
  const baseY = surfaceY + comp * 0.4;

  if (mode === "closed") {
    return (
      <g transform={`translate(${x.toFixed(1)}, ${baseY.toFixed(1)})`}>
        {/* Closed hardcover volume resting flat on surfaceY */}
        <rect
          x={-34}
          y={-15 + comp * 0.4}
          width={68}
          height={15 - comp * 0.4}
          rx={3}
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={2.2}
        />
        {/* Crisp white page block visible on side edge */}
        <line
          x1={-28}
          y1={-7.5}
          x2={28}
          y2={-7.5}
          stroke={theme.canvasBg}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {/* Top cover spine accent */}
        <line
          x1={-32}
          y1={-15 + comp * 0.4}
          x2={32}
          y2={-15 + comp * 0.4}
          stroke={accentColor}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        {/* Terracotta bookmark ribbon draped over front desk edge! */}
        <path
          d="M 10 -6 L 14 14 L 8 10 L 4 15 L 4 -6 Z"
          fill={accentColor}
          stroke={theme.characterStroke}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      </g>
    );
  }

  // Open book with turning page curve driven deterministically by pageFlipPhase (0..1)
  const flipX = 30 - pageFlipPhase * 60;
  const flipLift = Math.sin(pageFlipPhase * Math.PI) * 26;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${baseY.toFixed(1)})`}>
      {/* Dark cover board under open pages */}
      <path
        d="M -42 -2 Q -20 -6 0 -1 Q 20 -6 42 -2 L 42 2 L -42 2 Z"
        fill={accentColor}
        stroke={theme.characterStroke}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Left open page */}
      <path
        d="M -38 -3 Q -19 -14 0 -5 L 0 -1 Q -19 -8 -38 -1 Z"
        fill={theme.canvasBg}
        stroke={theme.characterStroke}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Right open page */}
      <path
        d="M 0 -5 Q 19 -14 38 -3 L 38 -1 Q 19 -8 0 -1 Z"
        fill={theme.canvasBg}
        stroke={theme.characterStroke}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Animated turning page sheet arcing right -> left */}
      {pageFlipPhase > 0.04 && (
        <path
          d={`M 0 -5 Q ${(flipX * 0.55).toFixed(1)} ${(-12 - flipLift).toFixed(1)} ${flipX.toFixed(1)} ${(-6 - flipLift * 0.45).toFixed(1)}`}
          fill="none"
          stroke={theme.characterStroke}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      )}
    </g>
  );
};

// ============================================================================
// 2. Physical Finished Book Stack (0 vs 1 vs 9 Books!)
// ============================================================================
export const FinishedBookStackProp: React.FC<{
  x: number;
  surfaceY: number;
  count: number;
  accentColor: string;
  compressionPx?: number;
  topDropProgress?: number;
}> = ({
  x,
  surfaceY,
  count,
  accentColor,
  compressionPx = 0,
  topDropProgress = 1,
}) => {
  const theme = useTheme();
  if (count <= 0) return null;

  const bookH = 16;
  const comp = Math.max(0, Math.min(3.2, compressionPx));
  const books = Array.from({ length: count }, (_, idx) => idx);

  return (
    <g>
      {books.map((idx) => {
        const isTop = idx === count - 1;
        const dropOffset = isTop ? (1 - topDropProgress) * 34 : 0;
        const w = 48 + ((idx * 7) % 7) - 3;
        const jitterX = ((idx * 13) % 5) - 2;
        const y =
          surfaceY - (idx + 1) * bookH + comp * ((idx + 1) / Math.max(1, count)) - dropOffset;
        const useAccentSpine = idx % 2 === 0 || isTop;

        return (
          <g key={idx}>
            <rect
              x={x - w / 2 + jitterX}
              y={y}
              width={w}
              height={bookH - 1}
              rx={2.5}
              fill={useAccentSpine ? accentColor : theme.envFill}
              fillOpacity={useAccentSpine ? (isTop ? 0.92 : 0.72) : 0.96}
              stroke={theme.characterStroke}
              strokeWidth={2}
            />
            {/* Crisp editorial spine binding bands */}
            <line
              x1={x - w / 2 + jitterX + 9}
              y1={y + 1.5}
              x2={x - w / 2 + jitterX + 9}
              y2={y + bookH - 2.5}
              stroke={useAccentSpine ? theme.canvasBg : theme.envStroke}
              strokeWidth={1.6}
              opacity={0.78}
            />
            <line
              x1={x + w / 2 + jitterX - 9}
              y1={y + 1.5}
              x2={x + w / 2 + jitterX - 9}
              y2={y + bookH - 2.5}
              stroke={useAccentSpine ? theme.canvasBg : theme.envStroke}
              strokeWidth={1.6}
              opacity={0.78}
            />
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// 3. Minimal 30-Minute Desk Timer (Discipline Desk)
// ============================================================================
export const DeskTimerProp: React.FC<{
  x: number;
  surfaceY: number;
  progress: number;
  label: string;
}> = ({ x, surfaceY, progress, label }) => {
  const theme = useTheme();
  const r = 17;
  const cx = x;
  const cy = surfaceY - r - 4;
  const clamped = Math.max(0, Math.min(1, progress));
  const circ = 2 * Math.PI * (r - 4);
  const angle = -Math.PI / 2 + clamped * Math.PI * 2;
  const hx = cx + Math.cos(angle) * (r - 6);
  const hy = cy + Math.sin(angle) * (r - 6);

  return (
    <g>
      {/* Stand base flush on surfaceY */}
      <rect
        x={cx - 12}
        y={surfaceY - 4}
        width={24}
        height={4}
        rx={2}
        fill={theme.characterStroke}
      />
      {/* Timer body */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={theme.canvasBg}
        stroke={theme.characterStroke}
        strokeWidth={2.2}
      />
      {/* Emerald 30-minute arc */}
      <circle
        cx={cx}
        cy={cy}
        r={r - 4}
        fill="none"
        stroke={theme.accentSuccess}
        strokeWidth={3.2}
        strokeDasharray={`${(circ * clamped).toFixed(1)} ${circ.toFixed(1)}`}
        transform={`rotate(-90, ${cx}, ${cy})`}
      />
      {/* Hand needle */}
      <line
        x1={cx}
        y1={cy}
        x2={hx}
        y2={hy}
        stroke={theme.characterStroke}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={2} fill={theme.characterStroke} />
      {/* Tiny crisp tabular-nums readout below/above timer */}
      <text
        x={cx}
        y={cy - r - 7}
        textAnchor="middle"
        fill={theme.accentSuccess}
        fontFamily={FONTS.hud}
        fontSize={12}
        fontWeight={900}
      >
        {label}
      </text>
    </g>
  );
};

// ============================================================================
// 4. Classic Study Desk Lamp with Warm Reading Light Cone
// ============================================================================
export const StudyDeskLampProp: React.FC<{
  x: number;
  surfaceY: number;
  glow: number;
  facing: "left" | "right";
  glowId: string;
}> = ({ x, surfaceY, glow, facing, glowId }) => {
  const theme = useTheme();
  const dir = facing === "right" ? 1 : -1;
  const g = Math.max(0, Math.min(1, glow));

  return (
    <g transform={`translate(${x.toFixed(1)}, ${surfaceY.toFixed(1)})`}>
      <defs>
        <radialGradient id={glowId} cx="50%" cy="20%" r="80%">
          <stop offset="0%" stopColor={theme.accentWarm} stopOpacity={0.34 * g} />
          <stop offset="65%" stopColor={theme.accentWarm} stopOpacity={0.1 * g} />
          <stop offset="100%" stopColor={theme.accentWarm} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Soft Warm Light Pool over Book Surface when Lamp is ON */}
      {g > 0.05 && (
        <polygon
          points={`${dir * 20},-56 ${dir * 96},0 ${dir * -12},0`}
          fill={`url(#${glowId})`}
        />
      )}

      {/* Heavy round base flush on surfaceY */}
      <rect
        x={-11}
        y={-5}
        width={22}
        height={5}
        rx={2.5}
        fill={theme.characterStroke}
      />
      {/* Articulated compact editorial lamp arm */}
      <polyline
        points={`0,-5 ${-dir * 8},-38 ${dir * 8},-60`}
        fill="none"
        stroke={theme.characterStroke}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={-dir * 8} cy={-38} r={2.6} fill={theme.canvasBg} stroke={theme.characterStroke} strokeWidth={1.6} />

      {/* Classic angled editorial lamp shade */}
      <polygon
        points={`${dir * 2},-66 ${dir * 20},-55 ${dir * 15},-44 ${dir * -2},-53`}
        fill={g > 0.2 ? theme.accentWarm : theme.envFill}
        fillOpacity={g > 0.2 ? 0.85 : 1}
        stroke={theme.characterStroke}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </g>
  );
};

// ============================================================================
// 5. Discipline Knowledge Absorption Visual Metaphor (Glowing Lightbulb + Rising Insight Orbs)
// ============================================================================
export const KnowledgeAbsorptionProp: React.FC<{
  headX: number;
  headTopY: number;
  bookX: number;
  surfaceY: number;
  glow: number;
  frame: number;
}> = ({ headX, headTopY, bookX, surfaceY, glow, frame }) => {
  const theme = useTheme();
  const g = Math.max(0, Math.min(1, glow));
  if (g < 0.08) return null;

  const bulbX = headX + 8;
  const bulbY = headTopY - 46;
  const pulse = 0.94 + 0.06 * Math.sin(frame * 0.1);
  const bulbScale = (0.72 + g * 0.34) * pulse;

  return (
    <g>
      <defs>
        <radialGradient id="knowledge-bulb-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.accentSuccess} stopOpacity={0.42 * g} />
          <stop offset="55%" stopColor={theme.accentSuccess} stopOpacity={0.14 * g} />
          <stop offset="100%" stopColor={theme.accentSuccess} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Rising Emerald Insight Orbs floating smoothly FROM book INTO Discipline's mind */}
      {g > 0.22 &&
        [0, 1, 2].map((i) => {
          const cycle = ((frame * 0.016 + i * 0.33) % 1 + 1) % 1;
          const ox =
            bookX + (bulbX - bookX) * cycle + Math.sin(cycle * Math.PI * 2 + i) * 10;
          const oy = surfaceY - 14 + (headTopY + 12 - (surfaceY - 14)) * cycle;
          const op = Math.sin(cycle * Math.PI) * g * 0.85;
          return (
            <circle
              key={`orb-${i}`}
              cx={ox}
              cy={oy}
              r={3.2 + (i % 2) * 1.1}
              fill={theme.accentSuccess}
              opacity={op}
            />
          );
        })}

      {/* Glowing Editorial Emerald Knowledge Lightbulb above Discipline's head */}
      <g
        transform={`translate(${bulbX.toFixed(1)}, ${bulbY.toFixed(1)}) scale(${bulbScale.toFixed(3)})`}
        opacity={Math.min(1, g * 1.15)}
      >
        {/* Warm Emerald clarity halo */}
        <circle cx={0} cy={-4} r={42} fill="url(#knowledge-bulb-halo)" />

        {/* Radiating editorial ink/Emerald rays when knowledge is strong */}
        {g > 0.45 &&
          [-68, -34, 0, 34, 68].map((deg, idx) => {
            const rad = ((deg - 90) * Math.PI) / 180;
            const r1 = 22;
            const r2 = 30 + (idx % 2 === 0 ? 4 : 0);
            return (
              <line
                key={deg}
                x1={Math.cos(rad) * r1}
                y1={-4 + Math.sin(rad) * r1}
                x2={Math.cos(rad) * r2}
                y2={-4 + Math.sin(rad) * r2}
                stroke={theme.accentSuccess}
                strokeWidth={2.6}
                strokeLinecap="round"
                opacity={Math.min(1, (g - 0.35) * 1.5)}
              />
            );
          })}

        {/* Bulb glass silhouette */}
        <path
          d="M -13 -6 A 14 14 0 1 1 13 -6 C 12 2 8 6 7 11 L -7 11 C -8 6 -12 2 -13 -6 Z"
          fill={theme.accentSuccess}
          fillOpacity={0.22 + g * 0.65}
          stroke={theme.characterStroke}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        {/* Crisp filament checkmark inside bulb -> instant "understood / retained"! */}
        <polyline
          points="-5,-4 -1,1 6,-8"
          fill="none"
          stroke={g > 0.65 ? theme.canvasBg : theme.accentSuccess}
          strokeWidth={2.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Screw base */}
        <rect
          x={-6}
          y={11}
          width={12}
          height={6}
          rx={2}
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={2}
        />
      </g>
    </g>
  );
};

// ============================================================================
// 6. Obsession Shallow-Skim Evaporation Wisps (Knowledge drifting away & forgotten!)
// ============================================================================
export const SkimEvaporateProp: React.FC<{
  headX: number;
  headTopY: number;
  intensity: number;
  frame: number;
}> = ({ headX, headTopY, intensity, frame }) => {
  const theme = useTheme();
  const s = Math.max(0, Math.min(1, intensity));
  if (s < 0.08) return null;

  const wisps = [
    { offsetX: -18, phase: 0.0, glyph: "?" },
    { offsetX: 6, phase: 0.36, glyph: "—" },
    { offsetX: -4, phase: 0.68, glyph: "?" },
  ];

  return (
    <g>
      {wisps.map((w, i) => {
        const cycle = ((frame * 0.015 + w.phase) % 1 + 1) % 1;
        const wx = headX + w.offsetX + Math.sin(cycle * Math.PI * 2 + i) * 10;
        const wy = headTopY - 12 - cycle * 66;
        const op = Math.sin(cycle * Math.PI) * s * 0.72;
        return (
          <text
            key={i}
            x={wx}
            y={wy}
            textAnchor="middle"
            fill={theme.textMuted}
            fontFamily={FONTS.hud}
            fontSize={w.glyph === "?" ? 18 : 16}
            fontWeight={900}
            opacity={op}
          >
            {w.glyph}
          </text>
        );
      })}
    </g>
  );
};
