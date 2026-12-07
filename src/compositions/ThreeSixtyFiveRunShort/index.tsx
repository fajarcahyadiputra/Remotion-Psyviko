import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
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
import { ContactShadow } from "../../components/RoomEnvironment";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { getCameraState } from "./camera";
import {
  DIALOGUE_BUBBLE_SFX_EVENTS,
  MICRO_DELTAS,
  RELENTLESS_STAMP_CUE,
  SPEECH_BUBBLES,
} from "./cues";
import { CityEnvironmentSet } from "./EnvironmentSet";
import {
  AnkleTapeWrap,
  DisciplineGoalCheckpointProp,
  MileCounterBadge,
  MotivationQuitBenchProp,
  ObsessionObstacleProp,
  OverheadHullBoat,
  RainPuddleSplashProp,
  WeatherParticleLayer,
} from "./PropsRegistry";
import { computeThreeSixtyFiveRunScene } from "./scenes";
import type { ThreeSixtyFiveRunProps } from "./schema";
import {
  computeLoopEnvelopes,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  RUN_LAYOUT,
  THREE_SIXTY_FIVE_PHYSICAL_SFX,
  TIMELINE,
  TRACK_ORDER,
  type TrackId,
} from "./timeline";

const MILESTONE_LABELS = ["DAY 1", "DAY 30", "DAY 100", "DAY 365"] as const;

const ThreeSixtyFiveRunShortInner: React.FC<ThreeSixtyFiveRunProps> = ({
  punchlineLine1,
  punchlineLine2,
  randomBgm,
  musicSeed,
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
  const scene = computeThreeSixtyFiveRunScene(frame);

  const trackAccent = (id: TrackId): string => {
    if (id === "motivation") return theme.accentWarm;
    if (id === "discipline") return theme.accentInfo;
    return theme.accentDanger;
  };

  const stampExit =
    frame < TIMELINE.cleanCanvasStart ? envelopes.activeOverlayExitOpacity : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  const headerText = scene.phase.headerText;
  const youIdx = headerText.indexOf("YOU?");

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* Blueprint Grid Surface Texture (fades strictly to 0% during clean rest f=2198..2214) */}
      {envelopes.textureFade > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={365} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (3 Wide 382px City Running Tracks + Props)    */}
      {/* Zoom-immune clip strictly below Fixed Top HUD (y >= 266)            */}
      {/* =================================================================== */}
      {envelopes.stageOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.stageOpacity,
            clipPath: `inset(${RUN_LAYOUT.stageClipTopY}px 0px 0px 0px)`,
          }}
        >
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
              {/* Layer A: 3 Cinema-Grade Parallax Architectural Cityscape Cards */}
              <CityEnvironmentSet scene={scene} />

              {/* Layer B: Per-Track Telemetry Badges, Contextual Props & Grounded Runners */}
              {TRACK_ORDER.map((id, idx) => {
                const layout = RUN_LAYOUT.tracks[id];
                const t = scene.tracks[id];
                const accent = trackAccent(id);

                return (
                  <g key={`track-actor-${id}`}>
                    {/* Hero Prop #1: Telemetry Mile Counter Badge (tabular-nums) */}
                    <MileCounterBadge
                      trackId={id}
                      miles={t.miles}
                      statusTag={t.statusTag}
                      opacity={t.trackOpacity}
                    />

                    <g opacity={t.trackOpacity}>
                      {/* Track 1 Story Prop: Park Bench + Dropped Orange Cap when Motivation Quits */}
                      {id === "motivation" && t.benchVisible && (
                        <MotivationQuitBenchProp
                          benchX={t.benchX}
                          hipY={t.hip.y}
                          roadY={layout.roadGroundY}
                          showDroppedCap={!t.wearAccessory}
                          opacity={1}
                        />
                      )}

                      {/* Track 2 Story Prop: Cyan Daily Goal Checkpoint Arch */}
                      {id === "discipline" && t.checkpointVisible && (
                        <DisciplineGoalCheckpointProp
                          x={t.checkpointX}
                          roadY={layout.roadGroundY}
                          label={t.checkpointLabel}
                          opacity={1}
                        />
                      )}

                      {/* Track 3 Story Prop: Day 30 Cracked Concrete Curb Obstacle */}
                      {id === "obsession" && t.obstacleVisible && (
                        <ObsessionObstacleProp
                          x={t.obstacleX}
                          roadY={layout.roadGroundY}
                          opacity={1}
                        />
                      )}

                      {/* Track 3 Story Prop: Day 100 Rainstorm Hydroplane Splash */}
                      {id === "obsession" && t.puddleSplashProgress > 0.01 && (
                        <RainPuddleSplashProp
                          x={t.charX + 18}
                          roadY={layout.roadGroundY}
                          progress={t.puddleSplashProgress}
                          opacity={1}
                        />
                      )}

                      {/* Dynamic Grounded ContactShadow */}
                      <ContactShadow
                        cx={t.charX}
                        groundY={layout.roadGroundY}
                        rx={t.speed > 0 ? 32 : 36}
                        ry={5.6}
                      />

                      {/* Subtle Kinetic Draft Streaks behind Obsession during high-speed surges */}
                      {id === "obsession" && t.speed > 1.25 && (
                        <g opacity={0.34}>
                          {[0, 1, 2].map((si) => {
                            const sy = t.charY - 122 + si * 28;
                            const len = 34 + ((frame * 3 + si * 19) % 24);
                            return (
                              <line
                                key={`draft-${si}`}
                                x1={t.charX - 42 - si * 8}
                                y1={sy}
                                x2={t.charX - 42 - si * 8 - len}
                                y2={sy}
                                stroke={theme.accentDanger}
                                strokeWidth={2.2}
                                strokeLinecap="round"
                              />
                            );
                          })}
                        </g>
                      )}

                      {/* Expressive Scale-0.84 Technical Chalk StickmanRig */}
                      <StickmanRig
                        pose={t.pose}
                        x={t.charX}
                        y={t.charY}
                        scale={RUN_LAYOUT.characterScale}
                        facing="right"
                        anchorMode="ground"
                        renderStyle={theme.defaultRenderStyle}
                        accessory={t.wearAccessory ? layout.accessory : "none"}
                        accentColor={accent}
                        hideContactShadow={true}
                        filterId={`runner-${id}`}
                        expression={t.expression}
                        headIcon={t.headIcon}
                        headLookTarget={t.headLookTarget}
                        strainLevel={t.strainLevel}
                        actionPulse={t.actionPulse}
                        speakingIntensity={t.speakingIntensity}
                        idleSeed={19 + idx * 23}
                      />

                      {/* Hero Prop #2: Obsession Ankle Strain Pulse & Athletic Tape Wrap */}
                      {id === "obsession" && (
                        <AnkleTapeWrap
                          frontAnkle={t.frontAnkle}
                          backAnkle={t.backAnkle}
                          frontHand={t.frontHand}
                          strainPulse={t.ankleStrainPulse}
                          tapeProgress={t.ankleTapeProgress}
                          holdingTapeRoll={t.holdingTapeRoll}
                          opacity={1}
                        />
                      )}

                      {/* Hero Prop #3: Iconic Heavy Boat Hull (Ground -> Hoist -> Overhead Sprint) */}
                      {id === "obsession" && t.boatVisible && (
                        <OverheadHullBoat
                          x={t.boatX}
                          keelY={t.boatY}
                          tiltDeg={t.boatTiltDeg}
                          isCarriedOverhead={
                            !t.boatOnGround && t.boatHoistProgress >= 0.95
                          }
                          opacity={1}
                        />
                      )}
                    </g>
                  </g>
                );
              })}

              {/* Hero Prop #4: Multi-Depth Weather Particles (Day 100 Rain & Day 365 Blizzard) */}
              <WeatherParticleLayer
                rainIntensity={scene.rainIntensity}
                blizzardIntensity={scene.blizzardIntensity}
              />

              {/* InteractionFX: Impact Ripples, Speed Lines & Micro-Deltas */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  {/* Act 1 Obsession Early Sprint MotionLines */}
                  <MotionLines
                    x={476}
                    y={1395}
                    triggerFrame={95}
                    angleDeg={0}
                    durationFrames={6}
                    tone="danger"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Day 30 Stumble Concrete Impact Ripple */}
                  <TapRipple
                    x={scene.tracks.obsession.charX + 20}
                    y={RUN_LAYOUT.tracks.obsession.roadGroundY}
                    triggerFrame={TIMELINE.obsessionDay30StumbleFrame}
                    durationFrames={22}
                    tone="danger"
                    maxRadius={48}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Day 100 Rain Collapse Splash Ripple */}
                  <TapRipple
                    x={scene.tracks.obsession.charX + 16}
                    y={RUN_LAYOUT.tracks.obsession.roadGroundY}
                    triggerFrame={TIMELINE.obsessionDay100FallFrame}
                    durationFrames={24}
                    tone="info"
                    maxRadius={52}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Day 365 Tape Pull Tightening Ripple */}
                  <TapRipple
                    x={scene.tracks.obsession.frontAnkle.x}
                    y={scene.tracks.obsession.frontAnkle.y}
                    triggerFrame={TIMELINE.obsessionTapeSnapFrame}
                    durationFrames={20}
                    tone="danger"
                    maxRadius={38}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 5 Overhead Boat Hoist Vertical MotionLines + Lock Ripple */}
                  <MotionLines
                    x={scene.tracks.obsession.charX}
                    y={1318}
                    triggerFrame={TIMELINE.boatHoistLockFrame}
                    angleDeg={-90}
                    durationFrames={6}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={scene.tracks.obsession.boatX}
                    y={scene.tracks.obsession.boatY}
                    triggerFrame={TIMELINE.boatHoistLockFrame}
                    durationFrames={24}
                    tone="warm"
                    maxRadius={56}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Decoupled FloatingDelta Micro-Cues */}
                  {MICRO_DELTAS.map((d) => (
                    <FloatingDelta
                      key={d.id}
                      text={d.text}
                      x={d.x}
                      y={d.y}
                      triggerFrame={d.triggerFrame}
                      durationFrames={d.durationFrames}
                      tone={d.tone}
                      fontSize={24}
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />
                  ))}
                </>
              )}
            </svg>

            {/* Stage-Locked Dynamic Head-Tracked SpeechBubbles (6 bubbles, 0 overlap) */}
            {frame < TIMELINE.cleanCanvasStart &&
              SPEECH_BUBBLES.map((b) => {
                const track = scene.tracks[b.speaker];
                const layout = RUN_LAYOUT.tracks[b.speaker];
                const safeX = Math.max(
                  420,
                  Math.min(820, track.head.x + b.offsetX)
                );
                const safeY = Math.max(
                  layout.cardTopY + 56,
                  Math.min(layout.roadGroundY - 64, track.head.y + b.offsetY)
                );
                return (
                  <SpeechBubble
                    key={b.id}
                    text={b.text}
                    x={safeX}
                    y={safeY}
                    startFrame={b.startFrame}
                    endFrame={b.endFrame}
                    tailPosition={b.tailPosition}
                    fontSize={b.fontSize ?? 21}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                );
              })}

            {/* Earned Act 5 StatusStamp ("RELENTLESS") — single crisp line in Track 3 open right sky */}
            {stampExit > 0.005 && (
              <div
                style={{
                  position: "absolute",
                  left: RELENTLESS_STAMP_CUE.x,
                  top: RELENTLESS_STAMP_CUE.y,
                  width: "max-content",
                  whiteSpace: "nowrap",
                  transform: "scale(0.44)",
                  transformOrigin: "left top",
                  pointerEvents: "none",
                  zIndex: 38,
                }}
              >
                <StatusStamp
                  text={RELENTLESS_STAMP_CUE.text}
                  subLabel={RELENTLESS_STAMP_CUE.subLabel}
                  triggerFrame={RELENTLESS_STAMP_CUE.triggerFrame}
                  tone="danger"
                  rotationDeg={RELENTLESS_STAMP_CUE.rotationDeg}
                  slamSpeed="snappy"
                  exitOpacity={stampExit}
                />
              </div>
            )}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED TOP HUD LAYER (Watermark + Day Phase + Progress Bar) */}
      {/* =================================================================== */}
      {envelopes.hudOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.hudOpacity,
            pointerEvents: "none",
            zIndex: 48,
          }}
        >
          {/* Centered Brand Watermark cleanly inside upper safe margin */}
          <BrandWatermark
            y={RUN_LAYOUT.watermarkY}
            opacity={0.38 * envelopes.hudOpacity}
          />

          {/* Bold Architectural Phase Header (DAY 1 -> 30 -> 100 -> 365 -> WHICH ONE ARE YOU?) */}
          <div
            style={{
              position: "absolute",
              top: RUN_LAYOUT.phaseHeaderY,
              left: 60,
              width: 960,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              transform: `scale(${(1 + scene.dayFlipPulse * 0.06).toFixed(3)})`,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: scene.phase.id === "final" ? 66 : 78,
                letterSpacing: "0.05em",
                lineHeight: 1.0,
                color: theme.textPrimary,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                fontVariantNumeric: "tabular-nums",
                textShadow: `0 6px 20px ${theme.contactShadow}`,
              }}
            >
              {youIdx >= 0 ? (
                <>
                  {headerText.slice(0, youIdx)}
                  <span style={{ color: theme.accentDanger }}>YOU?</span>
                </>
              ) : (
                <>
                  {headerText.split(" ")[0]}{" "}
                  <span
                    style={{
                      color:
                        scene.phase.activeStep >= 4
                          ? theme.accentDanger
                          : theme.accentSuccess,
                    }}
                  >
                    {headerText.split(" ")[1]}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* 4-Milestone Blueprint Timeline Bar with Live Animated Fill Line */}
          <div
            style={{
              position: "absolute",
              top: RUN_LAYOUT.milestoneBarY,
              left: 76,
              width: 928,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div
              style={{
                position: "relative",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "9px 22px",
                borderRadius: 9999,
                backgroundColor: theme.hudBg,
                border: `1.5px solid ${theme.hudBorder}`,
                boxSizing: "border-box",
                overflow: "hidden",
              }}
            >
              {/* Subtle live timeline progress bar along bottom edge of pill */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: 0,
                  height: 3,
                  width: `${(scene.phase.progressPct * 100).toFixed(1)}%`,
                  backgroundColor:
                    scene.phase.activeStep >= 4
                      ? theme.accentDanger
                      : theme.accentSuccess,
                }}
              />
              {MILESTONE_LABELS.map((label, i) => {
                const step = i + 1;
                const isReached = step <= scene.phase.activeStep;
                const isCurrent = step === scene.phase.activeStep;
                const pillColor =
                  step === 4 && isReached
                    ? theme.accentDanger
                    : isReached
                      ? theme.accentSuccess
                      : theme.textMuted;
                return (
                  <div
                    key={label}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      opacity: isReached ? 1 : 0.42,
                    }}
                  >
                    <span
                      style={{
                        width: isCurrent ? 11 : 8,
                        height: isCurrent ? 11 : 8,
                        borderRadius: "9999px",
                        backgroundColor: pillColor,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: FONTS.hud,
                        fontSize: 16,
                        fontWeight: 900,
                        letterSpacing: "0.1em",
                        color: isCurrent ? theme.textPrimary : pillColor,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (90.5% -> f=2010..2174, strictly 2 lines)      */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="OBSESSION"
          accent="danger"
          shakeIntensity={0}
          offsetY={-20}
          fadeOutStartFrame={TIMELINE.punchlineFadeOutStart}
          fadeOutEndFrame={TIMELINE.punchlineFadeOutEnd}
        />
      )}

      {/* =================================================================== */}
      {/* STUDIO AUDIO: Random Library BGM + Tone.js Retention + Physical/UI  */}
      {/* =================================================================== */}
      <SoundEngine
        muted={!enableAudio}
        bgm={{
          src: bgmSrc,
          randomFromLibrary: randomBgm,
          musicSeed,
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
                src: "audio/generated/ThreeSixtyFiveRunShort_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[
          ...THREE_SIXTY_FIVE_PHYSICAL_SFX,
          ...DIALOGUE_BUBBLE_SFX_EVENTS,
        ].sort((a, b) => a.frame - b.frame)}
      />
    </AbsoluteFill>
  );
};

export const ThreeSixtyFiveRunShort: React.FC<ThreeSixtyFiveRunProps> = (
  props
) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <ThreeSixtyFiveRunShortInner {...props} />
    </ThemeProvider>
  );
};
