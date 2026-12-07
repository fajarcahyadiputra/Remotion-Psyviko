import React from "react";
import { COLORS, FONTS } from "../../lib/theme";

/**
 * LIVED-IN MINIMALIST PROPS & ENVIRONMENTS FOR SocialBatteryContrast:
 * Core Metaphor Props:
 * 1. SocialBattery — Overhead 88x30 battery gauge + bold tabular-nums % + bolt/crimson blink
 * 2. PartyCrowd    — 3 minimalist animated party guests + held clinking cup + chatter waves + sparks
 * 3. RoomDoor      — Minimalist vertical doorframe & pivoting door leaf (slices off party noise when shut)
 * 4. WarmLamp      — Standing minimalist floor lamp with feathered warm amber glow + upward charge sparks
 *
 * Grounded Lived-In Environment Layers (Bg 0.25x Parallax + Midground Furniture):
 * 5. PartyVenueBackdrop   — Overhead warm string lights + subtle floating ambient bokeh motes
 * 6. PartyFurniture       — Grounded high-top cocktail table + 120 BPM pulsing bass speaker + clinkable cups
 * 7. QuietSanctuaryRoom   — Parallax night window (moon & stars) + plush CozyChair armchair + rug + side table
 * 8. WarmTeaMug / PartyCup — Interactive held props (steaming mug & clinking party cup)
 */

// ============================================================================
// 1. SocialBattery — Crisp 88x30 overhead battery gauge + bold tabular-nums %
// ============================================================================
export const SocialBattery: React.FC<{
  cx: number;
  cy: number;
  percent: number; // 12..100
  mode: "energized" | "charging" | "draining" | "critical" | "neutral";
  frame: number;
  popScale?: number;
}> = ({ cx, cy, percent, mode, frame, popScale = 1 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const isCritical = mode === "critical" || clamped <= 20;
  const isWarm = mode === "energized" || mode === "charging" || clamped >= 95;
  const isDraining = mode === "draining";

  const accentHex = isCritical
    ? COLORS.crimson
    : isWarm
      ? COLORS.amber
      : isDraining
        ? COLORS.coldBlue
        : "#FAFAFA";

  const blinkAlpha = isCritical
    ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.42))
    : 1;

  const w = 88;
  const h = 30;
  const fillInnerW = (w - 8) * (clamped / 100);

  return (
    <g
      transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)}) scale(${popScale.toFixed(3)})`}
      opacity={blinkAlpha}
    >
      <rect
        x={-w / 2 - 8}
        y={-h / 2 - 22}
        width={w + 22}
        height={h + 30}
        rx={10}
        fill="rgba(9, 9, 11, 0.78)"
      />
      <text
        x={0}
        y={-h / 2 - 5}
        textAnchor="middle"
        fill={accentHex}
        fontFamily={FONTS.display}
        fontSize={22}
        letterSpacing="0.06em"
        style={{ fontVariantNumeric: "tabular-nums" }}
      >
        {`${clamped}%`}
      </text>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={6}
        fill="#141418"
        stroke={accentHex}
        strokeWidth={2.4}
        style={
          isWarm || isCritical
            ? { filter: `drop-shadow(0 0 10px ${accentHex}77)` }
            : undefined
        }
      />
      <rect x={w / 2 + 1} y={-6} width={6} height={12} rx={2} fill={accentHex} />
      {fillInnerW > 1 && (
        <rect
          x={-w / 2 + 4}
          y={-h / 2 + 4}
          width={fillInnerW}
          height={h - 8}
          rx={3}
          fill={accentHex}
        />
      )}
      {[0.25, 0.5, 0.75].map((ratio) => (
        <line
          key={ratio}
          x1={-w / 2 + 4 + (w - 8) * ratio}
          y1={-h / 2 + 3}
          x2={-w / 2 + 4 + (w - 8) * ratio}
          y2={h / 2 - 3}
          stroke="#09090B"
          strokeWidth={2}
        />
      ))}
      {(mode === "charging" || mode === "energized") && (
        <path
          d="M 2 -10 L -6 1 L 0 1 L -2 10 L 6 -1 L 0 -1 Z"
          fill="#09090B"
          stroke="#FEF3C7"
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      )}
    </g>
  );
};

// ============================================================================
// 2. PartyCrowd — 3 animated party guests + clinking cup + chatter arcs + sparks
// ============================================================================
export const PartyCrowd: React.FC<{
  baseX: number;
  groundY: number;
  noiseIntensity: number;
  transferMode: "feedAmber" | "drainBlue" | "silenced" | "idle";
  targetBatteryX?: number;
  targetBatteryY?: number;
  clinkProgress?: number; // 0..1 Guest #1 raises cup to clink cheers with protagonist!
  frame: number;
  opacity?: number;
}> = ({
  baseX,
  groundY,
  noiseIntensity,
  transferMode,
  targetBatteryX,
  targetBatteryY,
  clinkProgress = 0,
  frame,
  opacity = 1,
}) => {
  const guests = [
    { dx: -72, scale: 0.94, color: "#71717A", seed: 0 },
    { dx: 18, scale: 0.98, color: "#52525B", seed: 2.1 },
    { dx: 96, scale: 0.92, color: "#64748B", seed: 4.3 },
  ];

  const isDrain = transferMode === "drainBlue";
  const isFeed = transferMode === "feedAmber";
  const waveColor = isDrain
    ? noiseIntensity > 0.72
      ? COLORS.crimson
      : COLORS.coldBlue
    : isFeed
      ? COLORS.amber
      : "#A1A1AA";

  const emitterX = baseX - 102;
  const emitterY = groundY - 172;
  const beatPulse = Math.pow(Math.max(0, Math.sin((frame / 30) * Math.PI)), 2);

  return (
    <g opacity={opacity}>
      <ellipse cx={baseX + 10} cy={groundY - 1} rx={128} ry={7} fill="rgba(0, 0, 0, 0.55)" />

      {guests.map((g, idx) => {
        const gx = baseX + g.dx;
        const bob =
          (Math.sin(frame * 0.14 + g.seed) * 2.5 + beatPulse * 2.2) *
          (noiseIntensity > 0.1 ? 1 : 0.3);
        const gesture =
          Math.sin(frame * 0.2 + g.seed * 1.7) * (noiseIntensity > 0.1 ? 14 : 4);
        const s = g.scale;
        const headY = groundY - 196 * s + bob;
        const shoulderY = groundY - 166 * s + bob;
        const hipY = groundY - 96 * s + bob * 0.4;
        const talkLeft = idx === 0 || idx === 2;
        const toastLift = idx === 0 ? clinkProgress * 30 : 0;
        const handX = gx + (talkLeft ? -44 - clinkProgress * 12 : 44) * s;
        const handY = shoulderY + (14 - gesture - toastLift) * s;

        return (
          <g key={idx}>
            <line x1={gx} y1={hipY} x2={gx - 18 * s} y2={groundY} stroke={g.color} strokeWidth={11 * s} strokeLinecap="round" />
            <line x1={gx} y1={hipY} x2={gx + 20 * s} y2={groundY} stroke={g.color} strokeWidth={11 * s} strokeLinecap="round" />
            <line x1={gx} y1={hipY} x2={gx + (talkLeft ? -4 : 4)} y2={shoulderY} stroke={g.color} strokeWidth={12 * s} strokeLinecap="round" />
            <polyline
              points={`${gx},${shoulderY + 8} ${gx + (talkLeft ? -26 : 26) * s},${shoulderY + (34 - toastLift * 0.45) * s} ${handX.toFixed(1)},${handY.toFixed(1)}`}
              fill="none"
              stroke={g.color}
              strokeWidth={9.5 * s}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points={`${gx},${shoulderY + 8} ${gx + (talkLeft ? 18 : -18) * s},${shoulderY + 42 * s} ${gx + (talkLeft ? 10 : -10) * s},${shoulderY + 66 * s}`}
              fill="none"
              stroke={g.color}
              strokeWidth={9 * s}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={gx + (talkLeft ? -5 : 5)} cy={headY} r={20 * s} fill={g.color} />

            {/* Guest #1 & #3 hold minimalist party cups! */}
            {(idx === 0 || idx === 2) && (
              <g transform={`translate(${handX.toFixed(1)}, ${(handY - 6).toFixed(1)})`}>
                <polygon
                  points="-6,-10 6,-10 4,6 -4,6"
                  fill={idx === 0 && isFeed ? "#92400E" : "#3F3F46"}
                  stroke={idx === 0 && isFeed ? COLORS.amber : "#A1A1AA"}
                  strokeWidth={1.6}
                />
              </g>
            )}

            {noiseIntensity > 0.15 && idx === 0 && (
              <g opacity={0.45 + 0.45 * Math.sin(frame * 0.28)}>
                <line x1={gx - 34} y1={headY - 8} x2={gx - 48} y2={headY - 14} stroke={waveColor} strokeWidth={2.5} strokeLinecap="round" />
                <line x1={gx - 36} y1={headY + 4} x2={gx - 52} y2={headY + 4} stroke={waveColor} strokeWidth={2.5} strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      })}

      {/* Sound-wave chatter arcs */}
      {noiseIntensity > 0.04 &&
        [0, 1, 2].map((ring) => {
          const p = (((frame * (isDrain ? 0.032 : 0.024) + ring * 0.33) % 1) + 1) % 1;
          const r = 22 + p * (isDrain ? 118 : 88);
          const alpha = Math.sin(p * Math.PI) * noiseIntensity * (isDrain ? 0.85 : 0.65);
          return (
            <path
              key={ring}
              d={`M ${(emitterX - r * 0.25).toFixed(1)} ${(emitterY - r * 0.68).toFixed(1)} Q ${(emitterX - r * 1.15).toFixed(1)} ${emitterY.toFixed(1)} ${(emitterX - r * 0.25).toFixed(1)} ${(emitterY + r * 0.68).toFixed(1)}`}
              fill="none"
              stroke={waveColor}
              strokeWidth={isDrain && noiseIntensity > 0.7 ? 3.4 : 2.6}
              strokeLinecap="round"
              opacity={alpha}
            />
          );
        })}

      {/* Directional Energy Transfer Particles */}
      {noiseIntensity > 0.1 &&
        targetBatteryX !== undefined &&
        targetBatteryY !== undefined &&
        (isFeed || isDrain) &&
        [0, 1, 2, 3].map((k) => {
          const p = (((frame * 0.028 + k * 0.25) % 1) + 1) % 1;
          const startX = isFeed ? emitterX - 18 : targetBatteryX + 24;
          const startY = isFeed ? emitterY - 10 : targetBatteryY + 4;
          const endX = isFeed ? targetBatteryX + 36 : emitterX - 10;
          const endY = isFeed ? targetBatteryY + 2 : emitterY - 4;
          const px = startX + (endX - startX) * p;
          const py =
            startY +
            (endY - startY) * p -
            Math.sin(p * Math.PI) * (isFeed ? 26 : 18) +
            Math.sin(k * 2.7 + p * 6) * 5;
          const dotAlpha = Math.sin(p * Math.PI) * Math.min(1, noiseIntensity * 1.1);
          const dotColor = isFeed
            ? COLORS.amber
            : noiseIntensity > 0.72
              ? COLORS.crimson
              : COLORS.coldBlue;
          return (
            <circle
              key={k}
              cx={px}
              cy={py}
              r={isFeed ? 4.5 : 4.2}
              fill={dotColor}
              opacity={dotAlpha}
              style={{ filter: `drop-shadow(0 0 8px ${dotColor})` }}
            />
          );
        })}
    </g>
  );
};

// ============================================================================
// 3. RoomDoor — Minimalist vertical doorframe & pivoting door leaf
// ============================================================================
export const RoomDoor: React.FC<{
  x: number;
  groundY: number;
  height?: number;
  closeProgress: number;
  shutFlash?: number;
}> = ({ x, groundY, height = 250, closeProgress, shutFlash = 0 }) => {
  const c = Math.max(0, Math.min(1, closeProgress));
  const topY = groundY - height;
  const openWidth = (1 - c) * 44;
  const openLift = (1 - c) * 10;

  return (
    <g transform={`translate(${x.toFixed(1)}, 0)`}>
      {/* Full-height subtle acoustic room wall divider above door */}
      <line x1={0} y1={topY - 260} x2={0} y2={topY} stroke="#27272A" strokeWidth={4} />
      <rect
        x={-5}
        y={topY}
        width={10}
        height={height}
        rx={2}
        fill="#18181B"
        stroke={c > 0.85 ? "#D4D4D8" : "#52525B"}
        strokeWidth={2}
      />
      {c < 0.96 ? (
        <polygon
          points={`0,${topY} ${(-openWidth).toFixed(1)},${(topY - openLift).toFixed(1)} ${(-openWidth).toFixed(1)},${(groundY - openLift).toFixed(1)} 0,${groundY}`}
          fill="#27272A"
          stroke="#A1A1AA"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      ) : (
        <rect x={-4} y={topY + 2} width={8} height={height - 4} rx={2} fill="#E4E4E7" stroke="#FAFAFA" strokeWidth={1.6} />
      )}
      <circle
        cx={c < 0.96 ? -openWidth * 0.76 : -8}
        cy={groundY - height * 0.44 - openLift * 0.76}
        r={4.2}
        fill={c > 0.85 ? COLORS.amber : "#D4D4D8"}
      />
      {shutFlash > 0.02 && (
        <g opacity={shutFlash}>
          <circle cx={0} cy={groundY - height * 0.44} r={14 + (1 - shutFlash) * 34} fill="none" stroke="#FAFAFA" strokeWidth={2.4} />
          <line x1={10} y1={topY + 20} x2={10} y2={groundY - 20} stroke={COLORS.amber} strokeWidth={2.5} opacity={shutFlash * 0.7} />
        </g>
      )}
    </g>
  );
};

// ============================================================================
// 4. WarmLamp — Standing floor lamp with feathered radial glow + upward sparks
// ============================================================================
export const WarmLamp: React.FC<{
  x: number;
  groundY: number;
  height?: number;
  onProgress: number;
  chargingTargetX?: number;
  chargingTargetY?: number;
  isCharging?: boolean;
  frame: number;
}> = ({
  x,
  groundY,
  height = 210,
  onProgress,
  chargingTargetX,
  chargingTargetY,
  isCharging = false,
  frame,
}) => {
  const on = Math.max(0, Math.min(1, onProgress));
  const shadeTopY = groundY - height;
  const shadeBotY = shadeTopY + 42;
  const warmPulse = 0.88 + 0.12 * Math.sin(frame * 0.12);

  return (
    <g>
      {on > 0.02 && (
        <>
          <defs>
            <radialGradient id="sb-lamp-warm-pool" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={COLORS.amber} stopOpacity={(0.14 * on * warmPulse).toFixed(3)} />
              <stop offset="55%" stopColor={COLORS.amber} stopOpacity={(0.055 * on * warmPulse).toFixed(3)} />
              <stop offset="100%" stopColor={COLORS.amber} stopOpacity={0} />
            </radialGradient>
          </defs>
          <circle cx={x + 65} cy={shadeBotY + 66} r={240} fill="url(#sb-lamp-warm-pool)" />
        </>
      )}

      <ellipse cx={x} cy={groundY - 1} rx={26} ry={4.5} fill="rgba(0,0,0,0.6)" />
      <rect x={x - 22} y={groundY - 6} width={44} height={6} rx={3} fill="#3F3F46" stroke="#71717A" strokeWidth={1.6} />
      <line x1={x} y1={groundY - 6} x2={x} y2={shadeBotY} stroke={on > 0.5 ? "#A1A1AA" : "#52525B"} strokeWidth={4} strokeLinecap="round" />
      <line x1={x + 12} y1={shadeBotY} x2={x + 12} y2={shadeBotY + 18} stroke="#A1A1AA" strokeWidth={1.5} />
      <circle cx={x + 12} cy={shadeBotY + 20} r={2.8} fill={on > 0.5 ? COLORS.amber : "#71717A"} />
      <polygon
        points={`${x - 20},${shadeTopY} ${x + 20},${shadeTopY} ${x + 34},${shadeBotY} ${x - 34},${shadeBotY}`}
        fill={on > 0.05 ? "#292014" : "#18181B"}
        stroke={on > 0.05 ? COLORS.amber : "#52525B"}
        strokeWidth={2.4}
        strokeLinejoin="round"
        style={on > 0.05 ? { filter: `drop-shadow(0 0 16px ${COLORS.amber}99)` } : undefined}
      />
      {on > 0.05 && (
        <polygon
          points={`${x - 18},${shadeTopY + 2} ${x + 18},${shadeTopY + 2} ${x + 31},${shadeBotY - 2} ${x - 31},${shadeBotY - 2}`}
          fill={COLORS.amber}
          opacity={0.78 * on * warmPulse}
        />
      )}

      {isCharging &&
        on > 0.4 &&
        chargingTargetX !== undefined &&
        chargingTargetY !== undefined &&
        [0, 1, 2, 3].map((k) => {
          const p = (((frame * 0.025 + k * 0.25) % 1) + 1) % 1;
          const sx = x + 16;
          const sy = shadeBotY - 12;
          const px = sx + (chargingTargetX - sx) * p + Math.sin(p * Math.PI * 2 + k) * 8;
          const py = sy + (chargingTargetY - sy) * p - Math.sin(p * Math.PI) * 20;
          const alpha = Math.sin(p * Math.PI) * on * 0.92;
          return (
            <circle
              key={k}
              cx={px}
              cy={py}
              r={4.4}
              fill={COLORS.amber}
              opacity={alpha}
              style={{ filter: `drop-shadow(0 0 8px ${COLORS.amber})` }}
            />
          );
        })}
    </g>
  );
};

// ============================================================================
// 5. PartyVenueBackdrop — Background Parallax Layer (Warm String Lights + Bokeh)
// ============================================================================
export const PartyVenueBackdrop: React.FC<{
  startX: number;
  endX: number;
  topY: number;
  accent: "amber" | "coldBlue" | "crimson";
  intensity: number; // 0..1 (dims when silenced behind door!)
  frame: number;
}> = ({ startX, endX, topY, accent, intensity, frame }) => {
  if (intensity <= 0.02) return null;
  const bulbColor =
    accent === "crimson"
      ? COLORS.crimson
      : accent === "coldBlue"
        ? COLORS.coldBlue
        : COLORS.amber;
  const span = endX - startX;
  const midX = (startX + endX) / 2;
  const sagY = topY + 26;
  const bulbCount = 6;

  return (
    <g opacity={intensity}>
      {/* Delicate overhead festoon wire */}
      <path
        d={`M ${startX} ${topY} Q ${midX} ${sagY} ${endX} ${topY}`}
        fill="none"
        stroke="#3F3F46"
        strokeWidth={1.6}
      />
      {/* Warm party bulbs pulsing softly on the 120 BPM groove */}
      {Array.from({ length: bulbCount }, (_, i) => {
        const t = (i + 0.5) / bulbCount;
        const bx = startX + span * t;
        const by = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * sagY + t * t * topY;
        const twinkle = 0.65 + 0.35 * Math.sin(frame * 0.12 + i * 1.4);
        return (
          <g key={i}>
            <circle cx={bx} cy={by + 5} r={10} fill={bulbColor} opacity={0.14 * twinkle} />
            <circle cx={bx} cy={by + 5} r={3.6} fill={bulbColor} opacity={0.85 * twinkle} />
          </g>
        );
      })}
      {/* 4 subtle slow-drifting ambient party bokeh motes (low-contrast background life) */}
      {[0, 1, 2, 3].map((k) => {
        const mx = startX + span * (0.18 + k * 0.22) + Math.sin(frame * 0.02 + k * 2) * 14;
        const my = topY + 90 + (k % 2) * 80 + Math.cos(frame * 0.025 + k * 1.5) * 10;
        return (
          <circle
            key={k}
            cx={mx}
            cy={my}
            r={6 + (k % 2) * 4}
            fill={bulbColor}
            opacity={0.07 * intensity}
          />
        );
      })}
    </g>
  );
};

// ============================================================================
// 6. PartyFurniture — Grounded High-Top Table + Drinks + 120 BPM Bass Speaker
// ============================================================================
export const PartyFurniture: React.FC<{
  tableX: number;
  speakerX: number;
  groundY: number;
  bassIntensity: number; // 0..1 (0 when silenced outside closed door!)
  bassAccent: "amber" | "coldBlue" | "crimson";
  showExtraCupOnTable?: boolean;
  frame: number;
  opacity?: number;
}> = ({
  tableX,
  speakerX,
  groundY,
  bassIntensity,
  bassAccent,
  showExtraCupOnTable = false,
  frame,
  opacity = 1,
}) => {
  // Crisp 120 BPM (30 frames/beat) woofer thump!
  const beat = Math.pow(Math.max(0, Math.sin((frame / 30) * Math.PI)), 3) * bassIntensity;
  const bassHex =
    bassAccent === "crimson"
      ? COLORS.crimson
      : bassAccent === "coldBlue"
        ? COLORS.coldBlue
        : COLORS.amber;

  const tableTopY = groundY - 110;
  const spkW = 48;
  const spkH = 122;
  const spkTopY = groundY - spkH;

  return (
    <g opacity={opacity}>
      {/* Grounded High-Top Cocktail Table */}
      <g>
        <ellipse cx={tableX} cy={groundY - 1} rx={26} ry={4} fill="rgba(0,0,0,0.5)" />
        <rect x={tableX - 20} y={groundY - 5} width={40} height={5} rx={2.5} fill="#27272A" />
        <line x1={tableX} y1={groundY - 5} x2={tableX} y2={tableTopY + 5} stroke="#3F3F46" strokeWidth={4.5} />
        <rect
          x={tableX - 38}
          y={tableTopY}
          width={76}
          height={7}
          rx={3.5}
          fill="#27272A"
          stroke="#52525B"
          strokeWidth={1.6}
        />
        {/* Minimalist bottle + drink cup resting on high-top */}
        <rect x={tableX - 18} y={tableTopY - 24} width={9} height={24} rx={2.5} fill="#18181B" stroke="#71717A" strokeWidth={1.4} />
        <polygon
          points={`${tableX + 6},${tableTopY - 16} ${tableX + 18},${tableTopY - 16} ${tableX + 16},${tableTopY} ${tableX + 8},${tableTopY}`}
          fill="#27272A"
          stroke="#A1A1AA"
          strokeWidth={1.4}
        />
        {showExtraCupOnTable && (
          <polygon
            points={`${tableX - 32},${tableTopY - 16} ${tableX - 20},${tableTopY - 16} ${tableX - 22},${tableTopY} ${tableX - 30},${tableTopY}`}
            fill="#1E3A8A"
            stroke={COLORS.coldBlue}
            strokeWidth={1.5}
          />
        )}
      </g>

      {/* Grounded Party Floor Speaker pulsing on 120 BPM beat! */}
      <g transform={`translate(${speakerX}, 0)`}>
        <ellipse cx={0} cy={groundY - 1} rx={30} ry={4.5} fill="rgba(0,0,0,0.55)" />
        <rect
          x={-spkW / 2}
          y={spkTopY}
          width={spkW}
          height={spkH}
          rx={6}
          fill="#141418"
          stroke={bassIntensity > 0.2 ? "#52525B" : "#27272A"}
          strokeWidth={2}
        />
        {/* Upper tweeter */}
        <circle cx={0} cy={spkTopY + 28} r={9 + beat * 1.5} fill="#1F1F24" stroke="#52525B" strokeWidth={1.6} />
        {/* Main pulsing bass woofer cone */}
        <circle
          cx={0}
          cy={spkTopY + 78}
          r={16 + beat * 3.5}
          fill="#18181B"
          stroke={bassIntensity > 0.2 ? bassHex : "#3F3F46"}
          strokeWidth={2}
        />
        <circle cx={0} cy={spkTopY + 78} r={5.5 + beat * 1.6} fill={bassIntensity > 0.2 ? bassHex : "#3F3F46"} opacity={0.75} />

        {/* Subtle bass pulse arcs emitting leftward from speaker */}
        {bassIntensity > 0.15 &&
          [0, 1].map((k) => {
            const bp = (((frame % 30) / 30 + k * 0.5) % 1 + 1) % 1;
            const br = 14 + bp * 44;
            const ba = Math.sin(bp * Math.PI) * bassIntensity * 0.65;
            return (
              <path
                key={k}
                d={`M ${(-spkW / 2 - 4).toFixed(1)} ${(spkTopY + 78 - br * 0.65).toFixed(1)} Q ${(-spkW / 2 - br).toFixed(1)} ${(spkTopY + 78).toFixed(1)} ${(-spkW / 2 - 4).toFixed(1)} ${(spkTopY + 78 + br * 0.65).toFixed(1)}`}
                fill="none"
                stroke={bassHex}
                strokeWidth={2.2}
                strokeLinecap="round"
                opacity={ba}
              />
            );
          })}
      </g>
    </g>
  );
};

// ============================================================================
// 7. QuietSanctuaryRoom — Night Window (Parallax) + Plush Armchair + Rug + Side Table
// ============================================================================
export const QuietSanctuaryBackdrop: React.FC<{
  windowX: number;
  windowY: number;
  warmth: number;
  frame: number;
}> = ({ windowX, windowY, warmth, frame }) => {
  const starPulse = 0.55 + 0.45 * Math.sin(frame * 0.08);
  return (
    <g>
      {/* Minimalist Night Window with calm crescent moon & 2 gentle stars */}
      <rect
        x={windowX - 46}
        y={windowY - 56}
        width={92}
        height={112}
        rx={6}
        fill="#0F172A"
        stroke={warmth > 0.4 ? "#52525B" : "#27272A"}
        strokeWidth={2.4}
      />
      {/* Window pane mullions */}
      <line x1={windowX} y1={windowY - 56} x2={windowX} y2={windowY + 56} stroke="#27272A" strokeWidth={2} />
      <line x1={windowX - 46} y1={windowY} x2={windowX + 46} y2={windowY} stroke="#27272A" strokeWidth={2} />
      {/* Calm crescent moon */}
      <path
        d={`M ${windowX + 20} ${windowY - 34} A 11 11 0 1 0 ${windowX + 28} ${windowY - 22} A 8 8 0 1 1 ${windowX + 20} ${windowY - 34} Z`}
        fill="#E2E8F0"
        opacity={0.72}
      />
      {/* Tiny calm stars */}
      <circle cx={windowX - 22} cy={windowY - 28} r={2} fill="#CBD5E1" opacity={0.7 * starPulse} />
      <circle cx={windowX - 12} cy={windowY - 12} r={1.5} fill="#CBD5E1" opacity={0.5 * (1 - starPulse * 0.4)} />
      <circle cx={windowX + 18} cy={windowY + 24} r={1.6} fill="#CBD5E1" opacity={0.45 * starPulse} />
      {/* Subtle window sill */}
      <rect x={windowX - 52} y={windowY + 54} width={104} height={6} rx={2} fill="#27272A" />
    </g>
  );
};

export const QuietSanctuaryFurniture: React.FC<{
  chairX: number;
  tableX: number;
  groundY: number;
  warmth: number; // 0..1 when WarmLamp clicks ON
  mugOnTable: boolean;
  frame: number;
}> = ({ chairX, tableX, groundY, warmth, mugOnTable, frame }) => {
  const chairStroke = warmth > 0.4 ? "#A1A1AA" : "#3F3F46";
  const cushionFill = warmth > 0.4 ? "#27221E" : "#18181B";
  const tableTopY = groundY - 62;

  return (
    <g>
      {/* Cozy woven rug strip flush on floor */}
      <rect
        x={chairX - 115}
        y={groundY - 3}
        width={255}
        height={6}
        rx={3}
        fill={warmth > 0.4 ? "#78350F" : "#1E293B"}
        opacity={0.75}
      />

      {/* Plush Minimalist Lounge Armchair (seat top = groundY - 64 = 1431px!) */}
      <g transform={`translate(${chairX}, 0)`}>
        <ellipse cx={0} cy={groundY - 1} rx={52} ry={5} fill="rgba(0,0,0,0.55)" />
        {/* Angled minimalist wooden legs */}
        <line x1={-36} y1={groundY - 40} x2={-42} y2={groundY} stroke="#52525B" strokeWidth={5} strokeLinecap="round" />
        <line x1={38} y1={groundY - 40} x2={44} y2={groundY} stroke="#52525B" strokeWidth={5} strokeLinecap="round" />
        {/* Curved supportive backrest leaning gently left */}
        <path
          d={`M -48 ${groundY - 42} L -60 ${groundY - 146} Q -62 ${groundY - 160} -46 ${groundY - 160} L -26 ${groundY - 160} Q -18 ${groundY - 160} -18 ${groundY - 144} L -14 ${groundY - 62} Z`}
          fill={cushionFill}
          stroke={chairStroke}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        {/* Plush horizontal seat cushion (top at groundY - 64 = 1431px) */}
        <rect
          x={-48}
          y={groundY - 64}
          width={98}
          height={26}
          rx={9}
          fill={cushionFill}
          stroke={chairStroke}
          strokeWidth={2.4}
        />
        {/* Subtle cozy backrest highlight when WarmLamp turns ON */}
        {warmth > 0.3 && (
          <line
            x1={-46}
            y1={groundY - 156}
            x2={-24}
            y2={groundY - 156}
            stroke={COLORS.amber}
            strokeWidth={2.2}
            strokeLinecap="round"
            opacity={warmth * 0.65}
          />
        )}
      </g>

      {/* Minimalist Side Table beside Armchair */}
      <g transform={`translate(${tableX}, 0)`}>
        <ellipse cx={0} cy={groundY - 1} rx={24} ry={4} fill="rgba(0,0,0,0.5)" />
        <line x1={-16} y1={tableTopY + 5} x2={-20} y2={groundY} stroke="#52525B" strokeWidth={3.5} strokeLinecap="round" />
        <line x1={16} y1={tableTopY + 5} x2={20} y2={groundY} stroke="#52525B" strokeWidth={3.5} strokeLinecap="round" />
        <rect
          x={-26}
          y={tableTopY}
          width={52}
          height={7}
          rx={3}
          fill="#27272A"
          stroke={chairStroke}
          strokeWidth={1.8}
        />
        {/* Steaming Hot Tea Mug resting on side table until Introvert picks it up! */}
        {mugOnTable && (
          <WarmTeaMug x={0} y={tableTopY - 8} steaming={warmth > 0.2} frame={frame} />
        )}
      </g>
    </g>
  );
};

// ============================================================================
// 8. Interactive Held Props (WarmTeaMug + PartyCup with Clink Spark)
// ============================================================================
export const WarmTeaMug: React.FC<{
  x: number;
  y: number;
  steaming?: boolean;
  frame: number;
}> = ({ x, y, steaming = true, frame }) => {
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {steaming &&
        [0, 1].map((k) => {
          const p = (((frame * 0.02 + k * 0.5) % 1) + 1) % 1;
          const sx = (k === 0 ? -4 : 4) + Math.sin(p * Math.PI * 2 + k) * 3.5;
          const sy = -12 - p * 26;
          return (
            <path
              key={k}
              d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${(sx + 4).toFixed(1)} ${(sy - 7).toFixed(1)} ${sx.toFixed(1)} ${(sy - 14).toFixed(1)}`}
              fill="none"
              stroke={COLORS.amber}
              strokeWidth={1.8}
              strokeLinecap="round"
              opacity={Math.sin(p * Math.PI) * 0.78}
            />
          );
        })}
      {/* Mug handle */}
      <path d="M 8 -6 C 14 -6 14 4 8 4" fill="none" stroke={COLORS.amber} strokeWidth={2} />
      {/* Mug body */}
      <rect x={-8} y={-10} width={16} height={18} rx={3} fill="#292014" stroke={COLORS.amber} strokeWidth={2} />
    </g>
  );
};

export const PartyCup: React.FC<{
  x: number;
  y: number;
  accent: "amber" | "coldBlue";
  clinkFlash?: number;
}> = ({ x, y, accent, clinkFlash = 0 }) => {
  const hex = accent === "amber" ? COLORS.amber : COLORS.coldBlue;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <polygon
        points="-7,-11 7,-11 5,7 -5,7"
        fill={accent === "amber" ? "#78350F" : "#1E3A8A"}
        stroke={hex}
        strokeWidth={1.8}
      />
      {clinkFlash > 0.05 && (
        <g opacity={clinkFlash}>
          {[0, 1, 2, 3].map((k) => {
            const ang = (k * Math.PI) / 2 + 0.4;
            const r1 = 10 + (1 - clinkFlash) * 10;
            const r2 = 18 + (1 - clinkFlash) * 18;
            return (
              <line
                key={k}
                x1={Math.cos(ang) * r1}
                y1={Math.sin(ang) * r1 - 8}
                x2={Math.cos(ang) * r2}
                y2={Math.sin(ang) * r2 - 8}
                stroke="#FEF3C7"
                strokeWidth={2.2}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
