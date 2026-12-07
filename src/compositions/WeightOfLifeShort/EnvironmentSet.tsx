import React from "react";
import { useTheme } from "../../components/ThemeProvider";
import { seededRandom } from "../../lib/timing";
import type { WeightOfLifeSceneState } from "./scenes";
import { getTerrainAngleDeg, getTerrainY, HILL_LAYOUT } from "./timeline";

/**
 * Layer A — Rich New Yorker Editorial Hill Panorama (`editorial_paper`, 100% useTheme()):
 *  - Soft parallax mountain ridges, drifting editorial clouds & sunrise birds filling mid-sky cleanly
 *  - Full-bleed storm rain wash & golden sunrise fan radiating behind summit (y=740)
 *  - Dramatic 410px C1 continuous hill (1460 -> 1050) with contour strata & footprint trail
 *  - Humble Start Cottage (picket fence, tree, smoke, opening door) -> Modern Summit Home & swaying palms
 */

const buildTerrainPolylinePoints = (): string => {
  const pts: string[] = [];
  for (let x = -140; x <= 1260; x += 16) {
    pts.push(`${x},${getTerrainY(x).toFixed(1)}`);
  }
  return pts.join(" ");
};

const TERRAIN_TOP_LINE = buildTerrainPolylinePoints();
const TERRAIN_POLYGON = `-140,2080 ${TERRAIN_TOP_LINE} 1260,2080`;

const STATIC_PEBBLES = Array.from({ length: 28 }, (_, i) => {
  const x = 50 + seededRandom(i * 31 + 7) * 980;
  const depth = 24 + seededRandom(i * 47 + 13) * 165;
  const r = 2.2 + seededRandom(i * 19 + 5) * 4.4;
  return { x, y: getTerrainY(x) + depth, r };
});

const RAIN_DROPS = Array.from({ length: 68 }, (_, i) => ({
  x0: -80 + seededRandom(i * 61 + 3) * 1240,
  y0: -60 + seededRandom(i * 89 + 11) * 1500,
  len: 20 + seededRandom(i * 23 + 17) * 20,
  speed: 14 + seededRandom(i * 41 + 29) * 8,
}));

export const HillEnvironmentSet: React.FC<{
  scene: WeightOfLifeSceneState;
}> = ({ scene }) => {
  const theme = useTheme();
  const { frame, rainIntensity, sunriseIntensity, cottageDoorOpen } = scene;
  const { cottageX, baseGroundY, summitHomeX, summitGroundY } = HILL_LAYOUT;

  const palmSway = Math.sin(frame * 0.055) * (4.5 + rainIntensity * 5);
  const cloudDrift = (frame * 0.14) % 140;
  const sunCy = 820 - sunriseIntensity * 58;

  return (
    <g>
      <defs>
        {/* Warm Editorial Sunrise Fan Glow behind Summit Horizon */}
        <radialGradient id="wol-sunrise-glow" cx="84%" cy="44%" r="64%">
          <stop
            offset="0%"
            stopColor={theme.accentWarm}
            stopOpacity={0.38 * sunriseIntensity}
          />
          <stop
            offset="48%"
            stopColor={theme.accentWarm}
            stopOpacity={0.12 * sunriseIntensity}
          />
          <stop offset="100%" stopColor={theme.canvasBg} stopOpacity={0} />
        </radialGradient>

        {/* Full-Bleed Stormy Ink-Blue Atmospheric Wash during Act 3 Rain */}
        <linearGradient id="wol-storm-wash" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop
            offset="0%"
            stopColor={theme.accentInfo}
            stopOpacity={0.14 * rainIntensity}
          />
          <stop
            offset="72%"
            stopColor={theme.accentInfo}
            stopOpacity={0.04 * rainIntensity}
          />
          <stop offset="100%" stopColor={theme.canvasBg} stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* Full-Bleed Sky Washes (extends well past top edge under zoom/pan!) */}
      {rainIntensity > 0.02 && (
        <rect
          x={-200}
          y={-240}
          width={1480}
          height={1860}
          fill="url(#wol-storm-wash)"
        />
      )}
      {sunriseIntensity > 0.02 && (
        <g>
          <rect
            x={-200}
            y={-240}
            width={1480}
            height={1860}
            fill="url(#wol-sunrise-glow)"
          />
          {/* Rising Editorial Sun Disk & Crisp Radiating Fan Rays behind Summit */}
          <circle
            cx={916}
            cy={sunCy}
            r={68}
            fill={theme.accentWarm}
            opacity={0.25 * sunriseIntensity}
          />
          {[-150, -130, -110, -90, -70].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={916 + Math.cos(rad) * 90}
                y1={sunCy + Math.sin(rad) * 90}
                x2={916 + Math.cos(rad) * 380}
                y2={sunCy + Math.sin(rad) * 380}
                stroke={theme.accentWarm}
                strokeWidth={2.2}
                strokeDasharray="10 10"
                opacity={0.28 * sunriseIntensity}
              />
            );
          })}
        </g>
      )}

      {/* Drifting Minimalist Editorial Clouds in Upper-Mid Sky (eliminates empty void!) */}
      <g
        fill={theme.panelBg}
        stroke={theme.envStroke}
        strokeWidth={1.8}
        opacity={0.55 + rainIntensity * 0.25}
      >
        <path
          transform={`translate(${(130 + cloudDrift * 0.4).toFixed(1)}, 515)`}
          d="M 0 0 Q 24 -34 66 -26 Q 94 -52 138 -34 Q 174 -36 184 0 Z"
        />
        <path
          transform={`translate(${(520 - cloudDrift * 0.35).toFixed(1)}, 465)`}
          d="M 0 0 Q 30 -38 78 -28 Q 116 -54 166 -32 Q 198 -28 208 0 Z"
        />
        <path
          transform={`translate(${(270 + cloudDrift * 0.25).toFixed(1)}, 675)`}
          d="M 0 0 Q 18 -24 52 -18 Q 76 -36 112 -22 Q 138 -22 146 0 Z"
          opacity={0.62}
        />
      </g>

      {/* Subtle Minimalist Soaring Birds in Sunrise Sky (Acts 4-6) */}
      {sunriseIntensity > 0.25 && (
        <g
          fill="none"
          stroke={theme.textMuted}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.52 * sunriseIntensity}
        >
          {[
            { bx: 590 + frame * 0.06, by: 620, s: 1.0 },
            { bx: 642 + frame * 0.055, by: 586, s: 0.8 },
            { bx: 688 + frame * 0.05, by: 644, s: 0.72 },
          ].map((b, i) => {
            const wing = Math.sin(frame * 0.14 + i * 1.4) * 4;
            return (
              <path
                key={`bird-${i}`}
                transform={`translate(${b.bx.toFixed(1)}, ${b.by.toFixed(1)}) scale(${b.s})`}
                d={`M -12 ${wing.toFixed(1)} Q -5 -7 0 0 Q 5 -7 12 ${wing.toFixed(1)}`}
              />
            );
          })}
        </g>
      )}

      {/* Layered Soft Editorial Mountain Ridge Silhouettes behind main hill */}
      <path
        d="M -140 1240 Q 140 1090 360 1165 Q 580 990 820 1045 Q 980 960 1260 980 L 1260 2080 L -140 2080 Z"
        fill={theme.panelBg}
        opacity={0.56}
      />
      <path
        d="M -140 1335 Q 200 1220 450 1255 Q 700 1085 1260 1020 L 1260 2080 L -140 2080 Z"
        fill={theme.envFill}
        opacity={0.34}
      />

      {/* =================================================================== */}
      {/* HERO LANDMARK #2: HUMBLE START COTTAGE (Left Base x=116, y=1460)    */}
      {/* =================================================================== */}
      <g transform={`translate(${cottageX}, ${baseGroundY})`}>
        <ellipse cx={6} cy={2} rx={78} ry={7} fill={theme.contactShadow} />

        {/* Small Editorial Picket Fence right of cottage */}
        <g stroke={theme.envStroke} strokeWidth={2}>
          <line x1={48} y1={-16} x2={82} y2={-16} />
          <line x1={54} y1={0} x2={54} y2={-22} />
          <line x1={66} y1={0} x2={66} y2={-22} />
          <line x1={78} y1={0} x2={78} y2={-22} />
        </g>

        {/* Rising Editorial Chimney Smoke Wisps */}
        {[0, 1, 2].map((i) => {
          const cycle = ((frame * 0.012 + i * 0.33) % 1 + 1) % 1;
          const sx = 28 - cycle * 18 + Math.sin(cycle * 6 + i) * 5;
          const sy = -118 - cycle * 48;
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={4 + cycle * 7}
              fill="none"
              stroke={theme.envStroke}
              strokeWidth={1.6}
              opacity={Math.sin(cycle * Math.PI) * 0.65}
            />
          );
        })}

        {/* Chimney */}
        <rect
          x={20}
          y={-114}
          width={15}
          height={34}
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={2}
        />
        {/* Cottage Walls */}
        <rect
          x={-48}
          y={-70}
          width={96}
          height={70}
          rx={2}
          fill={theme.panelBg}
          stroke={theme.characterStroke}
          strokeWidth={2.2}
        />
        {/* Pitched Roof */}
        <polygon
          points="-58,-68 0,-110 58,-68"
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={2.4}
          strokeLinejoin="round"
        />
        {/* Warm Small Window */}
        <rect
          x={-34}
          y={-50}
          width={24}
          height={24}
          rx={2}
          fill={theme.accentWarm}
          fillOpacity={0.28}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />
        <line x1={-22} y1={-50} x2={-22} y2={-26} stroke={theme.characterStroke} strokeWidth={1.4} />
        <line x1={-34} y1={-38} x2={-10} y2={-38} stroke={theme.characterStroke} strokeWidth={1.4} />

        {/* Interactive Front Door */}
        <rect
          x={8}
          y={-46}
          width={24}
          height={46}
          fill={theme.canvasBg}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />
        <rect
          x={8}
          y={-46}
          width={24 * (1 - cottageDoorOpen * 0.72)}
          height={46}
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={2}
        />
        {cottageDoorOpen > 0.05 && (
          <polygon
            points="10,0 32,0 56,6 10,6"
            fill={theme.accentWarm}
            opacity={0.26 * cottageDoorOpen}
          />
        )}
      </g>

      {/* =================================================================== */}
      {/* HERO LANDMARK #3: MODERN SUMMIT HOME & SWAYING PALMS (x=936, y=1050)*/}
      {/* =================================================================== */}
      <g transform={`translate(${summitHomeX}, ${summitGroundY})`}>
        <ellipse cx={12} cy={2} rx={96} ry={7} fill={theme.contactShadow} />

        {/* Swaying Editorial Palm Tree 1 (left of house) */}
        <g transform="translate(-58, 0)">
          <path
            d={`M 0 0 Q ${(-6 + palmSway * 0.4).toFixed(1)} -58 ${(4 + palmSway).toFixed(1)} -114`}
            fill="none"
            stroke={theme.characterStroke}
            strokeWidth={4.2}
            strokeLinecap="round"
          />
          {[-42, -14, 16, 44].map((deg) => (
            <path
              key={deg}
              transform={`translate(${(4 + palmSway).toFixed(1)}, -114) rotate(${(deg + palmSway * 1.1).toFixed(1)})`}
              d="M 0 0 Q 19 -15 36 -2 Q 17 -4 0 0 Z"
              fill={theme.accentSuccess}
              fillOpacity={0.55}
              stroke={theme.characterStroke}
              strokeWidth={1.6}
            />
          ))}
        </g>

        {/* Swaying Editorial Palm Tree 2 (right of house) */}
        <g transform="translate(102, 0)">
          <path
            d={`M 0 0 Q ${(8 + palmSway * 0.35).toFixed(1)} -50 ${(14 + palmSway * 0.85).toFixed(1)} -96`}
            fill="none"
            stroke={theme.characterStroke}
            strokeWidth={3.8}
            strokeLinecap="round"
          />
          {[-46, -16, 18, 46].map((deg) => (
            <path
              key={deg}
              transform={`translate(${(14 + palmSway * 0.85).toFixed(1)}, -96) rotate(${(deg + palmSway * 1.1).toFixed(1)})`}
              d="M 0 0 Q 16 -12 30 -2 Q 15 -3 0 0 Z"
              fill={theme.accentSuccess}
              fillOpacity={0.52}
              stroke={theme.characterStroke}
              strokeWidth={1.5}
            />
          ))}
        </g>

        {/* Modern 2-Story Minimalist Architecture */}
        <rect
          x={-30}
          y={-60}
          width={122}
          height={60}
          rx={2}
          fill={theme.panelBg}
          stroke={theme.characterStroke}
          strokeWidth={2.2}
        />
        <rect
          x={-40}
          y={-122}
          width={110}
          height={62}
          rx={2}
          fill={theme.canvasBg}
          stroke={theme.characterStroke}
          strokeWidth={2.4}
        />
        <line
          x1={-48}
          y1={-122}
          x2={80}
          y2={-122}
          stroke={theme.characterStroke}
          strokeWidth={4.2}
          strokeLinecap="round"
        />
        <rect
          x={-28}
          y={-108}
          width={46}
          height={36}
          rx={2}
          fill={theme.accentWarm}
          fillOpacity={0.25 + sunriseIntensity * 0.45}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />
        <rect
          x={26}
          y={-108}
          width={34}
          height={36}
          rx={2}
          fill={theme.accentWarm}
          fillOpacity={0.22 + sunriseIntensity * 0.4}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />
        <rect
          x={-18}
          y={-46}
          width={46}
          height={34}
          rx={2}
          fill={theme.accentWarm}
          fillOpacity={0.22 + sunriseIntensity * 0.35}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />
        <rect
          x={38}
          y={-42}
          width={44}
          height={42}
          rx={2}
          fill={theme.envFill}
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />
        <path
          d="M 42 -3 L 45 -13 L 59 -19 L 75 -19 L 85 -12 L 89 -3 Z"
          fill={theme.envStroke}
          stroke={theme.characterStroke}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <circle cx={53} cy={-3} r={4} fill={theme.characterStroke} />
        <circle cx={78} cy={-3} r={4} fill={theme.characterStroke} />
      </g>

      {/* =================================================================== */}
      {/* CONTINUOUS HILL TERRAIN, STRATA CONTOURS & FOOTPRINT TRAIL          */}
      {/* =================================================================== */}
      <polygon points={TERRAIN_POLYGON} fill={theme.envFill} />

      <polyline
        points={TERRAIN_TOP_LINE}
        transform="translate(0, 30)"
        fill="none"
        stroke={theme.envStroke}
        strokeWidth={1.4}
        strokeDasharray="10 12"
        opacity={0.55}
      />

      {STATIC_PEBBLES.map((p, idx) => (
        <circle
          key={idx}
          cx={p.x}
          cy={p.y}
          r={p.r}
          fill={theme.envStroke}
          opacity={0.42}
        />
      ))}

      <polyline
        points={TERRAIN_TOP_LINE}
        fill="none"
        stroke={theme.characterStroke}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Progressive Footprint Trail Marks imprinted along the climb */}
      {Array.from({ length: 18 }, (_, i) => {
        const fx = 212 + i * 32;
        if (fx > scene.footprintProgressX) return null;
        const fy = getTerrainY(fx) + 6;
        const ang = getTerrainAngleDeg(fx);
        return (
          <ellipse
            key={`fp-${i}`}
            cx={fx}
            cy={fy}
            rx={6}
            ry={2}
            transform={`rotate(${ang.toFixed(1)}, ${fx}, ${fy})`}
            fill={theme.characterStroke}
            opacity={0.28}
          />
        );
      })}

      {/* Diagonal Ink-Blue Rain Strokes (Act 3 Storm, 100% deterministic!) */}
      {rainIntensity > 0.03 && (
        <g
          stroke={theme.accentInfo}
          strokeWidth={1.9}
          strokeLinecap="round"
          opacity={0.5 * rainIntensity}
        >
          {RAIN_DROPS.map((d, i) => {
            const travel = (frame * d.speed) % 1540;
            const y = -40 + ((d.y0 + 40 + travel) % 1540);
            const x = d.x0 - ((travel * 0.28) % 380);
            if (y > getTerrainY(x) - 4) return null;
            return (
              <line
                key={`rain-${i}`}
                x1={x}
                y1={y}
                x2={x - d.len * 0.26}
                y2={y + d.len}
              />
            );
          })}
        </g>
      )}
    </g>
  );
};
