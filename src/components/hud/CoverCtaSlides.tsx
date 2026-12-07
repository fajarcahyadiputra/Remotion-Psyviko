import React from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import { COLORS, FONTS, resolveAccentHex, type SemanticAccent } from "../../lib/theme";
import { easing, springPresets } from "../../lib/timing";
import { BrandWatermark } from "./BrandWatermark";

/**
 * Swiss-Minimalist Noir Cover Slide (Thumbnail-ready at localFrame = 0 with opacity: 1!).
 * Strictly bounded inside 9:16 mobile safe zone (x: 80-900px, y: 230-1600px).
 */
export const CoverSlide: React.FC<{
  localFrame: number;
  durationFrames: number;
  kicker: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  accent: SemanticAccent;
  watermarkText?: string;
}> = ({
  localFrame,
  durationFrames,
  kicker,
  title,
  subtitle,
  badgeText = "",
  accent,
  watermarkText = "P S Y V I K O",
}) => {
  const accentHex = resolveAccentHex(accent);
  const exitFrames = Math.min(12, Math.max(2, Math.round(durationFrames * 0.28)));
  const exitStart = Math.max(0, durationFrames - exitFrames);

  // Instant opacity: 1 at f0 so Frame 0 works as a sharp Shorts/TikTok/Reels cover thumbnail!
  const exitOpacity = interpolate(
    localFrame,
    [exitStart, durationFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );
  const exitScale = interpolate(
    localFrame,
    [exitStart, durationFrames],
    [1, 1.04],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInCubic,
    }
  );
  const progressRatio = interpolate(localFrame, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const titleFontSize =
    title.length > 30 ? 64 : title.length > 22 ? 78 : title.length > 16 ? 90 : 104;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgBlack,
        opacity: exitOpacity,
        zIndex: 80,
        pointerEvents: "none",
      }}
    >
      {/* Subtle localized editorial radial warmth behind center cover typography */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 46% 48%, ${accentHex}22 0%, rgba(9, 9, 11, 0) 58%)`,
        }}
      />

      <BrandWatermark text={watermarkText} />

      {/* Strict Mobile Safe Zone Container (left: 80, width: 820 -> x: 80..900) */}
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 230,
          width: 820,
          height: 1370,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 28,
          transform: `scale(${exitScale.toFixed(4)})`,
        }}
      >
        {/* Optional Badge + Kicker Row */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {badgeText && (
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: "0.14em",
                color: COLORS.bgBlack,
                backgroundColor: accentHex,
                padding: "6px 14px",
                borderRadius: 9999,
                textTransform: "uppercase",
              }}
            >
              {badgeText}
            </span>
          )}
          <span
            style={{
              fontFamily: FONTS.hud,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.24em",
              color: accentHex,
              textTransform: "uppercase",
            }}
          >
            {kicker}
          </span>
        </div>

        {/* Crisp Horizontal Accent Rule */}
        <div
          style={{
            width: 140,
            height: 4,
            borderRadius: 9999,
            backgroundColor: accentHex,
            boxShadow: `0 0 18px ${accentHex}88`,
          }}
        />

        {/* Hero Cover Title */}
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: titleFontSize,
            lineHeight: 1.04,
            letterSpacing: "0.04em",
            color: COLORS.textPrimary,
            textTransform: "uppercase",
            textWrap: "balance",
            maxWidth: 780,
            textShadow: "0 12px 36px rgba(0, 0, 0, 0.85)",
          }}
        >
          {title}
        </div>

        {/* Clean Editorial Subtitle Pill */}
        {subtitle && (
          <div
            style={{
              padding: "12px 28px",
              borderRadius: 9999,
              backgroundColor: "rgba(24, 24, 27, 0.85)",
              border: `1.5px solid ${accentHex}66`,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.16em",
                color: COLORS.textMuted,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
              }}
            >
              {subtitle}
            </span>
          </div>
        )}

        {/* Minimalist Cover Timing Progress Hairline */}
        <div
          style={{
            marginTop: 22,
            width: 240,
            height: 3,
            borderRadius: 9999,
            backgroundColor: "rgba(255, 255, 255, 0.12)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.round(progressRatio * 100)}%`,
              height: "100%",
              backgroundColor: accentHex,
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Swiss-Minimalist Noir Ending CTA Slide.
 * Crisp spring entrance, engagement question, tactile CTA button pill, handle, and clean fade-out.
 * Strictly bounded inside 9:16 mobile safe zone (x: 80-900px, y: 230-1600px).
 */
export const EndCtaSlide: React.FC<{
  localFrame: number;
  durationFrames: number;
  headline: string;
  subtext: string;
  buttonText: string;
  handle?: string;
  accent: SemanticAccent;
  watermarkText?: string;
}> = ({
  localFrame,
  durationFrames,
  headline,
  subtext,
  buttonText,
  handle = "@PSYVIKO",
  accent,
  watermarkText = "P S Y V I K O",
}) => {
  const { fps } = useVideoConfig();
  const accentHex = resolveAccentHex(accent);

  const enterSpring = spring({
    frame: localFrame,
    fps,
    config: springPresets.punchline,
  });
  const btnSpring = spring({
    frame: Math.max(0, localFrame - 10),
    fps,
    config: springPresets.snappy,
  });

  const enterOpacity = interpolate(localFrame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const exitFrames = Math.min(22, Math.max(12, Math.round(durationFrames * 0.16)));
  const exitOpacity = interpolate(
    localFrame,
    [Math.max(12, durationFrames - exitFrames), durationFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeInOutCubic,
    }
  );

  const totalOpacity = enterOpacity * exitOpacity;
  const buttonPulse = 1 + 0.025 * Math.sin(localFrame * 0.16);
  const headlineSize = headline.length > 26 ? 62 : headline.length > 18 ? 76 : 88;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgBlack,
        opacity: totalOpacity,
        zIndex: 80,
        pointerEvents: "none",
      }}
    >
      {/* Subtle localized editorial radial glow */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 46% 50%, ${accentHex}24 0%, rgba(9, 9, 11, 0) 60%)`,
        }}
      />

      <BrandWatermark text={watermarkText} />

      {/* Strict Mobile Safe Zone Container (x: 80..900, y: 230..1600) */}
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 230,
          width: 820,
          height: 1370,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 28,
        }}
      >
        {/* Minimalist Accent Rule */}
        <div
          style={{
            width: interpolate(enterSpring, [0, 1], [0, 140]),
            height: 4,
            borderRadius: 9999,
            backgroundColor: accentHex,
            boxShadow: `0 0 18px ${accentHex}`,
          }}
        />

        {/* Engagement Headline */}
        <div
          style={{
            fontFamily: FONTS.display,
            fontSize: headlineSize,
            lineHeight: 1.04,
            letterSpacing: "0.04em",
            color: COLORS.textPrimary,
            textTransform: "uppercase",
            textWrap: "balance",
            maxWidth: 780,
            transform: `translateY(${interpolate(enterSpring, [0, 1], [24, 0]).toFixed(1)}px) scale(${interpolate(enterSpring, [0, 1], [1.08, 1]).toFixed(4)})`,
            textShadow: "0 12px 32px rgba(0, 0, 0, 0.85)",
          }}
        >
          {headline}
        </div>

        {/* Supporting Subtext */}
        {subtext && (
          <div
            style={{
              fontFamily: FONTS.hud,
              fontSize: 26,
              fontWeight: 600,
              lineHeight: 1.38,
              color: COLORS.textMuted,
              maxWidth: 660,
              textWrap: "balance",
              opacity: interpolate(localFrame, [6, 18], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {subtext}
          </div>
        )}

        {/* Tactile Glowing CTA Action Pill */}
        {buttonText && (
          <div
            style={{
              marginTop: 12,
              padding: "18px 42px",
              borderRadius: 9999,
              backgroundColor: accentHex,
              boxShadow: `0 0 28px ${accentHex}66, 0 12px 28px rgba(0, 0, 0, 0.55)`,
              transform: `scale(${(interpolate(btnSpring, [0, 1], [0.85, 1]) * buttonPulse).toFixed(4)})`,
              opacity: interpolate(localFrame, [10, 20], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <span
              style={{
                fontFamily: FONTS.display,
                fontSize: 34,
                letterSpacing: "0.1em",
                lineHeight: 1,
                color: COLORS.bgBlack,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
              }}
            >
              {buttonText}
            </span>
          </div>
        )}

        {/* Channel Handle */}
        {handle && (
          <div
            style={{
              marginTop: 14,
              fontFamily: FONTS.hud,
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "0.24em",
              color: COLORS.textMuted,
              textTransform: "uppercase",
              opacity: interpolate(localFrame, [14, 24], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {handle}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
