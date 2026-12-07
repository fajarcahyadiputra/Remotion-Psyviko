import React from "react";
import { ContactShadow } from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { VAULT_LAYOUT } from "./timeline";

/**
 * Layer B — 4 Literal Editorial Hero Props (100% useTheme(), zero hardcoded hex):
 *  1. CashStackProp & DroppingBillProp — Physical bundled money stacks inside glass vaults + $200 bills
 *  2. SpenderBoxesProp & IcedCoffeeCupProp — Empty brown delivery boxes piled on groundY + iced coffee cup
 *  3. InflationErosionProp — Terracotta "-3%/YR" tag + dashed nominal line + falling eroded paper flakes
 *  4. CompoundingGearsProp — Dual precision Emerald gears spinning at Investor's vault base + overflow bills
 */

// ============================================================================
// 1. Physical Money Stack Inside Glass Vault & Dropping $200 Bill
// ============================================================================
export const CashStackProp: React.FC<{
  vaultCenterX: number;
  surfaceY: number;
  heightPx: number;
  accentColor: string;
  compressionPx?: number;
  baseOffsetY?: number;
}> = ({
  vaultCenterX,
  surfaceY,
  heightPx,
  accentColor,
  compressionPx = 0,
  baseOffsetY = 0,
}) => {
  const theme = useTheme();
  const h = Math.max(0, heightPx - Math.max(0, Math.min(3, compressionPx)));
  if (h < 2) return null;

  const bundleH = 14;
  const bundleCount = Math.max(1, Math.ceil(h / bundleH));
  const stackW = 84;
  const baseY = surfaceY - baseOffsetY;

  return (
    <g>
      {/* Solid filled money block behind bundle bands so height is exact */}
      <rect
        x={vaultCenterX - stackW / 2}
        y={baseY - h}
        width={stackW}
        height={h}
        rx={3}
        fill={accentColor}
        fillOpacity={0.28}
        stroke={theme.characterStroke}
        strokeWidth={2}
      />
      {/* Crisp bundled cash layers */}
      {Array.from({ length: Math.min(34, bundleCount) }, (_, idx) => {
        const y = baseY - (idx + 1) * bundleH;
        if (y < baseY - h - 2) return null;
        return (
          <g key={idx}>
            <line
              x1={vaultCenterX - stackW / 2 + 2}
              y1={y}
              x2={vaultCenterX + stackW / 2 - 2}
              y2={y}
              stroke={theme.characterStroke}
              strokeWidth={1.4}
              opacity={0.55}
            />
            {/* Center paper currency strap */}
            <rect
              x={vaultCenterX - 11}
              y={Math.max(baseY - h, y)}
              width={22}
              height={Math.min(bundleH, baseY - Math.max(baseY - h, y))}
              fill={accentColor}
              fillOpacity={0.78}
            />
          </g>
        );
      })}
    </g>
  );
};

export const DroppingBillProp: React.FC<{
  x: number;
  y: number;
  progress: number;
  accentColor: string;
}> = ({ x, y, progress, accentColor }) => {
  const theme = useTheme();
  if (progress <= 0.02 || progress >= 0.98) return null;
  const dy = progress * 58;
  const rot = Math.sin(progress * Math.PI * 2) * 14;
  const op = Math.sin(progress * Math.PI);

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${(y + dy).toFixed(1)}) rotate(${rot.toFixed(1)})`}
      opacity={op}
    >
      <rect
        x={-22}
        y={-11}
        width={44}
        height={22}
        rx={3}
        fill={theme.canvasBg}
        stroke={accentColor}
        strokeWidth={2}
      />
      <text
        x={0}
        y={4}
        textAnchor="middle"
        fill={accentColor}
        fontFamily={FONTS.hud}
        fontSize={11}
        fontWeight={900}
      >
        $200
      </text>
    </g>
  );
};

// ============================================================================
// 2. Spender Empty Delivery Boxes (groundY) & Iced Coffee Cup (in hand)
// ============================================================================
export const SpenderBoxesProp: React.FC<{
  baseX: number;
  groundY: number;
  count: number;
  compressionPx?: number;
}> = ({ baseX, groundY, count, compressionPx = 0 }) => {
  const theme = useTheme();
  if (count <= 0) return null;

  const comp = Math.max(0, Math.min(3, compressionPx));
  const boxes = [
    { dx: 0, dy: 0, w: 46, h: 36, rot: 0 },
    { dx: -4, dy: 36, w: 42, h: 34, rot: -2 },
    { dx: 3, dy: 70, w: 44, h: 34, rot: 2 },
    { dx: -2, dy: 104, w: 38, h: 32, rot: -3 },
    { dx: 4, dy: 136, w: 40, h: 32, rot: 3 },
    { dx: -3, dy: 168, w: 36, h: 30, rot: -4 },
    { dx: 2, dy: 198, w: 34, h: 28, rot: 4 },
    { dx: -2, dy: 226, w: 32, h: 26, rot: -6 },
  ];

  return (
    <g>
      <ContactShadow cx={baseX} groundY={groundY} rx={30} ry={5} />
      {boxes.slice(0, count).map((b, idx) => {
        const bx = baseX + b.dx;
        const by = groundY - b.dy - b.h + comp * ((idx + 1) / count);
        return (
          <g
            key={idx}
            transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)}) rotate(${b.rot}, 0, ${b.h})`}
          >
            <rect
              x={-b.w / 2}
              y={0}
              width={b.w}
              height={b.h}
              rx={2.5}
              fill={theme.accentWarm}
              fillOpacity={0.28 + (idx % 2) * 0.1}
              stroke={theme.characterStroke}
              strokeWidth={2}
            />
            {/* Packing tape seam */}
            <line
              x1={-b.w / 2 + 2}
              y1={8}
              x2={b.w / 2 - 2}
              y2={8}
              stroke={theme.characterStroke}
              strokeWidth={1.4}
              opacity={0.55}
            />
            <rect
              x={-5}
              y={0}
              width={10}
              height={11}
              fill={theme.envFill}
              stroke={theme.characterStroke}
              strokeWidth={1.2}
            />
          </g>
        );
      })}
    </g>
  );
};

export const IcedCoffeeCupProp: React.FC<{ x: number; y: number }> = ({
  x,
  y,
}) => {
  const theme = useTheme();
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {/* Straw */}
      <line
        x1={2}
        y1={-16}
        x2={7}
        y2={-28}
        stroke={theme.accentDanger}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
      {/* Cup body */}
      <polygon
        points="-9,-14 9,-14 7,6 -7,6"
        fill={theme.accentWarm}
        fillOpacity={0.42}
        stroke={theme.characterStroke}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Sleeve */}
      <rect
        x={-8}
        y={-6}
        width={16}
        height={6}
        fill={theme.envFill}
        stroke={theme.characterStroke}
        strokeWidth={1.2}
      />
      {/* Lid */}
      <line
        x1={-11}
        y1={-14}
        x2={11}
        y2={-14}
        stroke={theme.characterStroke}
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </g>
  );
};

// ============================================================================
// 3. Cash Saver Inflation Erosion Tag (-3%/YR) & Nominal Shrinkage Gap
// ============================================================================
export const InflationErosionProp: React.FC<{
  vaultCenterX: number;
  vaultLeftX: number;
  vaultRightX: number;
  surfaceY: number;
  realHeightPx: number;
  nominalHeightPx: number;
  intensity: number;
  frame: number;
}> = ({
  vaultCenterX,
  vaultLeftX,
  vaultRightX,
  surfaceY,
  realHeightPx,
  nominalHeightPx,
  intensity,
  frame,
}) => {
  const theme = useTheme();
  const s = Math.max(0, Math.min(1, intensity));
  if (s < 0.05) return null;

  const nominalY = surfaceY - nominalHeightPx;
  const realY = surfaceY - realHeightPx;
  const gap = Math.max(0, realY - nominalY);

  return (
    <g opacity={s}>
      {/* Dashed Nominal Contribution Ceiling ($48K) + Shaded Eroded Purchasing Power Band */}
      {gap > 6 && (
        <>
          <rect
            x={vaultCenterX - 42}
            y={nominalY}
            width={84}
            height={gap}
            fill={theme.accentDanger}
            fillOpacity={0.14}
          />
          <line
            x1={vaultLeftX + 4}
            y1={nominalY}
            x2={vaultRightX - 4}
            y2={nominalY}
            stroke={theme.accentDanger}
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        </>
      )}

      {/* Terracotta "-3%/YR" Erosion Tag Pressing Down on Cash Stack */}
      <g transform={`translate(${vaultCenterX.toFixed(1)}, ${(nominalY - 22).toFixed(1)})`}>
        <rect
          x={-34}
          y={-13}
          width={68}
          height={22}
          rx={5}
          fill={theme.accentDanger}
        />
        <text
          x={0}
          y={2}
          textAnchor="middle"
          fill={theme.canvasBg}
          fontFamily={FONTS.hud}
          fontSize={11.5}
          fontWeight={900}
        >
          -3%/YR
        </text>
        {/* Downward press arrow */}
        <path
          d="M 0 10 L 0 22 M -5 17 L 0 23 L 5 17"
          fill="none"
          stroke={theme.accentDanger}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Deterministic Eroding Paper Dust Flakes drifting downward */}
      {[0, 1, 2, 3].map((i) => {
        const cycle = ((frame * 0.02 + i * 0.25) % 1 + 1) % 1;
        const fx = vaultCenterX - 28 + i * 19 + Math.sin(cycle * 6 + i) * 4;
        const fy = realY + cycle * 26;
        return (
          <rect
            key={i}
            x={fx}
            y={fy}
            width={4.5}
            height={3}
            fill={theme.accentDanger}
            opacity={(1 - cycle) * 0.78}
          />
        );
      })}
    </g>
  );
};

// ============================================================================
// 4. Investor Compounding Precision Gears & Overflowing Emerald Bills
// ============================================================================
const GearWheel: React.FC<{
  cx: number;
  cy: number;
  r: number;
  teeth: number;
  angleDeg: number;
}> = ({ cx, cy, r, teeth, angleDeg }) => {
  const theme = useTheme();
  return (
    <g
      transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})`}
    >
      {Array.from({ length: teeth }, (_, i) => {
        const deg = (i * 360) / teeth;
        return (
          <rect
            key={i}
            x={-3}
            y={-r - 4}
            width={6}
            height={6}
            rx={1}
            fill={theme.accentSuccess}
            stroke={theme.characterStroke}
            strokeWidth={1.2}
            transform={`rotate(${deg})`}
          />
        );
      })}
      <circle
        cx={0}
        cy={0}
        r={r}
        fill={theme.accentSuccess}
        fillOpacity={0.32}
        stroke={theme.characterStroke}
        strokeWidth={2}
      />
      <circle
        cx={0}
        cy={0}
        r={r * 0.36}
        fill={theme.canvasBg}
        stroke={theme.characterStroke}
        strokeWidth={1.8}
      />
    </g>
  );
};

export const CompoundingGearsProp: React.FC<{
  vaultCenterX: number;
  surfaceY: number;
  angleDeg: number;
  burstProgress: number;
  frame: number;
}> = ({ vaultCenterX, surfaceY, angleDeg, burstProgress, frame }) => {
  const theme = useTheme();
  const baseGearY = surfaceY - 18;

  return (
    <g>
      {/* Dual Interlocked Precision Compounding Gears at Vault Base */}
      <GearWheel
        cx={vaultCenterX - 18}
        cy={baseGearY}
        r={14}
        teeth={8}
        angleDeg={angleDeg}
      />
      <GearWheel
        cx={vaultCenterX + 14}
        cy={baseGearY + 2}
        r={11}
        teeth={6}
        angleDeg={-angleDeg * 1.33 + 15}
      />

      {/* Year 20 Bursting Emerald Bills Fanning Cleanly Above Open Glass Lid! */}
      {burstProgress > 0.05 &&
        [-38, -14, 14, 38].map((dx, i) => {
          const flutter = Math.sin(frame * 0.1 + i * 1.6) * 4;
          const bx = vaultCenterX + dx * burstProgress;
          const by =
            VAULT_LAYOUT.vaultTopY - 38 - (i % 2 === 0 ? 22 : 8) * burstProgress + flutter;
          const rot = dx * 0.65;
          return (
            <g
              key={i}
              transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)}) rotate(${rot.toFixed(1)})`}
              opacity={Math.min(1, burstProgress * 1.2)}
            >
              <rect
                x={-16}
                y={-8}
                width={32}
                height={16}
                rx={2.5}
                fill={theme.accentSuccess}
                fillOpacity={0.28}
                stroke={theme.accentSuccess}
                strokeWidth={1.8}
              />
              <text
                x={0}
                y={3.5}
                textAnchor="middle"
                fill={theme.accentSuccess}
                fontFamily={FONTS.hud}
                fontSize={9}
                fontWeight={900}
              >
                +$
              </text>
            </g>
          );
        })}
    </g>
  );
};
