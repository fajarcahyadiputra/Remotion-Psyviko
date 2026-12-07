import React from "react";
import { interpolate } from "remotion";
import { StickmanRig, type StickmanPoseName } from "../../../components/stickman/StickmanRig";
import { COLORS } from "../../../lib/theme";

export interface CrowdClusterProps {
  frame: number;
  groundY: number;
  mockStartFrame: number;
  /** Optional frame when crowd snaps into silent upward gaze (Panel 3 f2040) */
  silentGazeFrame?: number;
  /** Optional horizontal pushback in px when Ego blasts megaphone */
  pushbackPx?: number;
  /** Unique filter prefix to avoid duplicate SVG filter IDs */
  panelKey: string;
  opacity?: number;
}

/**
 * 4 minimalist crowd silhouettes strictly confined inside x: 112..230 (<= 235 boundary).
 * Transitions cleanly: idle -> crowd_mock -> crowd_silent_gaze (with dropped stones at feet).
 */
export const CrowdCluster: React.FC<CrowdClusterProps> = ({
  frame,
  groundY,
  mockStartFrame,
  silentGazeFrame,
  pushbackPx = 0,
  panelKey,
  opacity = 1,
}) => {
  if (opacity <= 0.005) return null;

  const isSilent = silentGazeFrame !== undefined && frame >= silentGazeFrame;
  const isMocking = !isSilent && frame >= mockStartFrame;

  const pose: StickmanPoseName = isSilent
    ? "crowd_silent_gaze"
    : isMocking
      ? "crowd_mock"
      : "idle";

  // 4 staggered silhouettes strictly within x: 118..224
  const members = [
    { x: 124, scale: 0.56, seed: 11, look: isSilent ? -18 : 6 },
    { x: 156, scale: 0.6, seed: 23, look: isSilent ? -20 : 8 },
    { x: 188, scale: 0.58, seed: 37, look: isSilent ? -22 : 10 },
    { x: 218, scale: 0.62, seed: 51, look: isSilent ? -22 : 12 },
  ];

  // Dropped stones resting silently at crowd's feet after f2040
  const dropProgress =
    isSilent && silentGazeFrame !== undefined
      ? interpolate(frame, [silentGazeFrame, silentGazeFrame + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  return (
    <g opacity={opacity} transform={`translate(${(-pushbackPx).toFixed(2)}, 0)`}>
      {members.map((m, idx) => (
        <StickmanRig
          key={idx}
          pose={pose}
          x={m.x}
          y={groundY}
          scale={m.scale}
          facing="right"
          strokeColor="rgba(228, 228, 231, 0.52)"
          strokeWidth={10}
          expression="none"
          renderStyle="cinematic"
          headLookTarget={m.look}
          livingIdle={!isSilent}
          idleSeed={m.seed}
          filterId={`crowd-${panelKey}-${idx}`}
        />
      ))}

      {/* Dropped Cold Blue stones resting harmlessly at crowd's feet after silence snap */}
      {isSilent && (
        <g opacity={0.68}>
          {[142, 178, 212, 232].map((sx, i) => {
            const sy = interpolate(dropProgress, [0, 1], [groundY - 58, groundY - 5]);
            return (
              <polygon
                key={i}
                points={`${sx - 6},${sy} ${sx - 2},${sy - 6} ${sx + 5},${sy - 4} ${sx + 6},${sy + 2} ${sx - 3},${sy + 3}`}
                fill="rgba(59, 130, 246, 0.35)"
                stroke={COLORS.coldBlue}
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
