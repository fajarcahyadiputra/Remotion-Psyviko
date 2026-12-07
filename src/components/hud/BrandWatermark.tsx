import React from "react";
import { FONTS, SAFE_ZONE } from "../../lib/theme";
import { useTheme } from "../ThemeProvider";

export interface BrandWatermarkProps {
  /** Spaced uppercase brand mark (default "P S Y V I K O") */
  text?: string;
  /** Vertical position inside upper safe margin (default ~116px, out of Shorts bottom dead zone) */
  y?: number;
  /** Subtle low opacity so it stays visible without competing with the HUD (default 0.34) */
  opacity?: number;
}

/**
 * Subtle channel watermark anchored in the upper safe margin (~y: 116px),
 * theme-aware via useTheme() (defaults to crisp white in swiss_noir, ink muted in light themes).
 */
export const BrandWatermark: React.FC<BrandWatermarkProps> = ({
  text = "P S Y V I K O",
  y = SAFE_ZONE.watermarkY,
  opacity = 0.34,
}) => {
  const theme = useTheme();
  const isLight = theme.mode === "light";

  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        zIndex: 55,
      }}
    >
      <span
        style={{
          fontFamily: FONTS.hud,
          fontSize: 19,
          fontWeight: 800,
          letterSpacing: "0.34em",
          color: isLight ? theme.textMuted : theme.textPrimary,
          opacity: isLight ? Math.max(0.45, opacity) : opacity,
          textTransform: "uppercase",
          textShadow: isLight ? "none" : "0 2px 10px rgba(0, 0, 0, 0.7)",
        }}
      >
        {text}
      </span>
    </div>
  );
};
