import React from "react";
import { interpolate } from "remotion";
import {
  StickmanRig,
  type StickmanExpression,
  type StickmanPoseName,
} from "../../../components/stickman/StickmanRig";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface PaidOffSedanProps {
  frame: number;
  /** Center X of sedan */
  x: number;
  /** Baseline road Y (BOTTOM_GROUND_Y = 1495) */
  groundY: number;
  /** Wheel rotation angle in degrees */
  wheelRotDeg: number;
  /** Subtle engine hum chassis bounce */
  chassisBounceY?: number;
  /** Amber under-glow reflection on golden road (0..1 in Act 4) */
  goldenGlow?: number;
  /** Array of frames when amber fuel/cash cells drop into trunk */
  fuelDropFrames?: number[];
  /** Seated driver pose inside cabin (null while boarding) */
  driverPose: StickmanPoseName | null;
  driverExpression?: StickmanExpression;
  opacity?: number;
}

/**
 * Modest matte boxy Paid-Off Sedan anchored strictly at bottom-center (x, groundY = 1495).
 * Never replaced — consistent silhouette communicates endurance & ownership.
 */
export const PaidOffSedan: React.FC<PaidOffSedanProps> = ({
  frame,
  x,
  groundY,
  wheelRotDeg,
  chassisBounceY = 0,
  goldenGlow = 0,
  fuelDropFrames = [],
  driverPose,
  driverExpression = "neutral",
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;

  const wheelR = 18;
  const rearWheelX = -52;
  const frontWheelX = 52;
  const seatLocalX = -4;

  return (
    <g transform={`translate(${x}, ${groundY})`} opacity={opacity}>
      {/* Golden under-glow reflection when riding the golden track */}
      {goldenGlow > 0.02 && (
        <ellipse
          cx={0}
          cy={-2}
          rx={106}
          ry={11}
          fill={COLORS.amber}
          opacity={0.28 * goldenGlow}
        />
      )}

      {/* Ground contact shadow */}
      <ellipse cx={0} cy={0} rx={88} ry={4.5} fill="#000000" opacity={0.65} />

      {/* Amber Fuel / Cash Cells dropping cleanly into Sedan Trunk */}
      {fuelDropFrames.map((dropF, idx) => {
        const rel = frame - dropF;
        if (rel < 0 || rel > 22) return null;
        const p = interpolate(rel, [0, 18], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeInCubic,
        });
        const alpha = interpolate(rel, [0, 4, 16, 22], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const cy = interpolate(p, [0, 1], [-152, -58]);
        return (
          <g key={idx} transform={`translate(-66, ${cy})`} opacity={alpha}>
            <circle
              cx={0}
              cy={0}
              r={11}
              fill="#1A1408"
              stroke={COLORS.amber}
              strokeWidth={2.6}
            />
            <text
              x={0}
              y={4}
              textAnchor="middle"
              fill={COLORS.amber}
              fontSize={12}
              fontWeight={900}
            >
              $
            </text>
          </g>
        );
      })}

      {/* Boxy Matte Sedan Chassis (75% stroke opacity in Act 1-2, crisp white + amber trim in Act 4) */}
      <g transform={`translate(0, ${chassisBounceY})`}>
        <path
          d="M -86 -24 L -84 -54 L -52 -56 L -38 -88 L 28 -88 L 46 -56 L 88 -50 L 88 -24 Z"
          fill="#0E0E12"
          stroke={COLORS.textPrimary}
          strokeWidth={4}
          strokeOpacity={0.78 + goldenGlow * 0.22}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Boxy Window */}
        <path
          d="M -32 -82 L 24 -82 L 38 -56 L -42 -56 Z"
          fill="#09090B"
          stroke={COLORS.textPrimary}
          strokeWidth={2.2}
          strokeOpacity={0.55}
        />
        {/* Seated Driver visible cleanly inside the cabin window */}
        {driverPose && (
          <StickmanRig
            pose={driverPose}
            x={seatLocalX}
            y={-48}
            scale={0.28}
            facing="right"
            anchorMode="pelvis"
            hideLegs
            strokeColor={COLORS.textPrimary}
            strokeWidth={14}
            expression={driverExpression}
            livingIdle={false}
            filterId="sedan-driver"
          />
        )}
        {/* Steering wheel */}
        <line
          x1={26}
          y1={-56}
          x2={16}
          y2={-70}
          stroke={COLORS.textPrimary}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        {/* Warm amber ownership trim glow along rocker panel */}
        {goldenGlow > 0.05 && (
          <line
            x1={-76}
            y1={-28}
            x2={78}
            y2={-28}
            stroke={COLORS.amber}
            strokeWidth={3.2}
            strokeLinecap="round"
            opacity={goldenGlow * 0.9}
          />
        )}
        {/* Headlight */}
        <line
          x1={82}
          y1={-44}
          x2={89}
          y2={-44}
          stroke={goldenGlow > 0.2 ? COLORS.amber : COLORS.textPrimary}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
      </g>

      {/* Rear & Front Tires resting strictly tangentially on groundY */}
      {[rearWheelX, frontWheelX].map((wx, idx) => (
        <g key={idx} transform={`translate(${wx}, ${-wheelR}) rotate(${wheelRotDeg})`}>
          <circle
            cx={0}
            cy={0}
            r={wheelR}
            fill="#09090B"
            stroke={COLORS.textPrimary}
            strokeWidth={4}
            strokeOpacity={0.85}
          />
          <circle
            cx={0}
            cy={0}
            r={6}
            fill="none"
            stroke={goldenGlow > 0.2 ? COLORS.amber : COLORS.textMuted}
            strokeWidth={2.2}
          />
          <line x1={-wheelR + 5} y1={0} x2={wheelR - 5} y2={0} stroke={COLORS.textDim} strokeWidth={2} />
        </g>
      ))}
    </g>
  );
};
