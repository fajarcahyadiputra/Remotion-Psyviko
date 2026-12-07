import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SoundEngine, type SfxEvent } from "../../components/audio/SoundEngine";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { BreathRing, ImpactBurst } from "../../components/fx/InteractiveFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { CoverSlide, EndCtaSlide } from "../../components/hud/CoverCtaSlides";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { SpeechBubble } from "../../components/hud/SpeechBubble";
import { StatusStamp } from "../../components/hud/StatusStamp";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../lib/theme";
import {
  evaluateLoopEnvelope,
  getActiveBubble,
  getActiveHeader,
  RECHARGED_STAMP_CUE,
  scaleCanonicalFrame,
} from "./cues";
import {
  PartyCrowd,
  PartyCup,
  PartyFurniture,
  PartyVenueBackdrop,
  QuietSanctuaryBackdrop,
  QuietSanctuaryFurniture,
  RoomDoor,
  SocialBattery,
  WarmLamp,
  WarmTeaMug,
} from "./PropsRegistry";
import {
  COZY_CHAIR_X,
  evaluateSocialBatteryFrame,
  QUIET_LAMP_X,
  SIDE_TABLE_X,
} from "./scenes";
import {
  BASE_FRAMES,
  computeSocialBatteryTiming,
  FPS,
  LAYOUT,
  type SocialBatteryContrastProps,
  TIMELINE,
} from "./timeline";

const PanelBatteryHud: React.FC<{
  title: string;
  percent: number;
  accent: "amber" | "crimson" | "coldBlue" | "white";
  opacity: number;
}> = ({ title, percent, accent, opacity }) => {
  const hex =
    accent === "amber"
      ? COLORS.amber
      : accent === "crimson"
        ? COLORS.crimson
        : accent === "coldBlue"
          ? COLORS.coldBlue
          : COLORS.textPrimary;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, opacity }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: 9999,
            backgroundColor: hex,
            boxShadow: `0 0 10px ${hex}`,
          }}
        />
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: 30,
            letterSpacing: "0.08em",
            lineHeight: 1,
            color: COLORS.textPrimary,
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </span>
      </div>

      <span
        style={{
          fontFamily: FONTS.hud,
          fontSize: 18,
          fontWeight: 900,
          letterSpacing: "0.08em",
          fontVariantNumeric: "tabular-nums",
          color: hex,
          padding: "5px 12px",
          borderRadius: 8,
          backgroundColor: "rgba(9, 9, 11, 0.85)",
          border: `1.5px solid ${hex}88`,
          whiteSpace: "nowrap",
        }}
      >
        {`BATTERY: ${percent}%`}
      </span>
    </div>
  );
};

export const SocialBatteryContrast: React.FC<SocialBatteryContrastProps> = ({
  durationSec = 34,
  hookTitle,
  punchlineLine1,
  punchlineLine2,
  bgmSrc = "audio/music/Epic Spectrum - Ethos (freetouse.com).mp3",
  bgmStartSec = 8,
  bgmVolume = 0.62,
  sfxGain = 1.0,
  enableAudio = true,
  coverCta,
}) => {
  const frame = useCurrentFrame();

  const timing = React.useMemo(
    () =>
      computeSocialBatteryTiming({
        durationSec,
        hookTitle,
        punchlineLine1,
        punchlineLine2,
        coverCta,
      }),
    [durationSec, hookTitle, punchlineLine1, punchlineLine2, coverCta]
  );

  const {
    resolved,
    mainFrames,
    coverFrames,
    ctaFrames,
    ctaStartFrame,
  } = timing;

  // Offset every canonical cue frame by +coverFrames so triggers align perfectly with global Remotion frame!
  const s = (canonical: number) =>
    coverFrames + scaleCanonicalFrame(canonical, mainFrames);

  const inCover = coverFrames > 0 && frame < coverFrames;
  const inCta = ctaFrames > 0 && frame >= ctaStartFrame;
  const inPreCtaGap =
    ctaFrames > 0 &&
    frame >= coverFrames + Math.round((TIMELINE.LOOP_BLACKOUT_START / BASE_FRAMES) * mainFrames) &&
    frame < ctaStartFrame;

  const localMainFrame = Math.max(0, frame - coverFrames);
  const storyFrame = (localMainFrame / Math.max(1, mainFrames)) * BASE_FRAMES;

  const loopEnv = evaluateLoopEnvelope(storyFrame);
  const state = evaluateSocialBatteryFrame(storyFrame);
  const activeHeader = getActiveHeader(storyFrame, hookTitle);
  const activeBubble = getActiveBubble(storyFrame);

  // Strict 10 Clean Story SFX + 1 optional CTA entry tick (punchy 0.64-0.80 range, zero clipping)
  const sfxEvents = React.useMemo<SfxEvent[]>(() => {
    const g = (v: number) => Math.min(0.88, Number((v * sfxGain).toFixed(3)));
    const list: SfxEvent[] = [
      { frame: s(TIMELINE.A_SPARK_CHIME), type: "sfx_coin_drop", volume: g(0.64), playbackRate: 1.05 },
      { frame: s(TIMELINE.B_DRAIN_1_SFX), type: "siphonDrain", volume: g(0.64), playbackRate: 1.0 },
      { frame: s(TIMELINE.B_DRAIN_2_SFX), type: "siphonDrain", volume: g(0.68), playbackRate: 0.88 },
      { frame: s(TIMELINE.B_CRITICAL_12_SFX), type: "slipWarning", volume: g(0.74), playbackRate: 0.94 },
      { frame: s(TIMELINE.A_ROUND2_CHIME), type: "coinCompound", volume: g(0.68), playbackRate: 1.05 },
      { frame: s(TIMELINE.B_DOOR_SHUT), type: "carDoorHeavy", volume: g(0.74), playbackRate: 1.15 },
      { frame: s(TIMELINE.B_LAMP_ON), type: "sfx_ui_tick", volume: g(0.64), playbackRate: 1.1 },
      { frame: s(TIMELINE.B_RECHARGE_100), type: "sfx_coin_final", volume: g(0.8), playbackRate: 1.0 },
      { frame: s(TIMELINE.STAMP_RECHARGED), type: "sfx_stamp_slam", volume: g(0.72), playbackRate: 1.06 },
      { frame: s(TIMELINE.PUNCHLINE_TRIGGER), type: "sfx_punchline_drop", volume: g(0.78), playbackRate: 1.0 },
    ];
    if (ctaFrames > 0) {
      list.push({
        frame: ctaStartFrame + 2,
        type: "sfx_ui_tick",
        volume: g(0.6),
        playbackRate: 0.96,
      });
    }
    return list;
  }, [coverFrames, mainFrames, ctaFrames, ctaStartFrame, sfxGain]);

  const audioLayer = (
    <SoundEngine
      muted={!enableAudio}
      events={sfxEvents}
      bgm={{
        src: bgmSrc,
        randomFromLibrary: false,
        baseVolume: bgmVolume,
        trimBefore: Math.round(bgmStartSec * FPS),
        fadeInFrames: 18,
        fadeOutFrames: ctaFrames > 0 ? 64 : 84,
        loop: true,
        duckingZones: [
          {
            startFrame: s(TIMELINE.PRE_PUNCHLINE_DUCK_START),
            endFrame: s(TIMELINE.PUNCHLINE_TRIGGER),
            multiplier: 0.65,
            rampFrames: 18,
          },
        ],
      }}
    />
  );

  // Full-screen End CTA Slide (when enabled in coverCtaConfig)
  if (inCta) {
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
        <EndCtaSlide
          localFrame={frame - ctaStartFrame}
          durationFrames={ctaFrames}
          headline={resolved.cta.headline}
          subtext={resolved.cta.subtext}
          buttonText={resolved.cta.buttonText}
          handle={resolved.cta.handle}
          accent={resolved.cta.accent}
        />
        {audioLayer}
      </AbsoluteFill>
    );
  }

  // Clean #09090B blackout (either original loop blackout or 10f breathing gap before CTA)
  if (inPreCtaGap || (!inCover && loopEnv.isBlackout)) {
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
        {audioLayer}
      </AbsoluteFill>
    );
  }

  // Render CoverSlide on top (cross-dissolves seamlessly into Frame 0 of the main story during its final 12f!)
  const coverOverlay = inCover ? (
    <CoverSlide
      localFrame={frame}
      durationFrames={coverFrames}
      kicker={resolved.cover.kicker}
      title={resolved.cover.title}
      subtitle={resolved.cover.subtitle}
      badgeText={resolved.cover.badgeText}
      accent={resolved.cover.accent}
    />
  ) : null;

  // Before the Cover's exit cross-dissolve starts, skip rendering the stage underneath for crisp f0 performance
  const coverCrossfadeLead = Math.min(14, Math.max(5, Math.round(coverFrames * 0.35)));
  if (inCover && frame < Math.max(0, coverFrames - coverCrossfadeLead)) {
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
        {coverOverlay}
        {audioLayer}
      </AbsoluteFill>
    );
  }

  const { panelA, panelB, camera } = state;
  const hudFade = loopEnv.contentOpacity * (1 - camera.punchlineDim * 0.95);

  // Project character world coordinates through the smooth gimbal camera so SpeechBubble stays locked cleanly above speaker!
  const projectX = (worldX: number) =>
    540 + (worldX - 540) * camera.scale + camera.translateX;
  const projectY = (worldY: number) =>
    960 + (worldY - 960) * camera.scale + camera.translateY;

  const bubblePos = activeBubble
    ? activeBubble.target === "panelA"
      ? {
          x: Math.max(280, Math.min(650, projectX(panelA.char.x + 12))),
          y: Math.max(418, Math.min(468, projectY(panelA.batteryY - 82))),
        }
      : activeBubble.id === "bubble-b-quiet"
        ? {
            x: Math.max(270, Math.min(620, projectX(panelB.char.x + 12))),
            y: Math.max(1070, Math.min(1155, projectY(panelB.batteryY - 88))),
          }
        : {
            x: Math.max(280, Math.min(650, projectX(panelB.char.x - 10))),
            y: Math.max(1055, Math.min(1120, projectY(panelB.batteryY - 92))),
          }
    : null;

  const panelBHudAccent: "amber" | "crimson" | "coldBlue" | "white" =
    panelB.batteryMode === "critical"
      ? "crimson"
      : panelB.batteryMode === "energized" || panelB.batteryMode === "charging"
        ? "amber"
        : "coldBlue";

  const panelBPartyAccent: "amber" | "coldBlue" | "crimson" =
    panelB.crowdNoise > 0.72 ? "crimson" : "coldBlue";

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack, overflow: "hidden" }}>
      {/* =====================================================================
          LAYER 1: SMOOTH GIMBAL TRACKING CAMERA (Bg 0.25x Parallax + Mid Furniture + Hero Stickmen)
         ===================================================================== */}
      <AbsoluteFill
        style={{
          transform: `translate(${(camera.translateX + camera.shakeX).toFixed(2)}px, ${(
            camera.translateY + camera.shakeY
          ).toFixed(2)}px) scale(${camera.scale.toFixed(4)}) rotate(${camera.shakeRotDeg.toFixed(2)}deg)`,
          transformOrigin: "540px 960px",
          opacity: loopEnv.contentOpacity,
        }}
      >
        <svg
          width={LAYOUT.WIDTH}
          height={LAYOUT.HEIGHT}
          viewBox={`0 0 ${LAYOUT.WIDTH} ${LAYOUT.HEIGHT}`}
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            <radialGradient id="sb-glow-a" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={COLORS.amber}
                stopOpacity={Math.min(0.14, panelA.warmGlowOpacity)}
              />
              <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
            </radialGradient>

            <radialGradient id="sb-atmo-cold-b" cx="68%" cy="68%" r="50%">
              <stop
                offset="0%"
                stopColor={COLORS.coldBlue}
                stopOpacity={(0.14 * panelB.coldFatigueAtmo).toFixed(3)}
              />
              <stop offset="100%" stopColor="#0B1120" stopOpacity={0} />
            </radialGradient>

            <radialGradient id="sb-atmo-warm-b" cx="24%" cy="76%" r="48%">
              <stop
                offset="0%"
                stopColor={COLORS.amber}
                stopOpacity={(0.14 * panelB.warmSolitudeAtmo).toFixed(3)}
              />
              <stop offset="100%" stopColor="#0B1120" stopOpacity={0} />
            </radialGradient>

            <clipPath id="sb-clip-a">
              <rect
                x={-160}
                y={LAYOUT.PANEL_A_TOP - 80}
                width={LAYOUT.WIDTH + 320}
                height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP + 80}
              />
            </clipPath>
            <clipPath id="sb-clip-b">
              <rect
                x={-160}
                y={LAYOUT.PANEL_B_TOP}
                width={LAYOUT.WIDTH + 320}
                height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP + 120}
              />
            </clipPath>
          </defs>

          {/* Clean Noir Canvas Backdrops (oversized slightly so smooth gimbal panning never reveals edges) */}
          <rect
            x={-160}
            y={LAYOUT.PANEL_A_TOP - 80}
            width={LAYOUT.WIDTH + 320}
            height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP + 80}
            fill={COLORS.bgBlack}
          />
          <rect
            x={-160}
            y={LAYOUT.PANEL_B_TOP}
            width={LAYOUT.WIDTH + 320}
            height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP + 120}
            fill="#0B1120"
          />

          {/* ==================== PANEL A (TOP — THE EXTROVERT) ==================== */}
          <g clipPath="url(#sb-clip-a)" opacity={panelA.opacity}>
            {/* BG LAYER (0.25x Parallax): Overhead Warm Party String Lights + Ambient Bokeh */}
            <g
              transform={`translate(${camera.bgParallaxX.toFixed(2)}, ${camera.bgParallaxY.toFixed(2)})`}
            >
              <PartyVenueBackdrop
                startX={140}
                endX={900}
                topY={412}
                accent="amber"
                intensity={0.9}
                frame={frame}
              />
            </g>

            <circle
              cx={panelA.char.x + 20}
              cy={LAYOUT.GROUND_Y_A - 125}
              r={215}
              fill="url(#sb-glow-a)"
            />

            {/* Ground Floor Line */}
            <line
              x1={LAYOUT.SAFE_LEFT - 60}
              y1={LAYOUT.GROUND_Y_A}
              x2={LAYOUT.SAFE_RIGHT + 100}
              y2={LAYOUT.GROUND_Y_A}
              stroke={COLORS.borderSubtle}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <rect
              x={LAYOUT.SAFE_LEFT - 60}
              y={LAYOUT.GROUND_Y_A + 2}
              width={LAYOUT.SAFE_RIGHT - LAYOUT.SAFE_LEFT + 160}
              height={54}
              fill="rgba(24, 24, 27, 0.35)"
            />

            {/* MIDGROUND FURNITURE: High-Top Cocktail Table + 120 BPM Pulsing Speaker */}
            <PartyFurniture
              tableX={536}
              speakerX={868}
              groundY={LAYOUT.GROUND_Y_A}
              bassIntensity={0.78}
              bassAccent="amber"
              frame={frame}
            />

            {/* PROP 2: PartyCrowd (with Guest #1 clinking cup & feeding amber sparks!) */}
            <PartyCrowd
              baseX={panelA.crowdBaseX}
              groundY={LAYOUT.GROUND_Y_A}
              noiseIntensity={panelA.crowdNoise}
              transferMode={panelA.crowdTransfer}
              targetBatteryX={panelA.batteryX}
              targetBatteryY={panelA.batteryY}
              clinkProgress={panelA.clinkProgress}
              frame={frame}
            />

            {/* Character A — The Extrovert (with interactive held PartyCup attached to front hand!) */}
            <StickmanRig
              renderStyle="cinematic"
              pose={panelA.char.pose}
              blendToPose={panelA.char.blendToPose}
              blendFactor={panelA.char.blendFactor}
              poseOffset={panelA.char.poseOffset}
              x={panelA.char.x}
              y={panelA.char.y}
              scale={1.05}
              facing={panelA.char.facing}
              expression={panelA.char.expression}
              headIcon={panelA.char.headIcon}
              strainLevel={panelA.char.strainLevel}
              actionPulse={panelA.char.actionPulse}
              headLookTarget={panelA.char.headLookTarget}
              accent="amber"
              auraIntensity={0.28}
              idleSeed={11}
              renderFrontHandProp={
                panelA.holdingCup
                  ? (hand) => (
                      <PartyCup
                        x={hand.x + 4}
                        y={hand.y - 6}
                        accent="amber"
                        clinkFlash={panelA.clinkFlash}
                      />
                    )
                  : undefined
              }
            />

            {/* PROP 1: Overhead SocialBattery */}
            <SocialBattery
              cx={panelA.batteryX}
              cy={panelA.batteryY}
              percent={panelA.batteryPercent}
              mode={panelA.batteryMode}
              popScale={panelA.batteryPopScale}
              frame={frame}
            />

            <ImpactBurst
              variant="spark"
              x={panelA.batteryX}
              y={panelA.batteryY}
              triggerFrame={s(TIMELINE.A_SPARK_CHIME)}
              accent="amber"
              scale={0.95}
              durationFrames={24}
              seed={301}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="spark"
              x={panelA.batteryX}
              y={panelA.batteryY}
              triggerFrame={s(TIMELINE.A_ROUND2_CHIME)}
              accent="amber"
              scale={1.05}
              durationFrames={26}
              seed={302}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
          </g>

          {/* ==================== CENTER HAIRLINE DIVIDER ==================== */}
          <line
            x1={LAYOUT.SAFE_LEFT - 60}
            y1={LAYOUT.DIVIDER_Y}
            x2={LAYOUT.SAFE_RIGHT + 100}
            y2={LAYOUT.DIVIDER_Y}
            stroke={COLORS.borderSubtle}
            strokeWidth={2}
          />

          {/* ==================== PANEL B (BOTTOM — THE INTROVERT) ==================== */}
          <g clipPath="url(#sb-clip-b)" opacity={panelB.opacity}>
            <rect
              x={LAYOUT.DOOR_X}
              y={LAYOUT.PANEL_B_TOP}
              width={LAYOUT.WIDTH - LAYOUT.DOOR_X + 160}
              height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP + 120}
              fill="url(#sb-atmo-cold-b)"
            />
            <rect
              x={-160}
              y={LAYOUT.PANEL_B_TOP}
              width={LAYOUT.DOOR_X + 160}
              height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP + 120}
              fill="url(#sb-atmo-warm-b)"
            />

            {/* BG LAYER (0.25x Parallax): Quiet Night Window (Left) + Party String Lights (Right) */}
            <g
              transform={`translate(${camera.bgParallaxX.toFixed(2)}, ${camera.bgParallaxY.toFixed(2)})`}
            >
              <QuietSanctuaryBackdrop
                windowX={168}
                windowY={1168}
                warmth={panelB.lampOnProgress}
                frame={frame}
              />
              <PartyVenueBackdrop
                startX={442}
                endX={900}
                topY={1055}
                accent={panelBPartyAccent}
                intensity={panelB.crowdOpacity}
                frame={frame}
              />
            </g>

            {/* Ground Floor Line */}
            <line
              x1={LAYOUT.SAFE_LEFT - 60}
              y1={LAYOUT.GROUND_Y_B}
              x2={LAYOUT.SAFE_RIGHT + 100}
              y2={LAYOUT.GROUND_Y_B}
              stroke={panelB.warmSolitudeAtmo > 0.4 ? "#78350F" : COLORS.borderSubtle}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <rect
              x={LAYOUT.SAFE_LEFT - 60}
              y={LAYOUT.GROUND_Y_B + 2}
              width={LAYOUT.SAFE_RIGHT - LAYOUT.SAFE_LEFT + 160}
              height={54}
              fill="rgba(15, 23, 42, 0.45)"
            />

            {/* MIDGROUND FURNITURE — Left Quiet Sanctuary: Rug + Plush CozyChair + Side Table + Steaming Mug */}
            <QuietSanctuaryFurniture
              chairX={COZY_CHAIR_X}
              tableX={SIDE_TABLE_X}
              groundY={LAYOUT.GROUND_Y_B}
              warmth={panelB.lampOnProgress}
              mugOnTable={panelB.mugOnTable}
              frame={frame}
            />

            {/* PROP 4: WarmLamp beside CozyChair */}
            <WarmLamp
              x={QUIET_LAMP_X}
              groundY={LAYOUT.GROUND_Y_B}
              height={210}
              onProgress={panelB.lampOnProgress}
              chargingTargetX={panelB.batteryX}
              chargingTargetY={panelB.batteryY}
              isCharging={panelB.lampCharging}
              frame={frame}
            />

            {/* MIDGROUND FURNITURE — Right Party Side: High-Top Table + Pulsing Bass Speaker */}
            <PartyFurniture
              tableX={606}
              speakerX={868}
              groundY={LAYOUT.GROUND_Y_B}
              bassIntensity={panelB.crowdNoise}
              bassAccent={panelBPartyAccent}
              showExtraCupOnTable={panelB.extraCupOnTable}
              frame={frame}
              opacity={panelB.crowdOpacity}
            />

            {/* PROP 2: PartyCrowd */}
            <PartyCrowd
              baseX={panelB.crowdBaseX}
              groundY={LAYOUT.GROUND_Y_B}
              noiseIntensity={panelB.crowdNoise}
              transferMode={panelB.crowdTransfer}
              targetBatteryX={panelB.batteryX}
              targetBatteryY={panelB.batteryY}
              frame={frame}
              opacity={panelB.crowdOpacity}
            />

            {/* Calm Warm Amber BreathRing while sipping tea in CozyChair */}
            <BreathRing
              x={COZY_CHAIR_X}
              y={LAYOUT.GROUND_Y_B - 120}
              triggerFrame={s(TIMELINE.B_BREATH_START)}
              durationFrames={Math.max(
                20,
                s(TIMELINE.B_BREATH_END) - s(TIMELINE.B_BREATH_START)
              )}
              accent="amber"
              maxRadius={92}
              exitOpacity={loopEnv.endStateExitOpacity}
            />

            {/* Character B — The Introvert (holds awkward party cup at party, then steaming WarmTeaMug in CozyChair!) */}
            <StickmanRig
              renderStyle="cinematic"
              pose={panelB.char.pose}
              blendToPose={panelB.char.blendToPose}
              blendFactor={panelB.char.blendFactor}
              poseOffset={panelB.char.poseOffset}
              x={panelB.char.x}
              y={panelB.char.y}
              anchorMode={panelB.char.anchorMode}
              scale={1.05}
              facing={panelB.char.facing}
              expression={panelB.char.expression}
              headIcon={panelB.char.headIcon}
              strainLevel={panelB.char.strainLevel}
              actionPulse={panelB.char.actionPulse}
              headLookTarget={panelB.char.headLookTarget}
              accent={
                panelB.batteryMode === "critical"
                  ? "crimson"
                  : panelB.batteryMode === "energized" || panelB.batteryMode === "charging"
                    ? "amber"
                    : "coldBlue"
              }
              auraIntensity={
                panelB.batteryMode === "energized" || panelB.batteryMode === "charging"
                  ? 0.32
                  : 0.16
              }
              idleSeed={29}
              renderFrontHandProp={
                panelB.holdingPartyCup
                  ? (hand) => <PartyCup x={hand.x + 3} y={hand.y - 5} accent="coldBlue" />
                  : panelB.holdingTeaMug
                    ? (hand) => (
                        <WarmTeaMug
                          x={hand.x + 6}
                          y={hand.y - 4}
                          steaming={true}
                          frame={frame}
                        />
                      )
                    : undefined
              }
            />

            {/* PROP 3: RoomDoor (Threshold at x = 425px) */}
            <RoomDoor
              x={LAYOUT.DOOR_X}
              groundY={LAYOUT.GROUND_Y_B}
              height={LAYOUT.DOOR_HEIGHT}
              closeProgress={panelB.doorCloseProgress}
              shutFlash={panelB.doorShutFlash}
            />

            {/* PROP 1: Overhead SocialBattery */}
            <SocialBattery
              cx={panelB.batteryX}
              cy={panelB.batteryY}
              percent={panelB.batteryPercent}
              mode={panelB.batteryMode}
              popScale={panelB.batteryPopScale}
              frame={frame}
            />

            <ImpactBurst
              variant="spark"
              x={panelB.batteryX}
              y={panelB.batteryY}
              triggerFrame={s(TIMELINE.B_RECHARGE_100)}
              accent="amber"
              scale={1.25}
              durationFrames={32}
              seed={401}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="ring"
              x={panelB.batteryX}
              y={panelB.batteryY}
              triggerFrame={s(TIMELINE.B_RECHARGE_100)}
              accent="amber"
              scale={1.15}
              durationFrames={28}
              seed={402}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
          </g>
        </svg>

        <EnvironmentFX
          mode="none"
          vignetteStrength={0.44}
          filmGrainOpacity={0.04}
          seed={712}
        />
      </AbsoluteFill>

      {/* =====================================================================
          LAYER 2: FIXED HUD LAYER (Strict Mobile Safe Zone x: 80-900, y: 230-1600)
         ===================================================================== */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ opacity: loopEnv.contentOpacity }}>
          <BrandWatermark text="P S Y V I K O" />
        </div>

        {activeHeader && (
          <div
            style={{
              position: "absolute",
              left: LAYOUT.SAFE_LEFT,
              top: LAYOUT.HEADER_TOP,
              width: LAYOUT.SAFE_RIGHT - LAYOUT.SAFE_LEFT,
              height: LAYOUT.HEADER_BOTTOM - LAYOUT.HEADER_TOP,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: activeHeader.opacity,
              zIndex: 25,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "10px 24px",
                borderRadius: 9999,
                backgroundColor: "rgba(9, 9, 11, 0.88)",
                border: `1.5px solid ${
                  activeHeader.kind === "hook"
                    ? "rgba(250, 250, 250, 0.35)"
                    : "rgba(161, 161, 170, 0.28)"
                }`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize:
                    activeHeader.text.length > 28
                      ? 30
                      : activeHeader.kind === "hook"
                        ? 40
                        : 34,
                  letterSpacing: "0.08em",
                  lineHeight: 1,
                  color: COLORS.textPrimary,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {activeHeader.text}
              </span>
            </div>
          </div>
        )}

        <div style={{ position: "absolute", left: LAYOUT.HUD_A_X, top: LAYOUT.HUD_A_Y, zIndex: 22 }}>
          <PanelBatteryHud
            title="THE EXTROVERT"
            percent={panelA.batteryPercent}
            accent="amber"
            opacity={panelA.opacity * hudFade}
          />
        </div>

        <div style={{ position: "absolute", left: LAYOUT.HUD_B_X, top: LAYOUT.HUD_B_Y, zIndex: 22 }}>
          <PanelBatteryHud
            title="THE INTROVERT"
            percent={panelB.batteryPercent}
            accent={panelBHudAccent}
            opacity={panelB.opacity * hudFade}
          />
        </div>

        {activeBubble && bubblePos && (
          <SpeechBubble
            key={activeBubble.id}
            text={activeBubble.text}
            x={bubblePos.x}
            y={bubblePos.y}
            startFrame={s(activeBubble.startFrame)}
            endFrame={s(activeBubble.endFrame)}
            tailPosition={activeBubble.tailPosition}
            fontSize={24}
            exitOpacity={loopEnv.endStateExitOpacity}
          />
        )}

        {storyFrame >= RECHARGED_STAMP_CUE.triggerFrame && !loopEnv.isLoopReset && (
          <div
            style={{
              position: "absolute",
              left: 472,
              top: 1068,
              transform: "scale(0.78)",
              transformOrigin: "left top",
              zIndex: 30,
              opacity:
                storyFrame >= TIMELINE.PUNCHLINE_TRIGGER
                  ? 0.35 * loopEnv.endStateExitOpacity
                  : loopEnv.endStateExitOpacity,
            }}
          >
            <StatusStamp
              variant="stamp"
              text={RECHARGED_STAMP_CUE.text}
              subLabel={RECHARGED_STAMP_CUE.subLabel}
              triggerFrame={s(RECHARGED_STAMP_CUE.triggerFrame)}
              accent="amber"
              rotationDeg={-6}
              slamSpeed="snappy"
              exitOpacity={loopEnv.endStateExitOpacity}
            />
          </div>
        )}

        {!loopEnv.isLoopReset && (
          <PunchlineOverlay
            triggerFrame={s(TIMELINE.PUNCHLINE_TRIGGER)}
            line1={punchlineLine1}
            line2={punchlineLine2}
            accent="amber"
            backdropOpacity={0.65}
            shakeIntensity={5}
            shakeDurationFrames={12}
            fadeOutStartFrame={s(TIMELINE.LOOP_FADEOUT_START)}
            fadeOutEndFrame={s(TIMELINE.LOOP_BLACKOUT_START)}
            offsetY={-115}
          />
        )}
      </AbsoluteFill>

      {coverOverlay}
      {audioLayer}
    </AbsoluteFill>
  );
};
