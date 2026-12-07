import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { SoundEngine } from "../../components/audio/SoundEngine";
import { CameraRig } from "../../components/CameraRig";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { SpeechBubble } from "../../components/hud/SpeechBubble";
import { StatusStamp } from "../../components/hud/StatusStamp";
import {
  FloatingDelta,
  MotionLines,
  TapRipple,
} from "../../components/InteractionFX";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";
import { getCameraState } from "./camera";
import {
  DIALOGUE_BUBBLE_SFX_EVENTS,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
  WINNER_STAMP_CUE,
} from "./cues";
import { RailEnvironmentSet } from "./EnvironmentSet";
import {
  FinishFlagBannerProp,
  GoldMinecartProp,
  HypeBatteryProp,
  OverheatSteamProp,
  RollingWhiteboardProp,
} from "./PropsRegistry";
import { computeMindsetRailRaceScene } from "./scenes";
import {
  computeLoopEnvelopes,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  LANE_ORDER,
  RAIL_LAYOUT,
  RAIL_RACE_PHYSICAL_SFX,
  TIMELINE,
  type LaneId,
} from "./timeline";

export const MindsetRailRaceSchema = z.object({
  // Locked to architect_blueprint per permanent AGENTS.md channel style rule!
  themeId: ThemeIdSchema.default("architect_blueprint"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  hookTitle: z.string().default("WHO REACHES THE END?"),
  punchlineLine1: z.string().default("SPEED STARTS THE RACE."),
  punchlineLine2: z.string().default("DISCIPLINE FINISHES IT."),
  bgmSrc: z
    .string()
    .default("audio/music/Aylex - Off Road (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).max(180).default(8),
  bgmVolume: z.number().min(0.25).max(0.6).default(0.44),
  retentionLayerVolume: z.number().min(0).max(0.6).default(0.32),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type MindsetRailRaceProps = z.infer<typeof MindsetRailRaceSchema>;

const MindsetRailRaceInner: React.FC<MindsetRailRaceProps> = ({
  hookTitle,
  punchlineLine1,
  punchlineLine2,
  bgmSrc,
  bgmStartSec,
  bgmVolume,
  retentionLayerVolume,
  enableRetentionLayer,
  enableAudio,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();

  const envelopes = computeLoopEnvelopes(frame);
  const cam = getCameraState(frame);
  const scene = computeMindsetRailRaceScene(frame);

  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.activeOverlayExitOpacity
      : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 8 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  const laneAccent = (id: LaneId): string => {
    if (id === "obsession") return theme.accentDanger;
    if (id === "discipline") return theme.accentSuccess;
    if (id === "motivation") return theme.accentWarm;
    return theme.textMuted;
  };

  // Highlight "END?" inside the bold hook headline in Electric Blueprint Cyan (theme.accentSuccess)
  const upperTitle = hookTitle.toUpperCase();
  const endIdx = upperTitle.indexOf("END");

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* Blueprint Grid Surface Texture (fades to 0% during clean theme.canvasBg loop rest!) */}
      {envelopes.textureFade > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={104} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (4-Lane Blueprint Rail Race, Smooth CameraRig)*/}
      {/* =================================================================== */}
      {envelopes.stageOpacity > 0.004 && (
        <AbsoluteFill style={{ opacity: envelopes.stageOpacity }}>
          <CameraRig
            zoom={cam.zoom}
            panX={cam.panX}
            panY={cam.panY}
            recoilX={cam.recoilX}
            recoilY={cam.recoilY}
            driftAmplitude={cam.driftAmplitude}
          >
            <svg
              width={1080}
              height={1920}
              viewBox="0 0 1080 1920"
              style={{ position: "absolute", inset: 0 }}
            >
              {/* Layer A: 4 Blueprint Rail Bay Cards, Steel Tracks, Milestone Posts, Ruler */}
              <RailEnvironmentSet scene={scene} />

              {/* Layer B & Characters per Lane */}
              {LANE_ORDER.map((id, idx) => {
                const layout = RAIL_LAYOUT.lanes[id];
                const state = scene.lanes[id];
                const accent = laneAccent(id);

                return (
                  <g key={id} opacity={state.laneOpacity}>
                    {/* Lane 3 Prop #2: Rolling Whiteboard grounded cleanly on railGroundY */}
                    {id === "overthinking" && (
                      <RollingWhiteboardProp
                        x={RAIL_LAYOUT.whiteboardX}
                        railGroundY={layout.railGroundY}
                        progress={state.whiteboardProgress}
                        frame={scene.frame}
                      />
                    )}

                    {/* Lane 2 Prop #4: Spring Finish Flag at 100m Gate */}
                    {id === "discipline" && (
                      <FinishFlagBannerProp
                        x={RAIL_LAYOUT.finishGateX}
                        railGroundY={layout.railGroundY}
                        progress={state.finishFlagProgress}
                        frame={scene.frame}
                      />
                    )}

                    {/* Prop #1: Gold-Loaded Minecart with exact rolling wheels on railGroundY */}
                    <GoldMinecartProp
                      centerX={state.cartCenterX}
                      railGroundY={layout.railGroundY}
                      wheelDeg={state.cartWheelDeg}
                      tiltDeg={state.cartTiltDeg}
                      accentColor={accent}
                      jammed={state.cartJammed}
                      frame={scene.frame}
                    />

                    {/* Lane 1 Prop #3A: Obsession Overheat Steam Puffs */}
                    {id === "obsession" && (
                      <OverheatSteamProp
                        x={state.characterX + 22}
                        y={layout.railGroundY - 122}
                        intensity={state.overheatIntensity}
                        frame={scene.frame}
                      />
                    )}

                    {/* Lane 4 Prop #3B: Motivation Physical Hype Battery (cleanly clear of cap & bubble!) */}
                    {id === "motivation" && (
                      <HypeBatteryProp
                        x={state.characterX - 58}
                        y={
                          state.anchorMode === "pelvis"
                            ? layout.railGroundY - 94
                            : layout.railGroundY - 144
                        }
                        pct={state.hypeBatteryPct}
                      />
                    )}

                    {/* Technical Chalk StickmanRig (100% grounded on railGroundY, FK hand-locked!) */}
                    <StickmanRig
                      pose={state.pose}
                      x={state.characterX}
                      y={state.characterY}
                      scale={RAIL_LAYOUT.characterScale}
                      facing={state.facing}
                      anchorMode={state.anchorMode}
                      renderStyle={theme.defaultRenderStyle}
                      accessory={layout.accessory}
                      accentColor={accent}
                      expression={state.expression}
                      headIcon={state.headIcon}
                      headLookTarget={state.headLookTarget}
                      strainLevel={state.strainLevel}
                      actionPulse={state.actionPulse}
                      speakingIntensity={state.speakingIntensity}
                      idleSeed={19 + idx * 13}
                      filterId={`rail-miner-${id}`}
                      renderFrontHandProp={
                        id === "overthinking"
                          ? (hand) => (
                              <line
                                x1={hand.x}
                                y1={hand.y}
                                x2={hand.x + 14}
                                y2={hand.y - 6}
                                stroke={theme.accentSuccess}
                                strokeWidth={4}
                                strokeLinecap="round"
                              />
                            )
                          : undefined
                      }
                    />
                  </g>
                );
              })}

              {/* Tactile InteractionFX: MotionLines, TapRipples & FloatingDeltas */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  {/* Motivation Early Sprint Motion Lines */}
                  <MotionLines
                    x={scene.lanes.motivation.characterX - 54}
                    y={RAIL_LAYOUT.lanes.motivation.railGroundY - 94}
                    triggerFrame={180}
                    angleDeg={0}
                    durationFrames={8}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={scene.lanes.motivation.characterX - 54}
                    y={RAIL_LAYOUT.lanes.motivation.railGroundY - 94}
                    triggerFrame={340}
                    angleDeg={0}
                    durationFrames={8}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Obsession Surge Motion Lines + Crash Axle Jam Ripple */}
                  <MotionLines
                    x={scene.lanes.obsession.characterX - 54}
                    y={RAIL_LAYOUT.lanes.obsession.railGroundY - 88}
                    triggerFrame={860}
                    angleDeg={0}
                    durationFrames={8}
                    tone="danger"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={scene.lanes.obsession.cartCenterX + 28}
                    y={RAIL_LAYOUT.lanes.obsession.railGroundY - 16}
                    triggerFrame={TIMELINE.obsessionCrashFrame}
                    durationFrames={24}
                    tone="danger"
                    maxRadius={48}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Discipline 100m Finish Breakthrough Ripple */}
                  <TapRipple
                    x={RAIL_LAYOUT.finishGateX}
                    y={RAIL_LAYOUT.lanes.discipline.railGroundY - 46}
                    triggerFrame={TIMELINE.disciplineFinishFrame}
                    durationFrames={26}
                    tone="success"
                    maxRadius={56}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* 6 Precision Micro-Delta Popups */}
                  {MICRO_DELTAS.map((d) => (
                    <FloatingDelta
                      key={d.id}
                      text={d.text}
                      x={d.x}
                      y={d.y}
                      triggerFrame={d.triggerFrame}
                      durationFrames={d.durationFrames}
                      tone={d.tone}
                      fontSize={22}
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />
                  ))}
                </>
              )}
            </svg>

            {/* Stage-Locked Conversational SpeechBubbles */}
            {frame < TIMELINE.cleanCanvasStart &&
              SPEECH_BUBBLES.map((b) => (
                <SpeechBubble
                  key={b.id}
                  text={b.text}
                  startFrame={b.startFrame}
                  endFrame={b.endFrame}
                  x={b.x}
                  y={b.y}
                  tailPosition={b.tailPosition}
                  fontSize={21}
                  exitOpacity={envelopes.activeOverlayExitOpacity}
                />
              ))}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD (Hook Header, Earned WINNER Stamp, Watermark)    */}
      {/* =================================================================== */}
      {envelopes.hudOpacity > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.hudOpacity, pointerEvents: "none" }}
        >
          {/* Centered FourMinersBlueprint-Style Bold Hook Headline */}
          <div
            style={{
              position: "absolute",
              top: RAIL_LAYOUT.hookHeaderY - 14,
              left: 60,
              right: 60,
              textAlign: "center",
              fontFamily: FONTS.display,
              fontSize: 64,
              letterSpacing: "0.03em",
              lineHeight: 1.05,
              color: theme.textPrimary,
              textShadow: `0 6px 24px ${theme.contactShadow}`,
            }}
          >
            {endIdx >= 0 ? (
              <>
                {upperTitle.slice(0, endIdx)}
                <span style={{ color: theme.accentSuccess }}>
                  {upperTitle.slice(endIdx)}
                </span>
              </>
            ) : (
              upperTitle
            )}
          </div>

          {/* Earned WINNER StatusStamp cleanly inside Lane 2 left open bay */}
          {frame >= WINNER_STAMP_CUE.triggerFrame &&
            frame < TIMELINE.cleanCanvasStart && (
              <div
                style={{
                  position: "absolute",
                  left: WINNER_STAMP_CUE.x,
                  top: WINNER_STAMP_CUE.y,
                  transform: "scale(0.62)",
                  transformOrigin: "left top",
                  whiteSpace: "nowrap",
                }}
              >
                <StatusStamp
                  text={WINNER_STAMP_CUE.text}
                  subLabel={WINNER_STAMP_CUE.subLabel}
                  triggerFrame={WINNER_STAMP_CUE.triggerFrame}
                  tone="success"
                  rotationDeg={WINNER_STAMP_CUE.rotationDeg}
                  slamSpeed="snappy"
                  exitOpacity={stampExit}
                />
              </div>
            )}

          {/* Subtle Centered Watermark cleanly below 0m..100m ruler (zero overlap during pan!) */}
          <BrandWatermark y={1616} opacity={0.55} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (90.0% -> f1944..f2120, strictly 2 lines)      */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="DISCIPLINE FINISHES IT."
          accent="success"
          shakeIntensity={0}
          offsetY={-20}
          fadeOutStartFrame={TIMELINE.punchlineFadeOutStart}
          fadeOutEndFrame={TIMELINE.punchlineFadeOutEnd}
        />
      )}

      {/* =================================================================== */}
      {/* STUDIO AUDIO: Real Library BGM + Tone.js Retention + 10 SFX + Pops  */}
      {/* =================================================================== */}
      <SoundEngine
        muted={!enableAudio}
        bgm={{
          src: bgmSrc,
          baseVolume: bgmVolume,
          trimBefore: Math.round(bgmStartSec * EPISODE_FPS),
          fadeInFrames: 18,
          fadeOutFrames: 84,
          duckingZones: [
            {
              startFrame: TIMELINE.bgmDuckStart,
              endFrame: EPISODE_TOTAL_FRAMES,
              multiplier: 0.65,
              rampFrames: 18,
            },
          ],
          loop: true,
        }}
        retentionLayer={
          enableRetentionLayer
            ? {
                src: "audio/generated/MindsetRailRaceShort_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[
          ...RAIL_RACE_PHYSICAL_SFX,
          ...DIALOGUE_BUBBLE_SFX_EVENTS,
        ].sort((a, b) => a.frame - b.frame)}
      />
    </AbsoluteFill>
  );
};

export const MindsetRailRaceShort: React.FC<MindsetRailRaceProps> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <MindsetRailRaceInner {...props} />
    </ThemeProvider>
  );
};
