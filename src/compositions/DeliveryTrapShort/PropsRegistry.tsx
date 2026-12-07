import React from "react";
import { useCurrentFrame } from "remotion";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";

/**
 * Layer B — 3 Literal High-Contrast Hero Props for DeliveryTrapShort (100% Theme-Aware via useTheme()):
 *  1. DeliveryBoxProp — Folded Vermilion-stamped takeout boxes & kraft bags piling 0 -> 20
 *  2. CookingPanProp  — Cast-iron Mustard skillet with toss animation, steam wisps & -$6 dinner plate
 *  3. MoneyMeterProp  — Crisp editorial vertical cash balance meter ($600 -> $0 vs $600 -> $480)
 * Plus compact hand-attached Smartphone & WarmDinnerBowl props.
 */

// ============================================================================
// 1. DeliveryBoxProp (Cardboard Takeout Fortress piling 0..20 onto surfaceY)
// ============================================================================
interface BoxSlot {
  dx: number;
  dy: number; // height above surfaceY (bottom of box)
  w: number;
  h: number;
  rot: number;
  kind: "box" | "bag";
  showTag: boolean;
}

const BOX_SLOTS: BoxSlot[] = [
  // Wave 1 (Boxes 1..5 — neat starter stack on center of coffee table)
  { dx: 0, dy: 0, w: 72, h: 36, rot: 0, kind: "box", showTag: true },
  { dx: -4, dy: 36, w: 68, h: 34, rot: -1.5, kind: "box", showTag: true },
  { dx: 64, dy: 0, w: 50, h: 52, rot: 1, kind: "bag", showTag: true },
  { dx: -64, dy: 0, w: 54, h: 34, rot: -1, kind: "box", showTag: false },
  { dx: 2, dy: 70, w: 66, h: 34, rot: 2, kind: "box", showTag: true },

  // Wave 2 (Boxes 6..10 — second tier growing fast)
  { dx: -62, dy: 34, w: 56, h: 36, rot: -2.5, kind: "box", showTag: true },
  { dx: 62, dy: 52, w: 58, h: 34, rot: 2.2, kind: "box", showTag: true },
  { dx: -4, dy: 104, w: 66, h: 34, rot: -2, kind: "box", showTag: true },
  { dx: -60, dy: 70, w: 52, h: 48, rot: -3, kind: "bag", showTag: true },
  { dx: 64, dy: 86, w: 56, h: 34, rot: 1.8, kind: "box", showTag: false },

  // Wave 3 (Boxes 11..15 — head-high precarious cardboard wall!)
  { dx: 4, dy: 138, w: 64, h: 34, rot: 3.2, kind: "box", showTag: true },
  { dx: -58, dy: 118, w: 58, h: 34, rot: -3.5, kind: "box", showTag: true },
  { dx: 60, dy: 120, w: 54, h: 48, rot: 2.8, kind: "bag", showTag: true },
  { dx: -6, dy: 172, w: 62, h: 34, rot: -2.6, kind: "box", showTag: true },
  { dx: -56, dy: 152, w: 56, h: 34, rot: -4, kind: "box", showTag: false },

  // Wave 4 (Boxes 16..20 — towering fortress spilling over & crowding room!)
  { dx: 58, dy: 168, w: 56, h: 34, rot: 3.6, kind: "box", showTag: true },
  { dx: 4, dy: 206, w: 60, h: 34, rot: 4.2, kind: "box", showTag: true },
  { dx: -52, dy: 186, w: 54, h: 46, rot: -4.5, kind: "bag", showTag: true },
  { dx: 114, dy: 0, w: 48, h: 52, rot: 3.5, kind: "bag", showTag: true },
  { dx: -112, dy: 0, w: 48, h: 46, rot: -4.2, kind: "bag", showTag: true },
];

export interface DeliveryBoxPropProps {
  centerX: number;
  surfaceY: number;
  groundY: number;
  boxCount: number;
  impactWave: number;
}

export const DeliveryBoxProp: React.FC<DeliveryBoxPropProps> = ({
  centerX,
  surfaceY,
  groundY,
  boxCount,
  impactWave,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const visibleCount = Math.max(0, Math.min(BOX_SLOTS.length, boxCount));
  if (visibleCount <= 0) return null;

  // Subtle precarious top-tower wobble once pile gets huge (>= 14 boxes)
  const towerWobble =
    visibleCount >= 14 ? Math.sin(frame * 0.14) * 1.4 : 0;

  return (
    <g>
      {BOX_SLOTS.slice(0, visibleCount).map((slot, idx) => {
        const isNewest = idx >= visibleCount - 3;
        const sqY = isNewest ? 1 - impactWave * 0.12 : 1;
        const sqX = isNewest ? 1 + impactWave * 0.08 : 1;
        // Overflow floor bags (slots 18 & 19) rest flush on groundY beside coffee table!
        const isFloorOverflow = idx >= 18;
        const baseY = isFloorOverflow ? groundY : surfaceY - slot.dy;
        const bx = centerX + slot.dx;
        const wobbleDeg =
          !isFloorOverflow && slot.dy >= 100
            ? towerWobble * (slot.dy / 160)
            : 0;

        return (
          <g
            key={idx}
            transform={`translate(${bx.toFixed(1)}, ${baseY.toFixed(1)}) rotate(${(slot.rot + wobbleDeg).toFixed(1)}) scale(${sqX.toFixed(3)}, ${sqY.toFixed(3)})`}
          >
            {/* Subtle risograph offset print shadow */}
            <rect
              x={-slot.w / 2 + 2.5}
              y={-slot.h + 2.5}
              width={slot.w}
              height={slot.h}
              rx={4}
              fill={theme.contactShadow}
            />

            {slot.kind === "bag" ? (
              <>
                {/* Folded top kraft paper bag handle */}
                <path
                  d={`M -10 ${-slot.h} C -10 ${-slot.h - 11} 10 ${-slot.h - 11} 10 ${-slot.h}`}
                  fill="none"
                  stroke={theme.characterStroke}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                />
                <rect
                  x={-slot.w / 2}
                  y={-slot.h}
                  width={slot.w}
                  height={slot.h}
                  rx={4}
                  fill={theme.panelBg}
                  stroke={theme.characterStroke}
                  strokeWidth={2.8}
                />
                {/* Top fold crease */}
                <line
                  x1={-slot.w / 2 + 4}
                  y1={-slot.h + 10}
                  x2={slot.w / 2 - 4}
                  y2={-slot.h + 10}
                  stroke={theme.envStroke}
                  strokeWidth={2}
                />
                {/* Vermilion delivery seal stripe */}
                <rect
                  x={-slot.w / 2 + 6}
                  y={-slot.h * 0.56}
                  width={slot.w - 12}
                  height={16}
                  rx={3}
                  fill={theme.accentDanger}
                />
                {slot.showTag && (
                  <text
                    x={0}
                    y={-slot.h * 0.56 + 12}
                    textAnchor="middle"
                    fill={theme.bubbleBg}
                    fontFamily={FONTS.hud}
                    fontSize={10.5}
                    fontWeight={900}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    -$30
                  </text>
                )}
              </>
            ) : (
              <>
                {/* Folded takeout carton */}
                <rect
                  x={-slot.w / 2}
                  y={-slot.h}
                  width={slot.w}
                  height={slot.h}
                  rx={4}
                  fill={theme.bubbleBg}
                  stroke={theme.characterStroke}
                  strokeWidth={2.8}
                />
                {/* Carton lid overhang */}
                <rect
                  x={-slot.w / 2 - 3}
                  y={-slot.h}
                  width={slot.w + 6}
                  height={9}
                  rx={2.5}
                  fill={theme.accentDanger}
                  stroke={theme.characterStroke}
                  strokeWidth={2.2}
                />
                {slot.showTag && (
                  <text
                    x={0}
                    y={-slot.h * 0.34 + 3}
                    textAnchor="middle"
                    fill={theme.accentDanger}
                    fontFamily={FONTS.hud}
                    fontSize={12}
                    fontWeight={900}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    -$30
                  </text>
                )}
              </>
            )}
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// 2. CookingPanProp (Cast-Iron Mustard Skillet + Steam Wisps + -$6 Meal Plate)
// ============================================================================
export interface CookingPanPropProps {
  stoveX: number;
  surfaceY: number;
  panFlipAngleDeg: number;
  foodTossArc: number;
  steamIntensity: number;
  showPlatedMeal: boolean;
}

export const CookingPanProp: React.FC<CookingPanPropProps> = ({
  stoveX,
  surfaceY,
  panFlipAngleDeg,
  foodTossArc,
  steamIntensity,
  showPlatedMeal,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const panCx = stoveX - 10;
  const panY = surfaceY - 5;

  return (
    <g>
      {/* Rising warm home-cooked steam wisps (Mint & Mustard) */}
      {steamIntensity > 0.04 && (
        <g opacity={steamIntensity * 0.78} fill="none" strokeLinecap="round">
          {[-18, 0, 18].map((dx, idx) => {
            const p = ((frame * 0.022 + idx * 0.33) % 1);
            const sy = panY - 20 - p * 62;
            const sx = panCx + dx + Math.sin(p * Math.PI * 2 + idx) * 6;
            const op = Math.sin(p * Math.PI);
            return (
              <path
                key={idx}
                d={`M ${sx.toFixed(1)} ${(sy + 14).toFixed(1)} Q ${(sx - 6).toFixed(1)} ${(sy + 5).toFixed(1)} ${(sx + 3).toFixed(1)} ${(sy - 8).toFixed(1)}`}
                stroke={idx === 1 ? theme.accentWarm : theme.accentSuccess}
                strokeWidth={2.8}
                opacity={op}
              />
            );
          })}
        </g>
      )}

      {/* Tossed sizzling ingredients arcing cleanly during pan flip */}
      {foodTossArc > 0.05 && (
        <g>
          {[-14, 0, 14].map((dx, i) => {
            const fy = panY - 18 - foodTossArc * (42 + (i % 2) * 14);
            const fx = panCx + dx * (1 + foodTossArc * 0.25);
            return (
              <circle
                key={i}
                cx={fx}
                cy={fy}
                r={5.2}
                fill={i === 1 ? theme.accentWarm : theme.accentSuccess}
                stroke={theme.characterStroke}
                strokeWidth={2}
              />
            );
          })}
        </g>
      )}

      {/* Cast-Iron Skillet grounded on stove burner (pivots from handle side) */}
      <g
        transform={`translate(${(panCx - 38).toFixed(1)}, ${(panY - 6).toFixed(1)}) rotate(${panFlipAngleDeg.toFixed(1)})`}
      >
        {/* Long skillet handle extending left toward Cook's hand */}
        <line
          x1={-28}
          y1={-4}
          x2={4}
          y2={0}
          stroke={theme.characterStroke}
          strokeWidth={6}
          strokeLinecap="round"
        />
        {/* Skillet body accented in theme.accentWarm */}
        <path
          d="M 2 -10 L 74 -10 L 66 7 L 10 7 Z"
          fill={theme.accentWarm}
          stroke={theme.characterStroke}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        {/* Sizzling food mound inside pan */}
        <path
          d="M 14 -10 Q 38 -22 62 -10 Z"
          fill={theme.accentSuccess}
          stroke={theme.characterStroke}
          strokeWidth={2.2}
        />
      </g>

      {/* Clean Plated Home Meal tagged -$6 resting flush on right prep counter */}
      {showPlatedMeal && (
        <g transform={`translate(${(stoveX + 94).toFixed(1)}, ${surfaceY.toFixed(1)})`}>
          {/* Plate shadow */}
          <ellipse cx={0} cy={-1} rx={34} ry={4} fill={theme.contactShadow} />
          {/* Warm meal mound */}
          <path
            d="M -22 -7 Q 0 -30 22 -7 Z"
            fill={theme.accentWarm}
            stroke={theme.characterStroke}
            strokeWidth={2.4}
          />
          <circle cx={-7} cy={-14} r={4} fill={theme.accentSuccess} />
          <circle cx={6} cy={-16} r={3.5} fill={theme.accentSuccess} />
          {/* Ceramic dinner plate */}
          <path
            d="M -32 -7 L 32 -7 L 24 0 L -24 0 Z"
            fill={theme.bubbleBg}
            stroke={theme.characterStroke}
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          {/* Crisp -$6 tag pill above plate */}
          <rect
            x={-22}
            y={-52}
            width={44}
            height={20}
            rx={10}
            fill={theme.accentSuccess}
            stroke={theme.characterStroke}
            strokeWidth={2}
          />
          <text
            x={0}
            y={-38}
            textAnchor="middle"
            fill={theme.bubbleBg}
            fontFamily={FONTS.hud}
            fontSize={12}
            fontWeight={900}
            style={{ fontVariantNumeric: "tabular-nums" }}
          >
            -$6
          </text>
        </g>
      )}
    </g>
  );
};

// ============================================================================
// 3. MoneyMeterProp (Vertical Editorial Cash Gauge at x = 805 inside Safe Zone)
// ============================================================================
export interface MoneyMeterPropProps {
  x: number;
  groundY: number;
  cash: number;
  maxCash?: number;
  variant: "delivery" | "cooking";
  shudder?: number;
  pulse?: number;
}

export const MoneyMeterProp: React.FC<MoneyMeterPropProps> = ({
  x,
  groundY,
  cash,
  maxCash = 600,
  variant,
  shudder = 0,
  pulse = 0,
}) => {
  const theme = useTheme();
  const safeCash = Math.max(0, Math.min(maxCash, Math.round(cash)));
  const ratio = safeCash / Math.max(1, maxCash);

  const barW = 46;
  const barH = 194;
  const baseY = groundY - 18;
  const fillH = Math.round(barH * ratio);

  const fillColor =
    variant === "cooking"
      ? theme.accentSuccess
      : safeCash <= 180
        ? theme.accentDanger
        : safeCash <= 450
          ? theme.accentWarm
          : theme.accentSuccess;

  const shudderX = shudder * 5.5;
  const pulseScale = 1 + pulse * 0.04;

  return (
    <g
      transform={`translate(${(x + shudderX).toFixed(1)}, ${baseY.toFixed(1)}) scale(${pulseScale.toFixed(3)})`}
    >
      {/* Ground base shadow */}
      <ellipse cx={0} cy={18} rx={34} ry={5} fill={theme.contactShadow} />

      {/* Risograph offset print shadow behind gauge */}
      <rect
        x={-barW / 2 + 4}
        y={-barH + 4}
        width={barW}
        height={barH}
        rx={10}
        fill={theme.contactShadow}
      />

      {/* Gauge Background Housing */}
      <rect
        x={-barW / 2}
        y={-barH}
        width={barW}
        height={barH}
        rx={10}
        fill={theme.bubbleBg}
        stroke={safeCash === 0 ? theme.accentDanger : theme.characterStroke}
        strokeWidth={safeCash === 0 ? 4 : 3.2}
      />

      {/* Fluid Cash Fill Bar */}
      {fillH > 2 && (
        <rect
          x={-barW / 2 + 4}
          y={-fillH + 3}
          width={barW - 8}
          height={Math.max(4, fillH - 6)}
          rx={6}
          fill={fillColor}
        />
      )}

      {/* Clean measurement ticks (25%, 50%, 75%) */}
      {[0.25, 0.5, 0.75].map((t) => (
        <line
          key={t}
          x1={-barW / 2 + 4}
          y1={-barH * t}
          x2={-barW / 2 + 13}
          y2={-barH * t}
          stroke={theme.characterStroke}
          strokeWidth={2}
          opacity={0.45}
        />
      ))}

      {/* Subtle savings lock dashed line at $480 (80%) for Cooking panel */}
      {variant === "cooking" && (
        <line
          x1={-barW / 2 - 6}
          y1={-barH * 0.8}
          x2={barW / 2 + 6}
          y2={-barH * 0.8}
          stroke={theme.accentSuccess}
          strokeWidth={2.4}
          strokeDasharray="4 3"
        />
      )}

      {/* Bold live tabular-nums Cash Readout directly above bar */}
      <g transform={`translate(0, ${(-barH - 16).toFixed(1)})`}>
        <rect
          x={-44}
          y={-28}
          width={88}
          height={32}
          rx={8}
          fill={safeCash === 0 ? theme.accentDanger : theme.hudBg}
          stroke={safeCash === 0 ? theme.characterStroke : theme.hudBorder}
          strokeWidth={2.4}
        />
        <text
          x={0}
          y={-6}
          textAnchor="middle"
          fill={
            safeCash === 0
              ? theme.bubbleBg
              : variant === "cooking"
                ? theme.accentSuccess
                : theme.textPrimary
          }
          fontFamily={FONTS.hud}
          fontSize={21}
          fontWeight={900}
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {`$${safeCash}`}
        </text>
      </g>

      {/* Bottom label */}
      <text
        x={0}
        y={15}
        textAnchor="middle"
        fill={theme.textMuted}
        fontFamily={FONTS.hud}
        fontSize={11}
        fontWeight={800}
        letterSpacing="1"
      >
        BUDGET
      </text>
    </g>
  );
};

// ============================================================================
// Hand-Locked Smartphone & Warm Dinner Bowl Props
// ============================================================================
export const HandSmartphoneProp: React.FC<{
  x: number;
  y: number;
  glow: number;
}> = ({ x, y, glow }) => {
  const theme = useTheme();
  return (
    <g transform={`translate(${(x + 8).toFixed(1)}, ${(y - 4).toFixed(1)}) rotate(-16)`}>
      {glow > 0.1 && (
        <circle
          cx={0}
          cy={-12}
          r={20}
          fill={theme.accentDanger}
          opacity={glow * 0.3}
        />
      )}
      <rect
        x={-8}
        y={-26}
        width={16}
        height={28}
        rx={3.5}
        fill={theme.characterStroke}
      />
      <rect
        x={-5.5}
        y={-22.5}
        width={11}
        height={20}
        rx={1.5}
        fill={theme.bubbleBg}
      />
      {/* Vermilion delivery app button on phone screen */}
      <rect
        x={-4}
        y={-15}
        width={8}
        height={6}
        rx={1.5}
        fill={theme.accentDanger}
      />
    </g>
  );
};

export const WarmDinnerBowlProp: React.FC<{
  x: number;
  y: number;
}> = ({ x, y }) => {
  const theme = useTheme();
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <path
        d="M -16 -4 Q 0 -16 16 -4 Z"
        fill={theme.accentWarm}
        stroke={theme.characterStroke}
        strokeWidth={2}
      />
      <path
        d="M -18 -4 C -18 10 18 10 18 -4 Z"
        fill={theme.accentSuccess}
        stroke={theme.characterStroke}
        strokeWidth={2.4}
      />
    </g>
  );
};
