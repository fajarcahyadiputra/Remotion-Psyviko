import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { FONTS, type SemanticAccent } from "../../lib/theme";
import { resolveThemeAccent, type ThemeTone } from "../../lib/themes";
import { useTheme } from "../ThemeProvider";

export type MetricMode = "reps" | "timer" | "bpm" | "currency";

export interface MetricCounterProps {
  mode: MetricMode;
  label?: string;
  /** Numeric value (rep count, elapsed seconds for timer, heart rate BPM, or raw numeric) */
  value: number;
  /** Optional pre-formatted display string (e.g. "-$84K", "$1.2M") with tabular-nums */
  formattedText?: string;
  /** Unit suffix (e.g. "REPS", "BPM") */
  unit?: string;
  accent?: SemanticAccent | ThemeTone | string;
  /** Show live procedural ECG waveform when mode === "bpm" */
  showEcg?: boolean;
  /** Optional subtle dimming (e.g. when panel is eliminated) */
  opacity?: number;
}

const formatTimer = (totalSeconds: number): string => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const ecgWave = (phase: number): number => {
  if (phase > 0.12 && phase < 0.22) {
    return Math.sin(((phase - 0.12) / 0.1) * Math.PI) * 0.18;
  }
  if (phase >= 0.28 && phase < 0.32) {
    return -Math.sin(((phase - 0.28) / 0.04) * Math.PI) * 0.25;
  }
  if (phase >= 0.32 && phase < 0.37) {
    return Math.sin(((phase - 0.32) / 0.05) * Math.PI) * 1.0;
  }
  if (phase >= 0.37 && phase < 0.42) {
    return -Math.sin(((phase - 0.37) / 0.05) * Math.PI) * 0.38;
  }
  if (phase >= 0.54 && phase < 0.7) {
    return Math.sin(((phase - 0.54) / 0.16) * Math.PI) * 0.28;
  }
  return 0;
};

export const MetricCounter: React.FC<MetricCounterProps> = ({
  mode,
  value,
  formattedText,
  unit,
  accent = mode === "bpm" ? "crimson" : "white",
  showEcg = mode === "bpm",
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const accentHex = resolveThemeAccent(theme, accent);

  const displayText =
    formattedText ??
    (mode === "timer" ? formatTimer(value) : String(Math.round(value)));
  const resolvedUnit =
    unit ?? (mode === "bpm" ? "BPM" : mode === "reps" ? "REPS" : "");

  const ecgPoints = React.useMemo(() => {
    if (!showEcg) return "";
    const width = 156;
    const midY = 26;
    const amp = 20;
    const samples = 52;
    const bpm = Math.max(40, Math.min(220, value));
    const beatsPerSec = bpm / 60;
    const tNow = frame / fps;
    const pts: string[] = [];

    for (let i = 0; i <= samples; i++) {
      const frac = i / samples;
      const tSample = tNow - (1 - frac) * 1.2;
      const cyclePhase = ((tSample * beatsPerSec) % 1 + 1) % 1;
      const y = midY - ecgWave(cyclePhase) * amp;
      pts.push(`${(frac * width).toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ");
  }, [showEcg, value, frame, fps]);

  const beatPhase =
    mode === "bpm" ? ((frame / fps) * (Math.max(40, value) / 60)) % 1 : 0;
  const heartPulse =
    mode === "bpm"
      ? interpolate(beatPhase, [0, 0.1, 0.28, 1], [1.08, 1.0, 1.0, 1.0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 16,
        padding: "10px 22px",
        borderRadius: 10,
        backgroundColor: theme.id === "swiss_noir" ? "rgba(9, 9, 11, 0.88)" : theme.hudBg,
        border:
          theme.id === "swiss_noir"
            ? `2px solid ${accentHex}55`
            : `2px solid ${theme.hudBorder}`,
        opacity,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 48,
              lineHeight: 1,
              color: accentHex,
              fontVariantNumeric: "tabular-nums",
              transform: `scale(${heartPulse})`,
              transformOrigin: "left center",
            }}
          >
            {displayText}
          </span>
          {resolvedUnit && (
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 24,
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: theme.textMuted,
              }}
            >
              {resolvedUnit}
            </span>
          )}
        </div>
      </div>

      {showEcg && (
        <svg width={156} height={52} viewBox="0 0 156 52">
          <polyline
            points={ecgPoints}
            fill="none"
            stroke={accentHex}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
};
