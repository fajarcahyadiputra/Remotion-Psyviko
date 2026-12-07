import React from "react";
import { AbsoluteFill } from "remotion";
import { SHORTS_SAFE_ZONE } from "../../lib/stageAnchors";
import { COLORS, resolveAccentHex, type SemanticAccent } from "../../lib/theme";
import { BrandWatermark } from "../hud/BrandWatermark";

export interface SafeZoneStageProps {
  /** Primary visual scene content rendered inside the Upper Stage Band (~65% height) */
  children: React.ReactNode;
  /** Optional TopHUD node anchored cleanly inside the top safe margin (y = 180px) */
  topHud?: React.ReactNode;
  /** Optional Subtitle node rendered exclusively inside the Lower Subtitle Band (~35% height) */
  subtitleSlot?: React.ReactNode;
  /** Background color (default Deep Matte Black #09090B) */
  bgColor?: string;
  /** Subtle radial spotlight color behind the upper stage */
  accent?: SemanticAccent | string;
  /** Spotlight intensity 0..1 (default 0.14) */
  spotlightOpacity?: number;
  /** Brand watermark at top safe margin (~y: 122px); pass false to hide */
  watermark?: string | false;
  /**
   * Optional stage scale multiplier inside the Upper Stage Band
   * (default 1.0 when children use STAGE_ANCHORS + Stickman scale 1.32, or pass 1.32 to auto-scale)
   */
  stageScale?: number;
  /** Optional debug safe-zone guides for Remotion Studio inspection */
  showDebugGuides?: boolean;
}

/**
 * Mobile-First YouTube Shorts / TikTok / Reels Safe Zone Layout Container.
 *
 * Enforces strict non-overlapping vertical separation:
 * - Watermark: centered subtly at ~y: 122px (out of Shorts bottom dead zone)
 * - Safe Margins: top >= 180px, bottom >= 420px, left >= 80px, right >= 160px
 * - Upper Stage Band (~65% = 858px): Characters, desks, focal props
 * - Lower Subtitle Band (~35% = 462px): Exclusively reserved for subtitles (zero face/prop overlap)
 */
export const SafeZoneStage: React.FC<SafeZoneStageProps> = ({
  children,
  topHud,
  subtitleSlot,
  bgColor = COLORS.bgBlack,
  accent = "white",
  spotlightOpacity = 0.14,
  watermark = "P S Y V I K O",
  stageScale = 1,
  showDebugGuides = false,
}) => {
  const accentHex = resolveAccentHex(accent);
  const {
    top,
    left,
    width,
    upperStageHeight,
    lowerSubtitleHeight,
    watermarkY,
  } = SHORTS_SAFE_ZONE;

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor, overflow: "hidden" }}>
      {/* Subtle radial spotlight behind the upper stage focal center */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 68% 42% at 46% 36%, ${accentHex}${Math.round(
            spotlightOpacity * 255
          )
            .toString(16)
            .padStart(2, "0")} 0%, transparent 72%)`,
          pointerEvents: "none",
        }}
      />

      {/* Upper Safe-Margin Brand Watermark (~y: 122px, clear of YouTube Shorts bottom UI) */}
      {watermark !== false && (
        <BrandWatermark text={watermark} y={watermarkY} opacity={0.32} />
      )}

      {/* Optional Single-Pill TopHUD inside top safe margin */}
      {topHud && (
        <div
          style={{
            position: "absolute",
            top,
            left,
            width,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 30,
            pointerEvents: "none",
          }}
        >
          {topHud}
        </div>
      )}

      {/* UPPER STAGE BAND (~65% height): Characters, desks, focal props */}
      <div
        style={{
          position: "absolute",
          top,
          left,
          width,
          height: upperStageHeight,
          overflow: "visible",
          zIndex: 10,
          transform: stageScale !== 1 ? `scale(${stageScale})` : undefined,
          transformOrigin: "50% 58%",
          outline: showDebugGuides
            ? "1.5px dashed rgba(245, 158, 11, 0.45)"
            : undefined,
        }}
      >
        {children}
      </div>

      {/* LOWER SUBTITLE BAND (~35% height): Exclusively reserved for subtitles */}
      {subtitleSlot && (
        <div
          style={{
            position: "absolute",
            top: top + upperStageHeight,
            left,
            width,
            height: lowerSubtitleHeight,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 40,
            pointerEvents: "none",
            outline: showDebugGuides
              ? "1.5px dashed rgba(59, 130, 246, 0.45)"
              : undefined,
          }}
        >
          {subtitleSlot}
        </div>
      )}

      {/* Subtle Noir Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 86% 86% at 50% 46%, transparent 54%, rgba(0, 0, 0, 0.68) 100%)",
          pointerEvents: "none",
          zIndex: 45,
        }}
      />
    </AbsoluteFill>
  );
};
