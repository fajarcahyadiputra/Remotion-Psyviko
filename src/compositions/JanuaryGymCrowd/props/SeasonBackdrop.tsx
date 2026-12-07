import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";

export interface SeasonBackdropProps {
  frame: number;
  /** Column 3 bounds strictly clipped (x: 626..900, y: 470..1360) */
  colLeft: number;
  colWidth: number;
  topY: number;
  groundY: number;
  rainStart: number; // f1080
  summerStart: number; // f1230
  autumnStart: number; // f1380
  winterStart: number; // f1530
  clearFrame: number; // f1680 (weather clears abruptly into warm amber halo)
  opacity?: number;
}

/**
 * Deterministic 4-season minimalist backdrop clipped strictly inside Column 3 (x: 626..900).
 * 12-frame crossfades between Rain (APR), Heat (JUL), Wind (OCT), and Blizzard (DEC).
 */
export const SeasonBackdrop: React.FC<SeasonBackdropProps> = ({
  frame,
  colLeft,
  colWidth,
  topY,
  groundY,
  rainStart,
  summerStart,
  autumnStart,
  winterStart,
  clearFrame,
  opacity = 1,
}) => {
  if (frame < rainStart || frame >= clearFrame + 6 || opacity <= 0.005) {
    return null;
  }

  const height = groundY - topY;
  const posMod = (n: number, m: number) => ((n % m) + m) % m;
  const masterClear = interpolate(frame, [clearFrame - 4, clearFrame], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bandAlpha = (start: number, end: number) =>
    interpolate(frame, [start, start + 12, end - 12, end], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) *
    masterClear *
    opacity;

  const rainA = bandAlpha(rainStart, summerStart);
  const summerA = bandAlpha(summerStart, autumnStart);
  const autumnA = bandAlpha(autumnStart, winterStart);
  const winterA = bandAlpha(winterStart, clearFrame + 10);

  return (
    <g>
      <defs>
        <clipPath id="col3-season-clip">
          <rect x={colLeft} y={topY} width={colWidth} height={height} />
        </clipPath>
      </defs>

      <g clipPath="url(#col3-season-clip)">
        {/* 1. SPRING RAIN (APR, Cold Blue #3B82F6) */}
        {rainA > 0.01 && (
          <g opacity={rainA}>
            <rect
              x={colLeft}
              y={topY}
              width={colWidth}
              height={height}
              fill={COLORS.coldBlue}
              opacity={0.05}
            />
            {Array.from({ length: 18 }, (_, i) => {
              const s = Math.abs(Math.sin(i * 19.19 + 3.1) * 43758.5) % 1;
              const speed = 13 + (i % 4) * 3.5;
              const ry = topY + posMod(frame * speed + s * height, height + 40) - 20;
              const rx = colLeft + 12 + posMod(s * (colWidth - 24) - frame * 1.4, colWidth - 24);
              return (
                <line
                  key={i}
                  x1={rx}
                  y1={ry}
                  x2={rx - 4}
                  y2={ry + 24}
                  stroke={COLORS.coldBlue}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  opacity={0.45}
                />
              );
            })}
          </g>
        )}

        {/* 2. SUMMER HEAT SHIMMER (JUL, Warm Amber #F59E0B) */}
        {summerA > 0.01 && (
          <g opacity={summerA}>
            <rect
              x={colLeft}
              y={topY}
              width={colWidth}
              height={height}
              fill={COLORS.amber}
              opacity={0.07}
            />
            {[0, 1, 2, 3].map((i) => {
              const wy = topY + 180 + i * 165 - ((frame * 1.2) % 90);
              const shift = Math.sin(frame * 0.08 + i) * 10;
              return (
                <path
                  key={i}
                  d={`M ${colLeft + 24} ${wy} Q ${colLeft + colWidth * 0.5 + shift} ${wy - 14} ${
                    colLeft + colWidth - 24
                  } ${wy}`}
                  fill="none"
                  stroke={COLORS.amber}
                  strokeWidth={2}
                  strokeLinecap="round"
                  opacity={0.28}
                />
              );
            })}
          </g>
        )}

        {/* 3. AUTUMN WIND (OCT, White & Warm Amber horizontal gusts) */}
        {autumnA > 0.01 && (
          <g opacity={autumnA}>
            {Array.from({ length: 12 }, (_, i) => {
              const s = Math.abs(Math.sin(i * 31.7 + 7.4) * 43758.5) % 1;
              const wx = colLeft + colWidth - ((frame * (7 + (i % 3) * 2.5) + s * colWidth) % (colWidth + 60));
              const wy = topY + 80 + s * (height - 140) + Math.sin(frame * 0.1 + i) * 14;
              const isLeaf = i % 2 === 0;
              return isLeaf ? (
                <ellipse
                  key={i}
                  cx={wx}
                  cy={wy}
                  rx={5.5}
                  ry={2.6}
                  fill={COLORS.amber}
                  opacity={0.6}
                  transform={`rotate(${(frame * 4 + i * 45) % 360}, ${wx}, ${wy})`}
                />
              ) : (
                <line
                  key={i}
                  x1={wx}
                  y1={wy}
                  x2={wx + 34}
                  y2={wy}
                  stroke={COLORS.textPrimary}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  opacity={0.28}
                />
              );
            })}
          </g>
        )}

        {/* 4. WINTER BLIZZARD (DEC, Cold Blue & Crisp White driving snow) */}
        {winterA > 0.01 && (
          <g opacity={winterA}>
            <rect
              x={colLeft}
              y={topY}
              width={colWidth}
              height={height}
              fill={COLORS.coldBlue}
              opacity={0.09}
            />
            {Array.from({ length: 34 }, (_, i) => {
              const s = Math.abs(Math.sin(i * 14.33 + 2.7) * 43758.5) % 1;
              const sy = topY + posMod(frame * (4.5 + (i % 4) * 1.4) + s * height, height);
              const sx =
                colLeft +
                posMod(s * colWidth - frame * (3.2 + (i % 3)), colWidth);
              return (
                <circle
                  key={i}
                  cx={sx}
                  cy={sy}
                  r={2.8 + (i % 3) * 1.4}
                  fill={i % 3 === 0 ? COLORS.coldBlue : COLORS.textPrimary}
                  opacity={0.78}
                />
              );
            })}
            {Array.from({ length: 8 }, (_, i) => {
              const s = Math.abs(Math.sin(i * 23.1 + 1.9) * 43758.5) % 1;
              const wy = topY + 60 + s * (height - 140);
              const wx = colLeft + posMod(i * 73 - frame * 6.5, colWidth);
              return (
                <line
                  key={`gust-${i}`}
                  x1={wx}
                  y1={wy}
                  x2={wx - 28}
                  y2={wy + 12}
                  stroke={COLORS.textPrimary}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  opacity={0.32}
                />
              );
            })}
          </g>
        )}
      </g>
    </g>
  );
};
