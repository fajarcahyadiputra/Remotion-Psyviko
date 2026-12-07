import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { easing } from "../../lib/timing";

export type SceneTransitionType =
  | "instant"
  | "snap"
  | "slideLeft"
  | "pushIn"
  | "pullOut"
  | "matchCut";

export interface SceneTransitionProps {
  /** Purposeful cause-and-effect transition preset (default "instant" for Scene 1 at Frame 0) */
  type?: SceneTransitionType;
  /** Transition duration in frames (recommended 6-10 frames; default 8) */
  durationInFrames?: number;
  /**
   * Optional starting pixel offset for "matchCut" transitions to carry a focal prop
   * smoothly from its previous scene screen position into its new anchor.
   */
  matchCutFromOffset?: { x: number; y: number; scale?: number };
  /**
   * Force Scene 1 Frame 0 instant visibility (opacity: 1 at frame 0, never fade from black).
   * Automatically enforced when type === "instant".
   */
  isOpeningScene?: boolean;
  children: React.ReactNode;
}

/**
 * Lightweight, strictly clamped scene transition wrapper (6-10 frames).
 * Uses local frame inside a <Sequence> so each scene's entrance is deterministic
 * and never leaks beyond its [start, end) half-open interval.
 */
export const SceneTransition: React.FC<SceneTransitionProps> = ({
  type = "instant",
  durationInFrames = 8,
  matchCutFromOffset,
  isOpeningScene = false,
  children,
}) => {
  const localFrame = useCurrentFrame();
  const dur = Math.max(1, Math.min(14, Math.round(durationInFrames)));

  // Rule: Scene 1 at Frame 0 MUST render at opacity 1 immediately (zero black fade-in)
  if (isOpeningScene || type === "instant") {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const p = interpolate(localFrame, [0, dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  let transform = "none";
  let opacity = 1;

  switch (type) {
    case "snap": {
      // Crisp beat change: subtle micro-settle without fade-to-black
      const scale = interpolate(p, [0, 1], [1.03, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      transform = `scale(${scale})`;
      break;
    }

    case "slideLeft": {
      // Moving forward in time/situation
      const tx = interpolate(p, [0, 1], [180, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      opacity = interpolate(p, [0, 0.35], [0.4, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      transform = `translateX(${tx}px)`;
      break;
    }

    case "pushIn": {
      // Entering mental / visual metaphor world (zooming into the head/mind)
      const scale = interpolate(p, [0, 1], [0.84, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      opacity = interpolate(p, [0, 0.4], [0.35, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      transform = `scale(${scale})`;
      break;
    }

    case "pullOut": {
      // Returning from metaphor world back to real-life desk/world
      const scale = interpolate(p, [0, 1], [1.18, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      opacity = interpolate(p, [0, 0.4], [0.35, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      transform = `scale(${scale})`;
      break;
    }

    case "matchCut": {
      // Carry focal prop/eye-trace smoothly across two scenes
      const fromX = matchCutFromOffset?.x ?? 0;
      const fromY = matchCutFromOffset?.y ?? 0;
      const fromScale = matchCutFromOffset?.scale ?? 1.06;
      const tx = interpolate(p, [0, 1], [fromX, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const ty = interpolate(p, [0, 1], [fromY, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const sc = interpolate(p, [0, 1], [fromScale, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      transform = `translate(${tx}px, ${ty}px) scale(${sc})`;
      break;
    }
  }

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform,
        transformOrigin: "50% 48%",
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
