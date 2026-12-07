import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface MegaphonePropProps {
  frame: number;
  spawnFrame: number; // f300
  blastFrames: number[]; // [f330, f450, f600, f720]
  crackFrame: number; // f840
  shatterFrame: number; // f930 (4f pop-out f926..f930 -> 4 shards fall to groundY)
  x: number;
  y: number;
  groundY: number;
  opacity?: number;
}

/**
 * Crimson-rimmed megaphone + crisp #E11D48 acoustic soundwave arcs.
 * Fractures at crackFrame, then shatters into 4 deterministic shards falling onto groundY.
 */
export const MegaphoneProp: React.FC<MegaphonePropProps> = ({
  frame,
  spawnFrame,
  blastFrames,
  crackFrame,
  shatterFrame,
  x,
  y,
  groundY,
  opacity = 1,
}) => {
  if (frame < spawnFrame || opacity <= 0.005) return null;

  const isShattered = frame >= shatterFrame;
  const popIn = interpolate(frame, [spawnFrame, spawnFrame + 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const popOut = interpolate(frame, [shatterFrame - 4, shatterFrame], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (isShattered) {
    // 4 deterministic crimson/white shards falling onto groundY = 1110
    const shatterP = interpolate(frame, [shatterFrame, shatterFrame + 22], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    const shards = [
      { dx: -44, rot: -140, size: 12 },
      { dx: -16, rot: 95, size: 10 },
      { dx: 18, rot: -75, size: 11 },
      { dx: 42, rot: 130, size: 9 },
    ];
    return (
      <g opacity={opacity}>
        {shards.map((sh, i) => {
          const sx = x + sh.dx * shatterP;
          const sy =
            interpolate(shatterP, [0, 1], [y, groundY - 6]) -
            Math.sin(shatterP * Math.PI) * (24 + i * 6);
          return (
            <polygon
              key={i}
              points={`${sx - sh.size},${sy} ${sx},${sy - sh.size * 0.65} ${sx + sh.size * 0.8},${sy + sh.size * 0.4}`}
              fill="rgba(225, 29, 72, 0.25)"
              stroke={i % 2 === 0 ? COLORS.crimson : COLORS.textPrimary}
              strokeWidth={2}
              strokeLinejoin="round"
              transform={`rotate(${(sh.rot * shatterP).toFixed(1)}, ${sx}, ${sy})`}
            />
          );
        })}
      </g>
    );
  }

  const isCracked = frame >= crackFrame;

  return (
    <g opacity={opacity * popIn * popOut}>
      {/* Acoustic #E11D48 Soundwave Arcs shooting LEFT toward CrowdCluster */}
      {blastFrames.map((bf) => {
        const local = frame - bf;
        if (local < 0 || local > 26) return null;
        const p = local / 26;
        const waveOp = (1 - p) * 0.85;
        return (
          <g key={bf} opacity={waveOp}>
            {[0, 1, 2].map((ring) => {
              const dist = 28 + ring * 22 + p * 115;
              const h = 18 + ring * 10 + p * 34;
              return (
                <path
                  key={ring}
                  d={`M ${x - dist} ${y - h} Q ${x - dist - 14} ${y} ${x - dist} ${y + h}`}
                  fill="none"
                  stroke={COLORS.crimson}
                  strokeWidth={3.2 - ring * 0.6}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
        );
      })}

      {/* Megaphone Cone (pointing LEFT) + Handle */}
      <g transform={`translate(${x}, ${y}) scale(${(popIn * popOut).toFixed(3)})`}>
        {/* Handle */}
        <line
          x1={6}
          y1={4}
          x2={10}
          y2={18}
          stroke={COLORS.textPrimary}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        {/* Cone body */}
        <polygon
          points="12,-5 -24,-17 -24,17 12,5"
          fill="rgba(9, 9, 11, 0.9)"
          stroke={COLORS.crimson}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {/* Rim highlight */}
        <line
          x1={-24}
          y1={-17}
          x2={-24}
          y2={17}
          stroke={COLORS.textPrimary}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        {/* Fracture lines after f840 */}
        {isCracked && (
          <polyline
            points="-6,-10 -12,-2 -5,4 -13,11"
            fill="none"
            stroke={COLORS.textPrimary}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>
    </g>
  );
};
