import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import {
  COLORS,
  FONTS,
  resolveAccentHex,
  type SemanticAccent,
} from "../../lib/theme";

export interface SubtitleWord {
  text: string;
  startFrame: number;
  endFrame: number;
  /** Optional explicit emphasis override */
  highlight?: boolean;
}

export interface SubtitleCue {
  /** Inclusive start frame (half-open interval [startFrame, endFrame)) */
  startFrame: number;
  /** Exclusive end frame */
  endFrame: number;
  /** Full subtitle line text (used when word-level timings are not provided) */
  text: string;
  /** Optional word-level highlight timings */
  words?: SubtitleWord[];
}

export interface SubtitleLayerProps {
  /** Array of frame-timed cues (from Whisper, manual JSON, or parseSrtToCues) */
  cues: SubtitleCue[];
  /** Active word highlight color (default Warm Amber #F59E0B) */
  highlightAccent?: SemanticAccent | string;
  /** Base font size (default 56px — crisp and effortless on 6-inch mobile screens) */
  fontSize?: number;
}

const parseSrtTimestampToSec = (ts: string): number => {
  const m = ts.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return (
    Number(m[1]) * 3600 +
    Number(m[2]) * 60 +
    Number(m[3]) +
    Number(m[4]) / 1000
  );
};

/**
 * Pure utility to convert standard .srt subtitle text into frame-accurate SubtitleCue[]
 * for any target FPS (e.g. 30 or 60) with auto-estimated word-level highlights.
 */
export const parseSrtToCues = (srt: string, fps = 30): SubtitleCue[] => {
  const blocks = srt.trim().split(/\r?\n\r?\n+/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const timeLineIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeLineIdx === -1) continue;

    const [startRaw, endRaw] = lines[timeLineIdx].split("-->");
    const startFrame = Math.round(parseSrtTimestampToSec(startRaw) * fps);
    const endFrame = Math.max(
      startFrame + 1,
      Math.round(parseSrtTimestampToSec(endRaw) * fps)
    );
    const text = lines.slice(timeLineIdx + 1).join(" ");
    if (!text) continue;

    const tokens = text.split(/\s+/).filter(Boolean);
    const span = Math.max(1, endFrame - startFrame);
    const words: SubtitleWord[] = tokens.map((token, idx) => {
      const ws = startFrame + Math.floor((idx / tokens.length) * span);
      const we = startFrame + Math.floor(((idx + 1) / tokens.length) * span);
      return { text: token, startFrame: ws, endFrame: Math.max(ws + 1, we) };
    });

    cues.push({ startFrame, endFrame, text, words });
  }

  return cues;
};

/**
 * Decoupled Subtitle Layer rendered exclusively inside SafeZoneStage's Lower Subtitle Band.
 * Runs independently of VisualSceneLayer so subtitle switches never reset or flicker scene motion.
 */
export const SubtitleLayer: React.FC<SubtitleLayerProps> = ({
  cues,
  highlightAccent = "amber",
  fontSize = 56,
}) => {
  const frame = useCurrentFrame();
  const activeCue = cues.find(
    (c) => frame >= c.startFrame && frame < c.endFrame
  );

  if (!activeCue) {
    return null;
  }

  const accentHex = resolveAccentHex(highlightAccent);
  const entrance = interpolate(
    frame,
    [activeCue.startFrame, activeCue.startFrame + 4],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const tokens: SubtitleWord[] =
    activeCue.words && activeCue.words.length > 0
      ? activeCue.words
      : activeCue.text.split(/\s+/).map((w) => ({
          text: w,
          startFrame: activeCue.startFrame,
          endFrame: activeCue.endFrame,
        }));

  return (
    <div
      style={{
        width: "100%",
        padding: "0 16px",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: "10px 14px",
        textAlign: "center",
        opacity: entrance,
        transform: `translateY(${interpolate(entrance, [0, 1], [8, 0])}px)`,
      }}
    >
      {tokens.map((word, idx) => {
        const isActive =
          word.highlight ||
          (frame >= word.startFrame && frame < word.endFrame);
        const popScale = isActive
          ? interpolate(
              frame,
              [word.startFrame, word.startFrame + 3],
              [1.08, 1.03],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            )
          : 1;

        return (
          <span
            key={`${word.text}-${idx}`}
            style={{
              fontFamily: FONTS.display,
              fontSize,
              lineHeight: 1.12,
              letterSpacing: "0.03em",
              textTransform: "uppercase",
              color: isActive ? accentHex : COLORS.textPrimary,
              transform: `scale(${popScale})`,
              textShadow: isActive
                ? `0 0 24px ${accentHex}66, 0 5px 18px rgba(0, 0, 0, 0.95)`
                : "0 5px 18px rgba(0, 0, 0, 0.95)",
              WebkitTextStroke: "1.5px rgba(9, 9, 11, 0.85)",
            }}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
