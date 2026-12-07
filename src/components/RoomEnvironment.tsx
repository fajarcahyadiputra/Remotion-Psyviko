import React from "react";
import { interpolate } from "remotion";
import { FONTS } from "../lib/theme";
import { useTheme } from "./ThemeProvider";

/**
 * Reusable Contextual Living-Set Props (Low-contrast theme-aware environment layers).
 * Explicit grounding contracts: groundY, seatY, bedY, surfaceY.
 * All components consume useTheme() automatically and stay strictly deterministic.
 */

// ============================================================================
// 1. ContactShadow — Dynamic grounded floor shadow ellipse shrinking with elevationPx
// ============================================================================
export interface ContactShadowProps {
  cx: number;
  groundY: number;
  rx?: number;
  ry?: number;
  /** Height above ground in px (0 = grounded; shadow shrinks & fades smoothly as elevation grows) */
  elevationPx?: number;
  opacityMultiplier?: number;
}

export const ContactShadow: React.FC<ContactShadowProps> = ({
  cx,
  groundY,
  rx = 34,
  ry = 6.5,
  elevationPx = 0,
  opacityMultiplier = 1,
}) => {
  const theme = useTheme();
  const safeElev = Math.max(0, elevationPx);
  const scale = interpolate(safeElev, [0, 140], [1, 0.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const alpha = interpolate(safeElev, [0, 140], [1, 0.2], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <ellipse
      cx={cx}
      cy={groundY}
      rx={rx * scale}
      ry={ry * scale}
      fill={theme.contactShadow}
      opacity={alpha * opacityMultiplier}
    />
  );
};

// ============================================================================
// 2. MinimalBedSet — Grounded bed frame + pillow + mattress compression spring
// ============================================================================
export interface MinimalBedSetProps {
  /** Left edge X of the bed frame */
  x: number;
  /** Floor contact Y */
  groundY: number;
  /** Top of mattress Y (use this as pelvis anchor when sitting/lying on bed) */
  bedY?: number;
  /** Total bed width in px (default 250) */
  width?: number;
  /** Mattress compression in px when character sits/lies down (0..4, default 0) */
  compressionPx?: number;
  /** Headboard side ("left" | "right", default "left") */
  headboardSide?: "left" | "right";
}

export const MinimalBedSet: React.FC<MinimalBedSetProps> = ({
  x,
  groundY,
  bedY,
  width = 250,
  compressionPx = 0,
  headboardSide = "left",
}) => {
  const theme = useTheme();
  const comp = Math.max(0, Math.min(4, compressionPx));
  const topY = (bedY ?? groundY - 56) + comp;
  const frameBottomY = groundY - 22;
  const mattressH = Math.max(18, frameBottomY - topY);
  const headboardX = headboardSide === "left" ? x : x + width - 12;
  const pillowX = headboardSide === "left" ? x + 18 : x + width - 66;

  return (
    <g>
      <ContactShadow cx={x + width / 2} groundY={groundY} rx={width * 0.48} ry={6} />
      {/* Bed legs flush on groundY */}
      <line
        x1={x + 12}
        y1={frameBottomY}
        x2={x + 12}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <line
        x1={x + width - 12}
        y1={frameBottomY}
        x2={x + width - 12}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {/* Minimalist headboard */}
      <rect
        x={headboardX}
        y={topY - 46}
        width={12}
        height={frameBottomY - (topY - 46)}
        rx={4}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={2.2}
      />
      {/* Bed frame rail */}
      <rect
        x={x}
        y={frameBottomY - 8}
        width={width}
        height={12}
        rx={4}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={2}
      />
      {/* Soft mattress compressing subtly with compressionPx */}
      <rect
        x={x + 6}
        y={topY}
        width={width - 12}
        height={mattressH}
        rx={8}
        fill={theme.panelBg}
        stroke={theme.envStroke}
        strokeWidth={2.2}
      />
      {/* Clean pillow */}
      <rect
        x={pillowX}
        y={topY - 14}
        width={48}
        height={18}
        rx={8}
        fill={theme.canvasBg}
        stroke={theme.envStroke}
        strokeWidth={2}
      />
    </g>
  );
};

// ============================================================================
// 3. DeskChairSet — Grounded work desk + chair + lamp/monitor silhouette
// ============================================================================
export interface DeskChairSetProps {
  /** Center X of desk */
  x: number;
  /** Floor contact Y */
  groundY: number;
  /** Chair seat top Y (default groundY - 58) */
  seatY?: number;
  /** Desk tabletop surface Y (default groundY - 102) */
  surfaceY?: number;
  /** Side of chair relative to desk ("left" | "right", default "left") */
  chairSide?: "left" | "right";
  showLamp?: boolean;
  showMonitor?: boolean;
}

export const DeskChairSet: React.FC<DeskChairSetProps> = ({
  x,
  groundY,
  seatY,
  surfaceY,
  chairSide = "left",
  showLamp = true,
  showMonitor = true,
}) => {
  const theme = useTheme();
  const deskY = surfaceY ?? groundY - 102;
  const chairTopY = seatY ?? groundY - 58;
  const deskW = 148;
  const chairCx = chairSide === "left" ? x - deskW / 2 - 42 : x + deskW / 2 + 42;
  const backDir = chairSide === "left" ? -1 : 1;

  return (
    <g>
      <ContactShadow cx={x} groundY={groundY} rx={deskW * 0.52} ry={5.5} />
      <ContactShadow cx={chairCx} groundY={groundY} rx={30} ry={5} />

      {/* Minimalist Chair */}
      <g>
        <line
          x1={chairCx - 20}
          y1={chairTopY + 8}
          x2={chairCx - 24}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <line
          x1={chairCx + 20}
          y1={chairTopY + 8}
          x2={chairCx + 24}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <rect
          x={chairCx - 26}
          y={chairTopY}
          width={52}
          height={10}
          rx={4}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        <line
          x1={chairCx + backDir * 22}
          y1={chairTopY + 2}
          x2={chairCx + backDir * 26}
          y2={chairTopY - 56}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
      </g>

      {/* Minimalist Desk */}
      <g>
        <line
          x1={x - deskW / 2 + 10}
          y1={deskY + 8}
          x2={x - deskW / 2 + 10}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <line
          x1={x + deskW / 2 - 10}
          y1={deskY + 8}
          x2={x + deskW / 2 - 10}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <rect
          x={x - deskW / 2}
          y={deskY}
          width={deskW}
          height={10}
          rx={3}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2}
        />

        {/* Monitor silhouette */}
        {showMonitor && (
          <g transform={`translate(${x + 12}, ${deskY})`}>
            <line x1={0} y1={0} x2={0} y2={-16} stroke={theme.envStroke} strokeWidth={4} />
            <line x1={-14} y1={-1} x2={14} y2={-1} stroke={theme.envStroke} strokeWidth={3} strokeLinecap="round" />
            <rect
              x={-28}
              y={-56}
              width={56}
              height={40}
              rx={4}
              fill={theme.panelBg}
              stroke={theme.envStroke}
              strokeWidth={2.2}
            />
          </g>
        )}

        {/* Desk lamp silhouette */}
        {showLamp && (
          <g transform={`translate(${x - deskW / 2 + 26}, ${deskY})`}>
            <line x1={-8} y1={-1} x2={8} y2={-1} stroke={theme.envStroke} strokeWidth={3.5} strokeLinecap="round" />
            <polyline
              points="0,-2 -8,-34 10,-52"
              fill="none"
              stroke={theme.envStroke}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polygon
              points="4,-56 18,-48 12,-38 0,-46"
              fill={theme.envFill}
              stroke={theme.envStroke}
              strokeWidth={1.8}
            />
          </g>
        )}
      </g>
    </g>
  );
};

// ============================================================================
// 4. StoreCounterSet — Minimalist checkout counter & glass display case
// ============================================================================
export interface StoreCounterSetProps {
  /** Center X of store counter */
  x: number;
  /** Floor contact Y */
  groundY: number;
  /** Counter surface Y (default groundY - 96) */
  surfaceY?: number;
  width?: number;
  label?: string;
}

export const StoreCounterSet: React.FC<StoreCounterSetProps> = ({
  x,
  groundY,
  surfaceY,
  width = 180,
  label,
}) => {
  const theme = useTheme();
  const topY = surfaceY ?? groundY - 96;
  const h = Math.max(48, groundY - topY);

  return (
    <g>
      <ContactShadow cx={x} groundY={groundY} rx={width * 0.52} ry={6} />
      {/* Counter cabinet body */}
      <rect
        x={x - width / 2}
        y={topY + 8}
        width={width}
        height={h - 8}
        rx={4}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={2.2}
      />
      {/* Thin glass display vitrine on upper half */}
      <rect
        x={x - width / 2 + 12}
        y={topY + 18}
        width={width - 24}
        height={Math.min(34, h * 0.4)}
        rx={3}
        fill={theme.canvasBg}
        opacity={0.55}
        stroke={theme.envStroke}
        strokeWidth={1.6}
      />
      {/* Top counter slab */}
      <rect
        x={x - width / 2 - 6}
        y={topY}
        width={width + 12}
        height={10}
        rx={3}
        fill={theme.panelBg}
        stroke={theme.envStroke}
        strokeWidth={2}
      />
      {label && (
        <text
          x={x}
          y={groundY - 14}
          textAnchor="middle"
          fill={theme.textMuted}
          fontFamily={FONTS.hud}
          fontSize={13}
          fontWeight={800}
          letterSpacing="2"
          opacity={0.7}
        >
          {label}
        </text>
      )}
    </g>
  );
};

// ============================================================================
// 5. TimeOfDayWindow — Deterministic sky + sun/moon progression (0 morning -> 0.5 dusk -> 1 night)
// ============================================================================
export interface TimeOfDayWindowProps {
  x: number;
  y: number;
  width?: number;
  height?: number;
  /** 0 = bright morning, 0.5 = warm sunset/dusk, 1 = deep night with crescent moon & stars */
  progress: number;
}

export const TimeOfDayWindow: React.FC<TimeOfDayWindowProps> = ({
  x,
  y,
  width = 112,
  height = 128,
  progress,
}) => {
  const theme = useTheme();
  const p = Math.max(0, Math.min(1, progress));

  // Deterministic sky band color blending across morning -> sunset -> night
  const skyColor =
    p < 0.35
      ? theme.mode === "light"
        ? "#DBEAFE"
        : "#1D4ED8"
      : p < 0.7
        ? theme.mode === "light"
          ? "#FDE68A"
          : "#9A3412"
        : "#0F172A";

  const sunOpacity = interpolate(p, [0, 0.55, 0.72], [0.95, 0.9, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const moonOpacity = interpolate(p, [0.58, 0.82, 1], [0, 0.88, 0.95], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const sunX = x - width * 0.25 + p * width * 0.55;
  const sunY = y - height * 0.2 + Math.pow(p * 1.4, 2) * (height * 0.35);

  return (
    <g>
      {/* Window pane fill */}
      <rect
        x={x - width / 2}
        y={y - height / 2}
        width={width}
        height={height}
        rx={6}
        fill={skyColor}
        opacity={theme.mode === "light" ? 0.78 : 0.88}
        stroke={theme.envStroke}
        strokeWidth={2.6}
      />

      {/* Sun (morning -> afternoon) */}
      {sunOpacity > 0.02 && (
        <circle
          cx={sunX}
          cy={sunY}
          r={13}
          fill={theme.accentWarm}
          opacity={sunOpacity}
        />
      )}

      {/* Crescent moon & stars (night) */}
      {moonOpacity > 0.02 && (
        <g opacity={moonOpacity}>
          <path
            d={`M ${x + 18} ${y - 30} A 11 11 0 1 0 ${x + 26} ${y - 18} A 8 8 0 1 1 ${x + 18} ${y - 30} Z`}
            fill="#F8FAFC"
          />
          <circle cx={x - 24} cy={y - 28} r={2} fill="#E2E8F0" />
          <circle cx={x - 10} cy={y - 10} r={1.6} fill="#E2E8F0" />
          <circle cx={x + 16} cy={y + 20} r={1.8} fill="#E2E8F0" />
        </g>
      )}

      {/* Minimalist window mullions & sill */}
      <line
        x1={x}
        y1={y - height / 2}
        x2={x}
        y2={y + height / 2}
        stroke={theme.envStroke}
        strokeWidth={2.2}
      />
      <line
        x1={x - width / 2}
        y1={y}
        x2={x + width / 2}
        y2={y}
        stroke={theme.envStroke}
        strokeWidth={2.2}
      />
      <rect
        x={x - width / 2 - 6}
        y={y + height / 2 - 2}
        width={width + 12}
        height={6}
        rx={2}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={1.8}
      />
    </g>
  );
};
