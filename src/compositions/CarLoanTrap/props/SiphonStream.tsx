import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface SiphonStreamProps {
  frame: number;
  /** Current Top SUV X center */
  carX: number;
  /** Top panel groundY (845) */
  groundY: number;
  /** Current SUV depreciation scale (1.0 -> 0.72) */
  carScale: number;
  /** 6 rhythmic pulse trigger frames (f600, f660, f720, f780, f840, f900) */
  pulseFrames: number[];
  /** Stop & fade out cleanly on breakdown (f1020) */
  endFrame: number;
}

/**
 * 6 rhythmic crimson cash & fuel drain arcs pulling from the driver's chest
 * directly into the spinning SUV wheels, vanishing on wheel contact.
 */
export const SiphonStream: React.FC<SiphonStreamProps> = ({
  frame,
  carX,
  groundY,
  carScale,
  pulseFrames,
  endFrame,
}) => {
  const masterFade = interpolate(frame, [endFrame, endFrame + 8], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (masterFade <= 0.01) return null;

  const startX = carX - 10 * carScale;
  const startY = groundY - 95 * carScale;
  const targetX = carX + 58 * carScale;
  const targetY = groundY - 22 * carScale;

  return (
    <g opacity={masterFade}>
      {pulseFrames.map((pf, idx) => {
        const rel = frame - pf;
        // 20 frames to contact wheel + 6f impact vanish
        if (rel < 0 || rel > 26) return null;

        const p = interpolate(rel, [0, 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeInCubic,
        });

        const alpha = interpolate(rel, [0, 2, 18, 22], [0.85, 0.98, 0.95, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        // Quadratic Bezier arc from driver chest over hood into spinning front wheel
        const ctrlX = (startX + targetX) * 0.5 + 26;
        const ctrlY = startY - 46;
        const inv = 1 - p;
        const px = inv * inv * startX + 2 * inv * p * ctrlX + p * p * targetX;
        const py = inv * inv * startY + 2 * inv * p * ctrlY + p * p * targetY;

        const isBill = idx % 2 === 0;

        return (
          <g key={pf}>
            {/* Faint dashed crimson siphon arc */}
            <path
              d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${targetX} ${targetY}`}
              fill="none"
              stroke={COLORS.crimson}
              strokeWidth={1.8}
              strokeDasharray="6 6"
              opacity={alpha * 0.45}
            />

            {/* Minimalist Crimson $ Bill or Fuel Drop icon */}
            <g transform={`translate(${px}, ${py}) scale(${1 - p * 0.25})`} opacity={alpha}>
              {isBill ? (
                <>
                  <rect
                    x={-13}
                    y={-8}
                    width={26}
                    height={16}
                    rx={3}
                    fill="#1C0910"
                    stroke={COLORS.crimson}
                    strokeWidth={2.2}
                  />
                  <text
                    x={0}
                    y={4}
                    textAnchor="middle"
                    fill={COLORS.crimson}
                    fontSize={11}
                    fontWeight={900}
                  >
                    $
                  </text>
                </>
              ) : (
                <path
                  d="M 0 -11 Q 9 2 0 11 Q -9 2 0 -11 Z"
                  fill="#1C0910"
                  stroke={COLORS.crimson}
                  strokeWidth={2.2}
                />
              )}
            </g>

            {/* Micro-absorption flash right at wheel contact (rel 18..26) */}
            {rel >= 18 && (
              <circle
                cx={targetX}
                cy={targetY}
                r={8 + (rel - 18) * 3.5}
                fill="none"
                stroke={COLORS.crimson}
                strokeWidth={2.5}
                opacity={interpolate(rel, [18, 26], [0.85, 0], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
              />
            )}
          </g>
        );
      })}
    </g>
  );
};
