import React from "react";
import { ContactShadow } from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import type {
  ArrowStrikeState,
  CoinFlightState,
  DebtBlockState,
} from "./scenes";

/**
 * Layer B — 3 Literal High-Contrast Hero Props for CreditCardDebtShort (100% Theme-Aware via useTheme()):
 *  1. DebtBlockProp     — Credit-card stone monolith resting flush on groundY (grows red or cracks & shatters!)
 *  2. InterestArrowProp — Terracotta "+24% APR" spearhead slamming the debt monolith leftward
 *  3. PaymentCoinProp   — Warm Amber/Emerald minted coins ($50 tiny flick vs $500 bold disc)
 */

// ============================================================================
// 1. DebtBlockProp (Credit Card Debt Monolith)
// ============================================================================
export interface DebtBlockPropProps {
  block: DebtBlockState;
  groundY: number;
}

const SHATTER_PEBBLES = [
  { dx: -48, dy: -42, r: 8, rot: -25 },
  { dx: -22, dy: -74, r: 6.5, rot: 40 },
  { dx: 12, dy: -82, r: 9, rot: -50 },
  { dx: 44, dy: -56, r: 7, rot: 35 },
  { dx: -34, dy: -20, r: 5.5, rot: 18 },
  { dx: 30, dy: -24, r: 6, rot: -32 },
  { dx: 0, dy: -46, r: 7.5, rot: 60 },
];

export const DebtBlockProp: React.FC<DebtBlockPropProps> = ({
  block,
  groundY,
}) => {
  const theme = useTheme();
  const {
    centerX,
    width,
    height,
    amount,
    dangerTint,
    crackLevel,
    shatterProgress,
    hitWave,
  } = block;

  // Clean dissolving ink pebbles during final shatter (f1320..f1352)
  if (shatterProgress > 0.01) {
    if (shatterProgress >= 0.99) return null;
    const p = shatterProgress;
    const alpha = 1 - p;
    return (
      <g opacity={alpha}>
        {SHATTER_PEBBLES.map((peb, idx) => {
          const px = centerX + peb.dx * (0.4 + p * 1.45);
          const py =
            groundY -
            22 +
            peb.dy * (1 - p * 0.45) +
            p * p * 54;
          return (
            <rect
              key={idx}
              x={px - peb.r / 2}
              y={py - peb.r / 2}
              width={peb.r}
              height={peb.r}
              rx={2}
              transform={`rotate(${(peb.rot * (1 + p * 2)).toFixed(1)}, ${px.toFixed(1)}, ${py.toFixed(1)})`}
              fill={idx % 2 === 0 ? theme.characterStroke : theme.accentSuccess}
            />
          );
        })}
      </g>
    );
  }

  const sqX = 1 - hitWave * 0.05;
  const sqY = 1 + hitWave * 0.04;
  const formatted = `$${amount.toLocaleString("en-US")}`;
  const isCompact = width < 110;

  return (
    <g>
      <ContactShadow
        cx={centerX}
        groundY={groundY}
        rx={width * 0.54}
        ry={7}
      />

      <g
        transform={`translate(${centerX.toFixed(1)}, ${groundY.toFixed(1)}) scale(${sqX.toFixed(3)}, ${sqY.toFixed(3)})`}
      >
        {/* Monolith Stone Body (flush on y = 0 -> groundY) */}
        <rect
          x={-width / 2}
          y={-height}
          width={width}
          height={height}
          rx={10}
          fill={theme.panelBg}
          stroke={dangerTint > 0.35 ? theme.accentDanger : theme.characterStroke}
          strokeWidth={dangerTint > 0.35 ? 4 : 3.2}
        />

        {/* Terracotta danger tint overlay scaling with APR compounding */}
        {dangerTint > 0.02 && (
          <rect
            x={-width / 2 + 2}
            y={-height + 2}
            width={width - 4}
            height={height - 4}
            rx={8}
            fill={theme.accentDanger}
            opacity={dangerTint * 0.24}
          />
        )}

        {/* Credit Card Top Magnetic/Header Band */}
        <rect
          x={-width / 2 + 2}
          y={-height + 2}
          width={width - 4}
          height={Math.min(24, height * 0.2)}
          rx={6}
          fill={dangerTint > 0.35 ? theme.accentDanger : theme.characterStroke}
          opacity={dangerTint > 0.35 ? 0.92 : 0.86}
        />

        {/* Engraved EMV Credit Card Chip in Ink Blue (theme.accentInfo) */}
        {!isCompact && (
          <g transform={`translate(${(-width / 2 + 24).toFixed(1)}, ${(-height + 46).toFixed(1)})`}>
            <rect
              x={-12}
              y={-9}
              width={24}
              height={18}
              rx={3}
              fill={theme.accentInfo}
              opacity={0.22}
              stroke={theme.accentInfo}
              strokeWidth={1.8}
            />
            <line x1={-12} y1={0} x2={12} y2={0} stroke={theme.accentInfo} strokeWidth={1.4} />
            <line x1={0} y1={-9} x2={0} y2={9} stroke={theme.accentInfo} strokeWidth={1.4} />
          </g>
        )}

        {/* Small "CREDIT CARD" micro label */}
        {!isCompact && (
          <text
            x={width / 2 - 14}
            y={-height + 50}
            textAnchor="end"
            fill={theme.textMuted}
            fontFamily={FONTS.hud}
            fontSize={10.5}
            fontWeight={800}
            letterSpacing="1.2"
          >
            CARD DEBT
          </text>
        )}

        {/* Bold Live Tabular-Nums Dollar Balance on Monolith Face */}
        <text
          x={0}
          y={-height * 0.32}
          textAnchor="middle"
          fill={dangerTint > 0.35 ? theme.accentDanger : theme.textPrimary}
          fontFamily={FONTS.display}
          fontSize={isCompact ? 24 : width >= 250 ? 48 : 38}
          letterSpacing="0.03em"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {formatted}
        </text>

        {/* Subtle 4-dot card number motif along lower stone edge */}
        {!isCompact && (
          <g fill={theme.envStroke} opacity={0.7}>
            {[-42, -26, -10, 10, 26, 42].map((dx) => (
              <circle key={dx} cx={dx} cy={-18} r={2.4} />
            ))}
          </g>
        )}

        {/* Visible Fracture Cracks Carved by $500 Strikes (Panel B) */}
        {crackLevel > 0.08 && (
          <g
            stroke={theme.characterStroke}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline
              points={`${(-width / 2 + 4).toFixed(1)},${(-height * 0.56).toFixed(1)} ${(-width * 0.22).toFixed(1)},${(-height * 0.48).toFixed(1)} ${(-width * 0.1).toFixed(1)},${(-height * 0.62).toFixed(1)}`}
              strokeWidth={2.6}
            />
            {crackLevel > 0.45 && (
              <>
                <polyline
                  points={`${(width * 0.15).toFixed(1)},${(-height + 4).toFixed(1)} ${(width * 0.04).toFixed(1)},${(-height * 0.68).toFixed(1)} ${(width * 0.18).toFixed(1)},${(-height * 0.44).toFixed(1)}`}
                  strokeWidth={2.4}
                />
                <polyline
                  points={`${(-width * 0.12).toFixed(1)},${(-height * 0.22).toFixed(1)} ${(width * 0.08).toFixed(1)},${(-height * 0.14).toFixed(1)} ${(width * 0.24).toFixed(1)},${(-4).toFixed(1)}`}
                  strokeWidth={2.2}
                />
              </>
            )}
          </g>
        )}
      </g>
    </g>
  );
};

// ============================================================================
// 2. InterestArrowProp (Terracotta "+24% APR" Compounding Spearhead)
// ============================================================================
export interface InterestArrowPropProps {
  arrow: ArrowStrikeState;
  groundY: number;
}

export const InterestArrowProp: React.FC<InterestArrowPropProps> = ({
  arrow,
  groundY,
}) => {
  const theme = useTheme();
  if (!arrow.visible || arrow.opacity <= 0.01) return null;

  const y = groundY - 96;
  const shaftLen = 148;
  const shaftH = Math.round(22 * arrow.thickness);
  const headW = Math.round(30 * arrow.thickness);
  const headH = Math.round(44 * arrow.thickness);

  return (
    <g
      transform={`translate(${arrow.tipX.toFixed(1)}, ${y.toFixed(1)})`}
      opacity={arrow.opacity}
    >
      {/* Spearhead pointing LEFT into right face of DebtBlockProp */}
      <polygon
        points={`0,0 ${headW},${-headH / 2} ${headW},${-shaftH / 2} ${headW + shaftLen},${-shaftH / 2} ${headW + shaftLen},${shaftH / 2} ${headW},${shaftH / 2} ${headW},${headH / 2}`}
        fill={theme.accentDanger}
        stroke={theme.characterStroke}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <text
        x={headW + shaftLen * 0.48}
        y={5}
        textAnchor="middle"
        fill={theme.bubbleBg}
        fontFamily={FONTS.hud}
        fontSize={Math.round(14 * Math.min(1.15, arrow.thickness))}
        fontWeight={900}
        letterSpacing="0.8"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        +24% APR
      </text>
    </g>
  );
};

// ============================================================================
// 3. PaymentCoinProp ($50 Fragile Coin vs $500 Bold Emerald-Rimmed Disc)
// ============================================================================
export interface PaymentCoinPropProps {
  coin: CoinFlightState;
  groundY: number;
}

export const PaymentCoinProp: React.FC<PaymentCoinPropProps> = ({
  coin,
  groundY,
}) => {
  const theme = useTheme();
  if (!coin.visible || coin.opacity <= 0.01) return null;

  const isBig = coin.amountLabel === "$500";
  const cy = groundY - coin.yOffsetAboveGround;

  return (
    <g
      transform={`translate(${coin.x.toFixed(1)}, ${cy.toFixed(1)}) rotate(${(coin.rotationDeg * 0.12).toFixed(1)})`}
      opacity={coin.opacity}
    >
      <circle
        cx={0}
        cy={0}
        r={coin.radius}
        fill={theme.accentWarm}
        stroke={isBig ? theme.accentSuccess : theme.characterStroke}
        strokeWidth={isBig ? 4 : 2.6}
      />
      <circle
        cx={0}
        cy={0}
        r={coin.radius - 4.5}
        fill="none"
        stroke={theme.bubbleBg}
        strokeWidth={1.6}
        opacity={0.75}
      />
      <text
        x={0}
        y={isBig ? 5 : 4}
        textAnchor="middle"
        fill={theme.bubbleBg}
        fontFamily={FONTS.hud}
        fontSize={isBig ? 14 : 10.5}
        fontWeight={900}
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {coin.amountLabel}
      </text>
    </g>
  );
};
