import React from "react";
import { COLORS, FONTS, resolveAccentHex, type SemanticAccent } from "../../lib/theme";

/**
 * Reusable Clean Borderless Editorial HUD Components
 * Inspired by high-retention viral stickman motivation references:
 * - Zero heavy boxy pill borders around labels/counters
 * - Bold, high-contrast tracked uppercase typography with subtle luminous glow
 * - Inline crimson "OUT" indicator tag option
 */

export const EditorialLabel: React.FC<{
  text: string;
  accent?: SemanticAccent | string;
  size?: number;
  glow?: boolean;
  opacity?: number;
}> = ({ text, accent = "white", size = 30, glow = false, opacity = 1 }) => {
  const color = resolveAccentHex(accent);
  return (
    <span
      style={{
        fontFamily: FONTS.display,
        fontSize: size,
        lineHeight: 1,
        letterSpacing: "0.14em",
        color,
        textTransform: "uppercase",
        opacity,
        textShadow: glow
          ? `0 0 18px ${color}88, 0 2px 10px rgba(0,0,0,0.85)`
          : "0 2px 10px rgba(0,0,0,0.85)",
      }}
    >
      {text}
    </span>
  );
};

export const EditorialMetric: React.FC<{
  valueText: string;
  unit?: string;
  accent?: SemanticAccent | string;
  size?: number;
  glow?: boolean;
  opacity?: number;
}> = ({ valueText, unit, accent = "white", size = 44, glow = false, opacity = 1 }) => {
  const color = resolveAccentHex(accent);
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        gap: 8,
        opacity,
      }}
    >
      <span
        style={{
          fontFamily: FONTS.display,
          fontSize: size,
          lineHeight: 1,
          letterSpacing: "0.04em",
          color,
          fontVariantNumeric: "tabular-nums",
          textShadow: glow
            ? `0 0 22px ${color}99, 0 2px 12px rgba(0,0,0,0.9)`
            : "0 2px 12px rgba(0,0,0,0.9)",
        }}
      >
        {valueText}
      </span>
      {unit && (
        <span
          style={{
            fontFamily: FONTS.hud,
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: "0.16em",
            color: COLORS.textMuted,
            textTransform: "uppercase",
          }}
        >
          {unit}
        </span>
      )}
    </div>
  );
};
