import React from "react";
import { interpolate, spring } from "remotion";
import { COLORS, FONTS } from "../../lib/theme";
import { easing } from "../../lib/timing";

/**
 * STRICT MAX 4 LITERAL CORE PROPS ONLY:
 * 1. DeliveryBox (single falling/held box + stacked 2-column cardboard tower)
 * 2. SkilletMeal (steaming -$6 frying pan + carried warm dinner plate)
 * 3. BalanceMeter (280x22 horizontal money bar + tabular-nums + floating deduction pop)
 * 4. OrderPhone (cold-blue smartphone + crimson [ORDER] tap / [DECLINED $0] flash)
 */

// ============================================================================
// 1. DeliveryBox — Sealed minimalist takeout box (86x46px) with crimson -$30 tag
// ============================================================================
export const DeliveryBox: React.FC<{
  cx: number;
  bottomY: number;
  rotationDeg?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  showTag?: boolean;
}> = ({
  cx,
  bottomY,
  rotationDeg = 0,
  scale = 1,
  scaleX,
  scaleY,
  showTag = true,
}) => {
  const w = 86;
  const h = 34; // crisp compact stackable height so 10 rows per col = 280px max!
  const sx = scaleX ?? scale;
  const sy = scaleY ?? scale;
  return (
    <g
      transform={`translate(${cx.toFixed(1)}, ${bottomY.toFixed(1)}) rotate(${rotationDeg.toFixed(1)}) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`}
    >
      {/* Box body */}
      <rect
        x={-w / 2}
        y={-h}
        width={w}
        height={h}
        rx={4}
        fill="#1E1E24"
        stroke="#D4D4D8"
        strokeWidth={2.2}
      />
      {/* Top cardboard fold seam */}
      <line
        x1={-w / 2 + 4}
        y1={-h + 8}
        x2={w / 2 - 4}
        y2={-h + 8}
        stroke="#71717A"
        strokeWidth={1.6}
      />
      {/* Center tape flap */}
      <rect
        x={-12}
        y={-h}
        width={24}
        height={8}
        fill="#3F3F46"
      />
      {/* Bold crimson -$30 receipt tag */}
      {showTag && (
        <g transform="translate(0, -10)">
          <rect
            x={-26}
            y={-12}
            width={52}
            height={20}
            rx={4}
            fill="rgba(225, 29, 72, 0.2)"
            stroke={COLORS.crimson}
            strokeWidth={1.5}
          />
          <text
            x={0}
            y={2}
            textAnchor="middle"
            fill={COLORS.crimson}
            fontFamily={FONTS.hud}
            fontSize={13}
            fontWeight={900}
            letterSpacing="0.5"
          >
            -$30
          </text>
        </g>
      )}
    </g>
  );
};

/**
 * Clean 2-column cardboard delivery box tower grounded strictly on groundY_A = 835px inside x: 150-355px.
 * Supports up to 20 boxes cleanly capped at ~280px height (y >= 555px, never clips BalanceMeter!).
 */
export const DeliveryBoxTower: React.FC<{
  count: number; // 0..20
  col1X: number;
  col2X: number;
  groundY: number;
  latestLandFrame?: number;
  towerWobbleDeg?: number;
  frame: number;
}> = ({
  count,
  col1X,
  col2X,
  groundY,
  latestLandFrame,
  towerWobbleDeg = 0,
  frame,
}) => {
  if (count <= 0) return null;
  const clamped = Math.min(20, Math.max(0, count));
  const rowStep = 28; // 10 rows x 28px = 280px max height (y = 835 -> 555, crisp clearance below BalanceMeter!)
  const pivotX = (col1X + col2X) / 2;

  return (
    <g>
      {/* Subtle grounded shadow under cardboard tower */}
      <ellipse
        cx={pivotX}
        cy={groundY - 1}
        rx={clamped > 1 ? 108 : 54}
        ry={6}
        fill="rgba(0, 0, 0, 0.6)"
      />
      <g
        transform={
          Math.abs(towerWobbleDeg) > 0.05
            ? `rotate(${towerWobbleDeg.toFixed(2)}, ${pivotX.toFixed(1)}, ${groundY.toFixed(1)})`
            : undefined
        }
      >
        {Array.from({ length: clamped }, (_, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const detOffsetX = Math.sin(i * 12.9898) * 5.5;
          const detRot = Math.cos(i * 7.13) * 2.4;
          const bx = (col === 0 ? col1X : col2X) + detOffsetX;
          const by = groundY - row * rowStep;

          // Tactile squash-and-stretch settle bounce on the topmost newly landed box
          const isTop = i === clamped - 1;
          const landLocal =
            isTop && latestLandFrame !== undefined ? frame - latestLandFrame : -1;
          const bounceImpulse =
            landLocal >= 0 && landLocal < 22
              ? Math.sin(
                  Math.min(
                    1,
                    spring({
                      frame: landLocal,
                      fps: 60,
                      config: { damping: 11, stiffness: 280, mass: 0.65 },
                    })
                  ) * Math.PI
                )
              : 0;
          const sx = 1 + 0.14 * bounceImpulse;
          const sy = 1 - 0.12 * bounceImpulse;

          return (
            <DeliveryBox
              key={i}
              cx={bx}
              bottomY={by}
              rotationDeg={detRot}
              scaleX={sx}
              scaleY={sy}
              showTag={i === clamped - 1 || i === clamped - 2 || i % 3 === 0}
            />
          );
        })}
      </g>
    </g>
  );
};

// ============================================================================
// 2. SkilletMeal — Minimalist frying pan + amber food + 2 deterministic steam wisps + -$6 pill
// ============================================================================
export const SkilletMeal: React.FC<{
  x: number;
  y: number;
  mode: "cooking" | "resting" | "platedCarry";
  flipAngleDeg?: number;
  foodTossProgress?: number; // 0..1 mid-air parabolic food flip arc!
  showPricePill?: boolean;
  groundY?: number;
  frame: number;
}> = ({
  x,
  y,
  mode,
  flipAngleDeg = 0,
  foodTossProgress = 0,
  showPricePill = true,
  groundY,
  frame,
}) => {
  const isSteaming = mode === "cooking" || mode === "platedCarry";
  const stoveHeight = groundY !== undefined ? Math.max(0, groundY - y - 22) : 0;
  const tossP = Math.max(0, Math.min(1, foodTossProgress));
  const foodArcY = tossP > 0.01 && tossP < 0.99 ? -Math.sin(tossP * Math.PI) * 38 : 0;
  const foodArcRot = tossP > 0.01 && tossP < 0.99 ? tossP * 180 : 0;
  const sizzleActive = mode === "cooking" && (tossP < 0.15 || tossP > 0.82);

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {/* Minimalist grounded stovetop silhouette under skillet so it never floats in mid-air */}
      {mode !== "platedCarry" && stoveHeight > 8 && (
        <g>
          <rect
            x={-54}
            y={22}
            width={108}
            height={stoveHeight}
            rx={3}
            fill="rgba(24, 24, 27, 0.55)"
            stroke="#27272A"
            strokeWidth={1.8}
          />
          <line
            x1={-56}
            y1={22}
            x2={56}
            y2={22}
            stroke="#52525B"
            strokeWidth={2.4}
            strokeLinecap="round"
          />
          {/* Subtle burner grate ticks */}
          <line x1={-32} y1={19} x2={-14} y2={19} stroke="#71717A" strokeWidth={2} />
          <line x1={14} y1={19} x2={32} y2={19} stroke="#71717A" strokeWidth={2} />
        </g>
      )}

      {/* 2 gentle deterministic rising steam wisps */}
      {isSteaming &&
        [0, 1].map((k) => {
          const p = (((frame * 0.018 + k * 0.5) % 1) + 1) % 1;
          const sx = (k === 0 ? -16 : 14) + Math.sin(p * Math.PI * 2 + k) * 6;
          const sy = -22 - p * 44;
          const alpha = Math.sin(p * Math.PI) * 0.72;
          return (
            <path
              key={k}
              d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${(sx + 6).toFixed(1)} ${(sy - 10).toFixed(1)} ${sx.toFixed(1)} ${(sy - 20).toFixed(1)}`}
              fill="none"
              stroke={COLORS.amber}
              strokeWidth={2.4}
              strokeLinecap="round"
              opacity={alpha}
            />
          );
        })}

      {mode === "platedCarry" ? (
        /* Clean warm dinner plate carried proudly in Act 6 */
        <g>
          <ellipse
            cx={0}
            cy={0}
            rx={36}
            ry={10}
            fill="#FAFAFA"
            stroke={COLORS.amber}
            strokeWidth={2.6}
            style={{ filter: `drop-shadow(0 0 12px ${COLORS.amber}66)` }}
          />
          <ellipse cx={0} cy={-5} rx={22} ry={8} fill={COLORS.amber} opacity={0.92} />
          <circle cx={-8} cy={-7} r={4} fill="#FEF3C7" opacity={0.85} />
          <circle cx={8} cy={-6} r={3.5} fill="#D97706" />
        </g>
      ) : (
        /* Minimalist frying skillet + handle + warm amber meal */
        <g transform={`rotate(${flipAngleDeg.toFixed(1)}, 42, 0)`}>
          {/* Skillet handle extending right toward Character B's hand */}
          <rect
            x={34}
            y={-5}
            width={44}
            height={10}
            rx={5}
            fill="#3F3F46"
            stroke="#A1A1AA"
            strokeWidth={1.8}
          />
          {/* Skillet pan body (88px diameter) */}
          <path
            d="M -44 -6 L 44 -6 L 36 14 L -36 14 Z"
            fill="#18181B"
            stroke="#E4E4E7"
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          {/* Warm amber sizzling meal — launches up & flips mid-air during skillet toss! */}
          <g transform={`translate(0, ${(-7 + foodArcY).toFixed(1)}) rotate(${foodArcRot.toFixed(1)})`}>
            <ellipse
              cx={0}
              cy={0}
              rx={32}
              ry={8}
              fill={COLORS.amber}
              opacity={mode === "cooking" ? 0.96 : 0.65}
              style={
                mode === "cooking"
                  ? { filter: `drop-shadow(0 0 12px ${COLORS.amber}88)` }
                  : undefined
              }
            />
            {mode === "cooking" && (
              <ellipse cx={-6} cy={-2} rx={12} ry={3} fill="#FEF3C7" opacity={0.65} />
            )}
          </g>
          {/* Crisp deterministic sizzle sparks popping on pan contact */}
          {sizzleActive &&
            [0, 1, 2].map((k) => {
              const sp = (((frame * 0.09 + k * 0.33) % 1) + 1) % 1;
              const sx = (k - 1) * 20 + Math.sin(k * 4.2 + sp * 4) * 8;
              const sy = -10 - sp * 18;
              return (
                <circle
                  key={k}
                  cx={sx}
                  cy={sy}
                  r={2.2 * (1 - sp * 0.6)}
                  fill="#FDE68A"
                  opacity={(1 - sp) * 0.9}
                />
              );
            })}
          {/* Subtle burner heat glow line underneath when cooking */}
          {mode === "cooking" && (
            <line
              x1={-28}
              y1={20}
              x2={28}
              y2={20}
              stroke={COLORS.amber}
              strokeWidth={3.2}
              strokeLinecap="round"
              opacity={0.6 + 0.3 * Math.sin(frame * 0.22)}
            />
          )}
        </g>
      )}

      {/* Crisp compact -$6 amber pill floating beside skillet */}
      {showPricePill && mode !== "platedCarry" && (
        <g transform="translate(-72, -14)">
          <rect
            x={-26}
            y={-13}
            width={52}
            height={26}
            rx={6}
            fill="rgba(245, 158, 11, 0.16)"
            stroke={COLORS.amber}
            strokeWidth={1.8}
          />
          <text
            x={0}
            y={5}
            textAnchor="middle"
            fill={COLORS.amber}
            fontFamily={FONTS.hud}
            fontSize={15}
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
// 3. BalanceMeter — 280x22 money bar + bold tabular-nums + floating deduction pop
// ============================================================================
export const BalanceMeter: React.FC<{
  label: string;
  amount: number; // 0..600
  maxAmount?: number;
  variant: "delivery" | "homeCook";
  savedBadge?: boolean;
  deductPopup?: { text: string; triggerFrame: number; accent: "crimson" | "amber" } | null;
  popTriggerFrame?: number;
  frame: number;
  opacity?: number;
}> = ({
  label,
  amount,
  maxAmount = 600,
  variant,
  savedBadge = false,
  deductPopup = null,
  popTriggerFrame,
  frame,
  opacity = 1,
}) => {
  const clamped = Math.max(0, Math.min(maxAmount, Math.round(amount)));
  const ratio = clamped / maxAmount;
  const isCritical = variant === "delivery" && clamped <= 240;
  const isZero = clamped <= 0;
  const barColor =
    variant === "homeCook"
      ? COLORS.amber
      : isCritical
        ? COLORS.crimson
        : "#FAFAFA";

  const blinkAlpha =
    variant === "delivery" && clamped <= 30 && clamped > 0
      ? 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(frame * 0.42))
      : 1;

  // Tactile spring pop on deduction / milestone
  const popLocal = popTriggerFrame !== undefined ? frame - popTriggerFrame : -1;
  const popScale =
    popLocal >= 0 && popLocal < 22
      ? 1 +
        0.08 *
          Math.sin(
            Math.min(
              1,
              spring({
                frame: popLocal,
                fps: 60,
                config: { damping: 12, stiffness: 260, mass: 0.7 },
              })
            ) * Math.PI
          )
      : 1;

  // Brief floating deduction popup (-$30 or -$6) cleanly to the right of the $ readout (zero overlap!)
  const dedLocal = deductPopup ? frame - deductPopup.triggerFrame : -1;
  const dedVisible = deductPopup && dedLocal >= 0 && dedLocal <= 40;
  const dedY = dedVisible
    ? interpolate(dedLocal, [0, 40], [0, -12], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      })
    : 0;
  const dedAlpha = dedVisible
    ? interpolate(dedLocal, [0, 6, 26, 40], [0, 1, 1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        opacity,
      }}
    >
      {/* Clean single archetype header */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: 9999,
            backgroundColor: variant === "delivery" ? COLORS.crimson : COLORS.amber,
            boxShadow: `0 0 10px ${variant === "delivery" ? COLORS.crimson : COLORS.amber}`,
          }}
        />
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: 30,
            letterSpacing: "0.08em",
            lineHeight: 1,
            color: COLORS.textPrimary,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </span>
      </div>

      {/* 280x22 Horizontal Money Bar + Bold Tabular-Nums Readout */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          position: "relative",
        }}
      >
        <div
          style={{
            width: 280,
            height: 22,
            borderRadius: 6,
            backgroundColor: "rgba(24, 24, 27, 0.92)",
            border: `2px solid ${isZero ? COLORS.crimson : savedBadge ? COLORS.amber : "#52525B"}`,
            overflow: "hidden",
            position: "relative",
            opacity: blinkAlpha,
            boxShadow: savedBadge
              ? `0 0 16px ${COLORS.amber}66`
              : isZero
                ? `0 0 14px ${COLORS.crimson}66`
                : undefined,
          }}
        >
          <div
            style={{
              width: `${Math.round(ratio * 100)}%`,
              height: "100%",
              backgroundColor: barColor,
            }}
          />
          {/* Subtle $150 quarter ticks */}
          {[25, 50, 75].map((pct) => (
            <div
              key={pct}
              style={{
                position: "absolute",
                left: `${pct}%`,
                top: 0,
                bottom: 0,
                width: 1.5,
                backgroundColor: "rgba(9, 9, 11, 0.55)",
              }}
            />
          ))}
        </div>

        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: 32,
            lineHeight: 1,
            letterSpacing: "0.04em",
            fontVariantNumeric: "tabular-nums",
            color: savedBadge
              ? COLORS.amber
              : isZero || isCritical
                ? COLORS.crimson
                : COLORS.textPrimary,
            transform: `scale(${popScale.toFixed(3)})`,
            transformOrigin: "left center",
            whiteSpace: "nowrap",
            textShadow: savedBadge ? `0 0 16px ${COLORS.amber}88` : undefined,
          }}
        >
          {savedBadge ? `$${clamped} SAVED` : `$${clamped}`}
        </span>

        {/* Floating -$30 / -$6 deduction popup cleanly to the right of readout (zero collision!) */}
        {dedVisible && deductPopup && (
          <div
            style={{
              position: "absolute",
              left: savedBadge ? 484 : 386,
              top: 6 + dedY,
              opacity: dedAlpha,
              fontFamily: FONTS.hud,
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: "0.06em",
              fontVariantNumeric: "tabular-nums",
              color:
                deductPopup.accent === "crimson" ? COLORS.crimson : COLORS.amber,
              whiteSpace: "nowrap",
            }}
          >
            {deductPopup.text}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 4. OrderPhone — Minimalist smartphone (20x36px) with cold-blue glow & [ORDER]/[DECLINED]
// ============================================================================
export const OrderPhone: React.FC<{
  x: number;
  y: number;
  mode: "activeOrder" | "tapPulse" | "declined" | "dropped";
  rotationDeg?: number;
  tapProgress?: number; // 0..1 crisp tap ripple & rising -$30 receipt spark
  vibrateOffset?: number;
  frame: number;
}> = ({
  x,
  y,
  mode,
  rotationDeg = 0,
  tapProgress = 0,
  vibrateOffset = 0,
  frame,
}) => {
  const isDeclined = mode === "declined";
  const isGlowing = mode === "activeOrder" || mode === "tapPulse" || isDeclined;
  const glowColor = isDeclined ? COLORS.crimson : COLORS.coldBlue;
  const pulse = 0.72 + 0.28 * Math.sin(frame * 0.25);
  const tp = Math.max(0, Math.min(1, tapProgress));

  return (
    <g
      transform={`translate(${(x + vibrateOffset).toFixed(1)}, ${y.toFixed(1)}) rotate(${rotationDeg.toFixed(1)})`}
    >
      {/* Interactive double tap ripple + floating -$30 receipt spark */}
      {(mode === "tapPulse" || tp > 0.01) && (
        <g>
          <circle
            cx={0}
            cy={4}
            r={12 + (tp > 0.01 ? tp * 34 : (frame % 14) * 2.2)}
            fill="none"
            stroke={COLORS.crimson}
            strokeWidth={2.2}
            opacity={tp > 0.01 ? (1 - tp) * 0.9 : 0.7}
          />
          {tp > 0.05 && tp < 0.95 && (
            <g transform={`rotate(${(-rotationDeg).toFixed(1)}) translate(-16, ${(-18 - tp * 42).toFixed(1)})`}>
              <text
                x={0}
                y={0}
                textAnchor="middle"
                fill={COLORS.crimson}
                fontFamily={FONTS.hud}
                fontSize={15}
                fontWeight={900}
                opacity={Math.sin(tp * Math.PI)}
              >
                -$30
              </text>
            </g>
          )}
        </g>
      )}

      {/* Subtle screen glow onto face */}
      {isGlowing && (
        <polygon
          points="0,-10 -44,-34 -34,18 0,10"
          fill={glowColor}
          opacity={0.18 * pulse}
        />
      )}

      {/* Smartphone body (20x36px) */}
      <rect
        x={-10}
        y={-18}
        width={20}
        height={36}
        rx={4.5}
        fill={isDeclined ? "#7F1D1D" : isGlowing ? "#1E3A8A" : "#27272A"}
        stroke={isGlowing ? glowColor : "#52525B"}
        strokeWidth={2.2}
        style={
          isGlowing
            ? { filter: `drop-shadow(0 0 12px ${glowColor})` }
            : undefined
        }
      />

      {/* Tiny crimson [ORDER] button dot on screen */}
      {isGlowing && !isDeclined && (
        <circle cx={0} cy={4} r={4.5} fill={COLORS.crimson} />
      )}

      {/* Crisp upright DECLINED $0 pill cleanly beside phone when balance hits $0 */}
      {isDeclined && (
        <g transform={`rotate(${(-rotationDeg).toFixed(1)}) translate(-22, -36)`}>
          <rect
            x={-54}
            y={-13}
            width={108}
            height={24}
            rx={5}
            fill="rgba(9, 9, 11, 0.94)"
            stroke={COLORS.crimson}
            strokeWidth={1.8}
          />
          <text
            x={0}
            y={4}
            textAnchor="middle"
            fill={COLORS.crimson}
            fontFamily={FONTS.hud}
            fontSize={12}
            fontWeight={900}
            letterSpacing="1"
          >
            DECLINED $0
          </text>
        </g>
      )}
    </g>
  );
};
