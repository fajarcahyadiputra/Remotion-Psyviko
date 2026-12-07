import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { SoundEngine } from "../../components/audio/SoundEngine";
import { CameraRig } from "../../components/CameraRig";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { SpeechBubble } from "../../components/hud/SpeechBubble";
import { StatusStamp } from "../../components/hud/StatusStamp";
import {
  BreathRing,
  FloatingDelta,
  MotionLines,
} from "../../components/InteractionFX";
import { ContactShadow } from "../../components/RoomEnvironment";
import {
  computeStickmanJoints,
  StickmanRig,
} from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { lerp } from "../../lib/timing";
import { computeIntrovertCamera } from "./camera";
import {
  DIALOGUE_BUBBLE_SFX_EVENTS,
  DRAINED_STAMP_CUE,
  getActiveHookHeader,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
} from "./cues";
import { EnvironmentSet } from "./EnvironmentSet";
import {
  ConversationAura,
  LoungeCup,
  SocialBatteryMeter,
  WallClockDial,
} from "./PropsRegistry";
import { computeSceneState } from "./scenes";
import type { IntrovertsHateSmallTalkProps } from "./schema";
import {
  computeLoopEnvelopes,
  EPISODE_FPS,
  INTROVERT_SFX_EVENTS,
  STAGE_LAYOUT,
  TIMELINE,
} from "./timeline";

const IntrovertsHateSmallTalkInner: React.FC<IntrovertsHateSmallTalkProps> = ({
  hookTitle,
  punchlineLine1,
  punchlineLine2,
  bgmSrc,
  bgmStartSec,
  bgmVolume,
  enableAudio,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();

  const envelopes = computeLoopEnvelopes(frame);
  const cam = computeIntrovertCamera(frame);
  const scene = computeSceneState(frame);
  const hookHeader = getActiveHookHeader(frame, hookTitle);

  const f = scene.storyFrame;
  const charScale = STAGE_LAYOUT.characterScale;
  const groundY = STAGE_LAYOUT.groundY;

  // Exact world hand coordinate for smooth cup placement transition at f1345..f1373
  const introvertJoints = computeStickmanJoints({
    pose: scene.introvert.pose,
    x: scene.introvert.x,
    y: scene.introvert.y,
    scale: charScale,
    facing: scene.introvert.facing,
    anchorMode: scene.introvert.anchorMode,
  });

  const tableCupX = STAGE_LAYOUT.sideTable.cx;
  const tableCupY = STAGE_LAYOUT.sideTable.surfaceY;
  const placingCupX = lerp(
    introvertJoints.world.frontHand.x,
    tableCupX,
    scene.cupPlaceProgress
  );
  const placingCupY = lerp(
    introvertJoints.world.frontHand.y,
    tableCupY,
    scene.cupPlaceProgress
  );

  // DRAINED StatusStamp exit opacity (fades cleanly at f1180..f1210 AND respects loop exit)
  const stampExitFade =
    f >= DRAINED_STAMP_CUE.fadeStartFrame
      ? interpolate(
          f,
          [DRAINED_STAMP_CUE.fadeStartFrame, DRAINED_STAMP_CUE.fadeEndFrame],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 1;
  const stampFinalExit =
    frame < TIMELINE.cleanCanvasStart
      ? stampExitFade * envelopes.activeOverlayExitOpacity
      : 0;

  // Battery color for FixedHudLayer inline metric bar
  const batteryRounded = Math.round(scene.batteryPct);
  const hudBatteryColor =
    batteryRounded <= 24
      ? theme.accentDanger
      : batteryRounded <= 60
        ? theme.accentWarm
        : theme.accentSuccess;

  // Mount PunchlineOverlay ONLY during Act 7 punchline window (zero accidental pre-dim in Act 6!)
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 8 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (Single-Stage Living Lounge Room)             */}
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
              {/* Layer A: Living Lounge Environment Set */}
              <EnvironmentSet
                windowProgress={scene.windowProgress}
                lampGlowOpacity={scene.lampGlowOpacity}
                benchCompressionLeft={scene.benchCompressionLeft}
                benchCompressionRight={scene.benchCompressionRight}
              />

              {/* Hero Prop #4: WallClockDial (8:00 -> 12:00 literal hands) */}
              <WallClockDial
                cx={STAGE_LAYOUT.wallClock.cx}
                cy={STAGE_LAYOUT.wallClock.cy}
                radius={STAGE_LAYOUT.wallClock.radius}
                clockMinutes={scene.clockMinutes}
              />

              {/* Hero Prop #3: ConversationAura (behind bench for warm glow, around head for stress) */}
              <ConversationAura
                mode={scene.auraMode}
                intensity={scene.auraIntensity}
                x={
                  scene.auraMode === "warm"
                    ? 665
                    : introvertJoints.world.head.x
                }
                y={
                  scene.auraMode === "warm"
                    ? 1215
                    : introvertJoints.world.head.y
                }
              />

              {/* BreathRing calm wave when the deep question unlocks connection (f1240) */}
              {frame < TIMELINE.cleanCanvasStart && (
                <BreathRing
                  x={665}
                  y={1210}
                  triggerFrame={TIMELINE.breathRingFrame}
                  durationFrames={48}
                  maxRadius={170}
                  accent={theme.accentSuccess}
                  exitOpacity={envelopes.activeOverlayExitOpacity}
                />
              )}

              {/* Background / Non-Focused Guests (Guest 1 & Guest 2) */}
              {scene.guest1.visible && scene.guest1.opacity > 0.01 && (
                <g opacity={scene.guest1.opacity}>
                  <ContactShadow
                    cx={scene.guest1.x}
                    groundY={groundY}
                    rx={38}
                    ry={6.5}
                    opacityMultiplier={scene.guest1.opacity}
                  />
                  <StickmanRig
                    pose={scene.guest1.pose}
                    x={scene.guest1.x}
                    y={scene.guest1.y}
                    scale={charScale}
                    facing={scene.guest1.facing}
                    renderStyle="ink_editorial"
                    accessory="cap"
                    accentColor={theme.accentDanger}
                    expression={scene.guest1.expression}
                    idleSeed={11}
                    filterId="g1"
                  />
                </g>
              )}

              {scene.guest2.visible && scene.guest2.opacity > 0.01 && (
                <g opacity={scene.guest2.opacity}>
                  <ContactShadow
                    cx={scene.guest2.x}
                    groundY={groundY}
                    rx={38}
                    ry={6.5}
                    opacityMultiplier={scene.guest2.opacity}
                  />
                  <StickmanRig
                    pose={scene.guest2.pose}
                    x={scene.guest2.x}
                    y={scene.guest2.y}
                    scale={charScale}
                    facing={scene.guest2.facing}
                    renderStyle="ink_editorial"
                    accessory="none"
                    accentColor={theme.accentDanger}
                    expression={scene.guest2.expression}
                    idleSeed={23}
                    filterId="g2"
                  />
                </g>
              )}

              {/* Deep Listener (accessory="scarf", warm teal/gold distinction) */}
              {scene.deepListener.visible &&
                scene.deepListener.opacity > 0.01 && (
                  <g opacity={scene.deepListener.opacity}>
                    <ContactShadow
                      cx={scene.deepListener.x - 16}
                      groundY={groundY}
                      rx={36}
                      ry={6}
                      opacityMultiplier={scene.deepListener.opacity}
                    />
                    <StickmanRig
                      pose={scene.deepListener.pose}
                      x={scene.deepListener.x}
                      y={scene.deepListener.y}
                      scale={charScale}
                      facing={scene.deepListener.facing}
                      anchorMode={scene.deepListener.anchorMode}
                      renderStyle="ink_editorial"
                      accessory="scarf"
                      accentColor={theme.accentWarm}
                      expression={scene.deepListener.expression}
                      headLookTarget={scene.deepListener.headLookTarget}
                      actionPulse={scene.deepListener.actionPulse}
                      idleSeed={37}
                      filterId="dl"
                    />
                  </g>
                )}

              {/* Protagonist: Introvert (accessory="glasses") */}
              <g opacity={scene.introvert.opacity}>
                <ContactShadow
                  cx={
                    scene.introvert.anchorMode === "pelvis"
                      ? scene.introvert.x +
                        (scene.introvert.facing === "right" ? 18 : -18)
                      : scene.introvert.x
                  }
                  groundY={groundY}
                  rx={40}
                  ry={6.5}
                />
                <StickmanRig
                  pose={scene.introvert.pose}
                  x={scene.introvert.x}
                  y={scene.introvert.y}
                  scale={charScale}
                  facing={scene.introvert.facing}
                  anchorMode={scene.introvert.anchorMode}
                  renderStyle="ink_editorial"
                  accessory="glasses"
                  accentColor={theme.accentSuccess}
                  expression={scene.introvert.expression}
                  headIcon={scene.introvert.headIcon}
                  headLookTarget={scene.introvert.headLookTarget}
                  strainLevel={scene.introvert.strainLevel}
                  actionPulse={scene.introvert.actionPulse}
                  idleSeed={3}
                  filterId="introvert"
                  renderFrontHandProp={
                    scene.cupState === "held"
                      ? (hand) => (
                          <LoungeCup
                            x={hand.x + 2}
                            y={hand.y + 4}
                            scale={1.08}
                            anchor="hand"
                          />
                        )
                      : undefined
                  }
                />
              </g>

              {/* Hero Prop #2: LoungeCup placed smoothly onto side table (Act 5-6) */}
              {scene.cupState !== "held" && (
                <LoungeCup
                  x={scene.cupState === "table" ? tableCupX : placingCupX}
                  y={scene.cupState === "table" ? tableCupY : placingCupY}
                  scale={1.15}
                  anchor={scene.cupState === "table" ? "surface" : "hand"}
                />
              )}

              {/* Hero Prop #1: SocialBatteryMeter floating cleanly beside Introvert */}
              <SocialBatteryMeter
                x={scene.batteryMeterPos.x}
                y={scene.batteryMeterPos.y}
                pct={scene.batteryPct}
              />

              {/* InteractionFX: Crisp 4-frame MotionLines on guest approach & enthusiastic talk */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  <MotionLines
                    x={590}
                    y={1240}
                    triggerFrame={55}
                    angleDeg={180}
                    durationFrames={5}
                    tone="danger"
                  />
                  <MotionLines
                    x={580}
                    y={1240}
                    triggerFrame={345}
                    angleDeg={180}
                    durationFrames={5}
                    tone="danger"
                  />
                  <MotionLines
                    x={635}
                    y={1200}
                    triggerFrame={1435}
                    angleDeg={0}
                    durationFrames={5}
                    tone="warm"
                  />
                  <MotionLines
                    x={635}
                    y={1195}
                    triggerFrame={1478}
                    angleDeg={0}
                    durationFrames={5}
                    tone="success"
                  />
                </>
              )}

              {/* InteractionFX: Zero-Overlap FloatingDelta popups (-27%, -34%, -16%, +75%) */}
              {frame < TIMELINE.cleanCanvasStart &&
                MICRO_DELTAS.map((d) => (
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
            </svg>

            {/* Stage-Locked SpeechBubbles (guaranteed zero overlap via cues.ts guard) */}
            {frame < TIMELINE.cleanCanvasStart &&
              SPEECH_BUBBLES.map((b) => (
                <SpeechBubble
                  key={b.id}
                  text={b.text}
                  x={b.x}
                  y={b.y}
                  startFrame={b.startFrame}
                  endFrame={b.endFrame}
                  tailPosition={b.tailPosition}
                  fontSize={b.fontSize ?? 25}
                  exitOpacity={envelopes.activeOverlayExitOpacity}
                />
              ))}

            {/* Earned Act 3 DRAINED StatusStamp in open upper-left bench space */}
            {stampFinalExit > 0.005 && (
              <div
                style={{
                  position: "absolute",
                  left: DRAINED_STAMP_CUE.x,
                  top: DRAINED_STAMP_CUE.y,
                  transform: "scale(0.68)",
                  transformOrigin: "left top",
                  pointerEvents: "none",
                  zIndex: 38,
                }}
              >
                <StatusStamp
                  text={DRAINED_STAMP_CUE.text}
                  subLabel={DRAINED_STAMP_CUE.subLabel}
                  triggerFrame={DRAINED_STAMP_CUE.triggerFrame}
                  tone="danger"
                  rotationDeg={DRAINED_STAMP_CUE.rotationDeg}
                  slamSpeed="dramatic"
                  exitOpacity={stampFinalExit}
                />
              </div>
            )}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* Subtle Paper Grain Theme Texture (fades out during clean canvas rest at f2097..f2115) */}
      {envelopes.textureFade > 0.01 && (
        <AbsoluteFill style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}>
          <EnvironmentFX seed={19} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD LAYER (Safe Zone x: 80..900, y: 230..1600)       */}
      {/* =================================================================== */}
      {envelopes.hudOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.hudOpacity,
            pointerEvents: "none",
            zIndex: 48,
          }}
        >
          {/* Upper Safe-Margin Brand Watermark */}
          <BrandWatermark opacity={0.38} />

          {/* Hook / Phase Header (y: 235px, strictly inside x: 80..900px) */}
          <div
            style={{
              position: "absolute",
              top: 232,
              left: 80,
              width: 820,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "9px 26px",
                borderRadius: 9999,
                backgroundColor: theme.hudBg,
                border: `2px solid ${
                  hookHeader.tone === "success"
                    ? theme.accentSuccess
                    : theme.hudBorder
                }`,
                boxShadow: `0 6px 18px ${theme.contactShadow}`,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "9999px",
                  backgroundColor:
                    hookHeader.tone === "success"
                      ? theme.accentSuccess
                      : hudBatteryColor,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 38,
                  letterSpacing: "0.07em",
                  lineHeight: 1.05,
                  color: theme.textPrimary,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {hookHeader.text}
              </span>
            </div>
          </div>

          {/* Real-World Metric Bar (y: 318px, x: 90..890px, tabular-nums) */}
          <div
            style={{
              position: "absolute",
              top: 318,
              left: 90,
              width: 800,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: 14,
              backgroundColor: theme.hudBg,
              border: `1.5px solid ${theme.hudBorder}`,
              boxShadow: `0 6px 18px ${theme.contactShadow}`,
              boxSizing: "border-box",
            }}
          >
            {/* Left: SOCIAL BATTERY % + mini inline bar */}
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 17,
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  color: theme.textMuted,
                  textTransform: "uppercase",
                }}
              >
                SOCIAL BATTERY
              </span>
              {/* Mini horizontal battery bar aligned with text */}
              <div
                style={{
                  width: 84,
                  height: 14,
                  borderRadius: 5,
                  border: `2px solid ${theme.characterStroke}`,
                  padding: 2,
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: `${batteryRounded}%`,
                    height: "100%",
                    borderRadius: 2,
                    backgroundColor: hudBatteryColor,
                  }}
                />
              </div>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 22,
                  fontWeight: 900,
                  color: hudBatteryColor,
                  fontVariantNumeric: "tabular-nums",
                  minWidth: 58,
                }}
              >
                {`${batteryRounded}%`}
              </span>
            </div>

            {/* Right: Real-World Clock (8:00 PM -> 12:00 AM) */}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 22,
                  fontWeight: 900,
                  letterSpacing: "0.04em",
                  color: theme.textPrimary,
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {scene.clockLabel}
              </span>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (~88.9% -> f1920..f2076, strictly 2 lines)     */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="SMALL TALK."
          accent="danger"
          shakeIntensity={0}
          offsetY={-110}
          fadeOutStartFrame={TIMELINE.punchlineFadeOutStart}
          fadeOutEndFrame={TIMELINE.punchlineFadeOutEnd}
        />
      )}

      {/* =================================================================== */}
      {/* STUDIO-STABLE AUDIO ENGINE (Library BGM + 12 Clean SFX, 1 Ducking)  */}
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
              endFrame: TIMELINE.bgmDuckEnd,
              multiplier: 0.65,
              rampFrames: 18,
            },
          ],
          loop: true,
        }}
        events={[...INTROVERT_SFX_EVENTS, ...DIALOGUE_BUBBLE_SFX_EVENTS].sort(
          (a, b) => a.frame - b.frame
        )}
      />
    </AbsoluteFill>
  );
};

export const IntrovertsHateSmallTalk: React.FC<IntrovertsHateSmallTalkProps> = (
  props
) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <IntrovertsHateSmallTalkInner {...props} />
    </ThemeProvider>
  );
};
