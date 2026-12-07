import React from "react";
import { COLORS, FONTS } from "../../lib/theme";
import { lerp } from "../../lib/timing";

export type StoreItemKind = "sneakers" | "jacket" | "watch" | "phone";

// ============================================================================
// Crisp Literal Product Icon (Instant 0.5s comprehension — zero abstract rocks!)
// ============================================================================
const ProductGlyph: React.FC<{ kind: StoreItemKind; color?: string; scale?: number }> = ({
  kind,
  color = COLORS.textPrimary,
  scale = 1,
}) => {
  return (
    <g transform={`scale(${scale})`}>
      {kind === "sneakers" && (
        <g>
          <path
            d="M -28 12 L 30 12 C 32 4, 24 -1, 13 -3 L 2 -15 L -11 -5 L -26 -8 Z"
            fill={color}
          />
          <rect x={-29} y={13} width={60} height={6} rx={3} fill={COLORS.amber} />
          <line x1={-3} y1={-6} x2={6} y2={-2} stroke="#09090B" strokeWidth={2.4} strokeLinecap="round" />
        </g>
      )}
      {kind === "jacket" && (
        <path
          d="M -12 -18 L -28 -6 L -22 14 L -13 12 L -13 20 L 13 20 L 13 12 L 22 14 L 28 -6 L 12 -18 L 6 -10 L -6 -10 Z"
          fill={color}
          stroke="#09090B"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
      )}
      {kind === "watch" && (
        <g>
          <rect x={-8} y={-24} width={16} height={48} rx={4} fill="#52525B" />
          <circle cx={0} cy={0} r={14} fill={color} stroke="#09090B" strokeWidth={2} />
          <polyline
            points="0,-8 0,0 7,4"
            fill="none"
            stroke="#09090B"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
      {kind === "phone" && (
        <g>
          <rect x={-13} y={-22} width={26} height={44} rx={5} fill={color} />
          <rect x={-9} y={-16} width={18} height={30} rx={2} fill="#1E3A8A" />
          <circle cx={0} cy={18} r={2} fill="#09090B" />
        </g>
      )}
    </g>
  );
};

// ============================================================================
// 1. StorefrontDisplay — Real recognizable shop pedestal with item box + $400 tag
// ============================================================================
export const StorefrontDisplay: React.FC<{
  x: number;
  groundY: number;
  item: StoreItemKind | null;
  priceText?: string;
  accent?: string;
  paidCashOnCounter?: boolean;
}> = ({
  x,
  groundY,
  item,
  priceText = "$400",
  accent = COLORS.coldBlue,
  paidCashOnCounter = false,
}) => {
  const plinthW = 152;
  const plinthH = 54;
  const topY = groundY - plinthH;
  const itemLabel =
    item === "sneakers"
      ? "SNEAKERS"
      : item === "jacket"
        ? "JACKET"
        : item === "watch"
          ? "WATCH"
          : item === "phone"
            ? "PHONE"
            : "SOLD OUT";

  return (
    <g>
      {/* Crisp minimalist storefront display case */}
      <rect
        x={x - 84}
        y={topY - 190}
        width={168}
        height={190 + plinthH}
        rx={8}
        fill="rgba(15, 23, 42, 0.34)"
        stroke={accent}
        strokeWidth={1.6}
        strokeOpacity={0.34}
      />

      {/* Counter plinth grounded flush at groundY */}
      <rect
        x={x - plinthW / 2}
        y={topY}
        width={plinthW}
        height={plinthH}
        rx={4}
        fill="#18181B"
        stroke="#3F3F46"
        strokeWidth={2}
      />
      <line
        x1={x - plinthW / 2 + 8}
        y1={topY + 1}
        x2={x + plinthW / 2 - 8}
        y2={topY + 1}
        stroke={accent}
        strokeWidth={2.6}
        strokeOpacity={0.65}
      />
      <text
        x={x}
        y={topY + 34}
        textAnchor="middle"
        fill={COLORS.textMuted}
        fontFamily={FONTS.hud}
        fontSize={13}
        fontWeight={800}
        letterSpacing="2.2"
      >
        SHOP
      </text>

      {/* Real product box + bold price tag sitting cleanly on top of counter */}
      {item && (
        <g transform={`translate(${x}, ${topY - 62})`}>
          {/* Clean product card/box */}
          <rect
            x={-60}
            y={-56}
            width={120}
            height={116}
            rx={10}
            fill="#18181B"
            stroke="#FAFAFA"
            strokeWidth={2.6}
          />
          {/* Bold price tag badge on top */}
          <rect
            x={-44}
            y={-76}
            width={88}
            height={32}
            rx={6}
            fill="#FAFAFA"
          />
          <text
            x={0}
            y={-52}
            textAnchor="middle"
            fill="#09090B"
            fontFamily={FONTS.display}
            fontSize={24}
            letterSpacing="1"
          >
            {priceText}
          </text>
          {/* Literal product icon */}
          <g transform="translate(0, -6)">
            <ProductGlyph kind={item} scale={1.08} />
          </g>
          {/* Product name */}
          <text
            x={0}
            y={44}
            textAnchor="middle"
            fill={COLORS.textMuted}
            fontFamily={FONTS.hud}
            fontSize={13}
            fontWeight={900}
            letterSpacing="1.6"
          >
            {itemLabel}
          </text>
        </g>
      )}

      {/* When Panel B pays $400 cash, show clean glowing amber cash stack on counter */}
      {paidCashOnCounter && (
        <g transform={`translate(${x}, ${topY - 28})`}>
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={-44}
              y={10 - i * 11}
              width={88}
              height={16}
              rx={3}
              fill={COLORS.amber}
              stroke="#FEF3C7"
              strokeWidth={1.8}
              style={{ filter: `drop-shadow(0 0 10px ${COLORS.amber}66)` }}
            />
          ))}
          <text
            x={0}
            y={-34}
            textAnchor="middle"
            fill={COLORS.amber}
            fontFamily={FONTS.hud}
            fontSize={15}
            fontWeight={900}
            letterSpacing="1.4"
          >
            $400 PAID
          </text>
        </g>
      )}
    </g>
  );
};

// ============================================================================
// 2. SplitKioskButton — Clear Crimson "4x • $100" BNPL Kiosk Pad
// ============================================================================
export const SplitKioskButton: React.FC<{
  x: number;
  groundY: number;
  pressed?: boolean;
  frame: number;
}> = ({ x, groundY, pressed = false, frame }) => {
  const pulse = 0.78 + 0.22 * Math.sin(frame * 0.16);
  const padOffset = pressed ? 5 : 0;
  return (
    <g transform={`translate(${x}, ${groundY})`}>
      <rect x={-28} y={-10} width={56} height={10} rx={3} fill="#27272A" stroke="#52525B" strokeWidth={1.8} />
      <rect x={-10} y={-124} width={20} height={115} rx={4} fill="#18181B" stroke="#52525B" strokeWidth={2} />
      <rect
        x={-46}
        y={-152 + padOffset}
        width={92}
        height={62}
        rx={10}
        fill={pressed ? "#BE123C" : COLORS.crimson}
        stroke="#FDA4AF"
        strokeWidth={2.4}
        style={{ filter: `drop-shadow(0 0 ${(14 * pulse).toFixed(0)}px ${COLORS.crimson})` }}
      />
      <text
        x={0}
        y={-122 + padOffset}
        textAnchor="middle"
        fill={COLORS.textPrimary}
        fontFamily={FONTS.display}
        fontSize={28}
        letterSpacing="1"
      >
        4x PAY
      </text>
      <text
        x={0}
        y={-98 + padOffset}
        textAnchor="middle"
        fill="#FFE4E6"
        fontFamily={FONTS.hud}
        fontSize={14}
        fontWeight={900}
        letterSpacing="0.8"
      >
        $100 NOW
      </text>
    </g>
  );
};

// ============================================================================
// 3. AnkleDebtChain — LITERAL iron chain + labeled -$400 balls fusing into -$1,600 DUE
// ============================================================================
export const AnkleDebtChain: React.FC<{
  ankleX: number;
  groundY: number;
  ballCount: number; // 0..4
  fuseProgress: number; // 0 = individual -$400 balls, 1 = massive -$1,600 DUE anchor
  tugPullPx?: number;
  frame: number;
}> = ({ ankleX, groundY, ballCount, fuseProgress, tugPullPx = 0, frame }) => {
  if (ballCount <= 0) return null;

  const anchorY = groundY - 12;
  const fused = fuseProgress >= 0.95;
  const giantR = 74;
  const giantX = Math.max(178, ankleX - 208 + tugPullPx);
  const giantY = groundY - giantR;

  // Draw individual balls when fuseProgress < 0.95
  const balls = Array.from({ length: ballCount }, (_, i) => {
    const spreadX = Math.max(124, ankleX - 110 - i * 68);
    const r = 27;
    const bx = lerp(spreadX, giantX, fuseProgress);
    const by = lerp(groundY - r, giantY, fuseProgress);
    return { bx, by, r, idx: i };
  });

  const chainEndX = fused ? giantX + giantR - 10 : balls[0].bx + balls[0].r - 4;
  const chainEndY = fused ? giantY + 28 : groundY - 22;

  // Catenery chain links between ankle and first/fused ball
  const linkCount = 9;
  const chainSag = fused ? Math.max(2, 16 - tugPullPx * 1.4) : 14;

  return (
    <g>
      {/* Iron shackle cuff around ankle */}
      <rect
        x={ankleX - 11}
        y={anchorY - 8}
        width={22}
        height={13}
        rx={4}
        fill="#27272A"
        stroke={COLORS.crimson}
        strokeWidth={2.4}
      />

      {/* Chain links connecting ankle to ball(s) */}
      {Array.from({ length: linkCount }, (_, k) => {
        const t = (k + 0.5) / linkCount;
        const lx = lerp(ankleX - 8, chainEndX, t);
        const ly = lerp(anchorY, chainEndY, t) + Math.sin(t * Math.PI) * chainSag;
        return (
          <ellipse
            key={k}
            cx={lx}
            cy={ly}
            rx={11}
            ry={5.5}
            fill="none"
            stroke={fused ? COLORS.crimson : "#A1A1AA"}
            strokeWidth={3.2}
          />
        );
      })}

      {/* Connecting short links between individual balls */}
      {!fused &&
        balls.slice(1).map((ball, i) => {
          const prev = balls[i];
          return (
            <line
              key={`link-${i}`}
              x1={prev.bx - prev.r}
              y1={prev.by + 4}
              x2={ball.bx + ball.r}
              y2={ball.by + 4}
              stroke={fuseProgress > 0.1 ? COLORS.crimson : "#71717A"}
              strokeWidth={4}
              strokeDasharray="8 5"
            />
          );
        })}

      {/* Individual -$400 debt balls */}
      {!fused &&
        balls.map((ball) => {
          const vib =
            fuseProgress > 0.05
              ? Math.sin(frame * 1.6 + ball.idx * 2) * fuseProgress * 4
              : 0;
          return (
            <g
              key={ball.idx}
              transform={`translate(${(ball.bx + vib).toFixed(1)}, ${ball.by.toFixed(1)})`}
            >
              <circle
                cx={0}
                cy={0}
                r={ball.r}
                fill="#18181B"
                stroke={fuseProgress > 0.1 ? COLORS.crimson : "#E4E4E7"}
                strokeWidth={3}
              />
              <circle
                cx={-8}
                cy={-9}
                r={5}
                fill="#FAFAFA"
                opacity={0.14}
              />
              <text
                x={0}
                y={5}
                textAnchor="middle"
                fill={COLORS.crimson}
                fontFamily={FONTS.hud}
                fontSize={14}
                fontWeight={900}
              >
                -$400
              </text>
            </g>
          );
        })}

      {/* Fused Giant -$1,600 DUE Iron Anchor Ball */}
      {fused && (
        <g transform={`translate(${giantX.toFixed(1)}, ${giantY.toFixed(1)})`}>
          <ellipse cx={0} cy={giantR - 2} rx={72} ry={9} fill="rgba(0,0,0,0.68)" />
          <circle
            cx={0}
            cy={0}
            r={giantR}
            fill="#141418"
            stroke={COLORS.crimson}
            strokeWidth={4.5}
            style={{
              filter: `drop-shadow(0 0 ${(14 + Math.sin(frame * 0.2) * 5).toFixed(0)}px ${COLORS.crimson}88)`,
            }}
          />
          <circle
            cx={0}
            cy={0}
            r={giantR - 9}
            fill="none"
            stroke="#3F3F46"
            strokeWidth={1.6}
            strokeDasharray="6 6"
          />
          <text
            x={0}
            y={-4}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontFamily={FONTS.display}
            fontSize={38}
            letterSpacing="1"
          >
            -$1,600
          </text>
          <text
            x={0}
            y={26}
            textAnchor="middle"
            fill={COLORS.crimson}
            fontFamily={FONTS.hud}
            fontSize={17}
            fontWeight={900}
            letterSpacing="2"
          >
            DUE NOW
          </text>
        </g>
      )}
    </g>
  );
};

// ============================================================================
// 4. CarriedItemStack — Clean boxes carried by Panel A (or dropped at Due Date)
// ============================================================================
export const CarriedItemStack: React.FC<{
  items: StoreItemKind[];
  handX: number;
  handY: number;
  groundY: number;
  dropped: boolean;
  dropProgress: number;
}> = ({ items, handX, handY, groundY, dropped, dropProgress }) => {
  if (items.length === 0) return null;

  return (
    <g>
      {items.map((kind, i) => {
        const heldX = handX + (i % 2 === 0 ? -4 : 4);
        const heldY = handY - i * 32;

        const floorX = 560 + i * 54;
        const floorY = groundY - 16;
        const floorRot = i % 2 === 0 ? -24 : 32;

        const bx = dropped ? lerp(heldX, floorX, dropProgress) : heldX;
        const by = dropped
          ? lerp(heldY, floorY, dropProgress) - Math.sin(dropProgress * Math.PI) * 28
          : heldY;
        const rot = dropped ? lerp(0, floorRot, dropProgress) : (i - 1.5) * 2.5;

        return (
          <g
            key={`${kind}-${i}`}
            transform={`translate(${bx.toFixed(1)}, ${by.toFixed(1)}) rotate(${rot.toFixed(1)})`}
          >
            <rect
              x={-26}
              y={-15}
              width={52}
              height={30}
              rx={4}
              fill="#18181B"
              stroke="#FAFAFA"
              strokeWidth={2.2}
            />
            <g transform="scale(0.42)">
              <ProductGlyph kind={kind} />
            </g>
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// 5. CashBankJar — Clear $0 -> $400 Warm Amber Cash Jar (Panel B)
// ============================================================================
export const CashBankJar: React.FC<{
  x: number;
  groundY: number;
  savedAmount: number; // 0..400
  visible?: boolean;
}> = ({ x, groundY, savedAmount, visible = true }) => {
  if (!visible) return null;
  const w = 88;
  const h = 122;
  const ratio = Math.max(0, Math.min(1, savedAmount / 400));
  const fillH = Math.round((h - 18) * ratio);
  const full = savedAmount >= 400;

  return (
    <g transform={`translate(${x}, ${groundY})`}>
      <ellipse cx={0} cy={-2} rx={48} ry={6} fill="rgba(0,0,0,0.55)" />
      {fillH > 0 && (
        <rect
          x={-w / 2 + 5}
          y={-6 - fillH}
          width={w - 10}
          height={fillH}
          rx={6}
          fill={COLORS.amber}
          opacity={full ? 0.94 : 0.8}
          style={full ? { filter: `drop-shadow(0 0 18px ${COLORS.amber})` } : undefined}
        />
      )}
      {/* 4 clear $100 level ticks */}
      {[1, 2, 3, 4].map((step) => {
        const ty = -6 - Math.round(((h - 18) * step) / 4);
        return (
          <line
            key={step}
            x1={w / 2 - 14}
            y1={ty}
            x2={w / 2 - 2}
            y2={ty}
            stroke={step * 100 <= savedAmount ? "#FEF3C7" : "#52525B"}
            strokeWidth={2}
          />
        );
      })}
      <rect
        x={-w / 2}
        y={-h}
        width={w}
        height={h - 2}
        rx={12}
        fill="rgba(250, 250, 250, 0.04)"
        stroke={full ? COLORS.amber : "#E4E4E7"}
        strokeWidth={3}
      />
      <rect
        x={-w / 2 + 12}
        y={-h - 12}
        width={w - 24}
        height={12}
        rx={4}
        fill="#18181B"
        stroke={full ? COLORS.amber : "#D4D4D8"}
        strokeWidth={2.4}
      />
      <text
        x={0}
        y={-h - 22}
        textAnchor="middle"
        fill={full ? COLORS.amber : COLORS.textPrimary}
        fontFamily={FONTS.hud}
        fontSize={16}
        fontWeight={900}
        letterSpacing="1.2"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        ${savedAmount} / $400
      </text>
    </g>
  );
};

// ============================================================================
// 6. CashCoin — Clear glowing $100 coin/cash bill
// ============================================================================
export const CashCoin: React.FC<{
  x: number;
  y: number;
  label?: string;
}> = ({ x, y, label = "$100" }) => {
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <rect
        x={-28}
        y={-15}
        width={56}
        height={30}
        rx={6}
        fill={COLORS.amber}
        stroke="#FEF3C7"
        strokeWidth={2.2}
        style={{ filter: `drop-shadow(0 0 12px ${COLORS.amber}AA)` }}
      />
      <text
        x={0}
        y={6}
        textAnchor="middle"
        fill="#09090B"
        fontFamily={FONTS.hud}
        fontSize={14}
        fontWeight={900}
      >
        {label}
      </text>
    </g>
  );
};

// ============================================================================
// 7. PaidSneakerBox — Crisp Glowing Owned Sneakers Box carried freely by Panel B
// ============================================================================
export const PaidSneakerBox: React.FC<{
  x: number;
  y: number;
}> = ({ x, y }) => {
  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
      style={{ filter: `drop-shadow(0 0 16px ${COLORS.amber}88)` }}
    >
      <rect
        x={-42}
        y={-28}
        width={84}
        height={54}
        rx={6}
        fill="#FAFAFA"
        stroke={COLORS.amber}
        strokeWidth={3.2}
      />
      <rect
        x={-45}
        y={-32}
        width={90}
        height={13}
        rx={3}
        fill="#F4F4F5"
        stroke={COLORS.amber}
        strokeWidth={2.4}
      />
      <g transform="translate(0, 2) scale(0.74)">
        <ProductGlyph kind="sneakers" color="#09090B" />
      </g>
      <text
        x={0}
        y={42}
        textAnchor="middle"
        fill={COLORS.amber}
        fontFamily={FONTS.hud}
        fontSize={14}
        fontWeight={900}
        letterSpacing="1.8"
      >
        PAID • OWNED
      </text>
    </g>
  );
};
