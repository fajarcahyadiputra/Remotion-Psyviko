import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { computeCameraShake, easing } from "../../lib/timing";

export type CameraPreset =
  | "static"
  | "pushIn"
  | "pullOut"
  | "impactShake"
  | "subtlePan";

export interface CameraRigProps {
  /**
   * Restrained camera preset — defaults to "static" (calm, zero restless drift).
   * Design rule: at most ONE purposeful camera move per scene (e.g. punchline or verb impact).
   */
  preset?: CameraPreset;
  /** Local scene frame when the purposeful move begins (default 0) */
  startFrame?: number;
  /** Duration of the camera move in frames (default 24; for impactShake default 8) */
  durationInFrames?: number;
  /** Magnitude: zoom delta for pushIn/pullOut (default 0.06), px for shake/pan */
  intensity?: number;
  /** Pan direction for "subtlePan" ("left" | "right", default "right") */
  panDirection?: "left" | "right";
  /** Transform origin for zoom moves (default "50% 45%" — near focal eye-trace) */
  origin?: string;
  children: React.ReactNode;
}

/**
 * Restrained, strictly clamped CameraRig.
 * Keeps scenes calm and static by default, exposing clean single-purpose moves
 * for punchlines, mental push-ins, or physical prop impacts.
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  preset = "static",
  startFrame = 0,
  durationInFrames,
  intensity,
  panDirection = "right",
  origin = "50% 45%",
  children,
}) => {
  const frame = useCurrentFrame();

  if (preset === "static") {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  let tx = 0;
  let ty = 0;
  let scale = 1;
  let rotateDeg = 0;

  switch (preset) {
    case "pushIn": {
      const dur = Math.max(1, durationInFrames ?? 36);
      const zoomDelta = Math.min(0.18, Math.max(0.01, intensity ?? 0.06));
      scale = interpolate(
        frame,
        [startFrame, startFrame + dur],
        [1, 1 + zoomDelta],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        }
      );
      break;
    }

    case "pullOut": {
      const dur = Math.max(1, durationInFrames ?? 36);
      const zoomDelta = Math.min(0.18, Math.max(0.01, intensity ?? 0.06));
      scale = interpolate(
        frame,
        [startFrame, startFrame + dur],
        [1 + zoomDelta, 1],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        }
      );
      break;
    }

    case "impactShake": {
      const dur = Math.max(2, durationInFrames ?? 8);
      const px = Math.min(16, Math.max(2, intensity ?? 7));
      const shake = computeCameraShake(frame, startFrame, {
        intensity: px,
        durationFrames: dur,
        seed: 777 + startFrame,
      });
      tx = shake.x;
      ty = shake.y;
      rotateDeg = shake.rotateDeg;
      break;
    }

    case "subtlePan": {
      const dur = Math.max(1, durationInFrames ?? 48);
      const px = Math.min(48, Math.max(4, intensity ?? 22));
      const dir = panDirection === "left" ? -1 : 1;
      tx = interpolate(frame, [startFrame, startFrame + dur], [0, px * dir], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeInOutCubic,
      });
      // Slight 1.03x safety scale so subtle pan never exposes black edges
      scale = 1.03;
      break;
    }
  }

  return (
    <AbsoluteFill
      style={{
        transform: `translate(${tx.toFixed(2)}px, ${ty.toFixed(
          2
        )}px) scale(${scale.toFixed(4)}) rotate(${rotateDeg.toFixed(3)}deg)`,
        transformOrigin: origin,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
