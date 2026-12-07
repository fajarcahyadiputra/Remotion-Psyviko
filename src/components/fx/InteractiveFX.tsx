import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  COLORS,
  FONTS,
  resolveAccentHex,
  type SemanticAccent,
} from "../../lib/theme";
import { easing, seededRange } from "../../lib/timing";

// ============================================================================
// 1. ImpactBurst — Minimalist Swiss-Noir deterministic particle burst at (x, y)
// ============================================================================
export type ImpactBurstVariant = "spark" | "dust" | "crack" | "ring";

export interface ImpactBurstProps {
  /** Burst style: sharp radial sparks, soft floor dust puffs, jagged fracture lines, or expanding ring */
  variant?: ImpactBurstVariant;
  /** Center X in SVG coordinates */
  x: number;
  /** Center Y in SVG coordinates */
  y: number;
  /** Frame when impact triggers */
  triggerFrame: number;
  /** Semantic accent color (default Crisp White / Amber) */
  accent?: SemanticAccent | string;
  /** Burst duration in frames (default 26) */
  durationFrames?: number;
  /** Overall scale multiplier (default 1.0) */
  scale?: number;
  /** Deterministic random seed */
  seed?: number;
  /** Strict exit opacity multiplier for 0% ghosting */
  exitOpacity?: number;
}

export const ImpactBurst: React.FC<ImpactBurstProps> = ({
  variant = "spark",
  x,
  y,
  triggerFrame,
  accent = "white",
  durationFrames = 26,
  scale = 1,
  seed = 101,
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  const safeExit = Math.max(0, Math.min(1, exitOpacity));

  if (local < 0 || local > durationFrames || safeExit <= 0.005) {
    return null;
  }

  const accentHex = resolveAccentHex(accent);
  const p = interpolate(local, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const op = (1 - p) * 0.86 * safeExit;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} opacity={op}>
      {variant === "spark" &&
        Array.from({ length: 8 }, (_, i) => {
          const angle =
            (i / 8) * Math.PI * 2 + seededRange(seed + i * 13, -0.22, 0.22);
          const dist = (10 + p * seededRange(seed + i * 19, 34, 58));
          const len = seededRange(seed + i * 29, 8, 16) * (1 - p * 0.45);
          const x1 = Math.cos(angle) * Math.max(0, dist - len);
          const y1 = Math.sin(angle) * Math.max(0, dist - len);
          const x2 = Math.cos(angle) * dist;
          const y2 = Math.sin(angle) * dist;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={i % 2 === 0 ? accentHex : COLORS.textPrimary}
              strokeWidth={2.4 * (1 - p * 0.4)}
              strokeLinecap="round"
            />
          );
        })}

      {variant === "dust" && (
        <>
          <line
            x1={-22 - p * 54}
            y1={0}
            x2={22 + p * 54}
            y2={0}
            stroke={accentHex}
            strokeWidth={2.8 * (1 - p * 0.6)}
            strokeLinecap="round"
            opacity={0.75}
          />
          {[-1, 1].map((side) =>
            [0, 1, 2].map((k) => {
              const px = side * (16 + p * (28 + k * 14));
              const py = -4 - p * (14 + k * 11);
              const r = (3.8 - k * 0.7) * (0.65 + p * 0.85);
              return (
                <circle
                  key={`${side}-${k}`}
                  cx={px}
                  cy={py}
                  r={r}
                  fill="none"
                  stroke={k === 0 ? accentHex : COLORS.textMuted}
                  strokeWidth={1.8}
                />
              );
            })
          )}
        </>
      )}

      {variant === "crack" &&
        Array.from({ length: 5 }, (_, i) => {
          const baseAngle = -Math.PI * 0.9 + (i / 4) * Math.PI * 0.8;
          const reach = 14 + p * seededRange(seed + i * 17, 28, 48);
          const midX = Math.cos(baseAngle + 0.18) * reach * 0.55;
          const midY = Math.sin(baseAngle + 0.18) * reach * 0.55;
          const endX = Math.cos(baseAngle - 0.12) * reach;
          const endY = Math.sin(baseAngle - 0.12) * reach;
          return (
            <polyline
              key={i}
              points={`0,0 ${midX.toFixed(1)},${midY.toFixed(1)} ${endX.toFixed(
                1
              )},${endY.toFixed(1)}`}
              fill="none"
              stroke={accentHex}
              strokeWidth={2.8 * (1 - p * 0.35)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

      {variant === "ring" && (
        <>
          <circle
            cx={0}
            cy={0}
            r={12 + p * 54}
            fill="none"
            stroke={accentHex}
            strokeWidth={3.2 * (1 - p * 0.65)}
          />
          <circle
            cx={0}
            cy={0}
            r={6 + p * 34}
            fill="none"
            stroke={COLORS.textPrimary}
            strokeWidth={1.6 * (1 - p * 0.5)}
            opacity={0.65}
          />
        </>
      )}
    </g>
  );
};

// ============================================================================
// 2. DeltaPopup — Floating telemetry feedback (e.g. +$10K, -$850, +1%, 1 BREATH)
// ============================================================================
export interface DeltaPopupProps {
  /** Concise feedback string (e.g. "+$10K", "-$850", "+1%", "STRESS +20%", "1 BREATH") */
  text: string;
  /** Origin X */
  x: number;
  /** Origin Y */
  y: number;
  /** Frame when popup springs into view */
  triggerFrame: number;
  /** Total visible lifespan in frames (30..45 recommended, default 38) */
  durationFrames?: number;
  /** Vertical rise distance in px (default 44) */
  risePx?: number;
  /** Semantic accent color */
  accent?: SemanticAccent | string;
  /** Font size in px (default 24) */
  fontSize?: number;
  /** Render as SVG <g> (default true) or HTML <div> overlay (false) */
  asSvg?: boolean;
  /** Strict exit opacity multiplier */
  exitOpacity?: number;
}

export const DeltaPopup: React.FC<DeltaPopupProps> = ({
  text,
  x,
  y,
  triggerFrame,
  durationFrames = 38,
  risePx = 44,
  accent = "amber",
  fontSize = 24,
  asSvg = true,
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - triggerFrame;
  const safeExit = Math.max(0, Math.min(1, exitOpacity));

  if (local < 0 || local > durationFrames || safeExit <= 0.005) {
    return null;
  }

  const accentHex = resolveAccentHex(accent);
  const pop = spring({
    frame: local,
    fps,
    config: { damping: 14, stiffness: 240, mass: 0.75 },
  });

  const fadeOutStart = Math.max(10, durationFrames - 14);
  const opacity =
    interpolate(local, [0, 5, fadeOutStart, durationFrames], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }) * safeExit;

  const driftY =
    interpolate(pop, [0, 1], [12, 0]) -
    interpolate(local, [0, durationFrames], [0, risePx], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
  const scale = interpolate(pop, [0, 1], [0.78, 1]);

  if (asSvg) {
    return (
      <g
        transform={`translate(${x}, ${(y + driftY).toFixed(2)}) scale(${scale.toFixed(3)})`}
        opacity={opacity}
      >
        <text
          x={0}
          y={0}
          textAnchor="middle"
          fill={accentHex}
          fontFamily={FONTS.hud}
          fontSize={fontSize}
          fontWeight={900}
          letterSpacing="1.6"
          style={{
            fontVariantNumeric: "tabular-nums",
            filter: `drop-shadow(0 0 10px ${accentHex}66)`,
          }}
        >
          {text}
        </text>
      </g>
    );
  }

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + driftY,
        transform: `translate(-50%, -50%) scale(${scale.toFixed(3)})`,
        opacity,
        pointerEvents: "none",
        whiteSpace: "nowrap",
        fontFamily: FONTS.hud,
        fontSize,
        fontWeight: 900,
        letterSpacing: "0.08em",
        color: accentHex,
        fontVariantNumeric: "tabular-nums",
        textShadow: `0 0 14px ${accentHex}66`,
      }}
    >
      {text}
    </div>
  );
};

// ============================================================================
// 3. StrainGauge — Ultra-thin tension/energy/fatigue bar (90-140px x 6px)
//    #FAFAFA (<60%) -> #F59E0B (60-80%) -> pulsing #E11D48 + micro-shake (>85%)
// ============================================================================
export interface StrainGaugeProps {
  /** Normalized fill value 0..1 */
  value: number;
  /** Center X in SVG coordinates */
  x: number;
  /** Center Y in SVG coordinates */
  y: number;
  /** Width in px (90..140 recommended, default 116) */
  width?: number;
  /** Height in px (default 6) */
  height?: number;
  /** Optional concise 1-word label above bar (e.g. "STRAIN", "LOAD", "DEBT") */
  label?: string;
  /** Optional frame when gauge visually snaps/fractures at failure */
  snapFrame?: number;
  /** Strict exit opacity multiplier */
  exitOpacity?: number;
}

export const StrainGauge: React.FC<StrainGaugeProps> = ({
  value,
  x,
  y,
  width = 116,
  height = 6,
  label,
  snapFrame,
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const safeExit = Math.max(0, Math.min(1, exitOpacity));
  if (safeExit <= 0.005) return null;

  const clamped = Math.max(0, Math.min(1, value));
  const isDanger = clamped > 0.85;
  const isWarning = clamped >= 0.6 && !isDanger;
  const isSnapped = snapFrame !== undefined && frame >= snapFrame;

  const fillColor = isDanger
    ? COLORS.crimson
    : isWarning
      ? COLORS.amber
      : COLORS.textPrimary;

  // Deterministic micro-shake & crimson pulse when > 85%
  const shakeX =
    isDanger && !isSnapped ? Math.sin(frame * 2.7) * 2.2 : 0;
  const shakeY =
    isDanger && !isSnapped ? Math.cos(frame * 3.1) * 1.1 : 0;
  const dangerPulse =
    isDanger && !isSnapped ? 0.72 + 0.28 * Math.sin(frame * 0.55) : 1;

  // Snap split offset when failed
  const snapP =
    isSnapped && snapFrame !== undefined
      ? interpolate(frame, [snapFrame, snapFrame + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        })
      : 0;
  const snapFade = isSnapped ? 1 - snapP * 0.75 : 1;

  const leftX = -width / 2;
  const fillW = width * clamped;

  return (
    <g
      transform={`translate(${(x + shakeX).toFixed(2)}, ${(y + shakeY).toFixed(2)})`}
      opacity={safeExit * snapFade}
    >
      {label && (
        <text
          x={0}
          y={-8}
          textAnchor="middle"
          fill={isDanger ? COLORS.crimson : COLORS.textMuted}
          fontFamily={FONTS.hud}
          fontSize={12}
          fontWeight={800}
          letterSpacing="1.8"
          opacity={dangerPulse}
        >
          {label}
        </text>
      )}

      {!isSnapped ? (
        <>
          {/* Track */}
          <rect
            x={leftX}
            y={-height / 2}
            width={width}
            height={height}
            rx={height / 2}
            fill="rgba(250, 250, 250, 0.14)"
          />
          {/* Active Fill */}
          <rect
            x={leftX}
            y={-height / 2}
            width={Math.max(0, fillW)}
            height={height}
            rx={height / 2}
            fill={fillColor}
            opacity={dangerPulse}
            style={
              isDanger
                ? { filter: `drop-shadow(0 0 8px ${COLORS.crimson}AA)` }
                : undefined
            }
          />
        </>
      ) : (
        /* Snapped broken halves drifting slightly apart */
        <>
          <rect
            x={leftX - snapP * 8}
            y={-height / 2 + snapP * 4}
            width={width * 0.46}
            height={height}
            rx={height / 2}
            fill={COLORS.crimson}
            transform={`rotate(${(-snapP * 9).toFixed(1)}, ${leftX}, 0)`}
          />
          <rect
            x={width * 0.04 + snapP * 8}
            y={-height / 2 + snapP * 5}
            width={width * 0.46}
            height={height}
            rx={height / 2}
            fill={COLORS.crimson}
            transform={`rotate(${(snapP * 11).toFixed(1)}, ${width / 2}, 0)`}
          />
        </>
      )}
    </g>
  );
};

// ============================================================================
// 4. FocusSpotlight — Smooth radial spotlight & automatic panel dimming
// ============================================================================
export interface FocusSpotlightProps {
  /** Active panel index (0..panelCount-1), or null for balanced neutral stage */
  activePanelIndex: number | null;
  /** Number of panels (2 or 3, default 2) */
  panelCount?: 2 | 3;
  /** "vertical" = stacked top/bottom rows; "horizontal" = side-by-side columns */
  layout?: "vertical" | "horizontal";
  /** Dimming opacity over inactive panels (0..0.75, default 0.48) */
  dimOpacity?: number;
  /** Optional safe stage bounds (defaults to 1080x1920 full frame) */
  bounds?: { left: number; top: number; width: number; height: number };
  /** Optional semantic tint for subtle spotlight glow */
  accent?: SemanticAccent | string;
  /** Strict exit opacity multiplier */
  exitOpacity?: number;
}

export const FocusSpotlight: React.FC<FocusSpotlightProps> = ({
  activePanelIndex,
  panelCount = 2,
  layout = "vertical",
  dimOpacity = 0.48,
  bounds = { left: 0, top: 0, width: 1080, height: 1920 },
  accent = "white",
  exitOpacity = 1,
}) => {
  const safeExit = Math.max(0, Math.min(1, exitOpacity));
  if (activePanelIndex === null || safeExit <= 0.005) {
    return null;
  }

  const accentHex = resolveAccentHex(accent);
  const clampedIdx = Math.max(0, Math.min(panelCount - 1, activePanelIndex));
  const panels = Array.from({ length: panelCount }, (_, i) => i);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: safeExit }}>
      {panels.map((idx) => {
        const isActive = idx === clampedIdx;
        const rect =
          layout === "horizontal"
            ? {
                left: bounds.left + (bounds.width / panelCount) * idx,
                top: bounds.top,
                width: bounds.width / panelCount,
                height: bounds.height,
              }
            : {
                left: bounds.left,
                top: bounds.top + (bounds.height / panelCount) * idx,
                width: bounds.width,
                height: bounds.height / panelCount,
              };

        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              background: isActive
                ? `radial-gradient(circle at 50% 56%, ${accentHex}14 0%, transparent 66%)`
                : `rgba(9, 9, 11, ${dimOpacity})`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

// ============================================================================
// 5. BreathRing — Calm concentric expanding ring anchored at character's chest
// ============================================================================
export interface BreathRingProps {
  /** Center X in SVG coordinates */
  x: number;
  /** Center Y in SVG coordinates */
  y: number;
  /** Frame when calm breath expansion begins */
  triggerFrame: number;
  /** Expansion lifespan in frames (default 44) */
  durationFrames?: number;
  /** Semantic accent color (default warm amber) */
  accent?: SemanticAccent | string;
  /** Peak outer radius in px (default 92) */
  maxRadius?: number;
  /** Strict exit opacity multiplier for 0% ghosting */
  exitOpacity?: number;
}

export const BreathRing: React.FC<BreathRingProps> = ({
  x,
  y,
  triggerFrame,
  durationFrames = 44,
  accent = "amber",
  maxRadius = 92,
  exitOpacity = 1,
}) => {
  const frame = useCurrentFrame();
  const local = frame - triggerFrame;
  const safeExit = Math.max(0, Math.min(1, exitOpacity));

  if (local < 0 || local > durationFrames || safeExit <= 0.005) {
    return null;
  }

  const accentHex = resolveAccentHex(accent);
  const p = interpolate(local, [0, durationFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });
  const alpha = Math.sin(p * Math.PI) * 0.85 * safeExit;

  return (
    <g transform={`translate(${x}, ${y})`} opacity={alpha}>
      <circle
        cx={0}
        cy={0}
        r={20 + p * (maxRadius - 20)}
        fill="none"
        stroke={accentHex}
        strokeWidth={3.2 * (1 - p * 0.45)}
      />
      <circle
        cx={0}
        cy={0}
        r={10 + p * (maxRadius * 0.56 - 10)}
        fill="none"
        stroke="#FDE68A"
        strokeWidth={1.8 * (1 - p * 0.4)}
        opacity={0.7}
      />
    </g>
  );
};
