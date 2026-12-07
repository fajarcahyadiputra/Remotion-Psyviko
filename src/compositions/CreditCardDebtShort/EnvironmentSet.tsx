import React from "react";
import { ContactShadow, TimeOfDayWindow } from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { DEBT_LAYOUT } from "./timeline";

/**
 * Layer A — Contextual Home Study Environment for CreditCardDebtShort.
 * 100% Theme-Aware via useTheme() (zero hardcoded hex!).
 * Low-contrast envStroke / envFill keep the study atmospheric while charcoal ink characters pop.
 */
export interface StudyRoomEnvironmentProps {
  groundY: number;
  seatY: number;
  surfaceY: number;
  chairCompressionPx?: number;
  windowProgress: number;
  variant: "unpaid" | "budget";
}

export const StudyRoomEnvironment: React.FC<StudyRoomEnvironmentProps> = ({
  groundY,
  seatY,
  surfaceY,
  chairCompressionPx = 0,
  windowProgress,
  variant,
}) => {
  const theme = useTheme();
  const deskCx = DEBT_LAYOUT.deskCenterX; // 165 -> spans 105..225
  const deskW = 120;
  const chairCx = DEBT_LAYOUT.chairX; // 210
  const comp = Math.max(0, Math.min(4, chairCompressionPx));
  const chairTopY = seatY + comp;

  return (
    <g>
      {/* Crisp editorial floor track rule */}
      <line
        x1={75}
        y1={groundY}
        x2={920}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={3}
        strokeLinecap="round"
      />
      {/* Subtle floor distance tick marks so horizontal pushback reads like an editorial diagram */}
      {[340, 440, 540, 640, 740, 840].map((tx) => (
        <line
          key={tx}
          x1={tx}
          y1={groundY}
          x2={tx}
          y2={groundY + 7}
          stroke={theme.envStroke}
          strokeWidth={1.8}
          opacity={0.55}
        />
      ))}

      {/* Framed TimeOfDayWindow shifting daylight across Months 1-12 */}
      <TimeOfDayWindow
        x={DEBT_LAYOUT.windowX}
        y={groundY - 210}
        width={102}
        height={110}
        progress={windowProgress}
      />

      {/* Home Bill-Paying Desk Corner (x: 105..225, tabletop flush at surfaceY) */}
      <ContactShadow cx={deskCx} groundY={groundY} rx={68} ry={5.5} />
      <g>
        {/* Desk legs flush on groundY */}
        <line
          x1={deskCx - deskW / 2 + 10}
          y1={surfaceY + 10}
          x2={deskCx - deskW / 2 + 10}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <line
          x1={deskCx + deskW / 2 - 10}
          y1={surfaceY + 10}
          x2={deskCx + deskW / 2 - 10}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        {/* Desk drawer */}
        <rect
          x={deskCx - deskW / 2 + 12}
          y={surfaceY + 10}
          width={deskW - 24}
          height={24}
          rx={3}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        <line
          x1={deskCx - 12}
          y1={surfaceY + 22}
          x2={deskCx + 12}
          y2={surfaceY + 22}
          stroke={theme.envStroke}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
        {/* Desk tabletop slab */}
        <rect
          x={deskCx - deskW / 2}
          y={surfaceY}
          width={deskW}
          height={10}
          rx={3}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />

        {/* Minimalist Study Lamp with subtle Warm Amber glow */}
        <g transform={`translate(${deskCx - 34}, ${surfaceY})`}>
          <line
            x1={-8}
            y1={-1}
            x2={8}
            y2={-1}
            stroke={theme.envStroke}
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          <polyline
            points="0,-2 -6,-32 10,-48"
            fill="none"
            stroke={theme.envStroke}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon
            points="4,-52 19,-44 13,-35 1,-43"
            fill={theme.envFill}
            stroke={theme.envStroke}
            strokeWidth={1.8}
          />
          <polygon
            points="13,-36 32,-1 2,-1"
            fill={theme.accentWarm}
            opacity={0.14}
          />
        </g>

        {/* Paper Bills (Top: messy unpaid bills; Bottom: tidy trimmed budget sheet) */}
        {variant === "unpaid" ? (
          <g transform={`translate(${deskCx + 22}, ${surfaceY})`}>
            <rect
              x={-16}
              y={-12}
              width={28}
              height={12}
              rx={2}
              fill={theme.bubbleBg}
              stroke={theme.envStroke}
              strokeWidth={1.8}
            />
            <rect
              x={-12}
              y={-22}
              width={26}
              height={10}
              rx={2}
              transform="rotate(-7)"
              fill={theme.bubbleBg}
              stroke={theme.accentDanger}
              strokeWidth={1.6}
              opacity={0.75}
            />
          </g>
        ) : (
          <g transform={`translate(${deskCx + 22}, ${surfaceY})`}>
            <rect
              x={-14}
              y={-8}
              width={28}
              height={8}
              rx={2}
              fill={theme.bubbleBg}
              stroke={theme.accentSuccess}
              strokeWidth={1.8}
              opacity={0.78}
            />
            <line
              x1={-9}
              y1={-4}
              x2={9}
              y2={-4}
              stroke={theme.accentSuccess}
              strokeWidth={1.8}
              opacity={0.7}
            />
          </g>
        )}
      </g>

      {/* Wooden Study Chair (seat top flush at seatY + compressionPx) */}
      <ContactShadow cx={chairCx} groundY={groundY} rx={26} ry={4.5} />
      <g>
        <line
          x1={chairCx - 16}
          y1={chairTopY + 8}
          x2={chairCx - 20}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={3.8}
          strokeLinecap="round"
        />
        <line
          x1={chairCx + 16}
          y1={chairTopY + 8}
          x2={chairCx + 20}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={3.8}
          strokeLinecap="round"
        />
        {/* Chair backrest on left */}
        <line
          x1={chairCx - 18}
          y1={chairTopY + 2}
          x2={chairCx - 22}
          y2={chairTopY - 50}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        {/* Cushion seat */}
        <rect
          x={chairCx - 22}
          y={chairTopY}
          width={44}
          height={9}
          rx={4}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
      </g>
    </g>
  );
};
