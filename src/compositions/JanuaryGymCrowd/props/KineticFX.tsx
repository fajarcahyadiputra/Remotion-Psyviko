import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

/**
 * Deterministic Swiss-Minimalist Noir micro-FX for JanuaryGymCrowd.
 * Adds tactile physical feedback (sweat/strain, crash dust, sigh vapor,
 * rep chalk sparks, plate-upgrade pulses, cold-air exhale, triumph radial burst)
 * without ever breaking visual restraint.
 */

export const StrainSweatFX: React.FC<{
  frame: number;
  startFrame: number;
  endFrame: number;
  x: number;
  y: number;
  accent?: string;
}> = ({ frame, startFrame, endFrame, x, y, accent = COLORS.crimson }) => {
  if (frame < startFrame || frame > endFrame) return null;
  const intensity = interpolate(frame, [startFrame, endFrame], [0.45, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 4 staggered deterministic sweat/strain droplets popping off head/shoulders
  return (
    <g>
      {[0, 1, 2, 3].map((i) => {
        const period = 26 + i * 5;
        const local = (frame - startFrame + i * 11) % period;
        const p = local / period;
        const side = i % 2 === 0 ? -1 : 1;
        const dx = side * (24 + p * (26 + i * 5));
        const dy = -12 - Math.sin(p * Math.PI) * 18 + p * p * 34;
        const op = Math.sin(p * Math.PI) * 0.78 * intensity;
        return (
          <g key={i} opacity={op}>
            <line
              x1={x + dx}
              y1={y + dy}
              x2={x + dx + side * 6}
              y2={y + dy - 5 + p * 8}
              stroke={i % 2 === 0 ? accent : COLORS.textPrimary}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </g>
  );
};

export const CrashDustFX: React.FC<{
  frame: number;
  triggerFrame: number;
  x: number;
  groundY: number;
  accent?: string;
}> = ({ frame, triggerFrame, x, groundY, accent = COLORS.crimson }) => {
  const local = frame - triggerFrame;
  if (local < 0 || local > 34) return null;

  const p = interpolate(local, [0, 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const op = (1 - p) * 0.75;

  return (
    <g opacity={op}>
      {/* Horizontal floor shockwave line */}
      <line
        x1={x - 36 - p * 68}
        y1={groundY - 2}
        x2={x + 36 + p * 68}
        y2={groundY - 2}
        stroke={accent}
        strokeWidth={3.5 * (1 - p * 0.6)}
        strokeLinecap="round"
      />
      {/* Left & right dust puffs around barbell plates */}
      {[-1, 1].map((side) =>
        [0, 1, 2].map((k) => {
          const px = x + side * (58 + p * (26 + k * 14));
          const py = groundY - 6 - p * (16 + k * 12);
          const r = (4.5 - k * 0.8) * (0.6 + p * 0.8);
          return (
            <circle
              key={`${side}-${k}`}
              cx={px}
              cy={py}
              r={r}
              fill="none"
              stroke={k === 0 ? accent : COLORS.textMuted}
              strokeWidth={1.8}
              opacity={0.75}
            />
          );
        })
      )}
    </g>
  );
};

export const SighVaporFX: React.FC<{
  frame: number;
  startFrame: number;
  x: number;
  y: number;
  color?: string;
}> = ({ frame, startFrame, x, y, color = COLORS.coldBlue }) => {
  const local = frame - startFrame;
  if (local < 0 || local > 44) return null;

  const p = interpolate(local, [0, 44], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const op = Math.sin(p * Math.PI) * 0.68;

  return (
    <g opacity={op}>
      {[0, 1, 2].map((i) => {
        const dx = 18 + p * (26 + i * 11);
        const dy = -4 - p * (14 + i * 6) + Math.sin(p * 6 + i) * 3;
        return (
          <circle
            key={i}
            cx={x + dx}
            cy={y + dy}
            r={3.2 + p * (4.5 + i * 1.4)}
            fill="none"
            stroke={i === 0 ? COLORS.textPrimary : color}
            strokeWidth={1.6}
          />
        );
      })}
    </g>
  );
};

export const RepChalkBurstFX: React.FC<{
  frame: number;
  startFrame: number;
  endFrame: number;
  repPeriodFrames: number;
  x: number;
  barTopY: number;
  accent?: string;
}> = ({
  frame,
  startFrame,
  endFrame,
  repPeriodFrames,
  x,
  barTopY,
  accent = COLORS.amber,
}) => {
  if (frame < startFrame || frame > endFrame) return null;
  // Rep reaches peak at half-period (repPeriodFrames)
  const fullCycle = repPeriodFrames * 2;
  const phase = (frame - startFrame) % fullCycle;
  const sincePeak = phase - repPeriodFrames;
  if (sincePeak < 0 || sincePeak > 16) return null;

  const p = sincePeak / 16;
  const op = (1 - p) * 0.72;

  return (
    <g opacity={op}>
      {[-1, 1].map((side) =>
        [-0.7, 0, 0.7].map((angle, idx) => {
          const baseX = x + side * 52;
          const dist = 6 + p * 22;
          const dx = side * Math.cos(angle) * dist;
          const dy = Math.sin(angle) * dist - p * 8;
          return (
            <line
              key={`${side}-${idx}`}
              x1={baseX + dx * 0.45}
              y1={barTopY + dy * 0.45}
              x2={baseX + dx}
              y2={barTopY + dy}
              stroke={idx === 1 ? accent : COLORS.textPrimary}
              strokeWidth={1.8}
              strokeLinecap="round"
            />
          );
        })
      )}
    </g>
  );
};

export const PlateUpgradePulseFX: React.FC<{
  frame: number;
  upgradeFrames: number[];
  x: number;
  barY: number;
  accent?: string;
}> = ({ frame, upgradeFrames, x, barY, accent = COLORS.amber }) => {
  return (
    <g>
      {upgradeFrames.map((uf) => {
        const local = frame - uf;
        if (local < 0 || local > 26) return null;
        const p = interpolate(local, [0, 26], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        });
        const op = (1 - p) * 0.8;
        return (
          <g key={uf} opacity={op}>
            <ellipse
              cx={x}
              cy={barY}
              rx={56 + p * 44}
              ry={18 + p * 20}
              fill="none"
              stroke={accent}
              strokeWidth={2.6 * (1 - p * 0.5)}
            />
          </g>
        );
      })}
    </g>
  );
};

export const TriumphBurstFX: React.FC<{
  frame: number;
  triggerFrame: number;
  x: number;
  y: number;
  accent?: string;
}> = ({ frame, triggerFrame, x, y, accent = COLORS.amber }) => {
  const local = frame - triggerFrame;
  if (local < 0 || local > 42) return null;

  const p = interpolate(local, [0, 42], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const op = (1 - p) * 0.85;

  return (
    <g opacity={op}>
      <circle
        cx={x}
        cy={y}
        r={34 + p * 92}
        fill="none"
        stroke={accent}
        strokeWidth={2.5 * (1 - p * 0.6)}
      />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r1 = 42 + p * 68;
        const r2 = 58 + p * 96;
        return (
          <line
            key={i}
            x1={x + Math.cos(a) * r1}
            y1={y + Math.sin(a) * r1}
            x2={x + Math.cos(a) * r2}
            y2={y + Math.sin(a) * r2}
            stroke={i % 2 === 0 ? accent : COLORS.textPrimary}
            strokeWidth={i % 2 === 0 ? 2.6 : 1.6}
            strokeLinecap="round"
          />
        );
      })}
    </g>
  );
};
