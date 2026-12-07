import React from "react";
import { interpolate } from "remotion";
import { COLORS } from "../../../lib/theme";
import { easing } from "../../../lib/timing";

export interface StarterToolProps {
  frame: number;
  x: number;
  groundY: number;
  /** Optional frame when tool drops to groundY (Panel 1 f270) */
  dropFrame?: number;
  /** Optional strict 4-frame pop-out start (Panel 2 f296..f300, Panel 3 f1256..f1260) */
  popOutStartFrame?: number;
  /** Show small crooked starter brick on pad */
  showStarterBrick?: boolean;
  opacity?: number;
}

/**
 * Minimalist builder's trowel + tiny crooked starter brick.
 * Strictly obeys 4-frame pop-out zero-overlap contract when swapped or stowed.
 */
export const StarterTool: React.FC<StarterToolProps> = ({
  frame,
  x,
  groundY,
  dropFrame,
  popOutStartFrame,
  showStarterBrick = true,
  opacity = 1,
}) => {
  const popOut =
    popOutStartFrame !== undefined
      ? interpolate(frame, [popOutStartFrame, popOutStartFrame + 4], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  if (popOut <= 0.005 || opacity <= 0.005) return null;

  const isDropped = dropFrame !== undefined && frame >= dropFrame;
  const dropP =
    isDropped && dropFrame !== undefined
      ? interpolate(frame, [dropFrame, dropFrame + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        })
      : 0;

  const toolX = x - 10 + dropP * 14;
  const toolY = interpolate(dropP, [0, 1], [groundY - 76, groundY - 6]);
  const toolRot = interpolate(dropP, [0, 1], [-22, 84]);

  return (
    <g opacity={opacity * popOut}>
      {/* Tiny crooked starter brick on the build pad */}
      {showStarterBrick && (
        <g transform={`translate(${x + 26}, ${groundY - 8}) rotate(-6)`}>
          <rect
            x={-16}
            y={-7}
            width={32}
            height={14}
            rx={2}
            fill="rgba(250, 250, 250, 0.14)"
            stroke="rgba(250, 250, 250, 0.55)"
            strokeWidth={2}
          />
        </g>
      )}

      {/* Minimalist Trowel / Hammer Tool */}
      <g
        transform={`translate(${toolX.toFixed(1)}, ${toolY.toFixed(1)}) rotate(${toolRot.toFixed(
          1
        )}) scale(${popOut.toFixed(3)})`}
      >
        <line
          x1={-12}
          y1={0}
          x2={8}
          y2={0}
          stroke={COLORS.textPrimary}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <polygon
          points="8,-5 22,0 8,5"
          fill="rgba(250, 250, 250, 0.25)"
          stroke={COLORS.textPrimary}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
};
