import React from "react";
import { interpolate } from "remotion";
import {
  FONTS,
  resolveAccentHex,
  type SemanticAccent,
} from "../../../lib/theme";

export interface MicroCalloutProps {
  frame: number;
  startFrame: number;
  endFrame: number;
  /** Column center X */
  x: number;
  /** Callout Y (default 1040, cleanly above character head) */
  y: number;
  /** Concise 1-2 word contextual tag */
  text: string;
  accent?: SemanticAccent | string;
  /** Master HUD fade multiplier (strictly 0 during climax) */
  masterOpacity?: number;
}

/**
 * Crisp 1-2 word Swiss-minimalist callout pill with clean 6f fade-in/out.
 * Max 1 active callout per column to guarantee zero clutter.
 */
export const MicroCallout: React.FC<MicroCalloutProps> = ({
  frame,
  startFrame,
  endFrame,
  x,
  y,
  text,
  accent = "white",
  masterOpacity = 1,
}) => {
  if (frame < startFrame || frame >= endFrame || masterOpacity <= 0.005) {
    return null;
  }

  const alpha =
    interpolate(
      frame,
      [startFrame, startFrame + 6, endFrame - 6, endFrame],
      [0, 1, 1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    ) * masterOpacity;

  if (alpha <= 0.01) return null;

  const accentHex = resolveAccentHex(accent);
  const pillW = Math.max(114, text.length * 12.5 + 26);

  return (
    <g
      transform={`translate(${x}, ${y - interpolate(alpha, [0, 1], [6, 0])})`}
      opacity={alpha}
    >
      <rect
        x={-pillW / 2}
        y={-18}
        width={pillW}
        height={34}
        rx={6}
        fill="rgba(9, 9, 11, 0.92)"
        stroke={accentHex}
        strokeWidth={1.8}
      />
      <text
        x={0}
        y={5}
        textAnchor="middle"
        fill={accentHex}
        fontFamily={FONTS.hud}
        fontSize={16}
        fontWeight={800}
        letterSpacing="1.6"
      >
        {text}
      </text>
    </g>
  );
};
