import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  FONTS,
  SAFE_ZONE,
  type SemanticAccent,
} from "../../lib/theme";
import { resolveThemeAccent, type ThemeTone } from "../../lib/themes";
import { computeCameraShake, easing, springPresets } from "../../lib/timing";
import { useTheme } from "../ThemeProvider";

export interface PunchlineOverlayProps {
  /** Frame when punchline slams on screen (should match beat-drop / impact SFX) */
  triggerFrame: number;
  /** Primary top line (e.g. "IDEAS DON'T ROLL.") */
  line1: string;
  /** Secondary highlight punchline (e.g. "MOTION DOES.") */
  line2?: string;
  /** Optional single word/token inside line1 or line2 to highlight in accent color */
  accentWord?: string;
  /** Optional subtle kicker above main text */
  kicker?: string;
  /** Semantic accent color for line2 / accentWord and subtle flash */
  accent?: SemanticAccent | ThemeTone | string;
  /** Target backdrop dim opacity (0..1, default 0.88) */
  backdropOpacity?: number;
  /** Camera shake pixel intensity (default 9) */
  shakeIntensity?: number;
  /** Camera shake decay duration in frames (default 18) */
  shakeDurationFrames?: number;
  /** Optional fade-out range for seamless loop transitions */
  fadeOutStartFrame?: number;
  fadeOutEndFrame?: number;
  /** Optional vertical shift in px (e.g. -90 to frame hero silhouette below punchline) */
  offsetY?: number;
}

const renderHighlightedText = (
  text: string,
  accentWord: string | undefined,
  accentHex: string,
  isLight: boolean
): React.ReactNode => {
  if (!accentWord) return text;
  const idx = text.toUpperCase().indexOf(accentWord.toUpperCase());
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + accentWord.length);
  const after = text.slice(idx + accentWord.length);
  return (
    <>
      {before}
      <span
        style={{
          color: accentHex,
          textShadow: isLight
            ? "none"
            : `0 0 36px ${accentHex}77, 0 10px 30px rgba(0,0,0,0.85)`,
        }}
      >
        {match}
      </span>
      {after}
    </>
  );
};

export const PunchlineOverlay: React.FC<PunchlineOverlayProps> = ({
  triggerFrame,
  line1,
  line2,
  accentWord,
  kicker,
  accent = "amber",
  backdropOpacity = 0.88,
  shakeIntensity = 9,
  shakeDurationFrames = 18,
  fadeOutStartFrame,
  fadeOutEndFrame,
  offsetY = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const isLight = theme.mode === "light";

  const preDimStart = triggerFrame - 18;
  const dimProgress = interpolate(
    frame,
    [preDimStart, triggerFrame],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    }
  );

  const fadeOutMult =
    fadeOutStartFrame !== undefined && fadeOutEndFrame !== undefined
      ? interpolate(frame, [fadeOutStartFrame, fadeOutEndFrame], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeInOutCubic,
        })
      : 1;

  const dimAlpha = dimProgress * backdropOpacity * fadeOutMult;
  const scrimVis = dimProgress * fadeOutMult;
  const rel = frame - triggerFrame;
  const accentHex = resolveThemeAccent(theme, accent);

  const flashOpacity =
    rel >= 0
      ? interpolate(rel, [0, 3], [0.14, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }) * fadeOutMult
      : 0;

  const line1Spring =
    rel >= 0
      ? spring({
          frame: rel,
          fps,
          config: springPresets.punchline,
        })
      : 0;

  const line2Spring =
    rel >= 8
      ? spring({
          frame: rel - 8,
          fps,
          config: springPresets.punchline,
        })
      : 0;

  const shake = computeCameraShake(frame, triggerFrame, {
    intensity: shakeIntensity,
    durationFrames: shakeDurationFrames,
    seed: 909,
  });

  if (frame < preDimStart || fadeOutMult <= 0.001) {
    return null;
  }

  // Adaptive font sizing inside maxWidth: 820px safe zone so 2 balanced lines NEVER wrap to 3 lines
  const line1FontSize =
    line1.length > 28
      ? 52
      : line1.length > 24
        ? 62
        : line1.length > 20
          ? 72
          : line1.length > 16
            ? 80
            : 96;
  const line2FontSize =
    line2 && line2.length > 28
      ? 50
      : line2 && line2.length > 24
        ? 56
        : line2 && line2.length >= 21
          ? 62
          : line2 && line2.length > 16
            ? 80
            : 102;

  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 60 }}>
      {/* Theme-Aware Scrim: Swiss-noir keeps exact legacy gradient; light & blueprint themes use theme.punchlineScrim! */}
      {theme.id === "swiss_noir" ? (
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, rgba(9, 9, 11, ${Math.min(
              0.88,
              dimAlpha + 0.14
            )}) 0%, rgba(9, 9, 11, ${Math.min(
              0.9,
              dimAlpha + 0.18
            )}) 44%, rgba(9, 9, 11, ${Math.max(
              0.18,
              dimAlpha * 0.58
            )}) 64%, rgba(9, 9, 11, ${Math.max(
              0.14,
              dimAlpha * 0.42
            )}) 100%)`,
          }}
        />
      ) : (
        <AbsoluteFill
          style={{
            backgroundColor: theme.punchlineScrim,
            opacity: scrimVis,
          }}
        />
      )}

      {/* Crisp 3-frame Impact Flash */}
      {flashOpacity > 0.001 && (
        <AbsoluteFill
          style={{
            backgroundColor: isLight ? accentHex : theme.punchlineText,
            opacity: isLight ? flashOpacity * 0.5 : flashOpacity,
          }}
        />
      )}

      {/* Punchline Typography strictly bounded in safe width (maxWidth: 820px, centered cleanly) */}
      {rel >= 0 && (
        <div
          style={{
            position: "absolute",
            top: 230,
            bottom: SAFE_ZONE.bottom,
            left: 80,
            width: 820,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: 20,
            opacity: fadeOutMult,
            transform: `translate(${shake.x}px, ${shake.y + offsetY}px) rotate(${shake.rotateDeg}deg)`,
          }}
        >
          {kicker && (
            <div
              style={{
                fontFamily: FONTS.hud,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.26em",
                color: theme.textMuted,
                textTransform: "uppercase",
                opacity: interpolate(rel, [0, 10], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            >
              {kicker}
            </div>
          )}

          {/* Accent horizontal rule */}
          <div
            style={{
              width: `${interpolate(line1Spring, [0, 1], [0, 140])}px`,
              height: 4,
              borderRadius: 9999,
              backgroundColor: accentHex,
              boxShadow: isLight ? undefined : `0 0 18px ${accentHex}`,
            }}
          />

          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: line1FontSize,
              lineHeight: 1.04,
              letterSpacing: line1.length > 26 ? "0.01em" : "0.03em",
              color: theme.punchlineText,
              textTransform: "uppercase",
              maxWidth: 820,
              whiteSpace: line1.length <= 34 ? "nowrap" : "normal",
              textWrap: "balance",
              opacity: interpolate(rel, [0, 5], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              transform: `scale(${interpolate(line1Spring, [0, 1], [1.24, 1])}) translateY(${interpolate(
                line1Spring,
                [0, 1],
                [24, 0]
              )}px)`,
              textShadow: isLight
                ? "0 2px 12px rgba(255, 255, 255, 0.65)"
                : "0 10px 34px rgba(0, 0, 0, 0.85)",
            }}
          >
            {renderHighlightedText(line1, accentWord, accentHex, isLight)}
          </div>

          {line2 && (
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: line2FontSize,
                lineHeight: 1.02,
                letterSpacing: "0.04em",
                color: accentWord ? theme.punchlineText : accentHex,
                textTransform: "uppercase",
                maxWidth: 820,
                whiteSpace: line2.length <= 26 ? "nowrap" : "normal",
                textWrap: line2.length <= 26 ? undefined : "balance",
                opacity: interpolate(rel, [8, 14], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
                transform: `scale(${interpolate(line2Spring, [0, 1], [1.3, 1])}) translateY(${interpolate(
                  line2Spring,
                  [0, 1],
                  [20, 0]
                )}px)`,
                textShadow: isLight
                  ? "none"
                  : accentWord
                    ? "0 10px 34px rgba(0, 0, 0, 0.85)"
                    : `0 0 34px ${accentHex}66, 0 10px 30px rgba(0,0,0,0.85)`,
              }}
            >
              {renderHighlightedText(line2, accentWord, accentHex, isLight)}
            </div>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};
