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
  FloatingDelta,
  MotionLines,
  TapRipple,
} from "../../components/InteractionFX";
import { ContactShadow } from "../../components/RoomEnvironment";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { computeBlueprintCamera } from "./camera";
import {
  DIALOGUE_BUBBLE_SFX_EVENTS,
  FIRST_TO_FINISH_STAMP_CUE,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
} from "./cues";
import { BlueprintEnvironmentSet } from "./EnvironmentSet";
import {
  CollapseRubbleProp,
  DiamondVeinProp,
  EarlyGemProp,
  HandPickaxeProp,
  RestingPickaxeProp,
  RockChipBurst,
  TimberSupportBeamsProp,
} from "./PropsRegistry";
import { computeFourMinersScene } from "./scenes";
import type { FourMinersBlueprintProps } from "./schema";
import {
  BLUEPRINT_LAYOUT,
  computeLoopEnvelopes,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  FOUR_MINERS_PHYSICAL_SFX,
  LANE_ORDER,
  metersToX,
  TIMELINE,
  type MinerId,
} from "./timeline";

const MINER_ACCESSORIES: Record<
  MinerId,
  "none" | "cap" | "scarf" | "glasses"
> = {
  discipline: "cap",
  motivation: "none",
  obsession: "scarf",
  talent: "glasses",
};

const FourMinersBlueprintInner: React.FC<FourMinersBlueprintProps> = ({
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
  const cam = computeBlueprintCamera(frame);
  const scene = computeFourMinersScene(frame);

  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.activeOverlayExitOpacity
      : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  const laneAccentColor = (id: MinerId): string => {
    if (id === "discipline") return theme.accentSuccess;
    if (id === "motivation") return theme.accentWarm;
    if (id === "obsession") return theme.accentDanger;
    return theme.textMuted;
  };

  // Highlight "FIRST" inside the bold hook headline using theme.accentSuccess
  const upperTitle = hookTitle.toUpperCase();
  const firstIdx = upperTitle.indexOf("FIRST");

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* Theme Surface Texture (architect_blueprint -> blueprint_grid, faded to 0 at clean rest!) */}
      {envelopes.textureFade > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={91} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (4-Card Underground Blueprint Cross-Section)  */}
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
              {/* Layer A: 4 Blueprint Geological Cards, Carved Tunnels, Warm Bulbs & Meter Ruler */}
              <BlueprintEnvironmentSet scene={scene} />

              {/* Hero Prop #3: Glowing Faceted Cyan Diamond Cluster embedded in soil */}
              <DiamondVeinProp breakProgress={scene.diamondBreakProgress} />

              {/* Per-Lane Structural Beams, Technical Chalk Miners & Long Shovels */}
              {LANE_ORDER.map((id, idx) => {
                const lane = BLUEPRINT_LAYOUT.lanes[id];
                const miner = scene.miners[id];
                const accent = laneAccentColor(id);

                // Talent stands proudly holding his 1 early gem while shovel leans vertically beside him
                const isTalentAdmiring =
                  id === "talent" && scene.talentGemMode === "held";
                const charAnchor: "ground" | "pelvis" = "ground";
                const charY = lane.groundY;

                return (
                  <g key={id} opacity={miner.laneOpacity}>
                    {/* Hero Prop #2: Structural Blueprint Timber Support Beams */}
                    <TimberSupportBeamsProp
                      beamMeters={miner.beamMeters}
                      ceilingY={lane.ceilingY}
                      groundY={lane.groundY}
                    />

                    {/* Lane 4 Talent Early Gem still embedded in rock before f=360 */}
                    {id === "talent" && scene.talentGemMode === "wall" && (
                      <EarlyGemProp
                        x={metersToX(22) + 22}
                        y={lane.groundY - 96}
                        scale={1.0}
                      />
                    )}

                    {/* Lane 3 Obsession Ceiling Cracks & Tunnel Collapse Rubble */}
                    {id === "obsession" && (
                      <CollapseRubbleProp
                        ceilingY={lane.ceilingY}
                        groundY={lane.groundY}
                        wallX={miner.wallX + 20}
                        crackProgress={scene.obsessionCrackProgress}
                        collapseProgress={scene.obsessionCollapseProgress}
                      />
                    )}

                    {/* Resting / Dropped Long-Handled Shovel */}
                    {(miner.toolMode === "wall" ||
                      miner.toolMode === "dropped") && (
                      <RestingPickaxeProp
                        x={
                          isTalentAdmiring
                            ? miner.charX - 20
                            : miner.toolMode === "wall"
                              ? Math.min(miner.wallX - 10, 675)
                              : miner.wallX - 42
                        }
                        groundY={lane.groundY}
                        mode={miner.toolMode}
                      />
                    )}

                    {/* Ground ContactShadow */}
                    <ContactShadow
                      cx={miner.charX}
                      groundY={lane.groundY}
                      rx={28}
                      ry={5}
                    />

                    {/* Project Signature Technical Chalk StickmanRig + Accessories */}
                    <StickmanRig
                      pose={
                        isTalentAdmiring
                          ? {
                              ...miner.pose,
                              hipOffsetY: 0,
                              torsoLean: -4,
                              headTilt: -4,
                              backUpperArm: 8,
                              backForearm: 24,
                              frontUpperArm: 74,
                              frontForearm: 78,
                              backThigh: -11,
                              backShin: -4,
                              frontThigh: 12,
                              frontShin: -4,
                            }
                          : miner.pose
                      }
                      x={miner.charX}
                      y={charY}
                      scale={BLUEPRINT_LAYOUT.characterScale}
                      facing={miner.facing}
                      anchorMode={charAnchor}
                      renderStyle={theme.defaultRenderStyle}
                      accessory={MINER_ACCESSORIES[id]}
                      accentColor={accent}
                      expression={miner.expression}
                      headIcon={miner.headIcon}
                      headLookTarget={miner.headLookTarget}
                      strainLevel={miner.strainLevel}
                      actionPulse={miner.actionPulse}
                      speakingIntensity={miner.speakingIntensity}
                      idleSeed={7 + idx * 11}
                      filterId={`miner-${id}`}
                      renderFrontHandProp={(hand) => {
                        if (id === "talent" && scene.talentGemMode === "held") {
                          return (
                            <EarlyGemProp
                              x={hand.x + 6}
                              y={hand.y - 10}
                              scale={1.08}
                            />
                          );
                        }
                        if (miner.toolMode === "held") {
                          return <HandPickaxeProp x={hand.x} y={hand.y} />;
                        }
                        return null;
                      }}
                    />

                    {/* Deterministic Rock Chip Burst on active digging strikes */}
                    <RockChipBurst
                      x={miner.wallX + 14}
                      y={lane.groundY - 94}
                      intensity={miner.digBurst}
                      color={accent}
                      seed={idx * 13 + 5}
                    />
                  </g>
                );
              })}

              {/* InteractionFX: TapRipples, MotionLines & FloatingDeltas */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  <TapRipple
                    x={metersToX(22) + 18}
                    y={BLUEPRINT_LAYOUT.lanes.talent.groundY - 96}
                    triggerFrame={TIMELINE.talentGemPopFrame}
                    durationFrames={20}
                    tone="success"
                    maxRadius={34}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={scene.miners.motivation.charX - 30}
                    y={BLUEPRINT_LAYOUT.lanes.motivation.groundY - 106}
                    triggerFrame={TIMELINE.motivationSprintFrame}
                    angleDeg={0}
                    durationFrames={6}
                    tone="warm"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={scene.miners.obsession.charX - 30}
                    y={BLUEPRINT_LAYOUT.lanes.obsession.groundY - 106}
                    triggerFrame={TIMELINE.obsessionFuryFrame}
                    angleDeg={0}
                    durationFrames={6}
                    tone="danger"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={metersToX(60)}
                    y={BLUEPRINT_LAYOUT.lanes.discipline.ceilingY + 10}
                    triggerFrame={TIMELINE.disciplineBeamLockFrame}
                    durationFrames={22}
                    tone="success"
                    maxRadius={34}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={BLUEPRINT_LAYOUT.xDiamondWall}
                    y={BLUEPRINT_LAYOUT.lanes.discipline.groundY - 104}
                    triggerFrame={TIMELINE.diamondBreakthroughFrame}
                    durationFrames={24}
                    tone="success"
                    maxRadius={66}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={BLUEPRINT_LAYOUT.xDiamondWall}
                    y={BLUEPRINT_LAYOUT.lanes.discipline.groundY - 104}
                    triggerFrame={TIMELINE.diamondBreakthroughFrame}
                    angleDeg={0}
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
                      fontSize={24}
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />
                  ))}
                </>
              )}
            </svg>

            {/* Clean In-Card Tracked Labels (100% Theme-Driven & Safe-Zone Aligned) */}
            {envelopes.hudOpacity > 0.004 &&
              LANE_ORDER.map((id) => {
                const lane = BLUEPRINT_LAYOUT.lanes[id];
                const miner = scene.miners[id];
                const accent = laneAccentColor(id);
                const isObsession = id === "obsession";

                return (
                  <div
                    key={`lane-hdr-${id}`}
                    style={{
                      position: "absolute",
                      top: lane.cardTopY + 18,
                      left: BLUEPRINT_LAYOUT.cardLeftX + 26,
                      width: 820,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      opacity:
                        Math.max(0.45, miner.laneOpacity) *
                        envelopes.hudOpacity,
                      pointerEvents: "none",
                      zIndex: 32,
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: "9999px",
                          backgroundColor: accent,
                        }}
                      />
                      <span
                        style={{
                          fontFamily: FONTS.display,
                          fontSize: 28,
                          letterSpacing: "0.08em",
                          color: isObsession
                            ? theme.accentDanger
                            : theme.textPrimary,
                          textTransform: "uppercase",
                        }}
                      >
                        {lane.label}
                      </span>
                    </div>

                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <span
                        style={{
                          fontFamily: FONTS.hud,
                          fontSize: 18,
                          fontWeight: 900,
                          color: accent,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {`${miner.meters}m`}
                      </span>
                      {miner.statusTag && (
                        <span
                          style={{
                            fontFamily: FONTS.hud,
                            fontSize: 13,
                            fontWeight: 900,
                            letterSpacing: "0.1em",
                            padding: "2px 9px",
                            borderRadius: 5,
                            backgroundColor: theme.hudBg,
                            border: `1.5px solid ${accent}`,
                            color: accent,
                          }}
                        >
                          {miner.statusTag}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

            {/* Stage-Locked Dialogue & Iconic Split-Color Callout ("FASTER. FASTER.") */}
            {frame < TIMELINE.cleanCanvasStart &&
              SPEECH_BUBBLES.map((b) => {
                if (b.cinematicHeadline) {
                  if (frame < b.startFrame || frame > b.endFrame) return null;
                  const fadeIn = interpolate(
                    frame,
                    [b.startFrame, b.startFrame + 8],
                    [0, 1],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                  );
                  const fadeOut = interpolate(
                    frame,
                    [b.endFrame - 10, b.endFrame],
                    [1, 0],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                  );
                  return (
                    <div
                      key={b.id}
                      style={{
                        position: "absolute",
                        top: b.y,
                        left: b.x - 165,
                        display: "flex",
                        gap: 10,
                        fontFamily: FONTS.display,
                        fontSize: b.fontSize ?? 34,
                        letterSpacing: "0.05em",
                        opacity:
                          Math.min(fadeIn, fadeOut) *
                          envelopes.activeOverlayExitOpacity,
                        pointerEvents: "none",
                        zIndex: 36,
                      }}
                    >
                      <span style={{ color: theme.accentSuccess }}>
                        {b.cinematicHeadline.left}
                      </span>
                      <span style={{ color: theme.accentDanger }}>
                        {b.cinematicHeadline.right}
                      </span>
                    </div>
                  );
                }
                return (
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
                );
              })}

            {/* Earned Act 5 StatusStamp("FIRST TO FINISH") in Lane 1 */}
            {stampExit > 0.005 && (
              <div
                style={{
                  position: "absolute",
                  left: FIRST_TO_FINISH_STAMP_CUE.x,
                  top: FIRST_TO_FINISH_STAMP_CUE.y,
                  transform: "scale(0.62)",
                  transformOrigin: "left top",
                  pointerEvents: "none",
                  zIndex: 38,
                }}
              >
                <StatusStamp
                  text={FIRST_TO_FINISH_STAMP_CUE.text}
                  subLabel={FIRST_TO_FINISH_STAMP_CUE.subLabel}
                  triggerFrame={FIRST_TO_FINISH_STAMP_CUE.triggerFrame}
                  tone="success"
                  rotationDeg={FIRST_TO_FINISH_STAMP_CUE.rotationDeg}
                  slamSpeed="snappy"
                  exitOpacity={stampExit}
                />
              </div>
            )}
            {/* Subtle Centered Watermark anchored cleanly below Lane 4 & Depth Ruler inside Stage */}
            {envelopes.hudOpacity > 0.004 && (
              <BrandWatermark
                y={1592}
                opacity={0.44 * envelopes.hudOpacity}
              />
            )}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED TOP HOOK TITLE                                       */}
      {/* =================================================================== */}
      {envelopes.hudOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.hudOpacity,
            pointerEvents: "none",
            zIndex: 48,
          }}
        >
          {/* Massive Clean Borderless Blueprint Title ("WHO WILL GET THERE FIRST?") */}
          <div
            style={{
              position: "absolute",
              top: BLUEPRINT_LAYOUT.hookHeaderY,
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
              {firstIdx >= 0 ? (
                <>
                  {upperTitle.slice(0, firstIdx)}
                  <span style={{ color: theme.accentSuccess }}>FIRST</span>
                  {upperTitle.slice(firstIdx + 5)}
                </>
              ) : (
                upperTitle
              )}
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
          accentWord="CONSISTENCY"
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
                src: "audio/generated/FourMinersBlueprint_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[
          ...FOUR_MINERS_PHYSICAL_SFX,
          ...DIALOGUE_BUBBLE_SFX_EVENTS,
        ].sort((a, b) => a.frame - b.frame)}
      />
    </AbsoluteFill>
  );
};

export const FourMinersBlueprint: React.FC<FourMinersBlueprintProps> = (
  props
) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <FourMinersBlueprintInner {...props} />
    </ThemeProvider>
  );
};
