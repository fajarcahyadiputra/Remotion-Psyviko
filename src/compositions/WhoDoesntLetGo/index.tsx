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
import { computeCliffCamera } from "./camera";
import {
  DIALOGUE_BUBBLE_SFX_EVENTS,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
  SUMMIT_STAMP_CUE,
} from "./cues";
import { CliffEnvironmentSet } from "./EnvironmentSet";
import {
  AltitudeFallMarkersProp,
  AngerHeatAuraProp,
  BreakableRockHoldProp,
  SummitFlagProp,
} from "./PropsRegistry";
import { computeWhoDoesntLetGoScene } from "./scenes";
import type { WhoDoesntLetGoProps } from "./schema";
import {
  CLIFF_LAYOUT,
  CLIMBER_ORDER,
  computeLoopEnvelopes,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  feetToGaugeY,
  feetToWorldY,
  TIMELINE,
  WHO_DOESNT_LET_GO_PHYSICAL_SFX,
  type ClimberId,
} from "./timeline";

const WhoDoesntLetGoInner: React.FC<WhoDoesntLetGoProps> = ({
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
  const cam = computeCliffCamera(frame);
  const scene = computeWhoDoesntLetGoScene(frame);

  const climberColor = (id: ClimberId): string => {
    if (id === "discipline") return theme.accentSuccess;
    if (id === "anger") return theme.accentWarm;
    if (id === "motivation") return theme.accentDanger;
    return theme.textMuted;
  };

  const stampExit =
    frame < TIMELINE.cleanCanvasStart ? envelopes.activeOverlayExitOpacity : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  // Highlight "TOP" inside top hook headline in Electric Blueprint Cyan
  const upperTitle = hookTitle.toUpperCase();
  const topIdx = upperTitle.indexOf("TOP");

  // Periodic steady chalk grip ripples for Discipline during active climb
  const disciplineGripTriggers = [48, 180, 340, 520, 700, 910, 1150, 1296];

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* Blueprint Grid Surface Texture (fades strictly to 0% during clean rest f=2072..2094) */}
      {envelopes.textureFade > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={167} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (4-Lane Vertical Blueprint Cliff + Climbers)  */}
      {/* =================================================================== */}
      {envelopes.stageOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.stageOpacity,
            clipPath: "inset(382px 0px 0px 0px)",
          }}
        >
          <CameraRig
            zoom={cam.zoom}
            panX={cam.panX}
            panY={0}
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
              {/* Layer A: Living Sky, Contours, 4 Rock Columns, Summit Plateau & Rain */}
              <CliffEnvironmentSet
                scene={scene}
                worldOffsetY={cam.worldOffsetY}
              />

              {/* World-Space Layer B: Hero Props, 4 Technical Chalk Climbers & Action FX */}
              <g transform={`translate(0, ${cam.worldOffsetY.toFixed(2)})`}>
                  {/* Hero Prop #1: Summit Flag at 1,000 FT (0px palm contact on flag_touch) */}
                  <SummitFlagProp
                    poleX={scene.summitFlagPoleX}
                    groundY={CLIFF_LAYOUT.summitLedgeY}
                    touchPulse={scene.flagTouchPulse}
                  />

                  {/* Hero Prop #2: Breakable Rock Handhold at 860 FT hand reach (Obsession Lane 2) */}
                  <BreakableRockHoldProp
                    wallX={CLIFF_LAYOUT.lanes.obsession.wallX}
                    holdY={feetToWorldY(860) - 134}
                    crackProgress={scene.obsessionCrackProgress}
                    breakProgress={scene.obsessionBreakProgress}
                    opacity={scene.climbers.obsession.laneOpacity}
                  />

                  {/* Hero Prop #3: Anger Heat Aura & Embedded Cliff Fuel Ring (Lane 3) */}
                  <AngerHeatAuraProp
                    cx={scene.climbers.anger.charX}
                    cy={scene.climbers.anger.charY - 78}
                    wallX={CLIFF_LAYOUT.lanes.anger.wallX}
                    fuel={scene.angerFuel}
                    visible={
                      scene.climbers.anger.visible &&
                      scene.climbers.anger.mode !== "falling"
                    }
                    opacity={scene.climbers.anger.laneOpacity}
                  />

                {/* Hero Prop #4: Act 6 Dotted Fall Altitude Markers (860 / 610 / 380 FT) */}
                <AltitudeFallMarkersProp
                  revealOpacity={scene.fallMarkersOpacity}
                />

                {/* 4 Technical Chalk Climbers (Exact FK Contact on Wall & Summit Ledge) */}
                {CLIMBER_ORDER.map((id, idx) => {
                  const lane = CLIFF_LAYOUT.lanes[id];
                  const c = scene.climbers[id];
                  if (!c.visible) return null;

                  const accent = climberColor(id);
                  const isGroundedOnSummit =
                    id === "discipline" && frame >= TIMELINE.disciplineStandSummit;

                  return (
                    <g key={`climber-${id}`} opacity={c.laneOpacity}>
                      {/* Grounded ContactShadow on Summit Plateau (Act 5-6) */}
                      {isGroundedOnSummit && (
                        <ContactShadow
                          cx={c.charX}
                          groundY={CLIFF_LAYOUT.summitLedgeY}
                          rx={24}
                          ry={4.8}
                        />
                      )}

                      {/* Subtle wall-contact shadow beside climbing feet */}
                      {c.mode === "climbing" && (
                        <ellipse
                          cx={lane.wallX - 2}
                          cy={c.charY - 12}
                          rx={4}
                          ry={14}
                          fill={theme.contactShadow}
                          opacity={0.55}
                        />
                      )}

                      <StickmanRig
                        pose={c.pose}
                        x={c.charX}
                        y={c.charY}
                        scale={CLIFF_LAYOUT.characterScale}
                        facing="right"
                        anchorMode="ground"
                        renderStyle={theme.defaultRenderStyle}
                        accessory={lane.accessory}
                        accentColor={accent}
                        hideContactShadow={!isGroundedOnSummit}
                        filterId={`climber-${id}`}
                        expression={c.expression}
                        headIcon={c.headIcon}
                        headLookTarget={c.headLookTarget}
                        strainLevel={c.strainLevel}
                        actionPulse={c.actionPulse}
                        speakingIntensity={c.speakingIntensity}
                        idleSeed={11 + idx * 17}
                      />
                    </g>
                  );
                })}

                {/* InteractionFX: Chalk Grip Ripples, Speed Lines & Micro-Deltas */}
                {frame < TIMELINE.cleanCanvasStart && (
                  <>
                    {/* Discipline rhythmic chalk grip ripples */}
                    {disciplineGripTriggers.map((tf) => (
                      <TapRipple
                        key={`chalk-grip-${tf}`}
                        x={CLIFF_LAYOUT.lanes.discipline.wallX - 4}
                        y={scene.climbers.discipline.gripHandY}
                        triggerFrame={tf}
                        durationFrames={20}
                        tone="success"
                        maxRadius={24}
                        exitOpacity={envelopes.activeOverlayExitOpacity}
                      />
                    ))}

                    {/* Summit Flag touch cyan burst */}
                    <TapRipple
                      x={scene.summitFlagPoleX}
                      y={CLIFF_LAYOUT.summitLedgeY - 94}
                      triggerFrame={TIMELINE.flagTouchFrame}
                      durationFrames={24}
                      tone="success"
                      maxRadius={48}
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />

                    {/* MotionLines: Motivation Act 1 Surge Up */}
                    <MotionLines
                      x={scene.climbers.motivation.charX - 18}
                      y={scene.climbers.motivation.charY - 40}
                      triggerFrame={TIMELINE.motivationSurgeFrame}
                      angleDeg={-90}
                      durationFrames={6}
                      tone="danger"
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />

                    {/* MotionLines: Motivation Drop */}
                    <MotionLines
                      x={scene.climbers.motivation.charX}
                      y={scene.climbers.motivation.charY - 90}
                      triggerFrame={TIMELINE.motivationDropFrame}
                      angleDeg={90}
                      durationFrames={6}
                      tone="danger"
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />

                    {/* MotionLines: Anger Drop */}
                    <MotionLines
                      x={scene.climbers.anger.charX}
                      y={scene.climbers.anger.charY - 90}
                      triggerFrame={TIMELINE.angerDropFrame}
                      angleDeg={90}
                      durationFrames={6}
                      tone="warm"
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />

                    {/* MotionLines: Obsession Snap & Drop */}
                    <MotionLines
                      x={scene.climbers.obsession.charX}
                      y={scene.climbers.obsession.charY - 90}
                      triggerFrame={TIMELINE.obsessionDropFrame}
                      angleDeg={90}
                      durationFrames={6}
                      tone="info"
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />

                    {/* FloatingDelta Micro-Cues anchored cleanly near each target */}
                    {MICRO_DELTAS.map((d) => {
                      const anchorX =
                        d.target === "summitFlag"
                          ? scene.summitFlagPoleX + d.offsetX
                          : scene.climbers[d.target].headX + d.offsetX;
                      const anchorY =
                        d.target === "summitFlag"
                          ? CLIFF_LAYOUT.summitLedgeY + d.offsetY
                          : scene.climbers[d.target].headY + d.offsetY;
                      return (
                        <FloatingDelta
                          key={d.id}
                          text={d.text}
                          x={Math.max(190, Math.min(860, anchorX))}
                          y={anchorY}
                          triggerFrame={d.triggerFrame}
                          durationFrames={d.durationFrames}
                          tone={d.tone}
                          fontSize={23}
                          exitOpacity={envelopes.activeOverlayExitOpacity}
                        />
                      );
                    })}
                  </>
                )}
              </g>
            </svg>

            {/* Stage-Locked SpeechBubbles (tracked to climber world head + safe-zone clamped) */}
            {frame < TIMELINE.cleanCanvasStart &&
              SPEECH_BUBBLES.map((b) => {
                const c = scene.climbers[b.speaker];
                const rawX = c.headX + b.offsetX;
                const rawY = c.headY + cam.worldOffsetY + b.offsetY;
                const safeX = Math.max(220, Math.min(810, rawX));
                const safeY = Math.max(415, Math.min(1480, rawY));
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

            {/* Earned Act 5 StatusStamp ("SUMMIT REACHED") — single crisp horizontal line in clear upper-right sky */}
            {stampExit > 0.005 && (
              <div
                style={{
                  position: "absolute",
                  left: SUMMIT_STAMP_CUE.x,
                  top: SUMMIT_STAMP_CUE.y,
                  width: "max-content",
                  whiteSpace: "nowrap",
                  transform: "scale(0.52)",
                  transformOrigin: "left top",
                  pointerEvents: "none",
                  zIndex: 38,
                }}
              >
                <StatusStamp
                  text={SUMMIT_STAMP_CUE.text}
                  subLabel={SUMMIT_STAMP_CUE.subLabel}
                  triggerFrame={SUMMIT_STAMP_CUE.triggerFrame}
                  tone="success"
                  rotationDeg={SUMMIT_STAMP_CUE.rotationDeg}
                  slamSpeed="snappy"
                  exitOpacity={stampExit}
                />
              </div>
            )}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD LAYER (Safe Zone x: 80..900, y: 140..1600)       */}
      {/* =================================================================== */}
      {envelopes.hudOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.hudOpacity,
            pointerEvents: "none",
            zIndex: 48,
          }}
        >
          {/* 1. Bold Uppercase Blueprint Hook Headline ("GUESS WHO REACHES TOP") */}
          <div
            style={{
              position: "absolute",
              top: CLIFF_LAYOUT.hookHeaderY,
              left: 60,
              width: 960,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 64,
                letterSpacing: "0.04em",
                lineHeight: 1.0,
                color: theme.textPrimary,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                textShadow: `0 6px 20px ${theme.contactShadow}`,
              }}
            >
              {topIdx >= 0 ? (
                <>
                  {upperTitle.slice(0, topIdx)}
                  <span style={{ color: theme.accentSuccess }}>TOP</span>
                  {upperTitle.slice(topIdx + 3)}
                </>
              ) : (
                upperTitle
              )}
            </div>
          </div>

          {/* 2. Honest Real-Metric Day Pill (DAY 1 -> DAY 90 + 6 Milestone Dots) */}
          <div
            style={{
              position: "absolute",
              top: CLIFF_LAYOUT.dayPillY,
              left: 80,
              width: 920,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 18,
                padding: "9px 24px",
                borderRadius: 9999,
                backgroundColor: theme.hudBg,
                border: `1.5px solid ${theme.hudBorder}`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 24,
                  fontWeight: 900,
                  letterSpacing: "0.12em",
                  color: theme.textPrimary,
                  fontVariantNumeric: "tabular-nums",
                  minWidth: 112,
                }}
              >
                {`DAY ${scene.dayNumber}`}
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {[1, 2, 3, 4, 5, 6].map((dot) => {
                  const active = dot <= scene.activeDots;
                  return (
                    <span
                      key={`day-dot-${dot}`}
                      style={{
                        width: active ? 13 : 9,
                        height: 9,
                        borderRadius: 9999,
                        backgroundColor: active
                          ? theme.accentSuccess
                          : theme.divider,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Compact 4-Lane Top Status Header Cards (Aligned to 4 Cliff Pillars) */}
          <div
            style={{
              position: "absolute",
              top: 308,
              left: 162,
              width: 758,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            {CLIMBER_ORDER.map((id) => {
              const lane = CLIFF_LAYOUT.lanes[id];
              const c = scene.climbers[id];
              const accent = climberColor(id);
              const isEliminated =
                c.mode === "falling" || c.mode === "gone";

              return (
                <div
                  key={`lane-pill-${id}`}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 3,
                    padding: "6px 8px",
                    borderRadius: 10,
                    backgroundColor: theme.hudBg,
                    border: `1.5px solid ${isEliminated ? theme.divider : accent}`,
                    opacity: isEliminated ? 0.56 : 1,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "9999px",
                        backgroundColor: accent,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 20,
                        letterSpacing: "0.06em",
                        color: theme.textPrimary,
                        lineHeight: 1,
                      }}
                    >
                      {lane.label}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: FONTS.hud,
                      fontSize: 13,
                      fontWeight: 900,
                      color: accent,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <span>{`${c.displayFeet.toLocaleString("en-US")} FT`}</span>
                    {c.statusTag && (
                      <span
                        style={{
                          fontSize: 11,
                          padding: "1px 5px",
                          borderRadius: 4,
                          border: `1px solid ${accent}`,
                          color: accent,
                        }}
                      >
                        {c.statusTag}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 4. Left Vertical Elevation Ruler (0 FT -> 1,000 FT) with Live Colored Pips */}
          <svg
            width={160}
            height={1920}
            viewBox="0 0 160 1920"
            style={{ position: "absolute", left: 0, top: 0 }}
          >
            {/* Main Blueprint Elevation Spine */}
            <line
              x1={CLIFF_LAYOUT.gaugeX}
              y1={CLIFF_LAYOUT.gaugeTopY}
              x2={CLIFF_LAYOUT.gaugeX}
              y2={CLIFF_LAYOUT.gaugeBottomY}
              stroke={theme.hudBorder}
              strokeWidth={2.5}
              strokeLinecap="round"
            />

            {/* Summit Cap Tick & 250 FT Increments */}
            {[0, 250, 500, 750, 1000].map((ft) => {
              const gy = feetToGaugeY(ft);
              const isPeak = ft === 1000;
              return (
                <g key={`gauge-tick-${ft}`}>
                  <line
                    x1={CLIFF_LAYOUT.gaugeX - 8}
                    y1={gy}
                    x2={CLIFF_LAYOUT.gaugeX + 8}
                    y2={gy}
                    stroke={isPeak ? theme.accentSuccess : theme.textMuted}
                    strokeWidth={isPeak ? 2.6 : 1.6}
                  />
                  <text
                    x={CLIFF_LAYOUT.gaugeX}
                    y={isPeak ? gy - 14 : gy + 4}
                    dx={isPeak ? 0 : -14}
                    textAnchor={isPeak ? "middle" : "end"}
                    fill={isPeak ? theme.accentSuccess : theme.textMuted}
                    fontFamily={FONTS.hud}
                    fontSize={isPeak ? 15 : 12}
                    fontWeight={900}
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {ft === 1000 ? "1,000 FT" : `${ft}`}
                  </text>
                </g>
              );
            })}

            {/* Live Progress Bar for Leader (Discipline) */}
            <line
              x1={CLIFF_LAYOUT.gaugeX}
              y1={CLIFF_LAYOUT.gaugeBottomY}
              x2={CLIFF_LAYOUT.gaugeX}
              y2={feetToGaugeY(scene.climbers.discipline.feet)}
              stroke={theme.accentSuccess}
              strokeWidth={4}
              strokeLinecap="round"
            />

            {/* 4 Real-Time Climber Elevation Dots */}
            {CLIMBER_ORDER.map((id, idx) => {
              const c = scene.climbers[id];
              const accent = climberColor(id);
              const isOut = c.mode === "falling" || c.mode === "gone";
              if (isOut && c.mode === "gone") return null;
              const py = feetToGaugeY(Math.max(0, c.feet));
              const offsetX = (idx - 1.5) * 6;
              return (
                <circle
                  key={`gauge-pip-${id}`}
                  cx={CLIFF_LAYOUT.gaugeX + 18 + offsetX}
                  cy={py}
                  r={id === "discipline" ? 6 : 4.8}
                  fill={accent}
                  stroke={theme.canvasBg}
                  strokeWidth={1.6}
                  opacity={isOut ? 0.45 : 1}
                />
              );
            })}
          </svg>

          {/* 5. Brand Watermark cleanly centered in upper safe margin (zero floor/marker collision!) */}
          <BrandWatermark y={92} opacity={0.38 * envelopes.hudOpacity} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (90.6% -> f=1902..2048, strictly 2 lines)      */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="DISCIPLINE"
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
                src: "audio/generated/WhoDoesntLetGo_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[
          ...WHO_DOESNT_LET_GO_PHYSICAL_SFX,
          ...DIALOGUE_BUBBLE_SFX_EVENTS,
        ].sort((a, b) => a.frame - b.frame)}
      />
    </AbsoluteFill>
  );
};

export const WhoDoesntLetGo: React.FC<WhoDoesntLetGoProps> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <WhoDoesntLetGoInner {...props} />
    </ThemeProvider>
  );
};
