import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ContactShadow } from "../../components/RoomEnvironment";
import { useTheme } from "../../components/ThemeProvider";
import { easing } from "../../lib/timing";
import { BOARDROOM_LAYOUT } from "./timeline";

/**
 * Strictly 4 Literal Hero Props for QuietMindsHear (100% Theme-Aware via useTheme()):
 * 1. ProblemKnotProp — Tangled messy problem knot morphing in 14f into a crisp Cobalt SolvedCube
 * 2. NoisyIdeaScraps — Chaotic coral zigzags/question marks arcing from Loud One into the knot
 * 3. PatternConnectCue — 3 clean dots linked by 1 precise Cobalt line above Introvert's head
 * 4. PrecisionSolutionProp — 1 clean Cobalt geometric key block held by Introvert & placed onto center knot
 */

// ============================================================================
// 1. ProblemKnotProp (Tangled Chaos -> Morphs into Cobalt SolvedCube!)
// ============================================================================
export interface ProblemKnotPropProps {
  x: number;
  surfaceY: number;
  dropYOffset: number;
  scale: number;
  /** 0 = messy tangled knot, 1 = clean Cobalt geometric SolvedCube */
  solveProgress: number;
}

export const ProblemKnotProp: React.FC<ProblemKnotPropProps> = ({
  x,
  surfaceY,
  dropYOffset,
  scale,
  solveProgress,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const s = Math.max(0, Math.min(1, solveProgress));
  const knotOpacity = interpolate(s, [0, 0.55], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cubeOpacity = interpolate(s, [0.35, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const jitterX = knotOpacity > 0.05 ? Math.sin(frame * 0.42) * 2.2 * scale : 0;
  const jitterY = knotOpacity > 0.05 ? Math.cos(frame * 0.37) * 1.6 * scale : 0;

  const baseR = 28 * scale;
  const knotCy = surfaceY - baseR + dropYOffset;

  // Clean Cobalt SolvedCube geometry (sits flush on surfaceY)
  const cubeSize = 54;
  const cubeScale = interpolate(s, [0.35, 0.85, 1], [0.65, 1.08, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  return (
    <g>
      <ContactShadow
        cx={x}
        groundY={surfaceY}
        rx={s > 0.5 ? 34 : baseR * 1.05}
        ry={5}
        elevationPx={Math.abs(dropYOffset)}
      />

      {/* Tangled Chaotic Problem Knot (Act 1-4) */}
      {knotOpacity > 0.01 && (
        <g
          transform={`translate(${(x + jitterX).toFixed(1)}, ${(knotCy + jitterY).toFixed(1)}) scale(${scale.toFixed(3)})`}
          opacity={knotOpacity}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Subtle chaos mass backing */}
          <circle
            cx={0}
            cy={0}
            r={27}
            fill={theme.accentDanger}
            opacity={0.14}
            stroke="none"
          />
          {/* Tangled navy ink outer & inner knot loops */}
          <path
            d="M -25,-6 C -28,-26 12,-30 22,-10 C 32,12 4,30 -16,20 C -34,10 -12,-24 14,-20 C 30,-16 26,18 2,24 C -20,28 -28,2 -8,-14"
            stroke={theme.characterStroke}
            strokeWidth={3.6}
          />
          {/* Dense intersecting center yarn scribbles (navy) */}
          <path
            d="M -22,-16 C -4,14 14,-18 24,10 C 8,22 -14,-6 -2,16 C 12,4 -16,-18 10,-6"
            stroke={theme.characterStroke}
            strokeWidth={3.1}
          />
          {/* Tangled coral chaos loops layered over top */}
          <path
            d="M -18,16 C -30,-8 -6,-32 16,-18 C 34,-6 18,26 -6,22 C -26,18 -18,-18 6,-24 C 24,-28 28,8 10,16"
            stroke={theme.accentDanger}
            strokeWidth={3.2}
          />
          {/* Erratic crossing coral knot core */}
          <path
            d="M -18,4 C -6,-20 14,20 22,-8 C 6,-20 -12,18 12,14 C 0,-12 -22,-4 -4,-18"
            stroke={theme.accentDanger}
            strokeWidth={2.8}
          />
          {/* Stray loose tangled ends sticking out */}
          <path
            d="M -26,-12 C -32,-18 -24,-26 -16,-24 M 25,-14 C 33,-16 34,-4 26,2 M -22,20 C -30,24 -20,30 -12,26"
            stroke={theme.characterStroke}
            strokeWidth={2.5}
          />
          {/* Extra sharp stray tangles as scale escalates */}
          {scale > 1.2 && (
            <path
              d="M -30,-18 L -14,-30 M 26,-24 L 34,-8 M -28,18 L -14,30 M 24,20 L 34,8 M -10,-28 C 2,-36 16,-30 14,-20"
              stroke={theme.accentDanger}
              strokeWidth={2.8}
            />
          )}
        </g>
      )}

      {/* Clean Precision Cobalt SolvedCube (Act 5-7) */}
      {cubeOpacity > 0.01 && (
        <g
          transform={`translate(${x.toFixed(1)}, ${surfaceY.toFixed(1)}) scale(${cubeScale.toFixed(3)})`}
          opacity={cubeOpacity}
        >
          {/* Subtle calm Cobalt radiance halo */}
          <circle
            cx={0}
            cy={-cubeSize / 2}
            r={52}
            fill={theme.accentSuccess}
            opacity={0.11 + 0.03 * Math.sin(frame * 0.12)}
          />
          {/* Crisp isometric-hinted Swiss precision cube resting flush on surfaceY */}
          <rect
            x={-cubeSize / 2}
            y={-cubeSize}
            width={cubeSize}
            height={cubeSize}
            rx={8}
            fill={theme.accentSuccess}
            stroke={theme.characterStroke}
            strokeWidth={3}
          />
          {/* Clean geometric grid cross & check precision mark inside */}
          <line
            x1={-cubeSize / 2 + 8}
            y1={-cubeSize / 2}
            x2={cubeSize / 2 - 8}
            y2={-cubeSize / 2}
            stroke={theme.canvasBg}
            strokeWidth={2}
            opacity={0.35}
          />
          <line
            x1={0}
            y1={-cubeSize + 8}
            x2={0}
            y2={-8}
            stroke={theme.canvasBg}
            strokeWidth={2}
            opacity={0.35}
          />
          <polyline
            points="-12,-28 -3,-18 14,-38"
            fill="none"
            stroke={theme.canvasBg}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
};

// ============================================================================
// 2. NoisyIdeaScraps (Messy coral arcs launched from Loud One -> Center Knot)
// ============================================================================
export interface NoisyIdeaScrapsProps {
  storyFrame: number;
  solveProgress: number;
}

const SCRAP_LAUNCHES: Array<{
  startFrame: number;
  dur: number;
  arcHeight: number;
  kind: "zigzag" | "question" | "scribble";
}> = [
  // Act 1 first wave (active cleanly on QA f160!)
  { startFrame: 135, dur: 44, arcHeight: 90, kind: "zigzag" },
  { startFrame: 152, dur: 46, arcHeight: 120, kind: "question" },
  { startFrame: 174, dur: 44, arcHeight: 75, kind: "scribble" },
  { startFrame: 202, dur: 46, arcHeight: 110, kind: "zigzag" },
  // Act 3 flood wave 1 (f605..f715)
  { startFrame: 605, dur: 42, arcHeight: 105, kind: "zigzag" },
  { startFrame: 622, dur: 44, arcHeight: 135, kind: "question" },
  { startFrame: 640, dur: 42, arcHeight: 82, kind: "scribble" },
  { startFrame: 664, dur: 44, arcHeight: 118, kind: "zigzag" },
  // Act 3 flood wave 2 (f765..f895)
  { startFrame: 765, dur: 42, arcHeight: 112, kind: "question" },
  { startFrame: 790, dur: 42, arcHeight: 92, kind: "scribble" },
  { startFrame: 818, dur: 44, arcHeight: 130, kind: "zigzag" },
  { startFrame: 855, dur: 42, arcHeight: 100, kind: "question" },
];

export const NoisyIdeaScraps: React.FC<NoisyIdeaScrapsProps> = ({
  storyFrame,
  solveProgress,
}) => {
  const theme = useTheme();
  if (solveProgress > 0.25) return null;

  const startX = BOARDROOM_LAYOUT.loudStandX + 34;
  const startY = BOARDROOM_LAYOUT.groundY - 265;
  const endX = BOARDROOM_LAYOUT.tableCenterX;
  const endY = BOARDROOM_LAYOUT.tableSurfaceY - 28;

  return (
    <g>
      {SCRAP_LAUNCHES.map((s, idx) => {
        const rel = storyFrame - s.startFrame;
        if (rel < 0 || rel > s.dur) return null;
        const p = rel / s.dur;
        const x = startX + (endX - startX) * p;
        const y =
          startY +
          (endY - startY) * p -
          Math.sin(p * Math.PI) * s.arcHeight;
        const rot = p * 180 + idx * 25;
        const alpha = interpolate(p, [0, 0.12, 0.85, 1], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

        return (
          <g
            key={idx}
            transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`}
            opacity={alpha}
            stroke={theme.accentDanger}
            fill="none"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {s.kind === "zigzag" && (
              <polyline points="-12,-6 -4,6 4,-6 12,6" />
            )}
            {s.kind === "question" && (
              <>
                <path d="M -5,-8 C -5,-15 7,-15 7,-8 C 7,-2 0,-2 0,3" />
                <circle cx={0} cy={9} r={1.8} fill={theme.accentDanger} stroke="none" />
              </>
            )}
            {s.kind === "scribble" && (
              <path d="M -10,4 C -12,-10 8,-12 10,0 C 12,10 -4,10 -2,-2" />
            )}
          </g>
        );
      })}
    </g>
  );
};

// ============================================================================
// 3. PatternConnectCue (3 crisp dots connected by 1 Cobalt precision line)
// ============================================================================
export interface PatternConnectCueProps {
  x: number;
  y: number;
  progress: number;
}

export const PatternConnectCue: React.FC<PatternConnectCueProps> = ({
  x,
  y,
  progress,
}) => {
  const theme = useTheme();
  if (progress <= 0.01) return null;

  const lineLen = interpolate(progress, [0.15, 0.75], [0, 76], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeOutCubic,
  });

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
      opacity={progress}
    >
      {/* Crisp white-daylight pill halo so cue pops sharply over grid */}
      <rect
        x={-54}
        y={-20}
        width={108}
        height={40}
        rx={20}
        fill={theme.canvasBg}
        stroke={theme.accentSuccess}
        strokeWidth={2.2}
      />
      {/* Connecting Cobalt precision line */}
      <line
        x1={-38}
        y1={0}
        x2={-38 + lineLen}
        y2={0}
        stroke={theme.accentSuccess}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
      {/* 3 clean pattern nodes */}
      <circle cx={-38} cy={0} r={6} fill={theme.accentSuccess} />
      <circle cx={0} cy={0} r={6} fill={theme.accentSuccess} />
      <circle cx={38} cy={0} r={6} fill={theme.accentSuccess} />
    </g>
  );
};

// ============================================================================
// 4. PrecisionSolutionProp (1 clean Cobalt geometric key block)
// ============================================================================
export interface PrecisionSolutionPropProps {
  x: number;
  y: number;
  scale?: number;
}

export const PrecisionSolutionProp: React.FC<PrecisionSolutionPropProps> = ({
  x,
  y,
  scale = 1,
}) => {
  const theme = useTheme();
  const s = 22 * scale;

  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {/* Subtle Cobalt precision glow */}
      <circle cx={0} cy={0} r={s * 0.92} fill={theme.accentSuccess} opacity={0.18} />
      <rect
        x={-s / 2}
        y={-s / 2}
        width={s}
        height={s}
        rx={4}
        fill={theme.accentSuccess}
        stroke={theme.characterStroke}
        strokeWidth={2.5}
      />
      <circle cx={0} cy={0} r={3.5 * scale} fill={theme.canvasBg} />
    </g>
  );
};
