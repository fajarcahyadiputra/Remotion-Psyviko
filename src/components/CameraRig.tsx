import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useTheme } from "./ThemeProvider";

export interface CameraRigProps {
  /** Camera zoom multiplier (>= 1.0 recommended for edge-safe panning, default 1.0) */
  zoom?: number;
  /** Desired horizontal pan in px (automatically clamped to prevent edge leaks) */
  panX?: number;
  /** Desired vertical pan in px (automatically clamped to prevent edge leaks) */
  panY?: number;
  /** Momentary impact recoil X offset in px (e.g. damped camera shake) */
  recoilX?: number;
  /** Momentary impact recoil Y offset in px */
  recoilY?: number;
  /** Optional subtle organic handheld sinusoidal drift in px (default 0) */
  driftAmplitude?: number;
  /** Stage width in px (default 1080) */
  width?: number;
  /** Stage height in px (default 1920) */
  height?: number;
  /** Disable edge clamping if inner SVG has overscan bleed (default true = auto edge-leak clamped) */
  clampEdges?: boolean;
  children: React.ReactNode;
}

const clamp = (v: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, v));

/**
 * Deterministic 2D Cinematic CameraRig for StageCamera (always separate from FixedHudLayer).
 * Applies automatic edge-leak clamping based on active zoom so canvas edges never leak.
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  zoom = 1,
  panX = 0,
  panY = 0,
  recoilX = 0,
  recoilY = 0,
  driftAmplitude = 0,
  width = 1080,
  height = 1920,
  clampEdges = true,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();

  const safeZoom = Math.max(0.85, zoom);
  const t = frame / Math.max(1, fps);

  // Subtle deterministic organic drift when enabled (zero Math.random)
  const driftX =
    driftAmplitude > 0 ? Math.sin(t * 0.65) * driftAmplitude : 0;
  const driftY =
    driftAmplitude > 0 ? Math.cos(t * 0.48) * driftAmplitude * 0.7 : 0;

  const maxPanX = Math.max(0, ((safeZoom - 1) * width) / 2);
  const maxPanY = Math.max(0, ((safeZoom - 1) * height) / 2);

  const clampedPanX = clampEdges
    ? clamp(panX + driftX, -maxPanX, maxPanX)
    : panX + driftX;
  const clampedPanY = clampEdges
    ? clamp(panY + driftY, -maxPanY, maxPanY)
    : panY + driftY;

  const finalX = clampedPanX + recoilX;
  const finalY = clampedPanY + recoilY;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.canvasBg,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          transform: `translate(${finalX.toFixed(2)}px, ${finalY.toFixed(2)}px) scale(${safeZoom.toFixed(4)})`,
          transformOrigin: `${width / 2}px ${height / 2}px`,
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
