import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS } from "../../lib/theme";
import { useTheme } from "../ThemeProvider";

export type SpeechBubbleTailPosition =
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "right"
  | "left";

export interface SpeechBubbleProps {
  /** Short crisp 1-line text (2-4 words recommended, e.g. "Still healing...") */
  text: string;
  /** Center X position in 1080x1920 stage coordinates */
  x: number;
  /** Anchor Y position in 1080x1920 stage coordinates */
  y: number;
  /** Frame when bubble pops in via spring() (scale 0.7 -> 1.0) */
  startFrame: number;
  /** Optional end frame; cleanly fades out over the final 6 frames [endFrame - 6, endFrame] */
  endFrame?: number;
  /** Pointer triangle direction pointing toward character's head */
  tailPosition?: SpeechBubbleTailPosition;
  /** Font size in px (default 26) */
  fontSize?: number;
  /** Strict exit opacity multiplier (0..1, default 1) for 0% ghosting during loop resets */
  exitOpacity?: number;
}

/**
 * Theme-Aware Minimalist Pill SpeechBubble.
 * Reads theme.bubbleBg, theme.bubbleText, and theme.bubbleBorder automatically
 * (falls back to swiss_noir crisp white pill on black for 100% legacy parity).
 */
export const SpeechBubble: React.FC<SpeechBubbleProps> = ({
  text,
  x,
  y,
  startFrame,
  endFrame,
  tailPosition = "bottom-center",
  fontSize = 26,
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();

  const safeExit = Math.max(0, Math.min(1, exitOpacity));
  if (frame < startFrame || safeExit <= 0.005) return null;
  if (endFrame !== undefined && frame > endFrame) return null;

  const local = frame - startFrame;
  const pop = spring({
    frame: local,
    fps,
    config: { damping: 15, stiffness: 280, mass: 0.78 },
  });

  const fadeIn = interpolate(local, [0, 4], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut =
    endFrame !== undefined
      ? interpolate(frame, [endFrame - 6, endFrame], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const opacity = fadeIn * fadeOut * safeExit;
  if (opacity <= 0.005) return null;

  const scale = interpolate(pop, [0, 1], [0.7, 1.0]);
  const isLight = theme.mode === "light";
  const hasVisibleBorder = theme.bubbleBorder !== theme.bubbleBg;

  const tailOrigin =
    tailPosition === "bottom-left"
      ? "20% 100%"
      : tailPosition === "bottom-right"
        ? "80% 100%"
        : tailPosition === "left"
          ? "0% 50%"
          : tailPosition === "right"
            ? "100% 50%"
            : "50% 100%";

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale.toFixed(4)})`,
        transformOrigin: tailOrigin,
        opacity,
        pointerEvents: "none",
        zIndex: 42,
      }}
    >
      <div
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.bubbleBg,
          border: hasVisibleBorder ? `2px solid ${theme.bubbleBorder}` : undefined,
          borderRadius: 9999,
          padding: "12px 24px",
          boxShadow: isLight
            ? `0 8px 20px ${theme.contactShadow}`
            : "0 10px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(250, 250, 250, 0.16)",
        }}
      >
        <span
          style={{
            fontFamily: FONTS.hud,
            fontSize,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: "0.01em",
            color: theme.bubbleText,
            whiteSpace: "nowrap",
          }}
        >
          {text}
        </span>

        {/* Crisp pointer triangle directed toward character head */}
        {tailPosition === "bottom-center" && (
          <svg
            width={18}
            height={12}
            viewBox="0 0 18 12"
            style={{ position: "absolute", bottom: -10, left: "50%", transform: "translateX(-50%)" }}
          >
            <polygon points="0,0 18,0 9,11" fill={theme.bubbleBg} />
            {hasVisibleBorder && (
              <polyline
                points="1,0 9,10.5 17,0"
                fill="none"
                stroke={theme.bubbleBorder}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            )}
          </svg>
        )}
        {tailPosition === "bottom-left" && (
          <svg
            width={18}
            height={12}
            viewBox="0 0 18 12"
            style={{ position: "absolute", bottom: -10, left: 22 }}
          >
            <polygon points="0,0 18,0 5,11" fill={theme.bubbleBg} />
            {hasVisibleBorder && (
              <polyline
                points="1,0 5,10.5 17,0"
                fill="none"
                stroke={theme.bubbleBorder}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            )}
          </svg>
        )}
        {tailPosition === "bottom-right" && (
          <svg
            width={18}
            height={12}
            viewBox="0 0 18 12"
            style={{ position: "absolute", bottom: -10, right: 22 }}
          >
            <polygon points="0,0 18,0 13,11" fill={theme.bubbleBg} />
            {hasVisibleBorder && (
              <polyline
                points="1,0 13,10.5 17,0"
                fill="none"
                stroke={theme.bubbleBorder}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            )}
          </svg>
        )}
        {tailPosition === "left" && (
          <svg
            width={12}
            height={18}
            viewBox="0 0 12 18"
            style={{ position: "absolute", left: -10, top: "50%", transform: "translateY(-50%)" }}
          >
            <polygon points="12,0 12,18 1,9" fill={theme.bubbleBg} />
            {hasVisibleBorder && (
              <polyline
                points="12,1 1.5,9 12,17"
                fill="none"
                stroke={theme.bubbleBorder}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            )}
          </svg>
        )}
        {tailPosition === "right" && (
          <svg
            width={12}
            height={18}
            viewBox="0 0 12 18"
            style={{ position: "absolute", right: -10, top: "50%", transform: "translateY(-50%)" }}
          >
            <polygon points="0,0 0,18 11,9" fill={theme.bubbleBg} />
            {hasVisibleBorder && (
              <polyline
                points="0,1 10.5,9 0,17"
                fill="none"
                stroke={theme.bubbleBorder}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  );
};
