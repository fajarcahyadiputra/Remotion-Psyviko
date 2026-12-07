import React from "react";
import { interpolate, spring } from "remotion";
import { COLORS, FONTS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface PaycheckCrateProps {
  /** Current composition frame */
  frame: number;
  fps: number;
  /** Frame when this paycheck crate begins dropping */
  dropFrame: number;
  /** Optional frame when the crate is consumed/exchanged (fades & shrinks cleanly) */
  consumeFrame?: number;
  /** Horizontal center x */
  x: number;
  /** Target floor y (groundY) */
  groundY: number;
  /** Starting y above ceiling */
  startY: number;
  /** Visual size (width = size, height = size * 0.72) */
  size?: number;
  /** Label printed on crate (default "$ PAY") */
  label?: string;
}

export const PaycheckCrate: React.FC<PaycheckCrateProps> = ({
  frame,
  fps,
  dropFrame,
  consumeFrame,
  x,
  groundY,
  startY,
  size = 86,
  label = "$ PAY",
}) => {
  const rel = frame - dropFrame;
  if (rel < -12) return null;

  const w = size;
  const h = Math.round(size * 0.68);
  const restCenterY = groundY - h / 2;

  // Crisp drop with controlled weight (gravity fall -> subtle grounded squash)
  const fallProgress = interpolate(rel, [0, 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeInCubic,
  });

  const landingBounce =
    rel >= 14
      ? spring({
          frame: rel - 14,
          fps,
          config: { damping: 16, stiffness: 280, mass: 0.75 },
        })
      : 0;

  const squashX =
    rel >= 14 ? interpolate(landingBounce, [0, 0.35, 1], [1.14, 0.97, 1]) : 1;
  const squashY =
    rel >= 14 ? interpolate(landingBounce, [0, 0.35, 1], [0.86, 1.03, 1]) : 1;

  // Crisp 4-frame pop-out when exchanged for luxury or planted as seed (zero overlap!)
  let consumeScale = 1;
  let consumeOpacity = 1;
  if (consumeFrame !== undefined && frame >= consumeFrame) {
    consumeScale = interpolate(frame, [consumeFrame, consumeFrame + 4], [1, 0.25], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    consumeOpacity = interpolate(frame, [consumeFrame, consumeFrame + 4], [1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  }

  if (consumeOpacity <= 0.01) return null;

  const enterOpacity = interpolate(rel, [-6, 2], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const currentY = interpolate(fallProgress, [0, 1], [startY, restCenterY]);

  return (
    <g
      transform={`translate(${x}, ${currentY}) scale(${squashX * consumeScale}, ${
        squashY * consumeScale
      })`}
      opacity={enterOpacity * consumeOpacity}
    >
      {/* Subtle Cold Blue glow */}
      <rect
        x={-w / 2 - 4}
        y={-h / 2 - 4}
        width={w + 8}
        height={h + 8}
        rx={8}
        fill={COLORS.coldBlue}
        opacity={0.14}
      />

      {/* Crate body */}
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={6}
        fill="#0D1322"
        stroke={COLORS.coldBlue}
        strokeWidth={3.5}
        strokeLinejoin="round"
      />

      {/* Top crisp Swiss accent line */}
      <line
        x1={-w / 2 + 10}
        y1={-h / 2 + 8}
        x2={w / 2 - 10}
        y2={-h / 2 + 8}
        stroke={COLORS.textPrimary}
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={0.45}
      />

      {/* "$ PAY" label */}
      <text
        x={0}
        y={8}
        textAnchor="middle"
        fill={COLORS.textPrimary}
        fontFamily={FONTS.hud}
        fontSize={18}
        fontWeight={900}
        letterSpacing="1.6"
      >
        {label}
      </text>
    </g>
  );
};
