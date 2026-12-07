import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface ThrownStoneSpec {
  id: string;
  launchFrame: number;
  hitFrame: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  groundY: number;
  /** Oversized heavy boulder for Scenario 6 crisis */
  heavy?: boolean;
  /** Optional frame when Builder picks up the fallen stone (vanishes cleanly after 4f handoff) */
  pickupFrame?: number;
}

export interface ThrownStoneProps {
  frame: number;
  stones: ThrownStoneSpec[];
  opacity?: number;
}

/**
 * Cold Blue (#3B82F6) ballistic ridicule stones flying in deterministic parabolic arcs
 * from CrowdCluster (x: 220) to builders (x: 540), resting on groundY after impact.
 */
export const ThrownStone: React.FC<ThrownStoneProps> = ({
  frame,
  stones,
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;

  return (
    <g opacity={opacity}>
      {stones.map((st, idx) => {
        if (frame < st.launchFrame) return null;
        // Strict 4f pop-out handoff when picked up by Builder
        const pickupFade =
          st.pickupFrame !== undefined
            ? interpolate(frame, [st.pickupFrame - 2, st.pickupFrame + 2], [1, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })
            : 1;
        if (pickupFade <= 0.01) return null;

        const r = st.heavy ? 18 : 9.5;
        let cx = st.startX;
        let cy = st.startY;
        let rot = 0;
        let showTrail = false;

        if (frame <= st.hitFrame) {
          // Flight phase: crisp parabolic arc
          const p = interpolate(frame, [st.launchFrame, st.hitFrame], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          cx = interpolate(p, [0, 1], [st.startX, st.targetX]);
          const arcLift = Math.sin(p * Math.PI) * (st.heavy ? 92 : 68);
          cy = interpolate(p, [0, 1], [st.startY, st.targetY]) - arcLift;
          rot = p * 320 + idx * 45;
          showTrail = true;
        } else {
          // Post-impact: bounces down onto groundY and rests
          const fallP = interpolate(frame, [st.hitFrame, st.hitFrame + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easing.easeOutCubic,
          });
          const restOffset = ((idx % 3) - 1) * 18;
          cx = interpolate(fallP, [0, 1], [st.targetX, st.targetX - 16 + restOffset]);
          cy = interpolate(fallP, [0, 1], [st.targetY, st.groundY - r * 0.72]);
          rot = 320 + fallP * 85 + idx * 45;
        }

        // Tactile concrete/stone shading morphing cold-blue -> warm amber on pickup
        const isWarming =
          st.pickupFrame !== undefined && frame >= st.pickupFrame - 12;
        const strokeHex = isWarming ? COLORS.amber : "#93C5FD";
        const fillMain = isWarming ? "#78350F" : "#334155";

        return (
          <g key={st.id} opacity={pickupFade}>
            {showTrail && (
              <line
                x1={cx - 28}
                y1={cy + 6}
                x2={cx - 6}
                y2={cy}
                stroke={COLORS.coldBlue}
                strokeWidth={st.heavy ? 3.4 : 2.2}
                strokeLinecap="round"
                opacity={0.48}
              />
            )}
            <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${rot.toFixed(1)})`}>
              <polygon
                points={`${-r},${-r * 0.2} ${-r * 0.4},${-r * 0.9} ${r * 0.65},${-r * 0.7} ${r},${r * 0.25} ${r * 0.3},${r * 0.85} ${-r * 0.7},${r * 0.65}`}
                fill={fillMain}
                stroke={strokeHex}
                strokeWidth={st.heavy ? 3 : 2}
                strokeLinejoin="round"
              />
              {/* Tactile stone surface crack & highlight */}
              <polyline
                points={`${-r * 0.35},${-r * 0.2} ${0},${r * 0.05} ${r * 0.35},${-r * 0.15}`}
                fill="none"
                stroke="rgba(9, 9, 11, 0.55)"
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            </g>
          </g>
        );
      })}
    </g>
  );
};
