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
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { computeReadingCamera } from "./camera";
import {
  DIALOGUE_BUBBLE_SFX_EVENTS,
  MASTERED_STAMP_CUE,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
} from "./cues";
import {
  StationBackProps,
  StationFrontDesk,
  StudyRoomBackdrop,
} from "./EnvironmentSet";
import {
  DeskBookProp,
  DeskTimerProp,
  FinishedBookStackProp,
  KnowledgeAbsorptionProp,
  SkimEvaporateProp,
  StudyDeskLampProp,
} from "./PropsRegistry";
import { computeThirtyDaysReadingScene } from "./scenes";
import type { ThirtyDaysReadingEditorialProps } from "./schema";
import {
  computeLoopEnvelopes,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  READER_ORDER,
  READING_LAYOUT,
  READING_PHYSICAL_SFX,
  TIMELINE,
  type ReaderId,
} from "./timeline";

const READER_ACCESSORIES: Record<ReaderId, "cap" | "glasses" | "scarf"> = {
  motivation: "cap",
  discipline: "glasses",
  obsession: "scarf",
};

const ThirtyDaysReadingInner: React.FC<ThirtyDaysReadingEditorialProps> = ({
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
  const cam = computeReadingCamera(frame);
  const scene = computeThirtyDaysReadingScene(frame);

  // Fade StatusStamp out right as Act 7 Punchline arrives so zero stamp bleeds behind punchline text!
  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.hudOpacity * envelopes.activeOverlayExitOpacity
      : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  const readerAccent = (id: ReaderId): string => {
    if (id === "motivation") return theme.accentDanger;
    if (id === "discipline") return theme.accentSuccess;
    return theme.accentWarm;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* Warm Editorial Paper Grain Texture (faded to 0 at f=2100..2118 for 0% ghosting!) */}
      {envelopes.textureFade > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={30} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (Warm Editorial 3-Desk Study Room)            */}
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
              {/* Layer A-Backdrop: Full Editorial Study Wall, Alcove Dividers & Floor Line */}
              <StudyRoomBackdrop />

              {/* Per-Station Composite Group (1 unified opacity per station -> ZERO x-ray bleed!) */}
              {READER_ORDER.map((id, idx) => {
                const st = READING_LAYOUT.stations[id];
                const reader = scene.readers[id];
                const accent = readerAccent(id);
                const charX = st.deskCenterX - 40;

                return (
                  <g key={`station-${id}`} opacity={reader.stationOpacity}>
                    {/* Window, ContactShadows & Chair Backrest behind reader */}
                    <StationBackProps
                      station={st}
                      windowProgress={scene.windowProgress}
                    />

                    {/* Grounded Seated Reader (pelvis on seatY=1298, shoulders & arms cleanly above surfaceY=1268!) */}
                    <StickmanRig
                      pose={reader.pose}
                      x={charX}
                      y={READING_LAYOUT.seatY}
                      scale={READING_LAYOUT.characterScale}
                      facing="right"
                      anchorMode="pelvis"
                      renderStyle={theme.defaultRenderStyle}
                      accessory={READER_ACCESSORIES[id]}
                      accentColor={accent}
                      expression={reader.expression}
                      headIcon={reader.headIcon}
                      headLookTarget={reader.headLookTarget}
                      strainLevel={reader.strainLevel}
                      actionPulse={reader.actionPulse}
                      speakingIntensity={reader.speakingIntensity}
                      idleSeed={7 + idx * 12}
                      filterId={`reader-${id}`}
                    />

                    {/* Opaque Front Desk Apron, Nameplate & Tabletop Slab (surfaceY=1268) */}
                    <StationFrontDesk
                      station={st}
                      reader={reader}
                      accentColor={accent}
                    />

                    {/* Hero Prop #4: Compact Classic Study Desk Lamp on far-left edge */}
                    <StudyDeskLampProp
                      x={st.deskLeftX + 18}
                      surfaceY={READING_LAYOUT.surfaceY}
                      glow={reader.lampGlow}
                      facing="right"
                      glowId={`lamp-glow-${id}`}
                    />

                    {/* Hero Prop #3: Discipline 30:00 Desk Timer (cleanly right of lamp!) */}
                    {id === "discipline" && (
                      <DeskTimerProp
                        x={st.deskRightX - 24}
                        surfaceY={READING_LAYOUT.surfaceY}
                        progress={scene.disciplineTimerProgress}
                        label={scene.disciplineTimerLabel}
                      />
                    )}

                    {/* Hero Prop #1: Interactive Open/Closed Hardcover Book (Discipline's finished book moves neatly to his stack!) */}
                    {!(id === "discipline" && reader.booksFinished > 0) && (
                      <DeskBookProp
                        x={st.deskCenterX - 2}
                        surfaceY={READING_LAYOUT.surfaceY}
                        mode={reader.bookMode}
                        pageFlipPhase={reader.pageFlipPhase}
                        accentColor={accent}
                        compressionPx={
                          id === "motivation" ? reader.bookCompressionPx : 0
                        }
                      />
                    )}

                    {/* Hero Prop #2: Physical Finished Book Stack (cleanly right of reader's face!) */}
                    <FinishedBookStackProp
                      x={
                        id === "discipline"
                          ? st.deskCenterX + 2
                          : st.deskRightX - 28
                      }
                      surfaceY={READING_LAYOUT.surfaceY}
                      count={reader.booksFinished}
                      accentColor={accent}
                      compressionPx={reader.bookCompressionPx}
                      topDropProgress={reader.topBookDropProgress}
                    />

                    {/* Discipline Visual Metaphor: Glowing Emerald Knowledge Lightbulb + Rising Insight Orbs! */}
                    {id === "discipline" && (
                      <KnowledgeAbsorptionProp
                        headX={charX + 24}
                        headTopY={1136}
                        bookX={st.deskCenterX - 2}
                        surfaceY={READING_LAYOUT.surfaceY}
                        glow={reader.knowledgeGlow}
                        frame={frame}
                      />
                    )}

                    {/* Obsession Visual Metaphor: Shallow-Skim Forgotten "?" Wisps Evaporating! */}
                    {id === "obsession" && (
                      <SkimEvaporateProp
                        headX={charX + 32}
                        headTopY={1136}
                        intensity={reader.skimEvaporateIntensity}
                        frame={frame}
                      />
                    )}
                  </g>
                );
              })}

              {/* InteractionFX: TapRipples, MotionLines & FloatingDeltas */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  {/* Act 1 Obsession Book 1 rapid motion + landing ripple */}
                  <MotionLines
                    x={READING_LAYOUT.stations.obsession.deskCenterX + 20}
                    y={READING_LAYOUT.surfaceY - 38}
                    triggerFrame={TIMELINE.obsessionBook1Frame - 24}
                    angleDeg={-20}
                    durationFrames={6}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={READING_LAYOUT.stations.obsession.deskRightX - 34}
                    y={READING_LAYOUT.surfaceY - 16}
                    triggerFrame={TIMELINE.obsessionBook1Frame}
                    durationFrames={20}
                    tone="warm"
                    maxRadius={34}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 2 Discipline 30:00 timer completion ripple */}
                  <TapRipple
                    x={READING_LAYOUT.stations.discipline.deskRightX - 24}
                    y={READING_LAYOUT.surfaceY - 22}
                    triggerFrame={TIMELINE.disciplineTimerDoneFrame}
                    durationFrames={22}
                    tone="success"
                    maxRadius={36}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 3B Obsession rapid page flips & stack growth */}
                  <MotionLines
                    x={READING_LAYOUT.stations.obsession.deskCenterX + 16}
                    y={READING_LAYOUT.surfaceY - 36}
                    triggerFrame={TIMELINE.obsessionRapidFlipFrame}
                    angleDeg={-18}
                    durationFrames={6}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={READING_LAYOUT.stations.obsession.deskCenterX + 16}
                    y={READING_LAYOUT.surfaceY - 36}
                    triggerFrame={918}
                    angleDeg={-18}
                    durationFrames={6}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={READING_LAYOUT.stations.obsession.deskRightX - 34}
                    y={READING_LAYOUT.surfaceY - 82}
                    triggerFrame={TIMELINE.obsessionStackBurstFrame}
                    durationFrames={22}
                    tone="warm"
                    maxRadius={42}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 4 Discipline completes Book 1 */}
                  <TapRipple
                    x={READING_LAYOUT.stations.discipline.deskRightX - 34}
                    y={READING_LAYOUT.surfaceY - 18}
                    triggerFrame={TIMELINE.disciplineBook1DoneFrame}
                    durationFrames={24}
                    tone="success"
                    maxRadius={40}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 5 Discipline Knowledge Mastery Radiance Ripple when MASTERED lands! */}
                  <TapRipple
                    x={READING_LAYOUT.stations.discipline.deskCenterX - 8}
                    y={1090}
                    triggerFrame={TIMELINE.unstoppableStampFrame}
                    durationFrames={24}
                    tone="success"
                    maxRadius={60}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={READING_LAYOUT.stations.discipline.deskCenterX - 8}
                    y={1090}
                    triggerFrame={TIMELINE.unstoppableStampFrame}
                    angleDeg={-90}
                    durationFrames={6}
                    tone="success"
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

            {/* Per-Station Honest Real-Metric HUD Cards (aligned directly above each desk) */}
            {envelopes.hudOpacity > 0.004 &&
              READER_ORDER.map((id) => {
                const st = READING_LAYOUT.stations[id];
                const reader = scene.readers[id];
                const accent = readerAccent(id);
                const pagePct = Math.min(100, (reader.currentPages / 300) * 100);
                const bookLabel = reader.booksFinished === 1 ? "BOOK" : "BOOKS";

                return (
                  <div
                    key={`metric-${id}`}
                    style={{
                      position: "absolute",
                      top: READING_LAYOUT.stationHudTopY,
                      left: st.deskLeftX + 6,
                      width: READING_LAYOUT.deskWidth - 12,
                      padding: "12px 14px",
                      borderRadius: 12,
                      backgroundColor: theme.hudBg,
                      border: `2px solid ${
                        reader.statusTag === "STOPPED"
                          ? theme.accentDanger
                          : reader.booksFinished > 0
                            ? accent
                            : theme.hudBorder
                      }`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 6,
                      opacity:
                        Math.max(0.46, reader.stationOpacity) *
                        envelopes.hudOpacity,
                      pointerEvents: "none",
                      zIndex: 30,
                    }}
                  >
                    {/* Big Editorial Books Counter */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: FONTS.display,
                          fontSize: 48,
                          lineHeight: 0.95,
                          color:
                            reader.statusTag === "STOPPED"
                              ? theme.textMuted
                              : accent,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {reader.booksFinished}
                      </span>
                      <span
                        style={{
                          fontFamily: FONTS.hud,
                          fontSize: 15,
                          fontWeight: 900,
                          letterSpacing: "0.08em",
                          color: theme.textPrimary,
                        }}
                      >
                        {bookLabel}
                      </span>
                    </div>

                    {/* Honest 0..300 Page Progress Bar */}
                    <div
                      style={{
                        width: "100%",
                        height: 8,
                        borderRadius: 9999,
                        backgroundColor: theme.envFill,
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${pagePct.toFixed(1)}%`,
                          height: "100%",
                          borderRadius: 9999,
                          backgroundColor: accent,
                        }}
                      />
                    </div>

                    {/* Exact Pages/300 Readout + Status Pill */}
                    <div
                      style={{
                        width: "100%",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: FONTS.hud,
                          fontSize: 13.5,
                          fontWeight: 800,
                          color: theme.textMuted,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {`${reader.currentPages}/300`}
                      </span>
                      {reader.statusTag ? (
                        <span
                          style={{
                            fontFamily: FONTS.hud,
                            fontSize: 11,
                            fontWeight: 900,
                            letterSpacing: "0.08em",
                            padding: "2px 7px",
                            borderRadius: 4,
                            backgroundColor:
                              reader.statusTag === "SKIMMED"
                                ? theme.accentDanger
                                : accent,
                            color: theme.canvasBg,
                          }}
                        >
                          {reader.statusTag}
                        </span>
                      ) : (
                        <span
                          style={{
                            fontFamily: FONTS.hud,
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: "0.06em",
                            color: accent,
                          }}
                        >
                          READING
                        </span>
                      )}
                    </div>

                    {/* Highlighted Real Knowledge Retained Metric (THE HERO CONTRAST!) */}
                    <div
                      style={{
                        width: "100%",
                        marginTop: 4,
                        paddingTop: 6,
                        borderTop: `1px solid ${theme.divider}`,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: FONTS.hud,
                            fontSize: 11,
                            fontWeight: 800,
                            letterSpacing: "0.08em",
                            color: theme.textMuted,
                          }}
                        >
                          KNOWLEDGE
                        </span>
                        <span
                          style={{
                            fontFamily: FONTS.hud,
                            fontSize: 15,
                            fontWeight: 900,
                            color:
                              id === "discipline"
                                ? theme.accentSuccess
                                : theme.accentDanger,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {`${reader.knowledgePct}% KEPT`}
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
                            width: `${reader.knowledgePct}%`,
                            height: "100%",
                            borderRadius: 9999,
                            backgroundColor:
                              id === "discipline"
                                ? theme.accentSuccess
                                : theme.accentDanger,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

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

            {/* Earned Act 5 StatusStamp ("MASTERED") spotlighting Desk 2 DISCIPLINE! */}
            {stampExit > 0.005 && (
              <div
                style={{
                  position: "absolute",
                  left: MASTERED_STAMP_CUE.x,
                  top: MASTERED_STAMP_CUE.y,
                  transform: "scale(0.58)",
                  transformOrigin: "left top",
                  pointerEvents: "none",
                  zIndex: 38,
                }}
              >
                <StatusStamp
                  text={MASTERED_STAMP_CUE.text}
                  subLabel={MASTERED_STAMP_CUE.subLabel}
                  triggerFrame={MASTERED_STAMP_CUE.triggerFrame}
                  tone="success"
                  rotationDeg={MASTERED_STAMP_CUE.rotationDeg}
                  slamSpeed="snappy"
                  exitOpacity={stampExit}
                />
              </div>
            )}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD (Watermark, Editorial Title & Day 1..30 Counter) */}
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
          <BrandWatermark y={118} opacity={0.44} />

          {/* Clean Borderless Editorial Title ("30 DAYS OF READING") inside Safe Zone x: 80..900 */}
          <div
            style={{
              position: "absolute",
              top: 194,
              left: READING_LAYOUT.safeLeftX,
              width: READING_LAYOUT.safeRightX - READING_LAYOUT.safeLeftX,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 64,
                letterSpacing: "0.04em",
                lineHeight: 0.98,
                color: theme.textPrimary,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                textShadow: `0 6px 20px ${theme.contactShadow}`,
              }}
            >
              {(() => {
                const upper = hookTitle.toUpperCase();
                const idx = upper.indexOf("READING");
                if (idx >= 0) {
                  return (
                    <>
                      {upper.slice(0, idx)}
                      <span style={{ color: theme.accentSuccess }}>READING</span>
                      {upper.slice(idx + 7)}
                    </>
                  );
                }
                return upper;
              })()}
            </div>

            {/* Global Day Counter Pill (DAY 1 -> DAY 30, tabular-nums, Ink Blue accent) */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "6px 22px",
                borderRadius: 9999,
                backgroundColor: theme.hudBg,
                border: `2px solid ${theme.accentInfo}`,
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "9999px",
                  backgroundColor: theme.accentInfo,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 22,
                  fontWeight: 900,
                  letterSpacing: "0.14em",
                  color: theme.accentInfo,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {`DAY ${scene.dayNumber} / 30`}
              </span>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (88.9% -> f1920..f2076, strictly 2 lines)      */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="Discipline"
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
                src: "audio/generated/ThirtyDaysReadingEditorial_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[...READING_PHYSICAL_SFX, ...DIALOGUE_BUBBLE_SFX_EVENTS].sort(
          (a, b) => a.frame - b.frame
        )}
      />
    </AbsoluteFill>
  );
};

export const ThirtyDaysReadingEditorial: React.FC<
  ThirtyDaysReadingEditorialProps
> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <ThirtyDaysReadingInner {...props} />
    </ThemeProvider>
  );
};
