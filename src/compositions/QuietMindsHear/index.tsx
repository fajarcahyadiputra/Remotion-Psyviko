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
  BreathRing,
  FloatingDelta,
  ImpactBurst,
  MotionLines,
  TapRipple,
} from "../../components/InteractionFX";
import { ContactShadow } from "../../components/RoomEnvironment";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { computeQuietMindsCamera } from "./camera";
import {
  ALL_NOISE_STAMP_CUE,
  DIALOGUE_BUBBLE_SFX_EVENTS,
  getActiveHookHeader,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
} from "./cues";
import { BoardroomBackdrop, BoardroomFurniture } from "./EnvironmentSet";
import {
  NoisyIdeaScraps,
  PatternConnectCue,
  PrecisionSolutionProp,
  ProblemKnotProp,
} from "./PropsRegistry";
import { computeQuietMindsScene } from "./scenes";
import type { QuietMindsHearProps } from "./schema";
import {
  BOARDROOM_LAYOUT,
  computeLoopEnvelopes,
  EPISODE_FPS,
  QUIET_MINDS_PHYSICAL_SFX,
  TIMELINE,
} from "./timeline";

const QuietMindsHearInner: React.FC<QuietMindsHearProps> = ({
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
  const cam = computeQuietMindsCamera(frame);
  const scene = computeQuietMindsScene(frame);
  const hookHeader = getActiveHookHeader(frame, hookTitle);

  const {
    groundY,
    tableSurfaceY,
    tableCenterX,
    colleaguesSeatY,
    characterScale,
    colleagueScale,
  } = BOARDROOM_LAYOUT;

  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.activeOverlayExitOpacity
      : 0;

  // Mount PunchlineOverlay ONLY during Act 7 window (zero accidental pre-dim scrim in Act 6!)
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 8 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (Single-Stage Swiss Daylight Boardroom)       */}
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
              {/* Layer A (Back): Daylight Boardroom wall, panoramic window, clock */}
              <BoardroomBackdrop
                windowProgress={scene.windowProgress}
                storyFrame={scene.storyFrame}
              />

              {/* 3 Low-Contrast Background Colleagues Seated Behind Conference Table */}
              <g opacity={0.68}>
                {scene.colleagues.map((col, idx) => (
                  <StickmanRig
                    key={idx}
                    pose={col.pose}
                    x={col.x}
                    y={colleaguesSeatY}
                    scale={colleagueScale}
                    facing={col.facing}
                    anchorMode="pelvis"
                    hideLegs={true}
                    renderStyle="ink_editorial"
                    expression={col.expression}
                    headIcon={col.headIcon}
                    headLookTarget={col.headLookTarget}
                    speakingIntensity={col.speakingIntensity}
                    idleSeed={17 + idx * 13}
                    filterId={`colleague-${idx}`}
                  />
                ))}
              </g>

              {/* Layer A (Foreground Furniture): Conference Table + Ergonomic Office Chairs */}
              <BoardroomFurniture
                leftChairComp={scene.leftChairComp}
                rightChairComp={scene.rightChairComp}
              />

              {/* Hero Prop #1: ProblemKnotProp -> morphs in 14f into Cobalt SolvedCube */}
              <ProblemKnotProp
                x={tableCenterX}
                surfaceY={tableSurfaceY}
                dropYOffset={scene.knotDropYOffset}
                scale={scene.knotScale}
                solveProgress={scene.knotSolveProgress}
              />

              {/* Hero Prop #2: NoisyIdeaScraps arcing from Loud One into center knot */}
              <NoisyIdeaScraps
                storyFrame={scene.storyFrame}
                solveProgress={scene.knotSolveProgress}
              />

              {/* Protagonist Left: The Loud One (accessory="none", accentDanger) */}
              <ContactShadow
                cx={
                  scene.loudOne.anchorMode === "pelvis"
                    ? scene.loudOne.x + 22
                    : scene.loudOne.x
                }
                groundY={groundY}
                rx={38}
                ry={6}
              />
              <StickmanRig
                pose={scene.loudOne.pose}
                x={scene.loudOne.x}
                y={scene.loudOne.y}
                scale={characterScale}
                facing={scene.loudOne.facing}
                anchorMode={scene.loudOne.anchorMode}
                renderStyle="ink_editorial"
                accessory="none"
                accentColor={theme.accentDanger}
                expression={scene.loudOne.expression}
                headIcon={scene.loudOne.headIcon}
                headLookTarget={scene.loudOne.headLookTarget}
                strainLevel={scene.loudOne.strainLevel}
                actionPulse={scene.loudOne.actionPulse}
                speakingIntensity={scene.loudOne.speakingIntensity}
                idleSeed={5}
                filterId="loud-one"
              />

              {/* Protagonist Right: The Introvert (accessory="glasses", accentSuccess) */}
              <ContactShadow
                cx={
                  scene.introvert.anchorMode === "pelvis"
                    ? scene.introvert.x - 22
                    : scene.introvert.x
                }
                groundY={groundY}
                rx={38}
                ry={6}
              />
              <StickmanRig
                pose={scene.introvert.pose}
                x={scene.introvert.x}
                y={scene.introvert.y}
                scale={characterScale}
                facing={scene.introvert.facing}
                anchorMode={scene.introvert.anchorMode}
                renderStyle="ink_editorial"
                accessory="glasses"
                accentColor={theme.accentSuccess}
                expression={scene.introvert.expression}
                headIcon={scene.introvert.headIcon}
                headLookTarget={scene.introvert.headLookTarget}
                actionPulse={scene.introvert.actionPulse}
                speakingIntensity={scene.introvert.speakingIntensity}
                idleSeed={11}
                filterId="introvert-hero"
                renderFrontHandProp={
                  scene.solutionMode === "held"
                    ? (hand) => (
                        <PrecisionSolutionProp
                          x={hand.x}
                          y={hand.y}
                          scale={1.0}
                        />
                      )
                    : undefined
                }
              />

              {/* Hero Prop #3: PatternConnectCue (3 Cobalt dots + precision line above Introvert) */}
              <PatternConnectCue
                x={BOARDROOM_LAYOUT.introvertChairX - 18}
                y={976}
                progress={scene.patternCueProgress}
              />

              {/* InteractionFX: BreathRing, TapRipples, ImpactBursts, MotionLines, FloatingDeltas */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  <TapRipple
                    x={tableCenterX}
                    y={tableSurfaceY}
                    triggerFrame={TIMELINE.knotDropFrame}
                    tone="danger"
                    maxRadius={48}
                  />
                  <ImpactBurst
                    x={tableCenterX}
                    y={tableSurfaceY}
                    triggerFrame={TIMELINE.knotDropFrame}
                    variant="dust"
                    accent={theme.accentDanger}
                    seed={101}
                  />
                  <TapRipple
                    x={BOARDROOM_LAYOUT.tableLeftX + 26}
                    y={tableSurfaceY}
                    triggerFrame={TIMELINE.loudSlam1Frame}
                    tone="danger"
                    maxRadius={44}
                  />
                  <MotionLines
                    x={BOARDROOM_LAYOUT.loudStandX + 55}
                    y={tableSurfaceY - 45}
                    triggerFrame={TIMELINE.loudSlam1Frame}
                    angleDeg={35}
                    durationFrames={5}
                    tone="danger"
                  />
                  <BreathRing
                    x={BOARDROOM_LAYOUT.introvertChairX}
                    y={1145}
                    triggerFrame={TIMELINE.introvertBreathFrame}
                    durationFrames={48}
                    maxRadius={135}
                    accent={theme.accentSuccess}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={tableCenterX}
                    y={tableSurfaceY - 22}
                    triggerFrame={TIMELINE.solutionLandFrame}
                    tone="success"
                    maxRadius={66}
                  />
                  <ImpactBurst
                    x={tableCenterX}
                    y={tableSurfaceY - 26}
                    triggerFrame={TIMELINE.solutionLandFrame}
                    variant="spark"
                    accent={theme.accentSuccess}
                    seed={303}
                  />
                  <MotionLines
                    x={tableCenterX + 45}
                    y={tableSurfaceY - 40}
                    triggerFrame={TIMELINE.solutionLandFrame}
                    angleDeg={180}
                    durationFrames={5}
                    tone="success"
                  />

                  {MICRO_DELTAS.map((d) => (
                    <FloatingDelta
                      key={d.id}
                      text={d.text}
                      x={d.x}
                      y={d.y}
                      triggerFrame={d.triggerFrame}
                      durationFrames={d.durationFrames}
                      tone={d.tone}
                      fontSize={23}
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />
                  ))}
                </>
              )}
            </svg>

            {/* Stage-Locked High-Contrast SpeechBubbles (zero overlap via cues.ts guard) */}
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
                  fontSize={b.fontSize ?? 23}
                  exitOpacity={envelopes.activeOverlayExitOpacity}
                />
              ))}

            {/* Earned Act 5 StatusStamp("ALL NOISE") cleanly above slumped Loud One */}
            {stampExit > 0.005 && (
              <div
                style={{
                  position: "absolute",
                  left: ALL_NOISE_STAMP_CUE.x,
                  top: ALL_NOISE_STAMP_CUE.y,
                  transform: "scale(0.66)",
                  transformOrigin: "left top",
                  pointerEvents: "none",
                  zIndex: 38,
                }}
              >
                <StatusStamp
                  text={ALL_NOISE_STAMP_CUE.text}
                  subLabel={ALL_NOISE_STAMP_CUE.subLabel}
                  triggerFrame={ALL_NOISE_STAMP_CUE.triggerFrame}
                  tone="danger"
                  rotationDeg={ALL_NOISE_STAMP_CUE.rotationDeg}
                  slamSpeed="dramatic"
                  exitOpacity={stampExit}
                />
              </div>
            )}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* Subtle Swiss Architectural Grid Texture (fades cleanly to 0 during clean loop rest f1995..f2010) */}
      {envelopes.textureFade > 0.01 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={47} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD LAYER (Safe Zone x: 80..900, y: 195..1600)       */}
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
          <BrandWatermark y={192} opacity={0.45} />

          {/* Hook / Phase Header (y: 238px, x: 80..900px) */}
          <div
            style={{
              position: "absolute",
              top: 238,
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
                padding: "8px 26px",
                borderRadius: 10,
                backgroundColor: theme.hudBg,
                border: `2px solid ${
                  hookHeader.tone === "danger"
                    ? theme.accentDanger
                    : hookHeader.tone === "success"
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
                    hookHeader.tone === "danger"
                      ? theme.accentDanger
                      : hookHeader.tone === "success"
                        ? theme.accentSuccess
                        : theme.accentWarm,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 36,
                  letterSpacing: "0.06em",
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

          {/* 3-Column Real-World Metric Bar (y: 318px, x: 88..892px, tabular-nums) */}
          <div
            style={{
              position: "absolute",
              top: 318,
              left: 88,
              width: 804,
              display: "grid",
              gridTemplateColumns: "1fr auto 1fr",
              alignItems: "center",
              gap: 12,
              padding: "10px 18px",
              borderRadius: 12,
              backgroundColor: theme.hudBg,
              border: `1.5px solid ${theme.hudBorder}`,
              boxShadow: `0 6px 18px ${theme.contactShadow}`,
              boxSizing: "border-box",
            }}
          >
            {/* Left: THE LOUD ONE | WORDS: 0 -> 610 */}
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 12,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  color: theme.textMuted,
                }}
              >
                THE LOUD ONE
              </span>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 19,
                  fontWeight: 900,
                  color:
                    scene.loudWords >= 200
                      ? theme.accentDanger
                      : theme.textPrimary,
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {`WORDS: ${scene.loudWords}`}
              </span>
            </div>

            {/* Center: PROBLEM SOLVED: 0% -> 100% */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
                padding: "4px 16px",
                borderRadius: 8,
                backgroundColor: theme.panelBg,
                border: `1.5px solid ${
                  scene.solvedPct >= 100
                    ? theme.accentSuccess
                    : theme.hudBorder
                }`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  color: theme.textMuted,
                  whiteSpace: "nowrap",
                }}
              >
                PROBLEM SOLVED
              </span>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 21,
                  fontWeight: 900,
                  color:
                    scene.solvedPct >= 100
                      ? theme.accentSuccess
                      : theme.accentDanger,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {`${scene.solvedPct}%`}
              </span>
            </div>

            {/* Right: THE INTROVERT | WORDS: 0 -> 3 */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: 2,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 12,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  color: theme.textMuted,
                }}
              >
                THE INTROVERT
              </span>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 19,
                  fontWeight: 900,
                  color: theme.accentSuccess,
                  fontVariantNumeric: "tabular-nums",
                  whiteSpace: "nowrap",
                }}
              >
                {`WORDS: ${scene.introvertWords}`}
              </span>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (~89.1% -> f1818..f1974, strictly 2 lines)     */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="MISS."
          accent="danger"
          shakeIntensity={0}
          offsetY={-165}
          fadeOutStartFrame={TIMELINE.punchlineFadeOutStart}
          fadeOutEndFrame={TIMELINE.punchlineFadeOutEnd}
        />
      )}

      {/* =================================================================== */}
      {/* HYBRID STUDIO AUDIO (Library BGM + Tone.js Retention + SFX)         */}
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
        retentionLayer={
          enableRetentionLayer
            ? {
                src: "audio/generated/QuietMindsHear_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 60,
              }
            : undefined
        }
        events={[...QUIET_MINDS_PHYSICAL_SFX, ...DIALOGUE_BUBBLE_SFX_EVENTS].sort(
          (a, b) => a.frame - b.frame
        )}
      />
    </AbsoluteFill>
  );
};

export const QuietMindsHear: React.FC<QuietMindsHearProps> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <QuietMindsHearInner {...props} />
    </ThemeProvider>
  );
};
