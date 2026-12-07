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
  getPhaseHeaderText,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
  UNBREAKABLE_STAMP_CUE,
} from "./cues";
import { HillEnvironmentSet } from "./EnvironmentSet";
import {
  AllyTraitTagProp,
  FrictionSparksProp,
  LifeBoulderProp,
  MergeGlowParticlesProp,
} from "./PropsRegistry";
import { computeWeightOfLifeScene } from "./scenes";
import {
  computeLoopEnvelopes,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  getTerrainAngleDeg,
  getTerrainY,
  HILL_LAYOUT,
  TIMELINE,
  WEIGHT_OF_LIFE_PHYSICAL_SFX,
} from "./timeline";

export const WeightOfLifeSchema = z.object({
  // Locked to architect_blueprint per permanent AGENTS.md channel style rule
  themeId: ThemeIdSchema.default("architect_blueprint"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  hookTitle: z.string().default("THE WEIGHT OF LIFE"),
  punchlineLine1: z.string().default("NO ONE IS COMING."),
  punchlineLine2: z.string().default("BECOME YOUR OWN TEAM."),
  randomBgm: z.boolean().default(true),
  musicSeed: z.number().int().min(1).max(999).default(57),
  bgmSrc: z.string().default("audio/music/Walen - Roses (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).default(8),
  bgmVolume: z.number().min(0.3).max(0.6).default(0.46),
  retentionLayerVolume: z.number().min(0).max(0.55).default(0.32),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type WeightOfLifeProps = z.infer<typeof WeightOfLifeSchema>;

const WeightOfLifeInner: React.FC<WeightOfLifeProps> = ({
  hookTitle,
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
  const scene = computeWeightOfLifeScene(frame);
  const phaseHeader = getPhaseHeaderText(frame, hookTitle);

  // Fade StatusStamp out cleanly before Act 7 Punchline so zero text overlaps PunchlineOverlay!
  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.hudOpacity * envelopes.activeOverlayExitOpacity
      : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  const allyToneColor = (tone: "info" | "success" | "warm"): string => {
    if (tone === "info") return theme.accentInfo;
    if (tone === "success") return theme.accentSuccess;
    return theme.accentWarm;
  };

  const isSlippingDanger =
    frame >= TIMELINE.act2Start && frame < TIMELINE.disciplineJoinFrame;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* Warm Editorial Paper Grain Texture (faded to 0 at f=2142..2160 for 0% ghosting!) */}
      {envelopes.textureFade > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={42} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (Continuous Single-Stage Hill Panorama)       */}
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
              {/* Layer A: Sky, Storm Rain, Sunrise Fan, Cottage, Summit Home & Continuous Hill */}
              <HillEnvironmentSet scene={scene} />

              {/* Hero Prop #1: Giant Rotating Editorial "LIFE" Boulder */}
              <LifeBoulderProp
                contactX={scene.boulder.contactX}
                contactY={scene.boulder.contactY}
                centerX={scene.boulder.centerX}
                centerY={scene.boulder.centerY}
                rotationDeg={scene.boulder.rotationDeg}
                slopeDeg={scene.boulder.slopeDeg}
                opacity={scene.boulder.opacity}
                rainIntensity={scene.rainIntensity}
                frame={frame}
              />

              {/* Hero Prop #3: Terracotta Heel Slip Friction Sparks (Act 2) */}
              <FrictionSparksProp
                x={scene.hero.x}
                y={scene.hero.y}
                intensity={scene.slipSparkIntensity}
                frame={frame}
              />

              {/* 5 Inner Allies (Gravity-upright silhouettes, dual-foot locked + slope-aligned shadows!) */}
              {scene.allies.map((ally, idx) => {
                if (!ally.visible) return null;
                const accent = allyToneColor(ally.tone);
                const allyShadowY = getTerrainY(ally.x);
                const allyShadowAngle = getTerrainAngleDeg(ally.x);
                const allyShadowOpacity = Math.max(
                  0,
                  (1 - ally.glowDissolveProgress) * 0.72
                );
                return (
                  <g key={ally.id} opacity={0.86}>
                    <ellipse
                      cx={0}
                      cy={2}
                      rx={26}
                      ry={4.5}
                      fill={theme.contactShadow}
                      opacity={allyShadowOpacity}
                      transform={`translate(${ally.x.toFixed(1)}, ${allyShadowY.toFixed(1)}) rotate(${allyShadowAngle.toFixed(2)})`}
                    />
                    <StickmanRig
                      pose={ally.pose}
                      x={ally.x}
                      y={ally.y}
                      scale={HILL_LAYOUT.allyScale}
                      facing={ally.facing}
                      slopeDeg={0}
                      hideContactShadow
                      glowDissolveProgress={ally.glowDissolveProgress}
                      anchorMode="ground"
                      renderStyle={theme.defaultRenderStyle}
                      color={accent}
                      accessory="none"
                      accentColor={accent}
                      expression={ally.expression}
                      headIcon={ally.headIcon}
                      speakingIntensity={ally.speakingIntensity}
                      idleSeed={15 + idx * 11}
                      filterId={`ally-${ally.id}`}
                    />
                    <AllyTraitTagProp
                      x={ally.x}
                      y={ally.y}
                      label={ally.label}
                      tone={ally.tone}
                      opacity={ally.tagOpacity}
                    />
                  </g>
                );
              })}

              {/* Slope-aligned ground shadow for Main Protagonist Hero */}
              <ellipse
                cx={0}
                cy={2}
                rx={30}
                ry={5}
                fill={theme.contactShadow}
                opacity={0.85}
                transform={`translate(${scene.hero.x.toFixed(1)}, ${getTerrainY(scene.hero.x).toFixed(1)}) rotate(${getTerrainAngleDeg(scene.hero.x).toFixed(2)})`}
              />

              {/* Main Protagonist Hero (Gravity-upright charcoal ink + flowing Terracotta scarf!) */}
              <StickmanRig
                pose={scene.hero.pose}
                x={scene.hero.x}
                y={scene.hero.y}
                scale={HILL_LAYOUT.heroScale}
                facing={scene.hero.facing}
                slopeDeg={0}
                hideContactShadow
                anchorMode="ground"
                renderStyle={theme.defaultRenderStyle}
                accessory="scarf"
                accentColor={theme.accentDanger}
                expression={scene.hero.expression}
                headIcon={scene.hero.headIcon}
                headLookTarget={scene.hero.headLookTarget}
                strainLevel={scene.hero.strainLevel}
                actionPulse={scene.hero.actionPulse}
                speakingIntensity={scene.hero.speakingIntensity}
                idleSeed={7}
                filterId="hero-main"
              />

              {/* Hero Prop #4: Inner Golden Heart Aura & Summit Merge Particles */}
              <MergeGlowParticlesProp
                heroX={scene.hero.x}
                heroY={scene.hero.y}
                intensity={scene.hero.innerGlowIntensity}
                mergingActive={
                  frame >= TIMELINE.mergeStartFrame &&
                  frame <= TIMELINE.mergeEndFrame + 24
                }
                frame={frame}
              />

              {/* InteractionFX: MotionLines, TapRipples & FloatingDeltas */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  {/* Discipline Brace Lock-In Impact */}
                  <TapRipple
                    x={scene.hero.x - 28}
                    y={scene.hero.y - 74}
                    triggerFrame={TIMELINE.disciplineJoinFrame}
                    durationFrames={22}
                    tone="info"
                    maxRadius={42}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={scene.hero.x - 62}
                    y={scene.hero.y - 84}
                    triggerFrame={TIMELINE.disciplineJoinFrame - 12}
                    angleDeg={-24}
                    durationFrames={6}
                    tone="info"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Hope Sunrise Join Ripple */}
                  <TapRipple
                    x={scene.hero.x - 140}
                    y={scene.hero.y - 52}
                    triggerFrame={TIMELINE.hopeJoinFrame}
                    durationFrames={22}
                    tone="success"
                    maxRadius={40}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Courage Final Surge Motion Lines */}
                  <MotionLines
                    x={scene.boulder.centerX - 65}
                    y={scene.boulder.centerY}
                    triggerFrame={TIMELINE.courageJoinFrame}
                    angleDeg={-24}
                    durationFrames={6}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Golden Inner Merge Bloom Ripple at Summit */}
                  <TapRipple
                    x={scene.hero.x}
                    y={scene.hero.y - 122}
                    triggerFrame={TIMELINE.mergeSwellFrame}
                    durationFrames={24}
                    tone="warm"
                    maxRadius={66}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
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
                  x={b.x}
                  y={b.y}
                  startFrame={b.startFrame}
                  endFrame={b.endFrame}
                  tailPosition={b.tailPosition}
                  fontSize={b.fontSize ?? 22}
                  exitOpacity={envelopes.activeOverlayExitOpacity}
                />
              ))}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD (Safe Zone x: 80..900, y: 230..1600)             */}
      {/* =================================================================== */}
      {envelopes.hudOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.hudOpacity,
            pointerEvents: "none",
            zIndex: 48,
          }}
        >
          {/* Subtle Upper Safe-Margin Brand Watermark */}
          <BrandWatermark y={118} opacity={0.44} />

          {/* Clean Borderless Editorial Phase Header */}
          <div
            style={{
              position: "absolute",
              top: 204,
              left: HILL_LAYOUT.safeLeftX,
              width: HILL_LAYOUT.safeRightX - HILL_LAYOUT.safeLeftX,
              display: "flex",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 60,
                letterSpacing: "0.04em",
                lineHeight: 0.98,
                color: isSlippingDanger ? theme.accentDanger : theme.textPrimary,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                textShadow: `0 6px 20px ${theme.contactShadow}`,
              }}
            >
              {(() => {
                if (isSlippingDanger) return phaseHeader;
                const upper = phaseHeader.toUpperCase();
                for (const kw of ["LIFE", "TEAM", "WITHIN", "SUMMIT"]) {
                  const idx = upper.indexOf(kw);
                  if (idx >= 0) {
                    return (
                      <>
                        {upper.slice(0, idx)}
                        <span style={{ color: theme.accentSuccess }}>{kw}</span>
                        {upper.slice(idx + kw.length)}
                      </>
                    );
                  }
                }
                return upper;
              })()}
            </div>
          </div>

          {/* Left Top Metric: ELEVATION 0% -> 100% + Progress Bar (x: 88, y: 298) */}
          <div
            style={{
              position: "absolute",
              top: 298,
              left: 88,
              width: 240,
              padding: "10px 14px",
              borderRadius: 12,
              backgroundColor: theme.hudBg,
              border: `2px solid ${
                scene.elevationPct >= 100
                  ? theme.accentSuccess
                  : isSlippingDanger
                    ? theme.accentDanger
                    : theme.hudBorder
              }`,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 13,
                  fontWeight: 900,
                  letterSpacing: "0.1em",
                  color: theme.textMuted,
                }}
              >
                ELEVATION
              </span>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 22,
                  fontWeight: 900,
                  color:
                    scene.elevationPct >= 100
                      ? theme.accentSuccess
                      : isSlippingDanger
                        ? theme.accentDanger
                        : theme.textPrimary,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {`${scene.elevationPct}%`}
              </span>
            </div>
            <div
              style={{
                width: "100%",
                height: 7,
                borderRadius: 9999,
                backgroundColor: theme.envFill,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${scene.elevationPct}%`,
                  height: "100%",
                  borderRadius: 9999,
                  backgroundColor:
                    scene.elevationPct >= 100
                      ? theme.accentSuccess
                      : isSlippingDanger
                        ? theme.accentDanger
                        : theme.accentInfo,
                }}
              />
            </div>
          </div>

          {/* Right Top Metric: INNER ALLIES 0/5 -> 5/5 -> WITHIN (x: 652, y: 298) */}
          <div
            style={{
              position: "absolute",
              top: 298,
              left: 652,
              width: 240,
              padding: "10px 14px",
              borderRadius: 12,
              backgroundColor: theme.hudBg,
              border: `2px solid ${
                scene.alliesWithin
                  ? theme.accentWarm
                  : scene.alliesCount > 0
                    ? theme.accentSuccess
                    : theme.hudBorder
              }`,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 13,
                  fontWeight: 900,
                  letterSpacing: "0.1em",
                  color: theme.textMuted,
                }}
              >
                INNER ALLIES
              </span>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 21,
                  fontWeight: 900,
                  color: scene.alliesWithin
                    ? theme.accentWarm
                    : scene.alliesCount > 0
                      ? theme.accentSuccess
                      : theme.textPrimary,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {scene.alliesWithin ? "WITHIN" : `${scene.alliesCount}/5`}
              </span>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              {[0, 1, 2, 3, 4].map((dotIdx) => (
                <div
                  key={dotIdx}
                  style={{
                    flex: 1,
                    height: 7,
                    borderRadius: 9999,
                    backgroundColor:
                      dotIdx < scene.alliesCount
                        ? scene.alliesWithin
                          ? theme.accentWarm
                          : theme.accentSuccess
                        : theme.envFill,
                  }}
                />
              ))}
            </div>
          </div>

          {/* Earned Act 5 StatusStamp ("UNBREAKABLE / BUILT FROM WITHIN") in Empty Left Sky */}
          {stampExit > 0.005 && (
            <div
              style={{
                position: "absolute",
                left: UNBREAKABLE_STAMP_CUE.x,
                top: UNBREAKABLE_STAMP_CUE.y,
                transform: "scale(0.56)",
                transformOrigin: "left top",
                whiteSpace: "nowrap",
                pointerEvents: "none",
              }}
            >
              <StatusStamp
                text={UNBREAKABLE_STAMP_CUE.text}
                subLabel={UNBREAKABLE_STAMP_CUE.subLabel}
                triggerFrame={UNBREAKABLE_STAMP_CUE.triggerFrame}
                tone="success"
                rotationDeg={UNBREAKABLE_STAMP_CUE.rotationDeg}
                slamSpeed="snappy"
                exitOpacity={stampExit}
              />
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (90.3% -> f1950..f2118, strictly 2 lines)      */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="YOUR OWN TEAM."
          accent="success"
          shakeIntensity={0}
          offsetY={-20}
          fadeOutStartFrame={TIMELINE.punchlineFadeOutStart}
          fadeOutEndFrame={TIMELINE.punchlineFadeOutEnd}
        />
      )}

      {/* =================================================================== */}
      {/* STUDIO AUDIO: Real Library BGM + Tone.js Retention + Physical & UI  */}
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
                src: "audio/generated/WeightOfLifeShort_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[
          ...WEIGHT_OF_LIFE_PHYSICAL_SFX,
          ...DIALOGUE_BUBBLE_SFX_EVENTS,
        ].sort((a, b) => a.frame - b.frame)}
      />
    </AbsoluteFill>
  );
};

export const WeightOfLifeShort: React.FC<WeightOfLifeProps> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <WeightOfLifeInner {...props} />
    </ThemeProvider>
  );
};
