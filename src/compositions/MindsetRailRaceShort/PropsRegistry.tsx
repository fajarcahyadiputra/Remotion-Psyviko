import React from "react";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { RAIL_LAYOUT } from "./timeline";

/**
 * Layer B — 4 Literal Hero Interactive Props (100% useTheme(), ZERO hardcoded hex):
 *  1. GoldMinecartProp: Iron minecart loaded with glowing faceted gold nuggets,
 *     deterministic spoked wheels grounded 0.0px flush on railGroundY, crisp back push handle
 *     at local (-54, -68), and jammed red-sparking front axle for Obsession burnout.
 *  2. RollingWhiteboardProp: Lane 3 Overthinking standing whiteboard on caster wheels at railGroundY
 *     filling progressively with deterministic equations (t = ?, F = ma, arrow diagram, scribbles).
 *  3. StateIndicatorProp: Literal physical Motivation Hype Battery (100% -> 0%) and
 *     Obsession Overheat Crimson Steam Puffs (deterministic index hash, zero Math.random()).
 *  4. FinishFlagBannerProp: Crisp Blueprint Cyan checkered finish flag springing up at 100m.
 */

export const GoldMinecartProp: React.FC<{
  centerX: number;
  railGroundY: number;
  wheelDeg: number;
  tiltDeg: number;
  accentColor: string;
  jammed?: boolean;
  frame: number;
}> = ({
  centerX,
  railGroundY,
  wheelDeg,
  tiltDeg,
  accentColor,
  jammed = false,
  frame,
}) => {
  const theme = useTheme();
  const r = RAIL_LAYOUT.cartWheelRadius; // 16px
  const wheelY = -r; // Bottom of wheels sits at local y=0 -> world y=railGroundY (0.0px error!)
  const glint = 0.72 + 0.28 * Math.sin(frame * 0.14 + centerX * 0.04);

  return (
    <g transform={`translate(${centerX.toFixed(2)}, ${railGroundY.toFixed(2)})`}>
      {/* Grounded contact shadow directly on steel rail */}
      <ellipse
        cx={0}
        cy={2}
        rx={52}
        ry={4.5}
        fill={theme.contactShadow}
        opacity={0.78}
      />

      {/* Cart Chassis + Gold Load (tilts forward -3.6deg when jammed on Obsession crash) */}
      <g transform={`rotate(${tiltDeg.toFixed(2)}, 26, ${wheelY})`}>
        {/* Faceted Gold Nuggets Heap inside Cart */}
        <g>
          <polygon
            points="-36,-64 -20,-84 -2,-72 -10,-62"
            fill={theme.accentWarm}
            stroke={theme.canvasBg}
            strokeWidth={1.6}
          />
          <polygon
            points="-14,-64 4,-90 22,-76 12,-62"
            fill={theme.accentWarm}
            stroke={theme.canvasBg}
            strokeWidth={1.6}
          />
          <polygon
            points="10,-64 26,-84 40,-68 34,-62"
            fill={theme.accentWarm}
            stroke={theme.canvasBg}
            strokeWidth={1.6}
          />
          {/* Top-lit gold specular highlights */}
          <polygon
            points="-18,-81 -6,-73 -12,-70"
            fill={theme.characterStroke}
            opacity={0.42 * glint}
          />
          <polygon
            points="4,-87 16,-77 6,-74"
            fill={theme.characterStroke}
            opacity={0.55 * glint}
          />
          <polygon
            points="25,-81 35,-70 26,-69"
            fill={theme.characterStroke}
            opacity={0.38 * glint}
          />
        </g>

        {/* Tall Ergonomic Back Push Handle Bar (exact contact target at local x = -54, y = -88..-66!) */}
        <path
          d="M -44 -64 L -56 -88 L -56 -56 L -42 -48"
          fill="none"
          stroke={theme.characterStroke}
          strokeWidth={3.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx={-56}
          cy={-88}
          r={3.5}
          fill={accentColor}
          stroke={theme.characterStroke}
          strokeWidth={1.5}
        />

        {/* Steel Trapezoid Minecart Tub */}
        <polygon
          points="-48,-64 48,-64 40,-24 -40,-24"
          fill={theme.panelBg}
          stroke={theme.characterStroke}
          strokeWidth={2.8}
          strokeLinejoin="round"
        />

        {/* Accent Stripe & Structural Rivet Ribs */}
        <line
          x1={-45}
          y1={-55}
          x2={45}
          y2={-55}
          stroke={accentColor}
          strokeWidth={3.2}
          opacity={0.92}
        />
        <line
          x1={-16}
          y1={-63}
          x2={-13}
          y2={-25}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        <line
          x1={16}
          y1={-63}
          x2={13}
          y2={-25}
          stroke={theme.envStroke}
          strokeWidth={2}
        />

        {/* Front Steel Bumper */}
        <rect
          x={44}
          y={-36}
          width={10}
          height={10}
          rx={2}
          fill={accentColor}
          stroke={theme.characterStroke}
          strokeWidth={1.6}
        />

        {/* Bottom Chassis Axle Frame */}
        <rect
          x={-42}
          y={-24}
          width={84}
          height={6}
          rx={2}
          fill={theme.canvasBg}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />

        {/* Spoked Iron Wheels (radius = 16px, bottom edge exact at y = 0!) */}
        {[-28, 28].map((wx, wIdx) => (
          <g
            key={wIdx}
            transform={`translate(${wx}, ${wheelY}) rotate(${wheelDeg.toFixed(2)})`}
          >
            <circle
              cx={0}
              cy={0}
              r={r - 1.5}
              fill={theme.canvasBg}
              stroke={
                jammed && wIdx === 1
                  ? theme.accentDanger
                  : theme.characterStroke
              }
              strokeWidth={3}
            />
            <line
              x1={-(r - 4)}
              y1={0}
              x2={r - 4}
              y2={0}
              stroke={theme.envStroke}
              strokeWidth={2}
            />
            <line
              x1={0}
              y1={-(r - 4)}
              x2={0}
              y2={r - 4}
              stroke={theme.envStroke}
              strokeWidth={2}
            />
            <circle
              cx={0}
              cy={0}
              r={4}
              fill={jammed && wIdx === 1 ? theme.accentDanger : accentColor}
            />
          </g>
        ))}

        {/* Jammed Front-Wheel Crimson Sparks (deterministic, zero Math.random()) */}
        {jammed && (
          <g transform={`translate(34, ${wheelY + 8})`}>
            {[0, 1, 2, 3, 4].map((sIdx) => {
              const cycle = ((frame * 0.14 + sIdx * 0.23) % 1);
              const ang = -2.4 + sIdx * 0.42;
              const dist = 6 + cycle * 26;
              const sx = Math.cos(ang) * dist;
              const sy = Math.sin(ang) * dist;
              return (
                <line
                  key={sIdx}
                  x1={sx * 0.55}
                  y1={sy * 0.55}
                  x2={sx}
                  y2={sy}
                  stroke={
                    sIdx % 2 === 0 ? theme.accentDanger : theme.accentWarm
                  }
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  opacity={(1 - cycle) * 0.92}
                />
              );
            })}
          </g>
        )}
      </g>
    </g>
  );
};

/** Lane 3 Rolling Whiteboard grounded cleanly on railGroundY = 1184 */
export const RollingWhiteboardProp: React.FC<{
  x: number;
  railGroundY: number;
  progress: number;
  frame: number;
}> = ({ x, railGroundY, progress, frame }) => {
  const theme = useTheme();
  const blink = Math.sin(frame * 0.25) > 0 ? 1 : 0.4;

  return (
    <g transform={`translate(${x}, ${railGroundY})`}>
      {/* Contact shadow under stand */}
      <ellipse
        cx={0}
        cy={2}
        rx={42}
        ry={4}
        fill={theme.contactShadow}
        opacity={0.7}
      />

      {/* Stand Legs & Grounded Caster Wheels (bottom at y=0!) */}
      <line
        x1={-28}
        y1={-32}
        x2={-32}
        y2={-8}
        stroke={theme.textMuted}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <line
        x1={28}
        y1={-32}
        x2={32}
        y2={-8}
        stroke={theme.textMuted}
        strokeWidth={3}
        strokeLinecap="round"
      />
      <line
        x1={-36}
        y1={-12}
        x2={36}
        y2={-12}
        stroke={theme.textMuted}
        strokeWidth={2.5}
      />
      <circle
        cx={-32}
        cy={-5}
        r={5}
        fill={theme.canvasBg}
        stroke={theme.characterStroke}
        strokeWidth={2}
      />
      <circle
        cx={32}
        cy={-5}
        r={5}
        fill={theme.canvasBg}
        stroke={theme.characterStroke}
        strokeWidth={2}
      />

      {/* Blueprint Drafting Board Panel */}
      <rect
        x={-44}
        y={-146}
        width={88}
        height={114}
        rx={6}
        fill={theme.canvasBg}
        stroke={theme.characterStroke}
        strokeWidth={2.6}
      />
      {/* Marker tray */}
      <rect
        x={-34}
        y={-34}
        width={68}
        height={5}
        rx={2}
        fill={theme.textMuted}
      />

      {/* Progressive Overthinking Equations & Tangled Arrows */}
      <g
        fill={theme.textPrimary}
        stroke={theme.accentInfo}
        fontFamily={FONTS.hud}
        fontWeight={800}
      >
        {progress > 0.08 && (
          <text x={-34} y={-124} fontSize={14} stroke="none">
            t = ?
          </text>
        )}
        {progress > 0.22 && (
          <text
            x={-34}
            y={-105}
            fontSize={13}
            fill={theme.textMuted}
            stroke="none"
          >
            F = m·a
          </text>
        )}
        {progress > 0.36 && (
          <path
            d="M -32 -90 L 24 -90 L 18 -95 M 24 -90 L 18 -85"
            fill="none"
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}
        {progress > 0.52 && (
          <g>
            <text
              x={-34}
              y={-70}
              fontSize={12}
              fill={theme.accentDanger}
              stroke="none"
            >
              Plan v9
            </text>
            <line
              x1={-34}
              y1={-74}
              x2={14}
              y2={-74}
              stroke={theme.accentDanger}
              strokeWidth={1.8}
            />
          </g>
        )}
        {progress > 0.68 && (
          <path
            d="M -28 -54 Q -6 -66 10 -50 T 30 -58"
            fill="none"
            stroke={theme.accentWarm}
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}
        {/* Active blinking chalk cursor */}
        <circle
          cx={30}
          cy={-58}
          r={2.8}
          fill={theme.accentSuccess}
          stroke="none"
          opacity={blink}
        />
      </g>
    </g>
  );
};

/** Literal Physical Hype Battery Indicator (Lane 4 Motivation) */
export const HypeBatteryProp: React.FC<{
  x: number;
  y: number;
  pct: number;
}> = ({ x, y, pct }) => {
  const theme = useTheme();
  const clamped = Math.max(0, Math.min(100, pct));
  const fillW = (clamped / 100) * 32;
  const barColor =
    clamped <= 15
      ? theme.accentDanger
      : clamped <= 45
        ? theme.accentWarm
        : theme.accentSuccess;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      <rect
        x={-20}
        y={-10}
        width={38}
        height={18}
        rx={4}
        fill={theme.canvasBg}
        stroke={clamped === 0 ? theme.accentDanger : theme.characterStroke}
        strokeWidth={2}
      />
      <rect
        x={18}
        y={-5}
        width={4}
        height={8}
        rx={1}
        fill={clamped === 0 ? theme.accentDanger : theme.characterStroke}
      />
      {fillW > 0.5 && (
        <rect
          x={-17}
          y={-7}
          width={fillW}
          height={12}
          rx={2}
          fill={barColor}
        />
      )}
    </g>
  );
};

/** Deterministic Rising Overheat Steam Puffs (Lane 1 Obsession) */
export const OverheatSteamProp: React.FC<{
  x: number;
  y: number;
  intensity: number;
  frame: number;
}> = ({ x, y, intensity, frame }) => {
  const theme = useTheme();
  if (intensity <= 0.04) return null;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const cycle = (frame * 0.032 + i * 0.21) % 1;
        const px = Math.sin(i * 2.1 + cycle * 4) * 16 + (i - 2) * 8;
        const py = -cycle * 64;
        const r = 6 + cycle * 11;
        const op = (1 - cycle) * intensity * 0.55;
        return (
          <circle
            key={i}
            cx={px}
            cy={py}
            r={r}
            fill={i % 2 === 0 ? theme.accentDanger : theme.accentWarm}
            opacity={op}
          />
        );
      })}
    </g>
  );
};

/** Spring-Loaded Checkered Finish Flag Banner at Lane 2 Finish Gate (x = 838) */
export const FinishFlagBannerProp: React.FC<{
  x: number;
  railGroundY: number;
  progress: number;
  frame: number;
}> = ({ x, railGroundY, progress, frame }) => {
  const theme = useTheme();
  if (progress <= 0.01) return null;

  const poleH = 148 * progress;
  const wave = Math.sin(frame * 0.16) * 4;
  const flagTopY = -poleH;

  return (
    <g transform={`translate(${x}, ${railGroundY})`}>
      <line
        x1={0}
        y1={0}
        x2={0}
        y2={flagTopY}
        stroke={theme.accentSuccess}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      <circle cx={0} cy={flagTopY} r={4.5} fill={theme.characterStroke} />
      {progress > 0.35 && (
        <g transform={`translate(2, ${flagTopY + 4})`} opacity={progress}>
          <path
            d={`M 0 0 Q 26 ${wave - 4} 54 ${wave} L 54 ${32 + wave} Q 26 ${28 + wave} 0 32 Z`}
            fill={theme.accentSuccess}
            stroke={theme.characterStroke}
            strokeWidth={1.8}
          />
          {/* Minimalist crisp checkered grid squares */}
          {[0, 1, 2, 3].map((col) =>
            [0, 1].map((row) =>
              (col + row) % 2 === 0 ? (
                <rect
                  key={`${col}-${row}`}
                  x={4 + col * 12}
                  y={4 + row * 12 + wave * 0.25}
                  width={10}
                  height={10}
                  fill={theme.canvasBg}
                  opacity={0.85}
                />
              ) : null
            )
          )}
        </g>
      )}
    </g>
  );
};
