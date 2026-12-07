import React from "react";
import {
  ContactShadow,
  TimeOfDayWindow,
} from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import {
  VAULT_LAYOUT,
  type VaultStationMetrics,
} from "./timeline";

/**
 * Layer A — Warm Editorial Financial Gallery (`editorial_paper` default, 100% useTheme()):
 *  - VaultGalleryBackdrop: Wainscoted editorial wall, subtle gallery alcove dividers,
 *    horizontal wealth scale guide lines ($50K / $100K / $150K), and gallery floor (groundY=1455).
 *  - StationWindowAndShadows: Per-station editorial TimeOfDayWindow + grounded ContactShadows.
 *  - GlassVaultPedestal: Transparent glass vault cylinder/box (vaultTopY=865..surfaceY=1285)
 *    with crisp scale marks, hinged glass lid (which springs open on Year 20 burst!),
 *    and solid editorial pedestal front nameplate (SPENDER / CASH SAVER / INVESTOR).
 */

const SCALE_TICKS = [
  { label: "$50K", y: VAULT_LAYOUT.surfaceY - 140 },
  { label: "$100K", y: VAULT_LAYOUT.surfaceY - 280 },
  { label: "$150K", y: VAULT_LAYOUT.vaultTopY },
];

export const VaultGalleryBackdrop: React.FC = () => {
  const theme = useTheme();
  const { groundY } = VAULT_LAYOUT;

  return (
    <g>
      {/* Editorial Gallery Wall Panel */}
      <rect
        x={44}
        y={356}
        width={992}
        height={groundY - 356}
        rx={14}
        fill={theme.panelBg}
        opacity={0.46}
      />

      {/* Horizontal Editorial Wainscot Line */}
      <line
        x1={44}
        y1={1138}
        x2={1036}
        y2={1138}
        stroke={theme.divider}
        strokeWidth={1.8}
        opacity={0.68}
      />
      <rect
        x={44}
        y={1140}
        width={992}
        height={groundY - 1140}
        fill={theme.envFill}
        opacity={0.28}
      />

      {/* Subtle Vertical Alcove Dividers */}
      {[354, 626].map((dx) => (
        <line
          key={dx}
          x1={dx}
          y1={380}
          x2={dx}
          y2={groundY}
          stroke={theme.divider}
          strokeWidth={1.6}
          strokeDasharray="6 8"
          opacity={0.62}
        />
      ))}

      {/* Subtle Horizontal Wealth Scale Guides ($50K, $100K, $150K) across gallery */}
      {SCALE_TICKS.map((t) => (
        <g key={t.label} opacity={0.48}>
          <line
            x1={78}
            y1={t.y}
            x2={896}
            y2={t.y}
            stroke={theme.envStroke}
            strokeWidth={1.2}
            strokeDasharray="4 8"
          />
          <text
            x={82}
            y={t.y - 5}
            fill={theme.textMuted}
            fontFamily={FONTS.hud}
            fontSize={12}
            fontWeight={800}
          >
            {t.label}
          </text>
        </g>
      ))}

      {/* Gallery Floor Baseboard & Ground Line (groundY = 1455) */}
      <rect
        x={44}
        y={groundY - 14}
        width={992}
        height={14}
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

export const StationWindowAndShadows: React.FC<{
  station: VaultStationMetrics;
  windowProgress: number;
}> = ({ station, windowProgress }) => {
  const theme = useTheme();
  const { windowCenterY, windowWidth, windowHeight, groundY } = VAULT_LAYOUT;
  const cx = station.stationCenterX;

  return (
    <g>
      {/* Framed Editorial TimeOfDayWindow */}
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

      {/* Grounded ContactShadows for Pedestal & Character */}
      <ContactShadow
        cx={station.vaultCenterX}
        groundY={groundY}
        rx={66}
        ry={7}
      />
      <ContactShadow cx={station.charX} groundY={groundY} rx={28} ry={5.5} />
    </g>
  );
};

export const GlassVaultPedestalBack: React.FC<{
  station: VaultStationMetrics;
}> = ({ station }) => {
  const theme = useTheme();
  const { vaultTopY, surfaceY, vaultWidth, vaultHeight } = VAULT_LAYOUT;

  return (
    <g>
      {/* Translucent Back Glass Pane */}
      <rect
        x={station.vaultLeftX}
        y={vaultTopY}
        width={vaultWidth}
        height={vaultHeight}
        rx={6}
        fill={theme.canvasBg}
        fillOpacity={0.62}
        stroke={theme.envStroke}
        strokeWidth={2}
      />
      {/* Internal Subtle Glass Scale Notches ($50K & $100K) */}
      {[surfaceY - 140, surfaceY - 280].map((ty) => (
        <line
          key={ty}
          x1={station.vaultLeftX + 6}
          y1={ty}
          x2={station.vaultLeftX + 20}
          y2={ty}
          stroke={theme.envStroke}
          strokeWidth={1.6}
        />
      ))}
    </g>
  );
};

export const GlassVaultPedestalFront: React.FC<{
  station: VaultStationMetrics;
  accentColor: string;
  lidBurstProgress?: number;
}> = ({ station, accentColor, lidBurstProgress = 0 }) => {
  const theme = useTheme();
  const { vaultTopY, surfaceY, groundY, vaultWidth, vaultHeight } =
    VAULT_LAYOUT;
  const pedX = station.vaultLeftX - 8;
  const pedW = vaultWidth + 16;
  const pedH = groundY - surfaceY;
  const lidAngle = -lidBurstProgress * 108;

  return (
    <g>
      {/* Front Glass Rim & Crisp Specular Vertical Highlight */}
      <rect
        x={station.vaultLeftX}
        y={vaultTopY}
        width={vaultWidth}
        height={vaultHeight}
        rx={6}
        fill="none"
        stroke={theme.characterStroke}
        strokeWidth={2.2}
        opacity={0.78}
      />
      <line
        x1={station.vaultLeftX + 10}
        y1={vaultTopY + 14}
        x2={station.vaultLeftX + 10}
        y2={surfaceY - 14}
        stroke={theme.accentInfo}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.18}
      />

      {/* Hinged Top Glass Lid (Springs Open on Year 20 Investor Compounding Burst!) */}
      <g
        transform={`translate(${(station.vaultLeftX - 4).toFixed(1)}, ${vaultTopY.toFixed(1)}) rotate(${lidAngle.toFixed(1)})`}
      >
        <rect
          x={0}
          y={-9}
          width={vaultWidth + 8}
          height={9}
          rx={3}
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={2.2}
        />
        {/* Deposit slot notch in center of lid */}
        <rect
          x={(vaultWidth + 8) / 2 - 18}
          y={-7}
          width={36}
          height={4}
          rx={2}
          fill={theme.characterStroke}
        />
      </g>

      {/* Solid Architectural Pedestal Base (surfaceY=1285 -> groundY=1455) */}
      <rect
        x={pedX}
        y={surfaceY}
        width={pedW}
        height={pedH}
        rx={5}
        fill={theme.panelBg}
        stroke={theme.characterStroke}
        strokeWidth={2.2}
      />
      {/* Pedestal Top Cap Slab flush at surfaceY */}
      <rect
        x={pedX - 4}
        y={surfaceY}
        width={pedW + 8}
        height={11}
        rx={3}
        fill={theme.envFill}
        stroke={theme.characterStroke}
        strokeWidth={2}
      />
      {/* Accent Stripe on Pedestal Front */}
      <rect
        x={pedX + 12}
        y={surfaceY + 24}
        width={pedW - 24}
        height={4.5}
        rx={2}
        fill={accentColor}
      />
      {/* Crisp Editorial Pedestal Nameplate */}
      <text
        x={station.vaultCenterX}
        y={surfaceY + 62}
        textAnchor="middle"
        fill={theme.textPrimary}
        fontFamily={FONTS.display}
        fontSize={station.label.length > 8 ? 21 : 24}
        letterSpacing="1"
      >
        {station.label}
      </text>
      <text
        x={station.vaultCenterX}
        y={surfaceY + 90}
        textAnchor="middle"
        fill={accentColor}
        fontFamily={FONTS.hud}
        fontSize={11.5}
        fontWeight={900}
        letterSpacing="0.8"
      >
        {station.subtitle}
      </text>
    </g>
  );
};
