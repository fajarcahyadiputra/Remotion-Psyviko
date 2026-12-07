import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { z } from "zod";
import { zColor } from "@remotion/zod-types";
import { SoundEngine, type SfxEvent } from "../components/audio/SoundEngine";
import { EmotionLines, ImpactRing } from "../components/fx/ActionFX";
import { EnvironmentFX } from "../components/fx/EnvironmentFX";
import { DayCounter } from "../components/hud/DayCounter";
import { MetricCounter } from "../components/hud/MetricCounter";
import { PunchlineOverlay } from "../components/hud/PunchlineOverlay";
import { TwoWaySplit } from "../components/layout/SplitLayout";
import {
  StickmanRig,
  type StickmanExpression,
  type StickmanPose,
} from "../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../lib/theme";
import { beatToFrame, easing, lerp, seededRange } from "../lib/timing";

export const OverthinkerVsDoerSchema = z.object({
  topLabel: z.string().default("DOER"),
  topSublabel: z.string().default("IMPERFECT ACTION"),
  bottomLabel: z.string().default("OVERTHINKER"),
  bottomSublabel: z.string().default("ENDLESS PLANNING"),
  startDay: z.number().int().min(1).default(1),
  endDay: z.number().int().min(2).max(1000).default(100),
  punchlineLine1: z.string().default("IDEAS DON'T ROLL."),
  punchlineLine2: z.string().default("MOTION DOES."),
  doerAccent: zColor().default(COLORS.amber),
  overthinkerAccent: zColor().default(COLORS.coldBlue),
  bpm: z.number().min(60).max(200).default(120),
  musicSeed: z.number().int().min(0).max(9999).default(7),
  bgmStartSec: z.number().min(0).max(180).default(10),
  muteAudio: z.boolean().default(false),
});

export type OverthinkerVsDoerProps = z.infer<typeof OverthinkerVsDoerSchema>;

/**
 * Generates an SVG path for a stone that morphs smoothly from a heavy sharp-cornered
 * square block (roundness = 0) to a smooth rolling sphere (roundness = 1).
 */
const MorphingBoulder: React.FC<{
  cx: number;
  cy: number;
  size: number;
  roundness: number; // 0 = square, 1 = circle
  rotationDeg: number;
  accentColor: string;
  glowIntensity: number;
  chippedDustProgress: number;
}> = ({
  cx,
  cy,
  size,
  roundness,
  rotationDeg,
  accentColor,
  glowIntensity,
  chippedDustProgress,
}) => {
  const half = size / 2;
  const rx = roundness * half;
  const strokeCol =
    roundness > 0.65 ? accentColor : COLORS.textPrimary;

  return (
    <g transform={`translate(${cx}, ${cy}) rotate(${rotationDeg})`}>
      {/* Warm momentum glow once rolling smoothly */}
      {glowIntensity > 0.02 && (
        <circle
          cx={0}
          cy={0}
          r={half + 14}
          fill={accentColor}
          opacity={0.18 * glowIntensity}
        />
      )}

      {/* Main morphing boulder body */}
      <rect
        x={-half}
        y={-half}
        width={size}
        height={size}
        rx={rx}
        ry={rx}
        fill="#141418"
        stroke={strokeCol}
        strokeWidth={8}
        strokeLinejoin="round"
      />

      {/* Inner surface marks so rolling rotation reads clearly */}
      <g
        stroke={roundness > 0.65 ? accentColor : COLORS.textMuted}
        strokeWidth={3.5}
        strokeLinecap="round"
        opacity={0.72}
      >
        <line x1={-half * 0.42} y1={-half * 0.25} x2={half * 0.28} y2={-half * 0.25} />
        <line x1={-half * 0.18} y1={half * 0.28} x2={half * 0.45} y2={half * 0.28} />
        <circle cx={0} cy={0} r={5} fill={strokeCol} stroke="none" />
      </g>

      {/* Subtle corner wear notches during erosion phase (0.12 .. 0.72) */}
      {chippedDustProgress > 0.05 && chippedDustProgress < 0.85 && (
        <g
          stroke={accentColor}
          strokeWidth={2.5}
          strokeLinecap="round"
          opacity={Math.sin(chippedDustProgress * Math.PI) * 0.75}
        >
          <line x1={-half + 6} y1={-half + 14} x2={-half + 16} y2={-half + 6} />
          <line x1={half - 16} y1={-half + 6} x2={half - 6} y2={-half + 16} />
          <line x1={half - 16} y1={half - 6} x2={half - 6} y2={half - 16} />
          <line x1={-half + 6} y1={half - 16} x2={-half + 16} y2={half - 6} />
        </g>
      )}
    </g>
  );
};

/**
 * Top Panel Scene: DOER
 * Pushes a sharp square block that gradually erodes into a smooth amber sphere and rolls freely.
 */
const DoerPanelScene: React.FC<{
  frame: number;
  fps: number;
  dayProgress: number; // 0..1 across Day 1 -> Day 100
  accentColor: string;
}> = ({ frame, fps, dayProgress, accentColor }) => {
  const groundY = 785;
  const t = frame / fps;

  const roundness = interpolate(dayProgress, [0.08, 0.42, 0.72, 1], [0, 0.3, 0.96, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeInOutCubic,
  });

  const distanceMeters = interpolate(
    dayProgress,
    [0, 0.25, 0.55, 0.8, 1],
    [0, 12, 68, 220, 480],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const boulderX = interpolate(dayProgress, [0, 0.35, 0.75, 1], [520, 560, 650, 720], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: easing.easeInOutCubic,
  });

  const boulderSize = 186;
  const boulderRadius = boulderSize / 2;
  const stepBounce =
    (1 - roundness) * Math.abs(Math.sin(t * 4.2)) * 4;
  const boulderY = groundY - boulderRadius - stepBounce;

  const rotationDeg =
    roundness < 0.12
      ? Math.sin(t * 5) * 2.5 * Math.max(0.25, dayProgress * 4)
      : distanceMeters * 4.4;

  const stickmanX = boulderX - boulderRadius - 152 + roundness * 22;

  const strideFreq = lerp(3.4, 8.2, roundness);
  const stridePhase = t * strideFreq;
  const strideSin = Math.sin(stridePhase);
  const strideCos = Math.cos(stridePhase);

  const leanReduction = roundness * 14;
  const strainJitter =
    (1 - roundness) * Math.sin(frame * 0.9) * 1.6;

  const pushPoseOffset: Partial<StickmanPose> = {
    hipOffsetY: 8 - roundness * 12 + Math.abs(strideCos) * (4 + roundness * 5),
    torsoLean: -leanReduction + strainJitter,
    headTilt: -roundness * 12,
    backUpperArm: -18 - roundness * 4 + strideSin * 4,
    backForearm: 2,
    frontUpperArm: -20 - roundness * 4 - strideSin * 4,
    frontForearm: 2,
    backThigh: strideSin * (22 + roundness * 14),
    backShin: -Math.max(0, -strideCos) * (16 + roundness * 14),
    frontThigh: -strideSin * (22 + roundness * 14),
    frontShin: -Math.max(0, strideCos) * (16 + roundness * 14),
  };

  const trackOffset = (distanceMeters * 28) % 90;
  const speedLinesOpacity = interpolate(roundness, [0.55, 0.95], [0, 0.72], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Active friction sparks right from Frame 0 (zero static waiting frames)
  const sparksOpacity = interpolate(
    dayProgress,
    [0, 0.2, 0.72, 0.92],
    [0.55, 0.95, 0.85, 0.25],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const doerExpression: StickmanExpression =
    roundness > 0.7 ? "relieved" : roundness > 0.32 ? "neutral" : "angry";

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <EnvironmentFX
        mode="sparks"
        count={22}
        width={1080}
        height={905}
        originX={boulderX - boulderRadius * 0.35}
        originY={groundY - 6}
        accent={accentColor}
        opacity={sparksOpacity}
        seed={42}
      />

      <svg
        width={1080}
        height={905}
        viewBox="0 0 1080 905"
        style={{ position: "absolute", inset: 0 }}
      >
        <line
          x1={80}
          y1={groundY}
          x2={930}
          y2={groundY}
          stroke={COLORS.borderSubtle}
          strokeWidth={4}
          strokeLinecap="round"
        />

        {Array.from({ length: 10 }, (_, idx) => {
          const tx = 95 + idx * 90 - trackOffset;
          if (tx < 84 || tx > 926) return null;
          return (
            <line
              key={idx}
              x1={tx}
              y1={groundY + 6}
              x2={tx - 10}
              y2={groundY + 18}
              stroke={roundness > 0.65 ? accentColor : COLORS.textDim}
              strokeWidth={3}
              strokeLinecap="round"
              opacity={roundness > 0.65 ? 0.55 : 0.45}
            />
          );
        })}

        {speedLinesOpacity > 0.02 && (
          <g
            stroke={accentColor}
            strokeWidth={3.5}
            strokeLinecap="round"
            opacity={speedLinesOpacity}
          >
            {[0, 1, 2, 3].map((i) => {
              const ly = groundY - 245 + i * 56;
              const phase = (frame * 14 + i * 110) % 240;
              const lx = stickmanX - 80 - phase;
              const len = 46 + seededRange(i + 80, 14, 48);
              return (
                <line
                  key={i}
                  x1={Math.max(84, lx - len)}
                  y1={ly}
                  x2={Math.max(84, lx)}
                  y2={ly}
                  opacity={1 - phase / 240}
                />
              );
            })}
          </g>
        )}

        {/* Motion trail afterimage rings when boulder rolls freely */}
        {roundness > 0.62 && (
          <g opacity={interpolate(roundness, [0.62, 1], [0, 0.35], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}>
            <circle
              cx={boulderX - 28}
              cy={boulderY}
              r={boulderRadius - 4}
              fill="none"
              stroke={accentColor}
              strokeWidth={3}
              strokeDasharray="16 14"
            />
            <circle
              cx={boulderX - 58}
              cy={boulderY}
              r={boulderRadius - 10}
              fill="none"
              stroke={accentColor}
              strokeWidth={2}
              opacity={0.45}
            />
          </g>
        )}

        <StickmanRig
          pose="pushing"
          poseOffset={pushPoseOffset}
          x={stickmanX}
          y={groundY}
          scale={1.34}
          facing="right"
          strokeColor={COLORS.textPrimary}
          accent={accentColor}
          auraIntensity={interpolate(roundness, [0.45, 1], [0, 0.85], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
          expression={doerExpression}
          idleSeed={2}
          filterId="doer-aura"
        />

        {/* Effort / Breakthrough micro-cues near Doer's head */}
        <EmotionLines
          frame={frame}
          x={stickmanX + 90}
          y={groundY - 265}
          kind={roundness > 0.68 ? "spark" : "effort"}
          accent={accentColor}
          opacity={roundness > 0.68 ? 0.9 : 0.78}
        />

        {/* Breakthrough Shockwave when stone finishes rounding */}
        <ImpactRing
          frame={frame}
          triggerFrame={450}
          x={boulderX}
          y={boulderY}
          accent={accentColor}
          maxRadius={135}
          durationFrames={26}
          rayCount={8}
        />

        <MorphingBoulder
          cx={boulderX}
          cy={boulderY}
          size={boulderSize}
          roundness={roundness}
          rotationDeg={rotationDeg}
          accentColor={accentColor}
          glowIntensity={interpolate(roundness, [0.55, 1], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })}
          chippedDustProgress={dayProgress}
        />
      </svg>
    </div>
  );
};

/**
 * Bottom Panel Scene: OVERTHINKER
 * Paces anxiously in front of an increasingly cluttered flowchart blackboard while
 * his identical square block remains completely untouched (0M progress).
 */
const OverthinkerPanelScene: React.FC<{
  frame: number;
  fps: number;
  dayProgress: number;
  accentColor: string;
}> = ({ frame, fps, dayProgress, accentColor }) => {
  const groundY = 665;
  const t = frame / fps;

  const pacePeriod = 2.6;
  const paceWave = Math.sin((t * Math.PI) / pacePeriod);
  const paceCos = Math.cos((t * Math.PI) / pacePeriod);
  const stickmanX = 415 + paceWave * 74;
  const facing: "right" | "left" = paceCos >= 0 ? "right" : "left";

  const walkSpeed = Math.abs(paceCos);
  const walkSin = Math.sin(t * 7.5) * walkSpeed;
  const thinkPoseOffset: Partial<StickmanPose> = {
    hipOffsetY: Math.abs(Math.cos(t * 7.5)) * 4 * walkSpeed,
    headTilt: 8 + Math.sin(t * 2.2) * 4,
    backThigh: walkSin * 24,
    frontThigh: -walkSin * 24,
    backShin: -Math.max(0, -walkSin) * 16,
    frontShin: -Math.max(0, walkSin) * 16,
  };

  const boardX = 562;
  const boardY = 178;
  const boardW = 358; // right edge = 920 (respects right >= 150px!)
  const boardH = 342;

  const diagramSteps = Math.floor(dayProgress * 12);
  const thinkerExpression: StickmanExpression =
    dayProgress > 0.72 ? "panicked" : dayProgress > 0.35 ? "annoyed" : "deadpan";

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <svg
        width={1080}
        height={1015}
        viewBox="0 0 1080 1015"
        style={{ position: "absolute", inset: 0 }}
      >
        <line
          x1={80}
          y1={groundY}
          x2={930}
          y2={groundY}
          stroke={COLORS.borderSubtle}
          strokeWidth={4}
          strokeLinecap="round"
        />

        {/* Blackboard / Flowchart Stand on Right */}
        <g>
          {/* Stand legs */}
          <line
            x1={boardX + 42}
            y1={boardY + boardH}
            x2={boardX + 22}
            y2={groundY}
            stroke={COLORS.textDim}
            strokeWidth={6}
            strokeLinecap="round"
          />
          <line
            x1={boardX + boardW - 42}
            y1={boardY + boardH}
            x2={boardX + boardW - 22}
            y2={groundY}
            stroke={COLORS.textDim}
            strokeWidth={6}
            strokeLinecap="round"
          />

          {/* Board Frame */}
          <rect
            x={boardX}
            y={boardY}
            width={boardW}
            height={boardH}
            rx={10}
            fill="#0B1120"
            stroke={`${accentColor}99`}
            strokeWidth={4}
          />

          {/* Board Header */}
          <text
            x={boardX + 20}
            y={boardY + 34}
            fill={accentColor}
            fontFamily={FONTS.hud}
            fontSize={16}
            fontWeight={800}
            letterSpacing="2"
          >
            OPTIMAL PLAN v{Math.max(1, Math.round(dayProgress * 47))}
          </text>
          <line
            x1={boardX + 18}
            y1={boardY + 46}
            x2={boardX + boardW - 18}
            y2={boardY + 46}
            stroke={`${accentColor}44`}
            strokeWidth={2}
          />

          {/* Complex procedural diagrams accumulating on board */}
          <g
            stroke={COLORS.textPrimary}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={0.82}
          >
            {/* Node A */}
            <rect x={boardX + 24} y={boardY + 66} width={64} height={32} rx={4} />
            {/* Arrow A -> B */}
            {diagramSteps >= 1 && (
              <path d={`M ${boardX + 88} ${boardY + 82} L ${boardX + 128} ${boardY + 82}`} />
            )}
            {/* Node B */}
            {diagramSteps >= 2 && (
              <rect
                x={boardX + 128}
                y={boardY + 66}
                width={68}
                height={32}
                rx={4}
                stroke={accentColor}
              />
            )}
            {/* Arrow B -> Diamond */}
            {diagramSteps >= 3 && (
              <path d={`M ${boardX + 196} ${boardY + 82} L ${boardX + 236} ${boardY + 82}`} />
            )}
            {/* Decision Diamond */}
            {diagramSteps >= 4 && (
              <polygon
                points={`${boardX + 266},${boardY + 58} ${boardX + 298},${boardY + 82} ${boardX + 266},${boardY + 106} ${boardX + 234},${boardY + 82}`}
              />
            )}
            {/* Endless feedback loop back to start */}
            {diagramSteps >= 5 && (
              <path
                d={`M ${boardX + 266} ${boardY + 106} L ${boardX + 266} ${boardY + 146} L ${boardX + 56} ${boardY + 146} L ${boardX + 56} ${boardY + 98}`}
                stroke={accentColor}
                strokeDasharray="6 5"
              />
            )}
            {/* Confusing sine/probability graph */}
            {diagramSteps >= 6 && (
              <g>
                <line
                  x1={boardX + 24}
                  y1={boardY + 234}
                  x2={boardX + 168}
                  y2={boardY + 234}
                  stroke={COLORS.textMuted}
                />
                <line
                  x1={boardX + 24}
                  y1={boardY + 172}
                  x2={boardX + 24}
                  y2={boardY + 234}
                  stroke={COLORS.textMuted}
                />
                <path
                  d={`M ${boardX + 26} ${boardY + 225} Q ${boardX + 60} ${boardY + 175} ${boardX + 94} ${boardY + 208} T ${boardX + 164} ${boardY + 186}`}
                  stroke={accentColor}
                  strokeWidth={3}
                />
              </g>
            )}
            {/* Spiderweb of extra boxes & question marks */}
            {diagramSteps >= 7 && (
              <circle
                cx={boardX + 238}
                cy={boardY + 206}
                r={34}
                strokeDasharray="5 5"
                stroke={COLORS.textMuted}
              />
            )}
            {diagramSteps >= 8 && (
              <path
                d={`M ${boardX + 164} ${boardY + 186} L ${boardX + 208} ${boardY + 196} M ${boardX + 238} ${boardY + 172} L ${boardX + 266} ${boardY + 146}`}
                stroke={COLORS.textMuted}
              />
            )}
            {diagramSteps >= 9 && (
              <text
                x={boardX + 228}
                y={boardY + 218}
                fill={accentColor}
                stroke="none"
                fontFamily={FONTS.display}
                fontSize={36}
              >
                ?
              </text>
            )}
            {diagramSteps >= 10 && (
              <text
                x={boardX + 28}
                y={boardY + 294}
                fill={COLORS.textMuted}
                stroke="none"
                fontFamily={FONTS.hud}
                fontSize={15}
                fontWeight={700}
              >
                RISK = ∞   |   START = TOMORROW
              </text>
            )}
          </g>
        </g>

        {/* Untouched Square Block on Left (+20% bigger, respects left >= 80px) */}
        <g>
          <rect
            x={92}
            y={groundY - 186}
            width={186}
            height={186}
            rx={0}
            fill="#11131A"
            stroke={COLORS.textMuted}
            strokeWidth={7}
          />
          <line
            x1={130}
            y1={groundY - 134}
            x2={228}
            y2={groundY - 134}
            stroke={COLORS.textDim}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <line
            x1={146}
            y1={groundY - 62}
            x2={242}
            y2={groundY - 62}
            stroke={COLORS.textDim}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        </g>

        {/* Floating Thought Cloud / Overthinking Loop above Stickman */}
        <g
          transform={`translate(${stickmanX + (facing === "right" ? 18 : -18)}, ${
            groundY - 332 + Math.sin(t * 3.5) * 6
          })`}
          opacity={0.88}
        >
          <circle cx={-12} cy={22} r={4} fill={accentColor} opacity={0.6} />
          <circle cx={-2} cy={10} r={6} fill={accentColor} opacity={0.75} />
          <g
            transform={`rotate(${frame * 1.4})`}
            stroke={accentColor}
            strokeWidth={2.5}
            fill="none"
          >
            <circle cx={0} cy={-16} r={18} strokeDasharray="20 10" />
          </g>
          <text
            x={0}
            y={-9}
            textAnchor="middle"
            fill={COLORS.textPrimary}
            fontFamily={FONTS.display}
            fontSize={24}
          >
            ?
          </text>
        </g>

        {/* Pacing Overthinker Stickman — alternates thinking & pointing anxiously at board */}
        <StickmanRig
          pose="thinking"
          blendToPose="pointing"
          blendFactor={
            facing === "right"
              ? interpolate(Math.sin(t * 1.9), [0.3, 0.85], [0, 0.85], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })
              : 0
          }
          poseOffset={thinkPoseOffset}
          x={stickmanX}
          y={groundY}
          scale={1.34}
          facing={facing}
          strokeColor={COLORS.textPrimary}
          accent={accentColor}
          auraIntensity={0.42}
          expression={thinkerExpression}
          idleSeed={5}
          filterId="overthinker-aura"
        />

        {/* Anxious sweat drop when Overthinker's plan spirals out of control */}
        <EmotionLines
          frame={frame}
          x={stickmanX + (facing === "right" ? -34 : 34)}
          y={groundY - 270}
          kind="sweat"
          opacity={dayProgress > 0.45 ? 0.9 : 0}
        />
      </svg>
    </div>
  );
};

export const OverthinkerVsDoerDemo: React.FC<OverthinkerVsDoerProps> = ({
  topLabel,
  bottomLabel,
  startDay,
  endDay,
  punchlineLine1,
  punchlineLine2,
  doerAccent,
  overthinkerAccent,
  bpm,
  musicSeed,
  bgmStartSec,
  muteAudio,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Beat-grid aligned key moments (at 120 BPM, 60 fps: 1 beat = 30 frames)
  const counterStartFrame = beatToFrame(1, bpm, fps); // 0.5s (f30)
  const counterEndFrame = beatToFrame(23, bpm, fps); // 11.5s (f690)
  const dropFrame = beatToFrame(24, bpm, fps); // 12.0s (f720)

  const dayProgress = interpolate(
    frame,
    [counterStartFrame, counterEndFrame],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  // Build deterministic on-beat SFX event timeline
  const sfxEvents = React.useMemo<SfxEvent[]>(() => {
    const list: SfxEvent[] = [
      // Initial split-screen reveal whoosh
      { frame: 4, type: "whoosh", volume: 0.48 },
    ];

    // Rhythmic tactile counter ticks synced to beat subdivisions from Day 1 -> Day 100
    // Gentle musical pitch rise across the journey without fatiguing the ear
    for (let b = 1; b <= 22; b += 0.5) {
      const f = beatToFrame(b, bpm, fps);
      const stepProgress = (b - 1) / 21;
      const isDownbeat = Math.abs(b - Math.round(b)) < 0.01;
      list.push({
        frame: f,
        type: "tick",
        volume: (isDownbeat ? 0.24 : 0.16) + stepProgress * 0.08,
        playbackRate: Number((0.96 + stepProgress * 0.12).toFixed(3)),
      });
    }

    // Silky breakthrough whoosh when Doer boulder finishes rounding (~beat 15)
    list.push({
      frame: beatToFrame(15, bpm, fps),
      type: "whoosh",
      volume: 0.42,
      playbackRate: 1.05,
    });

    // Warm heartbeat pulse during the pre-drop tension breath (11.25s)
    list.push({
      frame: beatToFrame(22.5, bpm, fps),
      type: "heartbeat",
      volume: 0.56,
      durationInFrames: 44,
    });

    // Climax beat-drop cinema boom right at 12.0s (beat 24)
    list.push({
      frame: dropFrame,
      type: "impact",
      volume: 0.84,
    });

    return list;
  }, [bpm, fps, counterEndFrame, dropFrame]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
      {/* Audio Layer: Random BGM from public/audio/music/ + frame-synced warm stereo SFX */}
      <SoundEngine
        muted={muteAudio}
        events={sfxEvents}
        bgm={{
          randomFromLibrary: true,
          musicSeed,
          trimBefore: Math.round(bgmStartSec * fps),
          baseVolume: 0.48,
          fadeInFrames: 30,
          fadeOutFrames: 42,
          duckingZones: [
            {
              startFrame: counterEndFrame - 6,
              endFrame: dropFrame,
              multiplier: 0.25,
              rampFrames: 8,
            },
          ],
        }}
      />

      {/* Two-Way Archetype Comparison Stage — Simplified Mobile HUD + Frame 0 Active */}
      <TwoWaySplit
        dividerRevealFrame={-1}
        top={{
          label: topLabel,
          accent: doerAccent,
          bgColor: COLORS.bgBlack,
          spotlightOpacity: interpolate(dayProgress, [0, 1], [0.1, 0.22]),
          rightHud: (
            <MetricCounter
              mode="reps"
              value={Math.round(
                interpolate(
                  dayProgress,
                  [0, 0.25, 0.55, 0.8, 1],
                  [0, 12, 68, 220, 480],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                )
              )}
              unit="M"
              accent={dayProgress > 0.55 ? doerAccent : COLORS.textPrimary}
            />
          ),
          content: (
            <DoerPanelScene
              frame={frame}
              fps={fps}
              dayProgress={dayProgress}
              accentColor={doerAccent}
            />
          ),
        }}
        bottom={{
          label: bottomLabel,
          accent: overthinkerAccent,
          bgColor: COLORS.bgSlate,
          spotlightOpacity: 0.13,
          rightHud: (
            <MetricCounter
              mode="reps"
              value={0}
              unit="M"
              accent={COLORS.textMuted}
            />
          ),
          content: (
            <OverthinkerPanelScene
              frame={frame}
              fps={fps}
              dayProgress={dayProgress}
              accentColor={overthinkerAccent}
            />
          ),
        }}
        centerHud={
          <DayCounter
            startDay={startDay}
            endDay={endDay}
            startFrame={counterStartFrame}
            endFrame={counterEndFrame}
            accent={doerAccent}
          />
        }
      />

      {/* Climax Punchline Overlay (12s -> 15s) */}
      <PunchlineOverlay
        triggerFrame={dropFrame}
        kicker={`DAY ${endDay}`}
        line1={punchlineLine1}
        line2={punchlineLine2}
        accent={doerAccent}
        backdropOpacity={0.9}
        shakeIntensity={10}
      />
    </AbsoluteFill>
  );
};
