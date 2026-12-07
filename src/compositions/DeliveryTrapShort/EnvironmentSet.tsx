import React from "react";
import { ContactShadow, TimeOfDayWindow } from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { SPLIT_METRICS } from "./timeline";

/**
 * Layer A — Contextual Living Rooms for DeliveryTrapShort (100% Theme-Aware via useTheme()).
 * Low-contrast envStroke / envFill keep furniture atmospheric while Prussian Blue characters pop.
 */

// ============================================================================
// PANEL A: MinimalCouchSet + Low Coffee Table + TimeOfDayWindow
// ============================================================================
export interface DeliveryLivingRoomProps {
  groundY: number;
  seatY: number;
  surfaceY: number;
  couchCompressionPx: number;
  windowProgress: number;
}

export const MinimalCouchSet: React.FC<DeliveryLivingRoomProps> = ({
  groundY,
  seatY,
  surfaceY,
  couchCompressionPx,
  windowProgress,
}) => {
  const theme = useTheme();
  const comp = Math.max(0, Math.min(4.5, couchCompressionPx));
  const cushionTopY = seatY + comp;
  const couchCx = SPLIT_METRICS.charACouchX;
  const tableCx = SPLIT_METRICS.coffeeTableX;
  const winX = SPLIT_METRICS.windowX;

  return (
    <g>
      {/* Clean editorial floor baseboard */}
      <line
        x1={70}
        y1={groundY}
        x2={940}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* Dusk/Night TimeOfDayWindow on left wall */}
      <TimeOfDayWindow
        x={winX}
        y={groundY - 210}
        width={106}
        height={114}
        progress={windowProgress}
      />

      {/* Subtle framed wall print for living-room warmth */}
      <g opacity={0.65}>
        <rect
          x={320}
          y={groundY - 255}
          width={68}
          height={52}
          rx={4}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        <circle
          cx={354}
          cy={groundY - 231}
          r={11}
          fill={theme.accentWarm}
          opacity={0.35}
        />
        <path
          d={`M 326 ${groundY - 210} L 344 ${groundY - 226} L 360 ${groundY - 214} L 372 ${groundY - 222} L 382 ${groundY - 210}`}
          fill="none"
          stroke={theme.envStroke}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </g>

      {/* Mid-century Living Room Couch (seat top flush at seatY + compressionPx) */}
      <ContactShadow cx={couchCx - 10} groundY={groundY} rx={104} ry={6.5} />
      <g>
        {/* Wooden angled couch legs flush on groundY */}
        <line
          x1={couchCx - 86}
          y1={groundY - 26}
          x2={couchCx - 92}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <line
          x1={couchCx + 66}
          y1={groundY - 26}
          x2={couchCx + 72}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {/* Couch tall backrest */}
        <rect
          x={couchCx - 98}
          y={cushionTopY - 76}
          width={168}
          height={86}
          rx={14}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.5}
        />
        {/* Soft seat cushion compressing smoothly with compressionPx */}
        <rect
          x={couchCx - 90}
          y={cushionTopY}
          width={162}
          height={Math.max(24, groundY - 24 - cushionTopY)}
          rx={10}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2.5}
        />
        {/* Base wooden apron */}
        <rect
          x={couchCx - 96}
          y={groundY - 30}
          width={172}
          height={10}
          rx={4}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        {/* Left armrest */}
        <rect
          x={couchCx - 106}
          y={cushionTopY - 36}
          width={24}
          height={groundY - 24 - (cushionTopY - 36)}
          rx={9}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.5}
        />
      </g>

      {/* Low Coffee Table (tabletop strictly flush at surfaceY = groundY - 62) */}
      <ContactShadow cx={tableCx} groundY={groundY} rx={116} ry={6} />
      <g>
        <line
          x1={tableCx - 94}
          y1={surfaceY + 10}
          x2={tableCx - 98}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <line
          x1={tableCx + 94}
          y1={surfaceY + 10}
          x2={tableCx + 98}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        {/* Lower shelf crossbar */}
        <line
          x1={tableCx - 92}
          y1={groundY - 20}
          x2={tableCx + 92}
          y2={groundY - 20}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
        {/* Tabletop slab */}
        <rect
          x={tableCx - 110}
          y={surfaceY}
          width={220}
          height={12}
          rx={4}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.5}
        />
      </g>
    </g>
  );
};

// ============================================================================
// PANEL B: KitchenCounterSet + Stove Burner + Shelf + TimeOfDayWindow
// ============================================================================
export interface KitchenCounterSetProps {
  groundY: number;
  surfaceY: number;
  stoveBurnerGlow: number;
  windowProgress: number;
}

export const KitchenCounterSet: React.FC<KitchenCounterSetProps> = ({
  groundY,
  surfaceY,
  stoveBurnerGlow,
  windowProgress,
}) => {
  const theme = useTheme();
  const stoveCx = SPLIT_METRICS.stoveX;
  const winX = SPLIT_METRICS.windowX;
  const counterLeft = stoveCx - 85;
  const counterWidth = 235;
  const cabinetH = Math.max(60, groundY - (surfaceY + 10));

  return (
    <g>
      {/* Clean editorial floor line */}
      <line
        x1={70}
        y1={groundY}
        x2={940}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={3}
        strokeLinecap="round"
      />

      {/* Peaceful Evening Window */}
      <TimeOfDayWindow
        x={winX}
        y={groundY - 212}
        width={106}
        height={114}
        progress={windowProgress}
      />

      {/* Minimalist Hanging Kitchen Utensil Rack & Spice Shelf */}
      <g opacity={0.72}>
        <line
          x1={stoveCx - 55}
          y1={surfaceY - 125}
          x2={stoveCx + 115}
          y2={surfaceY - 125}
          stroke={theme.envStroke}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        {/* 2 clean spice jars on shelf */}
        <rect
          x={stoveCx - 40}
          y={surfaceY - 150}
          width={16}
          height={24}
          rx={3}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={1.8}
        />
        <rect
          x={stoveCx - 16}
          y={surfaceY - 144}
          width={16}
          height={18}
          rx={3}
          fill={theme.accentSuccess}
          opacity={0.32}
          stroke={theme.envStroke}
          strokeWidth={1.8}
        />
        {/* Hanging ladle & spatula silhouettes */}
        <line
          x1={stoveCx + 42}
          y1={surfaceY - 125}
          x2={stoveCx + 42}
          y2={surfaceY - 94}
          stroke={theme.envStroke}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <rect
          x={stoveCx + 36}
          y={surfaceY - 94}
          width={12}
          height={15}
          rx={2}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={1.8}
        />
        <line
          x1={stoveCx + 76}
          y1={surfaceY - 125}
          x2={stoveCx + 76}
          y2={surfaceY - 92}
          stroke={theme.envStroke}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <circle
          cx={stoveCx + 76}
          cy={surfaceY - 86}
          r={7}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={1.8}
        />
      </g>

      {/* Kitchen Stove + Prep Counter Cabinet (countertop flush at surfaceY) */}
      <ContactShadow
        cx={counterLeft + counterWidth / 2}
        groundY={groundY}
        rx={counterWidth * 0.52}
        ry={6.5}
      />
      <g>
        {/* Main cabinet housing */}
        <rect
          x={counterLeft}
          y={surfaceY + 10}
          width={counterWidth}
          height={cabinetH}
          rx={4}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.5}
        />
        {/* Stove Oven Door Section (left half under burner) */}
        <rect
          x={counterLeft + 14}
          y={surfaceY + 34}
          width={106}
          height={Math.max(40, cabinetH - 42)}
          rx={5}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />
        {/* Oven door window & handle */}
        <line
          x1={counterLeft + 32}
          y1={surfaceY + 44}
          x2={counterLeft + 102}
          y2={surfaceY + 44}
          stroke={theme.envStroke}
          strokeWidth={3.5}
          strokeLinecap="round"
        />
        <rect
          x={counterLeft + 28}
          y={surfaceY + 56}
          width={78}
          height={Math.max(24, cabinetH - 76)}
          rx={3}
          fill={theme.canvasBg}
          opacity={0.48}
          stroke={theme.envStroke}
          strokeWidth={1.6}
        />
        {/* Stove Control Knobs */}
        {[0, 1, 2].map((k) => (
          <circle
            key={k}
            cx={counterLeft + 34 + k * 28}
            cy={surfaceY + 22}
            r={4.2}
            fill={k === 1 && stoveBurnerGlow > 0.2 ? theme.accentWarm : theme.panelBg}
            stroke={theme.envStroke}
            strokeWidth={1.8}
          />
        ))}
        {/* Right Prep Drawer Divider */}
        <line
          x1={counterLeft + 134}
          y1={surfaceY + 10}
          x2={counterLeft + 134}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />
        <line
          x1={counterLeft + 134}
          y1={surfaceY + 52}
          x2={counterLeft + counterWidth}
          y2={surfaceY + 52}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        <line
          x1={counterLeft + 172}
          y1={surfaceY + 31}
          x2={counterLeft + 200}
          y2={surfaceY + 31}
          stroke={theme.envStroke}
          strokeWidth={3}
          strokeLinecap="round"
        />
        <line
          x1={counterLeft + 172}
          y1={surfaceY + 86}
          x2={counterLeft + 200}
          y2={surfaceY + 86}
          stroke={theme.envStroke}
          strokeWidth={3}
          strokeLinecap="round"
        />

        {/* Countertop Slab strictly at surfaceY */}
        <rect
          x={counterLeft - 6}
          y={surfaceY}
          width={counterWidth + 12}
          height={11}
          rx={3}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2.5}
        />

        {/* Stove Grate + Warm Mustard Burner Flame Glow */}
        <rect
          x={stoveCx - 48}
          y={surfaceY - 4}
          width={76}
          height={4}
          rx={2}
          fill={theme.characterStroke}
          opacity={0.75}
        />
        {stoveBurnerGlow > 0.02 && (
          <g opacity={stoveBurnerGlow}>
            <ellipse
              cx={stoveCx - 10}
              cy={surfaceY - 5}
              rx={32}
              ry={6}
              fill={theme.accentWarm}
              opacity={0.45}
            />
            {[-20, -10, 0, 10].map((dx, i) => (
              <path
                key={i}
                d={`M ${stoveCx - 10 + dx - 3} ${surfaceY - 3} Q ${stoveCx - 10 + dx} ${surfaceY - 12} ${stoveCx - 10 + dx + 3} ${surfaceY - 3} Z`}
                fill={theme.accentWarm}
              />
            ))}
          </g>
        )}
      </g>
    </g>
  );
};
