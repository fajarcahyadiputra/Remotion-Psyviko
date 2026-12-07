import React from "react";
import {
  COLORS,
  FONTS,
  resolveAccentHex,
  type SemanticAccent,
} from "../../lib/theme";

export interface TopHUDProps {
  /**
   * Concise 2-4 word mobile-readable status pill (rendered at >= 28px).
   * Pass `null` or empty string whenever the scene already shows a speech bubble
   * or prop text so total on-screen text zones never exceed 2 (Subtitles + 1 visual text).
   */
  label: string | null | undefined;
  /** Semantic neon accent for dot & border (default "white") */
  accent?: SemanticAccent | string;
  /** Font size clamped to minimum 28px for 6-inch mobile readability (default 36px) */
  fontSize?: number;
  /** Explicit hide toggle */
  hidden?: boolean;
}

/**
 * Anti-Text-Overload Top HUD:
 * Renders strictly ONE clean, high-contrast status pill (>= 28px) with zero
 * microscopic sub-labels or multi-column clutter. Returns null when hidden or `label={null}`.
 */
export const TopHUD: React.FC<TopHUDProps> = ({
  label,
  accent = "white",
  fontSize = 36,
  hidden = false,
}) => {
  if (hidden || !label || label.trim().length === 0) {
    return null;
  }

  const safeFontSize = Math.max(28, fontSize);
  const accentHex = resolveAccentHex(accent);

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "10px 26px",
        borderRadius: 10,
        backgroundColor: "rgba(9, 9, 11, 0.88)",
        border: `2px solid ${accentHex}77`,
        boxShadow: `0 0 26px ${accentHex}28, 0 8px 24px rgba(0, 0, 0, 0.72)`,
      }}
    >
      <span
        style={{
          width: 12,
          height: 12,
          borderRadius: "9999px",
          backgroundColor: accentHex,
          boxShadow: `0 0 12px ${accentHex}`,
          flexShrink: 0,
        }}
      />
      <span
        style={{
          fontFamily: FONTS.display,
          fontSize: safeFontSize,
          lineHeight: 1.05,
          letterSpacing: "0.08em",
          color: COLORS.textPrimary,
          textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}
      >
        {label.trim()}
      </span>
    </div>
  );
};
