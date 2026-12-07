import React from "react";
import { interpolate, spring } from "remotion";
import { COLORS, FONTS, resolveAccentHex, type SemanticAccent } from "../../lib/theme";
import { easing } from "../../lib/timing";

export interface ImpactRingProps {
  frame: number;
  triggerFrame: number;
  x: number;
  y: number;
  accent?: SemanticAccent | string;
  maxRadius?: number;
  durationFrames?: number;
  rayCount?: number;
}

/**
 * Crisp minimalist shockwave ring + radial burst rays for prop slams,
 * chain locks, step climbs, and breakthroughs (pure SVG, zero CSS).
 */
export const ImpactRing: React.FC<ImpactRingProps> = ({
  frame,
  triggerFrame,
  x,
  y,
  accent = "white",
  maxRadius = 68,
  durationFrames = 18,
  rayCount = 6,
}) => {
  const rel = frame - triggerFrame;
  if (rel < 0 || rel > durationFrames) return null;

  const p = interpolate(rel, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  const opacity = interpolate(p, [0, 0.2, 1], [0.95, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const color = resolveAccentHex(accent);
  const r = 10 + p * maxRadius;

  return (
    <g transform={`translate(${x}, ${y})`} opacity={opacity}>
      <circle
        cx={0}
        cy={0}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={Math.max(1, 3.8 * (1 - p))}
      />
      {Array.from({ length: rayCount }, (_, i) => {
        const angle = (i / rayCount) * Math.PI * 2 - Math.PI / 2;
        const r1 = r * 0.72;
        const r2 = r * 1.18;
        return (
          <line
            key={i}
            x1={Math.cos(angle) * r1}
            y1={Math.sin(angle) * r1}
            x2={Math.cos(angle) * r2}
            y2={Math.sin(angle) * r2}
            stroke={color}
            strokeWidth={Math.max(1, 3 * (1 - p))}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};

export interface FloatingDeltaProps {
  frame: number;
  fps: number;
  triggerFrame: number;
  x: number;
  y: number;
  text: string;
  accent?: SemanticAccent | string;
  durationFrames?: number;
  risePx?: number;
  fontSize?: number;
}

/**
 * Animated floating numeric/action pop-up (e.g. "-$12K", "+$80K", "LOCKED")
 * that springs cleanly upward from an interaction point and fades out.
 */
export const FloatingDelta: React.FC<FloatingDeltaProps> = ({
  frame,
  fps,
  triggerFrame,
  x,
  y,
  text,
  accent = "amber",
  durationFrames = 48,
  risePx = 68,
  fontSize = 32,
}) => {
  const rel = frame - triggerFrame;
  if (rel < 0 || rel > durationFrames) return null;

  const pop = spring({
    frame: rel,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.75 },
  });

  const rise = interpolate(rel, [0, durationFrames], [0, risePx], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  const opacity = interpolate(
    rel,
    [0, 5, durationFrames - 14, durationFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const scale = interpolate(pop, [0, 1], [0.6, 1]);
  const color = resolveAccentHex(accent);

  return (
    <g
      transform={`translate(${x}, ${y - rise}) scale(${scale})`}
      opacity={opacity}
    >
      <text
        x={0}
        y={0}
        textAnchor="middle"
        fill={color}
        fontFamily={FONTS.display}
        fontSize={fontSize}
        letterSpacing="1.5"
        style={{
          fontVariantNumeric: "tabular-nums",
          filter: `drop-shadow(0 0 12px ${color}88)`,
        }}
      >
        {text}
      </text>
    </g>
  );
};

export interface EmotionLinesProps {
  frame: number;
  x: number;
  y: number;
  kind: "sweat" | "effort" | "spark";
  accent?: SemanticAccent | string;
  opacity?: number;
}

/**
 * Minimalist manga/motion-graphics micro-cues near a character's head
 * (panicked sweat drop, pushing effort ticks, or breakthrough spark).
 */
export const EmotionLines: React.FC<EmotionLinesProps> = ({
  frame,
  x,
  y,
  kind,
  accent = "white",
  opacity = 1,
}) => {
  if (opacity <= 0.02) return null;
  const color = resolveAccentHex(accent);
  const pulse = Math.sin(frame * 0.25);

  if (kind === "sweat") {
    const dropPhase = (frame % 26) / 26;
    const dy = dropPhase * 22;
    const dropAlpha = Math.sin(dropPhase * Math.PI) * opacity;
    return (
      <g transform={`translate(${x}, ${y + dy})`} opacity={dropAlpha}>
        <path
          d="M 0 -8 Q 6 2 0 8 Q -6 2 0 -8 Z"
          fill={COLORS.coldBlue}
          stroke={COLORS.textPrimary}
          strokeWidth={1.2}
        />
      </g>
    );
  }

  if (kind === "effort") {
    const jitter = pulse * 2.5;
    return (
      <g
        transform={`translate(${x}, ${y})`}
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
        opacity={opacity * (0.65 + 0.35 * Math.abs(pulse))}
      >
        <line x1={-16 - jitter} y1={-14} x2={-26 - jitter} y2={-22} />
        <line x1={-4} y1={-22 - jitter} x2={-6} y2={-34 - jitter} />
        <line x1={12 + jitter} y1={-16} x2={22 + jitter} y2={-24} />
      </g>
    );
  }

  // "spark" — 4-point minimalist breakthrough star
  const s = 0.8 + 0.25 * Math.abs(pulse);
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${s})`}
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      opacity={opacity}
    >
      <line x1={-12} y1={0} x2={12} y2={0} />
      <line x1={0} y1={-12} x2={0} y2={12} />
    </g>
  );
};
