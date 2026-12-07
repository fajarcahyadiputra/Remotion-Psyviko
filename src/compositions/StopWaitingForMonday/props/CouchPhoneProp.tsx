import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface CouchPhonePropProps {
  frame: number;
  /** Center X of the sofa (seat surface sits at groundY - 38) */
  x: number;
  /** Panel floor baseline Y (820) */
  groundY: number;
  /** Frame when sofa slides in smoothly */
  spawnFrame: number;
  /** Whether the glowing blue smartphone is currently active in character's hands */
  showPhoneGlow?: boolean;
  opacity?: number;
}

/**
 * Minimalist dark-slate sofa grounded on groundY (seatY = groundY - 38),
 * accompanied by a cold-blue glowing smartphone + 2 crumpled wrappers on the floor.
 */
export const CouchPhoneProp: React.FC<CouchPhonePropProps> = ({
  frame,
  x,
  groundY,
  spawnFrame,
  showPhoneGlow = true,
  opacity = 1,
}) => {
  if (frame < spawnFrame || opacity <= 0.005) return null;

  const slideP = interpolate(frame, [spawnFrame, spawnFrame + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  const dx = interpolate(slideP, [0, 1], [54, 0]);
  const seatY = groundY - 38;
  const screenPulse = 0.72 + 0.28 * Math.sin(frame * 0.2);

  return (
    <g
      transform={`translate(${(x + dx).toFixed(1)}, 0)`}
      opacity={opacity * slideP}
    >
      {/* Sofa Ground Shadow */}
      <ellipse cx={0} cy={groundY + 2} rx={82} ry={7} fill="rgba(0,0,0,0.65)" />

      {/* Backrest cushion (left side so reclined character leans into it naturally!) */}
      <path
        d={`M -72 ${groundY - 12} L -72 ${seatY - 58} C -72 ${seatY - 68}, -52 ${seatY - 68}, -46 ${seatY - 56} L -34 ${seatY} Z`}
        fill="#1E293B"
        stroke="rgba(250, 250, 250, 0.45)"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />

      {/* Main horizontal seat cushion (top edge = exact seatY = groundY - 38) */}
      <rect
        x={-68}
        y={seatY}
        width={136}
        height={26}
        rx={8}
        fill="#1E293B"
        stroke="rgba(250, 250, 250, 0.45)"
        strokeWidth={2.5}
      />

      {/* Front armrest */}
      <rect
        x={52}
        y={seatY - 16}
        width={20}
        height={42}
        rx={6}
        fill="#0F172A"
        stroke="rgba(250, 250, 250, 0.4)"
        strokeWidth={2.2}
      />

      {/* Sofa legs firmly touching groundY */}
      <line x1={-56} y1={groundY - 12} x2={-58} y2={groundY} stroke={COLORS.textMuted} strokeWidth={4} strokeLinecap="round" />
      <line x1={58} y1={groundY - 12} x2={60} y2={groundY} stroke={COLORS.textMuted} strokeWidth={4} strokeLinecap="round" />

      {/* Glowing Cold-Blue Smartphone & soft screen illumination cone */}
      {showPhoneGlow && (
        <g opacity={screenPulse}>
          <polygon
            points={`28,${seatY - 66} -12,${seatY - 102} -12,${seatY - 52}`}
            fill={COLORS.coldBlue}
            opacity={0.22}
          />
          <rect
            x={24}
            y={seatY - 76}
            width={11}
            height={22}
            rx={2.5}
            fill={COLORS.coldBlue}
            stroke={COLORS.textPrimary}
            strokeWidth={1.8}
            transform={`rotate(14, 29, ${seatY - 65})`}
          />
        </g>
      )}

      {/* 2 Minimalist Crumpled Food Wrappers resting on floor */}
      <polygon
        points={`88,${groundY} 94,${groundY - 9} 104,${groundY - 5} 108,${groundY}`}
        fill="rgba(225, 29, 72, 0.28)"
        stroke={COLORS.crimson}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <polygon
        points={`116,${groundY} 121,${groundY - 7} 130,${groundY - 6} 134,${groundY}`}
        fill="rgba(250, 250, 250, 0.14)"
        stroke="rgba(250, 250, 250, 0.45)"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </g>
  );
};
