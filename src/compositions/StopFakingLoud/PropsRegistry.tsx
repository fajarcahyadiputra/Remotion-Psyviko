import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";

/**
 * Strictly 4 Literal Hero Props for StopFakingLoud (100% Theme-Aware via useTheme()):
 * 1. GiantSmileMask — Bright warm smile mask morphing into a cracked 40/80/120 LB stone weight
 * 2. ApplauseHandIcons — Stylized clapping hands above Panel A crowd in Act 1 & early Act 3
 * 3. WarmCoffeeMugs — Steaming ceramic mugs resting on Panel B's coffee table
 * 4. BedroomDeadboltDoor — Minimalist bedroom door with literal sliding LOCKED deadbolt bar
 */

// ============================================================================
// 1. GiantSmileMask
// ============================================================================
export interface GiantSmileMaskProps {
  x: number;
  y: number;
  /** 0 = bright warm grin mask, 1 = heavy cracked stone boulder mask */
  stoneProgress?: number;
  /** Optional literal weight stamp ("10 LB", "40 LB", "80 LB", "120 LB") */
  weightLabel?: string;
  scale?: number;
  /** "center" anchors at (x, y); "surface" rests bottom flush on y */
  anchor?: "center" | "surface";
}

export const GiantSmileMask: React.FC<GiantSmileMaskProps> = ({
  x,
  y,
  stoneProgress = 0,
  weightLabel = "",
  scale = 1,
  anchor = "center",
}) => {
  const theme = useTheme();
  const s = Math.max(0, Math.min(1, stoneProgress));
  const isStone = s >= 0.3;
  const r = (29 + s * 11) * scale;
  const cy = anchor === "surface" ? y - r : y;

  // Offset print shadow for authentic Retro Risograph feel
  const shadowColor = isStone ? theme.accentDanger : theme.accentWarm;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${cy.toFixed(1)})`}>
      {/* Subtle Risograph misregistration offset shadow */}
      <circle
        cx={3}
        cy={3}
        r={r}
        fill={shadowColor}
        opacity={isStone ? 0.34 : 0.28}
      />

      {/* Mask shape: smooth circle when warm -> chunky angular stone silhouette when heavy */}
      {isStone ? (
        <polygon
          points={`${(-r * 0.92).toFixed(1)},${(-r * 0.55).toFixed(1)} ${(-r * 0.35).toFixed(1)},${(-r * 1.02).toFixed(1)} ${(r * 0.45).toFixed(1)},${(-r * 0.96).toFixed(1)} ${(r * 1.02).toFixed(1)},${(-r * 0.36).toFixed(1)} ${(r * 0.94).toFixed(1)},${(r * 0.56).toFixed(1)} ${(r * 0.36).toFixed(1)},${(r * 1.02).toFixed(1)} ${(-r * 0.48).toFixed(1)},${(r * 0.95).toFixed(1)} ${(-r * 1.02).toFixed(1)},${(r * 0.34).toFixed(1)}`}
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={3.6}
          strokeLinejoin="round"
        />
      ) : (
        <circle
          cx={0}
          cy={0}
          r={r}
          fill={theme.accentWarm}
          stroke={theme.characterStroke}
          strokeWidth={3.4}
        />
      )}

      {/* Red-clay heavy stone cracks growing with stoneProgress */}
      {s >= 0.3 && (
        <g
          stroke={theme.accentDanger}
          strokeWidth={2.6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline
            points={`${(-r * 0.68).toFixed(1)},${(-r * 0.65).toFixed(1)} ${(-r * 0.32).toFixed(1)},${(-r * 0.25).toFixed(1)} ${(-r * 0.45).toFixed(1)},${(r * 0.05).toFixed(1)}`}
          />
          {s >= 0.65 && (
            <polyline
              points={`${(r * 0.72).toFixed(1)},${(-r * 0.48).toFixed(1)} ${(r * 0.34).toFixed(1)},${(-r * 0.14).toFixed(1)} ${(r * 0.52).toFixed(1)},${(r * 0.32).toFixed(1)}`}
            />
          )}
        </g>
      )}

      {/* Frozen wide forced extrovert grin + arched happy eyes */}
      <g
        stroke={theme.characterStroke}
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path
          d={`M ${(-r * 0.42).toFixed(1)} ${(-r * 0.18).toFixed(1)} Q ${(-r * 0.24).toFixed(1)} ${(-r * 0.42).toFixed(1)} ${(-r * 0.06).toFixed(1)} ${(-r * 0.18).toFixed(1)}`}
        />
        <path
          d={`M ${(r * 0.06).toFixed(1)} ${(-r * 0.18).toFixed(1)} Q ${(r * 0.24).toFixed(1)} ${(-r * 0.42).toFixed(1)} ${(r * 0.42).toFixed(1)} ${(-r * 0.18).toFixed(1)}`}
        />
        {/* Oversized white-tooth forced smile */}
        <path
          d={`M ${(-r * 0.5).toFixed(1)} ${(r * 0.08).toFixed(1)} Q 0 ${(r * 0.68).toFixed(1)} ${(r * 0.5).toFixed(1)} ${(r * 0.08).toFixed(1)} Z`}
          fill={theme.bubbleBg}
          stroke={theme.characterStroke}
          strokeWidth={2.5}
        />
      </g>

      {/* Literal heavy weight badge stamped cleanly on lower chin (never dips below floor when anchor="surface"!) */}
      {weightLabel && (
        <g
          transform={`translate(0, ${(anchor === "surface" ? r - 11 : r + 14).toFixed(1)})`}
        >
          <rect
            x={-36}
            y={-12}
            width={72}
            height={23}
            rx={6}
            fill={isStone ? theme.accentDanger : theme.hudBg}
            stroke={theme.characterStroke}
            strokeWidth={2}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fill={isStone ? theme.bubbleBg : theme.textPrimary}
            fontFamily={FONTS.hud}
            fontSize={13}
            fontWeight={900}
            letterSpacing="0.8"
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            {weightLabel}
          </text>
        </g>
      )}
    </g>
  );
};

// ============================================================================
// 2. ApplauseHandIcons
// ============================================================================
export interface ApplauseHandIconsProps {
  positions: Array<{ x: number; y: number }>;
  opacity: number;
}

export const ApplauseHandIcons: React.FC<ApplauseHandIconsProps> = ({
  positions,
  opacity,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  if (opacity <= 0.01) return null;

  return (
    <g opacity={opacity}>
      {positions.map((pos, idx) => {
        const clapPulse = Math.sin(frame * 0.35 + idx * 1.4);
        const tilt = clapPulse * 10;
        const burstOpacity = 0.45 + 0.55 * Math.max(0, clapPulse);
        return (
          <g
            key={idx}
            transform={`translate(${pos.x.toFixed(1)}, ${(pos.y - Math.abs(clapPulse) * 4).toFixed(1)})`}
          >
            {/* Stylized clapping palm silhouettes */}
            <g transform={`rotate(${(-14 - tilt).toFixed(1)})`}>
              <rect
                x={-11}
                y={-14}
                width={10}
                height={18}
                rx={4}
                fill={theme.accentWarm}
                stroke={theme.characterStroke}
                strokeWidth={2.2}
              />
            </g>
            <g transform={`rotate(${(14 + tilt).toFixed(1)})`}>
              <rect
                x={1}
                y={-14}
                width={10}
                height={18}
                rx={4}
                fill={theme.bubbleBg}
                stroke={theme.characterStroke}
                strokeWidth={2.2}
              />
            </g>
            {/* Radial clap motion ticks */}
            <g
              stroke={theme.accentDanger}
              strokeWidth={2.2}
              strokeLinecap="round"
              opacity={burstOpacity}
            >
              <line x1={0} y1={-20} x2={0} y2={-28} />
              <line x1={-12} y1={-17} x2={-18} y2={-24} />
              <line x1={12} y1={-17} x2={18} y2={-24} />
            </g>
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// 3. WarmCoffeeMugs
// ============================================================================
export interface WarmCoffeeMugsProps {
  tableX: number;
  surfaceY: number;
  /** 0..1 gentle lift during Act 4 mug_clink toast */
  toastProgress?: number;
  showRightMug?: boolean;
}

export const WarmCoffeeMugs: React.FC<WarmCoffeeMugsProps> = ({
  tableX,
  surfaceY,
  toastProgress = 0,
  showRightMug = true,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const steamShift = Math.sin(frame * 0.1) * 3;
  const liftY = toastProgress * 26;
  const clinkPull = toastProgress * 12;

  const renderMug = (cx: number, cy: number, handleSide: "left" | "right") => {
    const hDir = handleSide === "left" ? -1 : 1;
    return (
      <g transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}>
        {/* Soft rising steam wisp */}
        <path
          d={`M -3,-24 Q ${(steamShift - 2).toFixed(1)},-32 1,-40`}
          fill="none"
          stroke={theme.accentSuccess}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.55}
        />
        <path
          d={`M 4,-23 Q ${(4 - steamShift).toFixed(1)},-31 6,-38`}
          fill="none"
          stroke={theme.accentWarm}
          strokeWidth={1.8}
          strokeLinecap="round"
          opacity={0.48}
        />
        {/* Handle */}
        <path
          d={`M ${hDir * 9},-16 C ${hDir * 17},-16 ${hDir * 17},-5 ${hDir * 9},-5`}
          fill="none"
          stroke={theme.characterStroke}
          strokeWidth={2.5}
        />
        {/* Ceramic mug body resting flush at y = 0 */}
        <rect
          x={-10}
          y={-21}
          width={20}
          height={21}
          rx={3}
          fill={theme.bubbleBg}
          stroke={theme.characterStroke}
          strokeWidth={2.4}
        />
        {/* Warm risograph mint band */}
        <rect
          x={-9}
          y={-13}
          width={18}
          height={6}
          fill={theme.accentSuccess}
          opacity={0.7}
        />
      </g>
    );
  };

  return (
    <g>
      {renderMug(tableX - 24 + clinkPull, surfaceY - liftY, "left")}
      {showRightMug &&
        renderMug(tableX + 24 - clinkPull, surfaceY - liftY, "right")}
    </g>
  );
};

// ============================================================================
// 4. BedroomDeadboltDoor
// ============================================================================
export interface BedroomDeadboltDoorProps {
  x: number;
  groundY: number;
  opacity: number;
  locked: boolean;
  lockProgress: number;
}

export const BedroomDeadboltDoor: React.FC<BedroomDeadboltDoorProps> = ({
  x,
  groundY,
  opacity,
  locked,
  lockProgress,
}) => {
  const theme = useTheme();
  if (opacity <= 0.01) return null;

  const doorH = 290;
  const doorW = 24;
  const boltSlide = lockProgress * 14;

  return (
    <g opacity={opacity}>
      {/* Vertical wall jamb above door */}
      <line
        x1={x + doorW / 2}
        y1={groundY - 365}
        x2={x + doorW / 2}
        y2={groundY - doorH}
        stroke={theme.characterStroke}
        strokeWidth={4}
      />

      {/* Closed solid bedroom door profile */}
      <rect
        x={x}
        y={groundY - doorH}
        width={doorW}
        height={doorH}
        rx={3}
        fill={theme.envFill}
        stroke={theme.characterStroke}
        strokeWidth={3}
      />

      {/* Door handle */}
      <circle
        cx={x + doorW + 7}
        cy={groundY - 122}
        r={5}
        fill={theme.characterStroke}
      />

      {/* Literal Steel Deadbolt Latch sliding into LOCKED position */}
      <g transform={`translate(${x - 4}, ${groundY - 166})`}>
        <rect
          x={0}
          y={-7}
          width={32}
          height={14}
          rx={3}
          fill={theme.bubbleBg}
          stroke={theme.characterStroke}
          strokeWidth={2.2}
        />
        {/* Sliding steel bolt bar */}
        <rect
          x={14 - boltSlide}
          y={-3.5}
          width={18}
          height={7}
          rx={2}
          fill={locked ? theme.accentDanger : theme.textMuted}
        />
      </g>

      {/* Crisp LOCKED indicator plaque above latch */}
      {locked && (
        <g
          transform={`translate(${x + 12}, ${groundY - doorH - 22})`}
          opacity={lockProgress}
        >
          <rect
            x={-44}
            y={-13}
            width={88}
            height={24}
            rx={6}
            fill={theme.accentDanger}
            stroke={theme.characterStroke}
            strokeWidth={2}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fill={theme.bubbleBg}
            fontFamily={FONTS.hud}
            fontSize={13}
            fontWeight={900}
            letterSpacing="1.6"
          >
            LOCKED
          </text>
        </g>
      )}
    </g>
  );
};
