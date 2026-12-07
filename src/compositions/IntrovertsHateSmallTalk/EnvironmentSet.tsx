import React from "react";
import {
  ContactShadow,
  TimeOfDayWindow,
} from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { STAGE_LAYOUT } from "./timeline";

export interface EnvironmentSetProps {
  /** TimeOfDayWindow progress (0.48 warm dusk -> 1.0 deep starry midnight) */
  windowProgress: number;
  /** Overhead pendant lamp warm glow opacity (0 -> 0.14) */
  lampGlowOpacity: number;
  /** Left seat cushion compression in px (0..3) */
  benchCompressionLeft: number;
  /** Right seat cushion compression in px (0..3) */
  benchCompressionRight: number;
}

/**
 * Single-Stage Living Lounge Room Environment (Layer A — Low-Contrast Theme-Aware).
 * 100% driven by useTheme() tokens (zero hardcoded hex colors).
 */
export const EnvironmentSet: React.FC<EnvironmentSetProps> = ({
  windowProgress,
  lampGlowOpacity,
  benchCompressionLeft,
  benchCompressionRight,
}) => {
  const theme = useTheme();
  const {
    groundY,
    exitDoor,
    cocktailTable,
    loungeBench,
    sideTable,
    window: win,
    pendantLamp,
  } = STAGE_LAYOUT;

  const leftCushionComp = Math.max(0, Math.min(3.5, benchCompressionLeft));
  const rightCushionComp = Math.max(0, Math.min(3.5, benchCompressionRight));
  const halfBenchW = (loungeBench.width - 16) / 2;

  return (
    <g>
      <defs>
        <radialGradient
          id="introvert-warm-lamp-glow"
          cx="50%"
          cy="35%"
          r="55%"
        >
          <stop offset="0%" stopColor={theme.accentWarm} stopOpacity={1} />
          <stop offset="55%" stopColor={theme.accentWarm} stopOpacity={0.35} />
          <stop offset="100%" stopColor={theme.accentWarm} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Soft botanical sage wall accent panel (upper wall architectural depth) */}
      <rect
        x={0}
        y={390}
        width={1080}
        height={groundY - 390}
        fill={theme.panelBg}
        opacity={0.72}
      />

      {/* Subtle architectural chair-rail molding & wainscoting band */}
      <line
        x1={60}
        y1={1055}
        x2={1020}
        y2={1055}
        stroke={theme.divider}
        strokeWidth={2}
        opacity={0.7}
      />
      <rect
        x={0}
        y={1055}
        width={1080}
        height={groundY - 1055}
        fill={theme.envFill}
        opacity={0.38}
      />

      {/* Clean floor slab below groundY */}
      <rect
        x={0}
        y={groundY}
        width={1080}
        height={1920 - groundY}
        fill={theme.canvasBg}
      />

      {/* Crisp floor baseboard & main groundY line */}
      <line
        x1={56}
        y1={groundY}
        x2={1024}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={3.5}
        strokeLinecap="round"
      />

      {/* Soft warm lamp glow pool around bench corner (strictly <= 0.14 opacity, never cuts HUD) */}
      {lampGlowOpacity > 0.005 && (
        <ellipse
          cx={pendantLamp.cx}
          cy={1060}
          rx={320}
          ry={420}
          fill="url(#introvert-warm-lamp-glow)"
          opacity={lampGlowOpacity}
        />
      )}

      {/* Arched Lounge Window wrapping reusable TimeOfDayWindow */}
      <g>
        {/* Subtle decorative outer botanical arch frame */}
        <rect
          x={win.cx - win.width / 2 - 12}
          y={win.cy - win.height / 2 - 12}
          width={win.width + 24}
          height={win.height + 24}
          rx={14}
          fill={theme.canvasBg}
          opacity={0.62}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        <TimeOfDayWindow
          x={win.cx}
          y={win.cy}
          width={win.width}
          height={win.height}
          progress={windowProgress}
        />
      </g>

      {/* Overhead Pendant Lamp above LoungeBench */}
      <g>
        <line
          x1={pendantLamp.cx}
          y1={pendantLamp.cordTopY}
          x2={pendantLamp.cx}
          y2={pendantLamp.y - 16}
          stroke={theme.envStroke}
          strokeWidth={2.5}
        />
        {/* Lamp dome shade */}
        <path
          d={`M ${pendantLamp.cx - 34} ${pendantLamp.y + 8} Q ${pendantLamp.cx - 30} ${pendantLamp.y - 20} ${pendantLamp.cx} ${pendantLamp.y - 20} Q ${pendantLamp.cx + 30} ${pendantLamp.y - 20} ${pendantLamp.cx + 34} ${pendantLamp.y + 8} Z`}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        {/* Warm bulb filament glow */}
        <circle
          cx={pendantLamp.cx}
          cy={pendantLamp.y + 10}
          r={8}
          fill={lampGlowOpacity > 0.02 ? theme.accentWarm : theme.canvasBg}
          opacity={0.35 + lampGlowOpacity * 4.5}
          stroke={theme.envStroke}
          strokeWidth={1.6}
        />
      </g>

      {/* ExitDoor (Left — x: 90..185, groundY: 1440) */}
      <g>
        {/* Small minimalist EXIT sign plaque above door */}
        <rect
          x={exitDoor.x + 18}
          y={groundY - exitDoor.height - 34}
          width={58}
          height={22}
          rx={4}
          fill={theme.hudBg}
          stroke={theme.envStroke}
          strokeWidth={1.8}
        />
        <text
          x={exitDoor.x + 47}
          y={groundY - exitDoor.height - 19}
          textAnchor="middle"
          fill={theme.textMuted}
          fontFamily={FONTS.hud}
          fontSize={12}
          fontWeight={800}
          letterSpacing="1.8"
        >
          EXIT
        </text>
        {/* Door frame */}
        <rect
          x={exitDoor.x}
          y={groundY - exitDoor.height}
          width={exitDoor.width}
          height={exitDoor.height}
          rx={3}
          fill={theme.canvasBg}
          stroke={theme.envStroke}
          strokeWidth={2.6}
        />
        {/* Inset architectural panel lines */}
        <rect
          x={exitDoor.x + 12}
          y={groundY - exitDoor.height + 16}
          width={exitDoor.width - 24}
          height={108}
          rx={2}
          fill={theme.envFill}
          opacity={0.55}
          stroke={theme.envStroke}
          strokeWidth={1.5}
        />
        <rect
          x={exitDoor.x + 12}
          y={groundY - 124}
          width={exitDoor.width - 24}
          height={104}
          rx={2}
          fill={theme.envFill}
          opacity={0.55}
          stroke={theme.envStroke}
          strokeWidth={1.5}
        />
        {/* Minimalist handle */}
        <circle
          cx={exitDoor.x + exitDoor.width - 16}
          cy={groundY - 126}
          r={4.2}
          fill={theme.textMuted}
          opacity={0.75}
        />
      </g>

      {/* CocktailTable (Left-Center — cx: 265, surfaceY: 1170, groundY: 1440) */}
      <g>
        <ContactShadow
          cx={cocktailTable.cx}
          groundY={groundY}
          rx={42}
          ry={5.5}
        />
        {/* Pedestal stem & base */}
        <line
          x1={cocktailTable.cx}
          y1={cocktailTable.surfaceY + 10}
          x2={cocktailTable.cx}
          y2={groundY - 6}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <line
          x1={cocktailTable.cx - 32}
          y1={groundY - 2}
          x2={cocktailTable.cx + 32}
          y2={groundY - 2}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {/* Tabletop slab */}
        <rect
          x={cocktailTable.cx - cocktailTable.width / 2}
          y={cocktailTable.surfaceY}
          width={cocktailTable.width}
          height={11}
          rx={4}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />
        {/* 2 subtle background party glasses sitting flush on surfaceY */}
        <g opacity={0.78}>
          <path
            d={`M ${cocktailTable.cx - 26} ${cocktailTable.surfaceY} L ${cocktailTable.cx - 29} ${cocktailTable.surfaceY - 24} L ${cocktailTable.cx - 13} ${cocktailTable.surfaceY - 24} L ${cocktailTable.cx - 16} ${cocktailTable.surfaceY} Z`}
            fill={theme.canvasBg}
            stroke={theme.envStroke}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <path
            d={`M ${cocktailTable.cx + 12} ${cocktailTable.surfaceY} L ${cocktailTable.cx + 9} ${cocktailTable.surfaceY - 20} L ${cocktailTable.cx + 25} ${cocktailTable.surfaceY - 20} L ${cocktailTable.cx + 22} ${cocktailTable.surfaceY} Z`}
            fill={theme.canvasBg}
            stroke={theme.envStroke}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        </g>
      </g>

      {/* LoungeBench (Quiet Right Corner — x: 500..842, seatY: 1300, groundY: 1440) */}
      <g>
        <ContactShadow
          cx={loungeBench.x + loungeBench.width / 2}
          groundY={groundY}
          rx={loungeBench.width * 0.48}
          ry={7}
        />

        {/* Bench legs anchored flush to groundY */}
        <line
          x1={loungeBench.x + 22}
          y1={loungeBench.seatY + 34}
          x2={loungeBench.x + 14}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <line
          x1={loungeBench.x + loungeBench.width - 22}
          y1={loungeBench.seatY + 34}
          x2={loungeBench.x + loungeBench.width - 14}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={6}
          strokeLinecap="round"
        />

        {/* Backrest slab (y: 1150..1300) */}
        <rect
          x={loungeBench.x + 8}
          y={loungeBench.backTopY}
          width={loungeBench.width - 16}
          height={loungeBench.seatY - loungeBench.backTopY + 12}
          rx={14}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
        {/* Center seam line between left and right cushions */}
        <line
          x1={loungeBench.x + loungeBench.width / 2}
          y1={loungeBench.backTopY + 14}
          x2={loungeBench.x + loungeBench.width / 2}
          y2={loungeBench.seatY}
          stroke={theme.envStroke}
          strokeWidth={1.6}
          opacity={0.55}
        />

        {/* Left Seat Cushion (compresses 3px when Introvert sits at f720) */}
        <rect
          x={loungeBench.x + 6}
          y={loungeBench.seatY + leftCushionComp}
          width={halfBenchW}
          height={32 - leftCushionComp * 0.5}
          rx={10}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
        {/* Right Seat Cushion (compresses 2.5px when Deep Listener sits at f1065) */}
        <rect
          x={loungeBench.x + 10 + halfBenchW}
          y={loungeBench.seatY + rightCushionComp}
          width={halfBenchW}
          height={32 - rightCushionComp * 0.5}
          rx={10}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />

        {/* Under-frame rail */}
        <rect
          x={loungeBench.x + 4}
          y={loungeBench.seatY + 26}
          width={loungeBench.width - 8}
          height={12}
          rx={4}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2}
        />

        {/* Subtle minimalist side armrests */}
        <rect
          x={loungeBench.x - 4}
          y={loungeBench.seatY - 46}
          width={14}
          height={76}
          rx={6}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />
        <rect
          x={loungeBench.x + loungeBench.width - 10}
          y={loungeBench.seatY - 46}
          width={14}
          height={76}
          rx={6}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />
      </g>

      {/* Small Lounge Side Table (Right of bench — cx: 870, surfaceY: 1280, groundY: 1440) */}
      <g>
        <ContactShadow cx={sideTable.cx} groundY={groundY} rx={26} ry={4.5} />
        <line
          x1={sideTable.cx - 18}
          y1={sideTable.surfaceY + 8}
          x2={sideTable.cx - 20}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={3.8}
          strokeLinecap="round"
        />
        <line
          x1={sideTable.cx + 18}
          y1={sideTable.surfaceY + 8}
          x2={sideTable.cx + 20}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={3.8}
          strokeLinecap="round"
        />
        <rect
          x={sideTable.cx - sideTable.width / 2}
          y={sideTable.surfaceY}
          width={sideTable.width}
          height={9}
          rx={3}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
      </g>
    </g>
  );
};
