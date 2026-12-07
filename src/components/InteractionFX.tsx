import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS } from "../lib/theme";
import { resolveThemeAccent, type ThemeTone } from "../lib/themes";
import { easing } from "../lib/timing";
import { useTheme } from "./ThemeProvider";

// Re-export existing InteractiveFX primitives for single-point ergonomics
export {
  BreathRing,
  DeltaPopup,
  FocusSpotlight,
  ImpactBurst,
  StrainGauge,
} from "./fx/InteractiveFX";

// ============================================================================
// 1. TapRipple — 2 concentric rings expanding & fading in 18-24f on tap/press
// ============================================================================
export interface TapRippleProps {
  x: number;
  y: number;
  triggerFrame: number;
  /** Lifespan in frames (18..24 recommended, default 22) */
  durationFrames?: number;
  tone?: ThemeTone;
  maxRadius?: number;
  exitOpacity?: number;
}

export const TapRipple: React.FC<TapRippleProps> = ({
  x,
  y,
  triggerFrame,
  durationFrames = 22,
  tone = "info",
  maxRadius = 38,
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const local = frame - triggerFrame;
  const safeExit = Math.max(0, Math.min(1, exitOpacity));

  if (local < 0 || local > durationFrames || safeExit <= 0.005) {
    return null;
  }

  const strokeColor = resolveThemeAccent(theme, tone);
  const p1 = interpolate(local, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const p2 = interpolate(local, [4, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`} opacity={safeExit}>
      <circle
        cx={0}
        cy={0}
        r={8 + p1 * maxRadius}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2.8 * (1 - p1 * 0.5)}
        opacity={(1 - p1) * 0.9}
      />
      {local >= 4 && (
        <circle
          cx={0}
          cy={0}
          r={6 + p2 * (maxRadius * 0.72)}
          fill="none"
          stroke={strokeColor}
          strokeWidth={2 * (1 - p2 * 0.45)}
          opacity={(1 - p2) * 0.7}
        />
      )}
    </g>
  );
};

// ============================================================================
// 2. FloatingDelta — Concise label rising 28px & fading cleanly over 45-55f
// ============================================================================
export interface FloatingDeltaProps {
  /** Short label (e.g. "-$30", "+$50", "+1 DAY", "TAP!") */
  text: string;
  x: number;
  y: number;
  triggerFrame: number;
  /** Lifespan in frames (45..55 recommended, default 48) */
  durationFrames?: number;
  /** Vertical rise distance in px (default 28) */
  risePx?: number;
  tone?: "danger" | "success" | "info" | "warm" | "neutral";
  fontSize?: number;
  asSvg?: boolean;
  exitOpacity?: number;
}

export const FloatingDelta: React.FC<FloatingDeltaProps> = ({
  text,
  x,
  y,
  triggerFrame,
  durationFrames = 48,
  risePx = 28,
  tone = "neutral",
  fontSize = 22,
  asSvg = true,
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const local = frame - triggerFrame;
  const safeExit = Math.max(0, Math.min(1, exitOpacity));

  if (local < 0 || local > durationFrames || safeExit <= 0.005) {
    return null;
  }

  const color = resolveThemeAccent(theme, tone);
  const pop = spring({
    frame: local,
    fps,
    config: { damping: 14, stiffness: 250, mass: 0.75 },
  });

  const fadeStart = Math.max(12, durationFrames - 16);
  const alpha =
    interpolate(local, [0, 5, fadeStart, durationFrames], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) * safeExit;

  const dy =
    interpolate(pop, [0, 1], [8, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) -
    interpolate(local, [0, durationFrames], [0, risePx], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  const scale = interpolate(pop, [0, 1], [0.82, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (asSvg) {
    return (
      <g
        transform={`translate(${x.toFixed(1)}, ${(y + dy).toFixed(1)}) scale(${scale.toFixed(3)})`}
        opacity={alpha}
      >
        <text
          x={0}
          y={0}
          textAnchor="middle"
          fill={color}
          fontFamily={FONTS.hud}
          fontSize={fontSize}
          fontWeight={900}
          letterSpacing="1.2"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {text}
        </text>
      </g>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + dy,
        transform: `translate(-50%, -50%) scale(${scale.toFixed(3)})`,
        opacity: alpha,
        pointerEvents: "none",
        whiteSpace: "nowrap",
        fontFamily: FONTS.hud,
        fontSize,
        fontWeight: 900,
        letterSpacing: "0.06em",
        fontVariantNumeric: "tabular-nums",
        color,
      }}
    >
      {text}
    </div>
  );
};

// ============================================================================
// 3. MotionLines — 3-5 sharp speed streaks trailing fast limb/body actions (4-6f)
// ============================================================================
export interface MotionLinesProps {
  x: number;
  y: number;
  triggerFrame: number;
  /** Direction angle in degrees (0 = pointing right, 180 = left, -90 = up) */
  angleDeg?: number;
  /** Number of crisp speed lines (3..5, default 4) */
  count?: 3 | 4 | 5;
  /** Brief crisp lifespan in frames (4..6 recommended, default 5) */
  durationFrames?: number;
  length?: number;
  tone?: ThemeTone;
  exitOpacity?: number;
}

export const MotionLines: React.FC<MotionLinesProps> = ({
  x,
  y,
  triggerFrame,
  angleDeg = 0,
  count = 4,
  durationFrames = 5,
  length = 42,
  tone = "neutral",
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const local = frame - triggerFrame;
  const safeExit = Math.max(0, Math.min(1, exitOpacity));

  if (local < 0 || local > durationFrames || safeExit <= 0.005) {
    return null;
  }

  const p = interpolate(local, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const alpha = (1 - p * 0.85) * 0.85 * safeExit;
  const strokeColor = resolveThemeAccent(theme, tone);

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`}
      opacity={alpha}
    >
      {Array.from({ length: count }, (_, i) => {
        const spread = (i - (count - 1) / 2) * 11;
        const lineLen = length * (i % 2 === 0 ? 1 : 0.72) * (1 - p * 0.35);
        const startX = -p * 14 - (i % 2) * 8;
        return (
          <line
            key={i}
            x1={startX}
            y1={spread}
            x2={startX - lineLen}
            y2={spread}
            stroke={strokeColor}
            strokeWidth={2.4 * (1 - p * 0.3)}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};
