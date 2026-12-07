import React from "react";
import { interpolate, spring } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export type LuxuryItemKind = "coffee" | "sneaker" | "car";

export interface LuxuryItemProps {
  kind: LuxuryItemKind;
  frame: number;
  fps: number;
  /** Frame item pops in */
  appearFrame: number;
  /** Frame item flashes crimson and disintegrates into debt */
  flashDecayFrame: number;
  x: number;
  y: number;
  scale?: number;
}

/**
 * Minimalist monochrome silhouettes (iced coffee, designer sneaker, sports car)
 * that flash Crimson Red (#E11D48) before collapsing into debt chains.
 */
export const LuxuryItem: React.FC<LuxuryItemProps> = ({
  kind,
  frame,
  fps,
  appearFrame,
  flashDecayFrame,
  x,
  y,
  scale = 1,
}) => {
  if (frame < appearFrame || frame > flashDecayFrame + 28) {
    return null;
  }

  const pop = spring({
    frame: frame - appearFrame,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.8 },
  });

  const isFlashing = frame >= flashDecayFrame;
  const decayProgress = isFlashing
    ? interpolate(frame, [flashDecayFrame, flashDecayFrame + 22], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    : 0;

  const opacity = isFlashing
    ? interpolate(decayProgress, [0, 0.35, 1], [1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : interpolate(pop, [0, 0.4], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

  const itemScale =
    scale *
    interpolate(pop, [0, 1], [0.55, 1]) *
    (1 - decayProgress * 0.35);

  const floatY = isFlashing
    ? decayProgress * 36
    : Math.sin((frame - appearFrame) / 8) * 3;

  const strokeColor = isFlashing ? COLORS.crimson : COLORS.textPrimary;

  return (
    <g
      transform={`translate(${x}, ${y + floatY}) scale(${itemScale})`}
      opacity={opacity}
    >
      {/* Crimson impulsive splurge flash ring */}
      {isFlashing && (
        <circle
          cx={0}
          cy={0}
          r={24 + decayProgress * 64}
          fill="none"
          stroke={COLORS.crimson}
          strokeWidth={3.5 * (1 - decayProgress)}
          opacity={1 - decayProgress}
        />
      )}

      {kind === "coffee" && (
        <g
          stroke={strokeColor}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#0F0F12"
        >
          {/* Straw */}
          <line x1={6} y1={-46} x2={16} y2={-62} />
          {/* Dome lid */}
          <path d="M -20 -26 Q 0 -46 20 -26 Z" />
          {/* Cup body */}
          <polygon points="-22,-26 22,-26 15,24 -15,24" />
          {/* Sleeve band */}
          <line x1={-18} y1={-4} x2={18} y2={-4} stroke={COLORS.crimson} />
          <line x1={-16} y1={8} x2={16} y2={8} stroke={COLORS.crimson} />
        </g>
      )}

      {kind === "sneaker" && (
        <g
          stroke={strokeColor}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#0F0F12"
        >
          {/* Minimalist high-top sneaker silhouette */}
          <path d="M -38 14 L -38 -18 L -14 -18 L -4 -4 L 22 0 Q 42 4 42 14 Z" />
          {/* Sole */}
          <line x1={-40} y1={22} x2={44} y2={22} strokeWidth={5.5} />
          {/* Crimson luxury accent stripe */}
          <path d="M -18 4 L 6 -2 L 18 8" stroke={COLORS.crimson} fill="none" />
        </g>
      )}

      {kind === "car" && (
        <g
          stroke={strokeColor}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#0F0F12"
        >
          {/* Sleek low-slung sports car silhouette */}
          <path d="M -92 16 L -88 0 L -46 -6 L -14 -30 L 38 -30 L 68 -4 L 94 2 L 94 18 L -92 18 Z" />
          {/* Window slit */}
          <path
            d="M -34 -8 L -10 -24 L 32 -24 L 54 -6 Z"
            fill="#17171D"
            stroke={COLORS.crimson}
            strokeWidth={2.5}
          />
          {/* Front & rear wheels */}
          <circle cx={-52} cy={20} r={16} fill="#09090B" />
          <circle cx={-52} cy={20} r={6} fill={COLORS.crimson} stroke="none" />
          <circle cx={56} cy={20} r={16} fill="#09090B" />
          <circle cx={56} cy={20} r={6} fill={COLORS.crimson} stroke="none" />
        </g>
      )}
    </g>
  );
};
