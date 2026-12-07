import React from "react";
import {
  ContactShadow,
  TimeOfDayWindow,
} from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { BOARDROOM_LAYOUT } from "./timeline";

export interface BoardroomBackdropProps {
  windowProgress: number;
  storyFrame: number;
}

/**
 * Layer A (Back): Clean Swiss Daylight Boardroom wall, panoramic office window,
 * shifting daylight sunbeam, subtle wall clock, and background colleague chair backs.
 * 100% theme-aware via useTheme() (zero hardcoded hex colors).
 */
export const BoardroomBackdrop: React.FC<BoardroomBackdropProps> = ({
  windowProgress,
  storyFrame,
}) => {
  const theme = useTheme();
  const { groundY, window: win, wallClock, colleaguesX } = BOARDROOM_LAYOUT;

  // Subtle diagonal daylight beam drifting slowly rightward across the meeting
  const sunShiftX = windowProgress * 120;
  // Clock hand moving gently from 10:00 -> 10:45 across meeting
  const minuteDeg = (storyFrame / 2040) * 270;
  const hourDeg = 300 + (storyFrame / 2040) * 22.5;
  const clockHand = (deg: number, len: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: wallClock.cx + Math.cos(rad) * len,
      y: wallClock.cy + Math.sin(rad) * len,
    };
  };
  const hTip = clockHand(hourDeg, wallClock.radius * 0.52);
  const mTip = clockHand(minuteDeg, wallClock.radius * 0.74);

  return (
    <g>
      {/* Subtle architectural upper boardroom wall band */}
      <rect
        x={0}
        y={395}
        width={1080}
        height={groundY - 395}
        fill={theme.panelBg}
        opacity={0.58}
      />

      {/* Crisp floor band below groundY */}
      <rect
        x={0}
        y={groundY}
        width={1080}
        height={1920 - groundY}
        fill={theme.canvasBg}
      />

      {/* Panoramic Swiss office window */}
      <g>
        <rect
          x={win.cx - win.width / 2 - 10}
          y={win.cy - win.height / 2 - 10}
          width={win.width + 20}
          height={win.height + 20}
          rx={10}
          fill={theme.canvasBg}
          stroke={theme.envStroke}
          strokeWidth={2.2}
        />
        <TimeOfDayWindow
          x={win.cx}
          y={win.cy}
          width={win.width}
          height={win.height}
          progress={windowProgress}
        />
        {/* Extra clean architectural mullions for panoramic boardroom feel */}
        <line
          x1={win.cx - win.width / 4}
          y1={win.cy - win.height / 2}
          x2={win.cx - win.width / 4}
          y2={win.cy + win.height / 2}
          stroke={theme.envStroke}
          strokeWidth={1.6}
          opacity={0.65}
        />
        <line
          x1={win.cx + win.width / 4}
          y1={win.cy - win.height / 2}
          x2={win.cx + win.width / 4}
          y2={win.cy + win.height / 2}
          stroke={theme.envStroke}
          strokeWidth={1.6}
          opacity={0.65}
        />
      </g>

      {/* Ultra-subtle diagonal morning sunbeam drifting across boardroom wall */}
      <polygon
        points={`${win.cx - 160 + sunShiftX},${win.cy - 120} ${win.cx + 40 + sunShiftX},${win.cy - 120} ${win.cx + 220 + sunShiftX},${groundY} ${win.cx - 40 + sunShiftX},${groundY}`}
        fill={theme.accentWarm}
        opacity={0.045}
      />

      {/* Minimalist Swiss wall clock (top right wall) */}
      <g>
        <circle
          cx={wallClock.cx}
          cy={wallClock.cy}
          r={wallClock.radius}
          fill={theme.canvasBg}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
        {[0, 90, 180, 270].map((deg) => {
          const p1 = clockHand(deg, wallClock.radius - 7);
          const p2 = clockHand(deg, wallClock.radius - 2);
          return (
            <line
              key={deg}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={theme.envStroke}
              strokeWidth={2}
              strokeLinecap="round"
            />
          );
        })}
        <line
          x1={wallClock.cx}
          y1={wallClock.cy}
          x2={hTip.x}
          y2={hTip.y}
          stroke={theme.textMuted}
          strokeWidth={2.6}
          strokeLinecap="round"
        />
        <line
          x1={wallClock.cx}
          y1={wallClock.cy}
          x2={mTip.x}
          y2={mTip.y}
          stroke={theme.accentSuccess}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <circle cx={wallClock.cx} cy={wallClock.cy} r={2.6} fill={theme.textMuted} />
      </g>

      {/* Low-contrast chair backs behind the 3 background colleagues */}
      {colleaguesX.map((cx, i) => (
        <rect
          key={i}
          x={cx - 32}
          y={1075}
          width={64}
          height={82}
          rx={10}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={1.8}
          opacity={0.72}
        />
      ))}

      {/* Crisp floor baseboard & main groundY line */}
      <line
        x1={56}
        y1={groundY}
        x2={1024}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
    </g>
  );
};

export interface BoardroomFurnitureProps {
  leftChairComp: number;
  rightChairComp: number;
}

/**
 * Layer A (Foreground Furniture): Conference table (surfaceY = 1150, masking colleague lower bodies)
 * + Left & Right ergonomic office chairs (seatY = 1230, compressionPx reactions, groundY = 1380).
 */
export const BoardroomFurniture: React.FC<BoardroomFurnitureProps> = ({
  leftChairComp,
  rightChairComp,
}) => {
  const theme = useTheme();
  const {
    groundY,
    seatY,
    tableSurfaceY,
    tableLeftX,
    tableRightX,
    loudChairX,
    introvertChairX,
  } = BOARDROOM_LAYOUT;

  const tableW = tableRightX - tableLeftX;
  const tableCx = (tableLeftX + tableRightX) / 2;

  const renderOfficeChair = (
    cx: number,
    backSide: "left" | "right",
    comp: number
  ) => {
    const c = Math.max(0, Math.min(4.5, comp));
    const topY = seatY + c;
    const dir = backSide === "left" ? -1 : 1;

    return (
      <g>
        <ContactShadow cx={cx} groundY={groundY} rx={40} ry={6} />
        {/* Rolling caster base flush on groundY */}
        <line
          x1={cx}
          y1={topY + 18}
          x2={cx}
          y2={groundY - 12}
          stroke={theme.envStroke}
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <line
          x1={cx - 34}
          y1={groundY - 6}
          x2={cx + 34}
          y2={groundY - 6}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <circle cx={cx - 32} cy={groundY - 3} r={3.5} fill={theme.envStroke} />
        <circle cx={cx + 32} cy={groundY - 3} r={3.5} fill={theme.envStroke} />
        {/* Ergonomic seat cushion */}
        <rect
          x={cx - 38}
          y={topY}
          width={76}
          height={16}
          rx={7}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
        {/* Tall curved office backrest */}
        <path
          d={`M ${cx + dir * 32} ${topY + 6} Q ${cx + dir * 42} ${topY - 46} ${cx + dir * 34} ${topY - 108}`}
          fill="none"
          stroke={theme.envStroke}
          strokeWidth={8}
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <g>
      {/* Left & Right Ergonomic Office Chairs */}
      {renderOfficeChair(loudChairX, "left", leftChairComp)}
      {renderOfficeChair(introvertChairX, "right", rightChairComp)}

      {/* Main Conference Table (x: 268..712, surfaceY: 1150, groundY: 1380) */}
      <g>
        <ContactShadow cx={tableCx} groundY={groundY} rx={tableW * 0.48} ry={7.5} />
        {/* Clean Swiss architectural steel legs */}
        <line
          x1={tableLeftX + 28}
          y1={tableSurfaceY + 18}
          x2={tableLeftX + 20}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <line
          x1={tableRightX - 28}
          y1={tableSurfaceY + 18}
          x2={tableRightX - 20}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={6}
          strokeLinecap="round"
        />
        {/* Modesty front apron cleanly framing the boardroom table */}
        <rect
          x={tableLeftX + 24}
          y={tableSurfaceY + 16}
          width={tableW - 48}
          height={68}
          rx={4}
          fill={theme.panelBg}
          stroke={theme.envStroke}
          strokeWidth={2}
        />
        {/* Crisp conference tabletop slab */}
        <rect
          x={tableLeftX}
          y={tableSurfaceY}
          width={tableW}
          height={18}
          rx={5}
          fill={theme.canvasBg}
          stroke={theme.characterStroke}
          strokeWidth={2.6}
          opacity={0.9}
        />
      </g>
    </g>
  );
};
