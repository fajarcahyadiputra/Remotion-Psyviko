import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, type SemanticAccent } from "../../lib/theme";
import { resolveThemeAccent } from "../../lib/themes";
import { useTheme } from "../ThemeProvider";

export interface StatusStampProps {
  /** "stamp" slams a bold tilted stamp (OUT / QUIT / TRAPPED); "live" renders pulsing ● LIVE badge */
  variant?: "stamp" | "live";
  text?: string;
  /** Optional concise cause sub-label below main stamp (e.g. "INJURED • JAN 18", "NEW 6-YR LOAN") */
  subLabel?: string;
  /** Frame when stamp begins its 6f lock-in anticipation + heavy slam */
  triggerFrame?: number;
  /** Theme-aware semantic tone ("danger" | "success" | "warm") taking precedence when provided */
  tone?: "danger" | "success" | "warm";
  /** Legacy accent prop preserved for 100% backward compatibility */
  accent?: SemanticAccent | string;
  rotationDeg?: number;
  /** "dramatic" (default, 6f lock-in outline -> spring slam + shockwave) or "snappy" */
  slamSpeed?: "dramatic" | "snappy";
  /** Strict exit opacity multiplier (0..1, default 1) for 0% ghosting during seamless loop resets */
  exitOpacity?: number;
}

export const StatusStamp: React.FC<StatusStampProps> = ({
  variant = "stamp",
  text = variant === "live" ? "LIVE" : "OUT",
  subLabel,
  triggerFrame = 0,
  tone,
  accent = "crimson",
  rotationDeg = -11,
  slamSpeed = "dramatic",
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const accentHex = resolveThemeAccent(theme, tone ?? accent);
  const safeExit = Math.max(0, Math.min(1, exitOpacity));
  const isLight = theme.mode === "light";
  const stampBg = theme.id === "swiss_noir" ? "rgba(9, 9, 11, 0.84)" : theme.hudBg;

  if (safeExit <= 0.005) {
    return null;
  }

  if (variant === "live") {
    const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin((frame / fps) * Math.PI * 3));
    return (
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          padding: "7px 16px",
          borderRadius: 6,
          backgroundColor: stampBg,
          border: `1.5px solid ${accentHex}77`,
          opacity: safeExit,
        }}
      >
        <span
          style={{
            width: 11,
            height: 11,
            borderRadius: "9999px",
            backgroundColor: accentHex,
            opacity: pulse,
            boxShadow: isLight ? undefined : `0 0 12px ${accentHex}`,
          }}
        />
        <span
          style={{
            fontFamily: FONTS.hud,
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: "0.18em",
            color: theme.textPrimary,
            textTransform: "uppercase",
          }}
        >
          {text}
        </span>
      </div>
    );
  }

  if (frame < triggerFrame) {
    return null;
  }

  const localFrame = frame - triggerFrame;
  const lockInFrames = slamSpeed === "dramatic" ? 6 : 2;
  const slamLocal = Math.max(0, localFrame - lockInFrames);

  const lockOutlineOpacity =
    localFrame < lockInFrames + 3
      ? interpolate(
          localFrame,
          [0, lockInFrames, lockInFrames + 3],
          [0, 0.55, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;
  const lockOutlineScale = interpolate(localFrame, [0, lockInFrames], [1.08, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const slamSpring =
    localFrame >= lockInFrames
      ? spring({
          frame: slamLocal,
          fps,
          config:
            slamSpeed === "dramatic"
              ? { damping: 12, stiffness: 190, mass: 1.05 }
              : { damping: 14, stiffness: 260, mass: 0.9 },
        })
      : 0;

  const scale = interpolate(slamSpring, [0, 1], [2.3, 1.0]);
  const angle = interpolate(slamSpring, [0, 1], [rotationDeg - 8, rotationDeg]);
  const stampOpacity =
    localFrame >= lockInFrames
      ? interpolate(slamLocal, [0, 4], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const impactOffset = lockInFrames + 4;
  const shockP = interpolate(
    localFrame,
    [impactOffset, impactOffset + 22],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );
  const shockOpacity =
    localFrame >= impactOffset && localFrame <= impactOffset + 22
      ? (1 - shockP) * 0.72
      : 0;
  const shockScale = 1 + shockP * 0.44;

  const flashGlow =
    localFrame >= impactOffset && localFrame <= impactOffset + 16
      ? interpolate(localFrame, [impactOffset, impactOffset + 16], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const subLabelOpacity = subLabel
    ? interpolate(localFrame, [impactOffset + 2, impactOffset + 10], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        opacity: safeExit,
      }}
    >
      <div style={{ position: "relative", display: "inline-block" }}>
        {lockOutlineOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              border: `2.5px dashed ${accentHex}`,
              borderRadius: 10,
              backgroundColor: isLight ? "rgba(255, 255, 255, 0.45)" : "rgba(9, 9, 11, 0.35)",
              opacity: lockOutlineOpacity,
              transform: `rotate(${rotationDeg}deg) scale(${lockOutlineScale.toFixed(3)})`,
              pointerEvents: "none",
            }}
          />
        )}

        {shockOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              inset: -4,
              border: `3.5px solid ${accentHex}`,
              borderRadius: 12,
              opacity: shockOpacity,
              transform: `rotate(${rotationDeg}deg) scale(${shockScale.toFixed(3)})`,
              pointerEvents: "none",
            }}
          />
        )}

        <div
          style={{
            display: "inline-block",
            padding: "10px 32px",
            border: `6px solid ${accentHex}`,
            borderRadius: 10,
            backgroundColor: stampBg,
            boxShadow: isLight
              ? `0 8px 22px ${theme.contactShadow}`
              : `0 0 ${(36 + flashGlow * 36).toFixed(0)}px ${accentHex}${
                  flashGlow > 0.2 ? "AA" : "66"
                }`,
            opacity: stampOpacity,
            transform: `rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 72,
              letterSpacing: "0.14em",
              lineHeight: 1,
              color: accentHex,
              textTransform: "uppercase",
            }}
          >
            {text}
          </span>
        </div>
      </div>

      {subLabel && subLabelOpacity > 0.01 && (
        <div
          style={{
            padding: "4px 14px",
            borderRadius: 6,
            backgroundColor: theme.id === "swiss_noir" ? "rgba(9, 9, 11, 0.88)" : theme.hudBg,
            border: `1.5px solid ${accentHex}66`,
            opacity: subLabelOpacity,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.hud,
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.14em",
              color: accentHex,
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            {subLabel}
          </span>
        </div>
      )}
    </div>
  );
};
