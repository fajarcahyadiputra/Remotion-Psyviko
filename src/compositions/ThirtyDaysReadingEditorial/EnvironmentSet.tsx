import React from "react";
import {
  ContactShadow,
  TimeOfDayWindow,
} from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import type { ReaderState } from "./scenes";
import { READING_LAYOUT, type DeskStationMetrics } from "./timeline";

/**
 * Layer A — Living Warm Editorial Study Room (`editorial_paper` default, 100% useTheme()):
 *  - StudyRoomBackdrop: Full-room wainscoted editorial study wall, vertical alcove dividers,
 *    and floor baseboard (rendered once behind all stations).
 *  - StationBackProps: Per-station arched TimeOfDayWindow, floor ContactShadows, and grounded
 *    chair backrest (rendered inside each station's single composite opacity group so dimmed
 *    desks NEVER exhibit x-ray bleed-through!).
 *  - StationFrontDesk: Opaque front desk panel, wooden legs flush on groundY=1455, crisp
 *    typographic nameplate, and tabletop slab flush at surfaceY=1268.
 */

export const StudyRoomBackdrop: React.FC = () => {
  const theme = useTheme();
  const { groundY } = READING_LAYOUT;

  return (
    <g>
      {/* Subtle Editorial Wall Panel Backdrop */}
      <rect
        x={44}
        y={368}
        width={992}
        height={groundY - 368}
        rx={14}
        fill={theme.panelBg}
        opacity={0.48}
      />

      {/* Editorial Horizontal Chair-Rail & Wainscot Molding */}
      <line
        x1={44}
        y1={1064}
        x2={1036}
        y2={1064}
        stroke={theme.divider}
        strokeWidth={2}
        opacity={0.75}
      />
      <rect
        x={44}
        y={1066}
        width={992}
        height={groundY - 1066}
        fill={theme.envFill}
        opacity={0.32}
      />

      {/* Subtle vertical column dividers separating the 3 study alcoves */}
      {[354, 626].map((dx) => (
        <line
          key={dx}
          x1={dx}
          y1={392}
          x2={dx}
          y2={groundY}
          stroke={theme.divider}
          strokeWidth={1.6}
          strokeDasharray="6 8"
          opacity={0.65}
        />
      ))}

      {/* Floor Baseboard & Ground Line (groundY = 1455) */}
      <rect
        x={44}
        y={groundY - 16}
        width={992}
        height={16}
        fill={theme.envFill}
        opacity={0.75}
      />
      <line
        x1={32}
        y1={groundY}
        x2={1048}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </g>
  );
};

export const StationBackProps: React.FC<{
  station: DeskStationMetrics;
  windowProgress: number;
}> = ({ station, windowProgress }) => {
  const theme = useTheme();
  const { windowCenterY, windowWidth, windowHeight, seatY, groundY, deskWidth } =
    READING_LAYOUT;
  const cx = station.deskCenterX;
  const chairCx = cx - 40;

  return (
    <g>
      {/* Decorative Arch Frame around TimeOfDayWindow */}
      <rect
        x={cx - windowWidth / 2 - 8}
        y={windowCenterY - windowHeight / 2 - 8}
        width={windowWidth + 16}
        height={windowHeight + 16}
        rx={10}
        fill={theme.canvasBg}
        stroke={theme.envStroke}
        strokeWidth={2}
      />
      <TimeOfDayWindow
        x={cx}
        y={windowCenterY}
        width={windowWidth}
        height={windowHeight}
        progress={windowProgress}
      />

      {/* Ground ContactShadows for Desk & Chair */}
      <ContactShadow cx={cx} groundY={groundY} rx={deskWidth * 0.48} ry={7} />
      <ContactShadow cx={chairCx} groundY={groundY} rx={34} ry={5.5} />

      {/* Grounded Editorial Study Chair (behind reader) */}
      <g>
        <line
          x1={chairCx - 22}
          y1={seatY + 6}
          x2={chairCx - 26}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <line
          x1={chairCx + 22}
          y1={seatY + 6}
          x2={chairCx + 26}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <rect
          x={chairCx - 28}
          y={seatY - 122}
          width={56}
          height={90}
          rx={10}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
        <line
          x1={chairCx - 9}
          y1={seatY - 114}
          x2={chairCx - 9}
          y2={seatY - 38}
          stroke={theme.envStroke}
          strokeWidth={1.6}
          opacity={0.7}
        />
        <line
          x1={chairCx + 9}
          y1={seatY - 114}
          x2={chairCx + 9}
          y2={seatY - 38}
          stroke={theme.envStroke}
          strokeWidth={1.6}
          opacity={0.7}
        />
        <rect
          x={chairCx - 32}
          y={seatY - 4}
          width={64}
          height={12}
          rx={5}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />
      </g>
    </g>
  );
};

export const StationFrontDesk: React.FC<{
  station: DeskStationMetrics;
  reader: ReaderState;
  accentColor: string;
}> = ({ station, reader, accentColor }) => {
  const theme = useTheme();
  const { surfaceY, groundY, deskWidth } = READING_LAYOUT;
  const leftX = station.deskLeftX;
  const apronH = 114; // Leaves feet/shoes visibly grounded on groundY = 1455 below apron!

  return (
    <g>
      {/* Left & Right Wooden Desk Legs flush on groundY = 1455 */}
      <rect
        x={leftX + 10}
        y={surfaceY + 12}
        width={11}
        height={groundY - (surfaceY + 12)}
        rx={2}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={2}
      />
      <rect
        x={leftX + deskWidth - 21}
        y={surfaceY + 12}
        width={11}
        height={groundY - (surfaceY + 12)}
        rx={2}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={2}
      />

      {/* Opaque Front Editorial Desk Apron Panel with Crisp Nameplate */}
      <rect
        x={leftX + 18}
        y={surfaceY + 12}
        width={deskWidth - 36}
        height={apronH}
        rx={4}
        fill={theme.panelBg}
        stroke={theme.envStroke}
        strokeWidth={2.2}
      />

      {/* Top Accent Stripe */}
      <rect
        x={leftX + 28}
        y={surfaceY + 22}
        width={deskWidth - 56}
        height={4}
        rx={2}
        fill={accentColor}
        opacity={0.9}
      />

      {/* Editorial Printed Archetype Nameplate */}
      <text
        x={station.deskCenterX}
        y={surfaceY + 58}
        textAnchor="middle"
        fill={theme.textPrimary}
        fontFamily={FONTS.display}
        fontSize={28}
        letterSpacing="1.8"
      >
        {station.label}
      </text>
      <text
        x={station.deskCenterX}
        y={surfaceY + 86}
        textAnchor="middle"
        fill={accentColor}
        fontFamily={FONTS.hud}
        fontSize={13.5}
        fontWeight={800}
        letterSpacing="1.2"
      >
        {station.subtitle}
      </text>
      <text
        x={station.deskCenterX}
        y={surfaceY + 108}
        textAnchor="middle"
        fill={theme.textMuted}
        fontFamily={FONTS.hud}
        fontSize={12}
        fontWeight={700}
        letterSpacing="0.8"
      >
        {`${reader.totalPages.toLocaleString("en-US")} PAGES`}
      </text>

      {/* Tabletop Slab flush at surfaceY = 1268 */}
      <rect
        x={leftX - 4}
        y={surfaceY}
        width={deskWidth + 8}
        height={13}
        rx={4}
        fill={theme.envFill}
        stroke={theme.characterStroke}
        strokeWidth={2.2}
      />
    </g>
  );
};
