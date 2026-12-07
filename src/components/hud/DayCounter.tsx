import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  COLORS,
  FONTS,
  resolveAccentHex,
  type SemanticAccent,
} from "../../lib/theme";
import { easing } from "../../lib/timing";

export interface DayCounterProps {
  /** Starting day number (default 1) */
  startDay?: number;
  /** Target day number (e.g. 100 or 365) */
  endDay?: number;
  /** Prefix text before number (default "DAY") */
  prefix?: string;
  /** Frame when counting begins */
  startFrame: number;
  /** Frame when counting reaches endDay */
  endFrame: number;
  /** Optional accent color when nearing or hitting completion */
  accent?: SemanticAccent | string;
  /** Custom font size for number */
  fontSize?: number;
  /** Non-linear easing curve for counter acceleration */
  accelerate?: boolean;
}

export const DayCounter: React.FC<DayCounterProps> = ({
  startDay = 1,
  endDay = 100,
  prefix = "DAY",
  startFrame,
  endFrame,
  accent = "amber",
  fontSize = 54,
  accelerate = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rawProgress = interpolate(frame, [startFrame, endFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: accelerate ? easing.easeInOutCubic : easing.linear,
  });

  const currentDay = Math.round(startDay + rawProgress * (endDay - startDay));
  const prevRawProgress = interpolate(
    frame - 1,
    [startFrame, endFrame],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: accelerate ? easing.easeInOutCubic : easing.linear,
    }
  );
  const prevDay = Math.round(startDay + prevRawProgress * (endDay - startDay));

  // Find last frame when day incremented for micro-pop pulse
  const totalSteps = Math.max(1, endDay - startDay);
  const framesPerDay = Math.max(1, (endFrame - startFrame) / totalSteps);
  const phaseInDay =
    frame >= startFrame && frame <= endFrame
      ? ((frame - startFrame) % framesPerDay) / framesPerDay
      : 1;

  const popScale =
    currentDay !== prevDay
      ? 1.12
      : interpolate(phaseInDay, [0, 0.25, 1], [1.09, 1.0, 1.0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  const isComplete = currentDay >= endDay && frame >= endFrame;
  const finishSpring = isComplete
    ? spring({
        frame: frame - endFrame,
        fps,
        config: { damping: 14, stiffness: 260 },
      })
    : 0;

  const finishPop = isComplete
    ? interpolate(finishSpring, [0, 0.5, 1], [1, 1.15, 1.04])
    : 1;

  const accentHex = resolveAccentHex(accent);
  const numberColor =
    rawProgress > 0.72 || isComplete ? accentHex : COLORS.textPrimary;

  return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 26px",
          borderRadius: 9999,
          backgroundColor: "rgba(9, 9, 11, 0.94)",
          border: `2px solid ${
            isComplete ? accentHex : "rgba(250, 250, 250, 0.28)"
          }`,
          boxShadow: isComplete
            ? `0 0 32px ${accentHex}55, 0 8px 24px rgba(0,0,0,0.75)`
            : "0 8px 24px rgba(0, 0, 0, 0.72)",
          transform: `scale(${finishPop})`,
        }}
      >
        <span
          style={{
            fontFamily: FONTS.hud,
            fontSize: Math.round(fontSize * 0.44),
            fontWeight: 800,
            letterSpacing: "0.18em",
            color: COLORS.textMuted,
            textTransform: "uppercase",
          }}
        >
          {prefix}
        </span>
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize,
            lineHeight: 1,
            letterSpacing: "0.04em",
            color: numberColor,
            fontVariantNumeric: "tabular-nums",
            minWidth: `${String(endDay).length * 0.48}em`,
            textAlign: "center",
            transform: `scale(${popScale})`,
            transformOrigin: "center center",
            textShadow: isComplete ? `0 0 18px ${accentHex}88` : "none",
          }}
        >
          {currentDay}
        </span>
      </div>
  );
};
