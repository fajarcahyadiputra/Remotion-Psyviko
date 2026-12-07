import React from "react";
import {
  ContactShadow,
  MinimalBedSet,
  TimeOfDayWindow,
} from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { SPLIT_METRICS } from "./timeline";

export const ENTRY_TABLE_X = 185;
export const ENTRY_TABLE_WIDTH = 104;
export const ENTRY_TABLE_HEIGHT = 112;

export const COZY_LEFT_CHAIR_X = 505;
export const COZY_RIGHT_CHAIR_X = 710;
export const COZY_TABLE_X = 608;
export const COZY_TABLE_HEIGHT = 116;

export const BEDROOM_DOOR_X = 562;

// ============================================================================
// Shared EntryTable (console table holding GiantSmileMask at door)
// ============================================================================
const EntryTable: React.FC<{ groundY: number }> = ({ groundY }) => {
  const theme = useTheme();
  const surfaceY = groundY - ENTRY_TABLE_HEIGHT;
  const x = ENTRY_TABLE_X;
  const w = ENTRY_TABLE_WIDTH;

  return (
    <g>
      <ContactShadow cx={x} groundY={groundY} rx={w * 0.48} ry={5} />
      {/* Slender console legs flush on groundY */}
      <line
        x1={x - w / 2 + 12}
        y1={surfaceY + 10}
        x2={x - w / 2 + 10}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <line
        x1={x + w / 2 - 12}
        y1={surfaceY + 10}
        x2={x + w / 2 - 10}
        y2={groundY}
        stroke={theme.envStroke}
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      {/* Lower stretcher bar */}
      <line
        x1={x - w / 2 + 12}
        y1={groundY - 26}
        x2={x + w / 2 - 12}
        y2={groundY - 26}
        stroke={theme.envStroke}
        strokeWidth={2.2}
      />
      {/* Tabletop slab */}
      <rect
        x={x - w / 2}
        y={surfaceY}
        width={w}
        height={11}
        rx={3}
        fill={theme.envFill}
        stroke={theme.envStroke}
        strokeWidth={2.4}
      />
    </g>
  );
};

// ============================================================================
// Panel A (Top) Living Environment: Crowd Lounge -> Right Bedroom Alcove
// ============================================================================
export interface TopPanelEnvironmentProps {
  groundY: number;
  windowProgress: number;
  bedroomOpacity: number;
}

export const TopPanelEnvironment: React.FC<TopPanelEnvironmentProps> = ({
  groundY,
  windowProgress,
  bedroomOpacity,
}) => {
  const theme = useTheme();

  return (
    <g>
      {/* Subtle architectural baseboard wainscoting */}
      <line
        x1={64}
        y1={groundY - 205}
        x2={1016}
        y2={groundY - 205}
        stroke={theme.envStroke}
        strokeWidth={1.6}
        opacity={0.45}
      />
      {/* Main floor groundY line */}
      <line
        x1={64}
        y1={groundY}
        x2={1016}
        y2={groundY}
        stroke={theme.characterStroke}
        strokeWidth={3.2}
        strokeLinecap="round"
        opacity={0.85}
      />

      {/* TimeOfDayWindow on back wall */}
      <TimeOfDayWindow
        x={472}
        y={groundY - 285}
        width={122}
        height={128}
        progress={windowProgress}
      />

      {/* Entry console table on left */}
      <EntryTable groundY={groundY} />

      {/* Right Bedroom Alcove (fades in smoothly in Act 5-6) */}
      {bedroomOpacity > 0.01 && (
        <g opacity={bedroomOpacity}>
          {/* Subtle quiet bedroom interior wall tint behind locked door */}
          <rect
            x={BEDROOM_DOOR_X}
            y={groundY - 360}
            width={365}
            height={360}
            fill={theme.panelBg}
            opacity={0.7}
          />
          {/* Grounded MinimalBedSet on right (x: 770..910) */}
          <MinimalBedSet
            x={770}
            groundY={groundY}
            bedY={groundY - 66}
            width={142}
            headboardSide="right"
            compressionPx={0}
          />
          {/* Unlit bedside lamp silhouette on tiny shelf above bed */}
          <g transform={`translate(894, ${groundY - 120})`} opacity={0.75}>
            <line
              x1={-12}
              y1={0}
              x2={12}
              y2={0}
              stroke={theme.envStroke}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <line
              x1={0}
              y1={0}
              x2={0}
              y2={-20}
              stroke={theme.envStroke}
              strokeWidth={2.5}
            />
            <polygon
              points="-11,-20 11,-20 7,-34 -7,-34"
              fill={theme.envFill}
              stroke={theme.envStroke}
              strokeWidth={2}
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}
    </g>
  );
};

// ============================================================================
// Panel B (Bottom) Living Environment: EntryTable + Cozy Coffee Corner
// ============================================================================
export interface BottomPanelEnvironmentProps {
  groundY: number;
  windowProgress: number;
  cushionComp: number;
  warmGlowOpacity: number;
}

export const BottomPanelEnvironment: React.FC<BottomPanelEnvironmentProps> = ({
  groundY,
  windowProgress,
  cushionComp,
  warmGlowOpacity,
}) => {
  const theme = useTheme();
  const seatY = groundY - SPLIT_METRICS.seatHeightAboveGround;
  const tableY = groundY - COZY_TABLE_HEIGHT;
  const leftComp = Math.max(0, Math.min(3, cushionComp));

  const renderChair = (cx: number, backSide: "left" | "right", comp: number) => {
    const dir = backSide === "left" ? -1 : 1;
    const topY = seatY + comp;
    return (
      <g>
        <ContactShadow cx={cx} groundY={groundY} rx={32} ry={5} />
        <line
          x1={cx - 22}
          y1={topY + 10}
          x2={cx - 26}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <line
          x1={cx + 22}
          y1={topY + 10}
          x2={cx + 26}
          y2={groundY}
          stroke={theme.envStroke}
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        {/* Seat cushion */}
        <rect
          x={cx - 28}
          y={topY}
          width={56}
          height={12}
          rx={5}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
        {/* Chair backrest */}
        <line
          x1={cx + dir * 24}
          y1={topY + 2}
          x2={cx + dir * 29}
          y2={topY - 76}
          stroke={theme.envStroke}
          strokeWidth={6}
          strokeLinecap="round"
        />
      </g>
    );
  };

  return (
    <g>
      <defs>
        <radialGradient id="risograph-mint-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.accentSuccess} stopOpacity={1} />
          <stop
            offset="60%"
            stopColor={theme.accentSuccess}
            stopOpacity={0.3}
          />
          <stop offset="100%" stopColor={theme.accentSuccess} stopOpacity={0} />
        </radialGradient>
      </defs>

      {/* Subtle architectural baseboard wainscoting */}
      <line
        x1={64}
        y1={groundY - 205}
        x2={1016}
        y2={groundY - 205}
        stroke={theme.envStroke}
        strokeWidth={1.6}
        opacity={0.45}
      />

      {/* Soft mint radial glow behind cozy corner in Act 4-6 (opacity <= 0.14) */}
      {warmGlowOpacity > 0.005 && (
        <ellipse
          cx={COZY_TABLE_X}
          cy={groundY - 150}
          rx={245}
          ry={175}
          fill="url(#risograph-mint-glow)"
          opacity={warmGlowOpacity}
        />
      )}

      {/* Main floor groundY line */}
      <line
        x1={64}
        y1={groundY}
        x2={1016}
        y2={groundY}
        stroke={theme.characterStroke}
        strokeWidth={3.2}
        strokeLinecap="round"
        opacity={0.85}
      />

      {/* TimeOfDayWindow on back wall */}
      <TimeOfDayWindow
        x={415}
        y={groundY - 280}
        width={122}
        height={128}
        progress={windowProgress}
      />

      {/* Entry console table on left (holds untouched GiantSmileMask at 0 LB) */}
      <EntryTable groundY={groundY} />

      {/* Cozy Corner 2 Chairs + Small Round Coffee Table */}
      {renderChair(COZY_LEFT_CHAIR_X, "left", leftComp)}
      {renderChair(COZY_RIGHT_CHAIR_X, "right", 1.5)}

      {/* Small Round Cafe Table */}
      <g>
        <ContactShadow cx={COZY_TABLE_X} groundY={groundY} rx={34} ry={5} />
        <line
          x1={COZY_TABLE_X}
          y1={tableY + 10}
          x2={COZY_TABLE_X}
          y2={groundY - 4}
          stroke={theme.envStroke}
          strokeWidth={5.5}
          strokeLinecap="round"
        />
        <line
          x1={COZY_TABLE_X - 28}
          y1={groundY - 2}
          x2={COZY_TABLE_X + 28}
          y2={groundY - 2}
          stroke={theme.envStroke}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <rect
          x={COZY_TABLE_X - 52}
          y={tableY}
          width={104}
          height={11}
          rx={5}
          fill={theme.envFill}
          stroke={theme.envStroke}
          strokeWidth={2.4}
        />
      </g>
    </g>
  );
};
