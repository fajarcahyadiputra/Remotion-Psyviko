import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { SoundEngine, type SfxEvent } from "../../components/audio/SoundEngine";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { BreathRing, ImpactBurst } from "../../components/fx/InteractiveFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { SpeechBubble } from "../../components/hud/SpeechBubble";
import { StatusStamp } from "../../components/hud/StatusStamp";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../lib/theme";
import {
  BURNED_OUT_STAMP_CUE,
  evaluateEndingFade,
  getActiveBubble,
  getActiveHeader,
  scaleCanonicalFrame,
} from "./cues";
import {
  DigitalClock,
  EnergyBatteryBar,
  GlowingPhone,
  MinimalBed,
} from "./PropsRegistry";
import { evaluateTwoAmDoomscrollFrame } from "./scenes";
import {
  BASE_FRAMES,
  FPS,
  LAYOUT,
  TIMELINE,
  type TwoAmDoomscrollTrapProps,
} from "./timeline";

export const TwoAmDoomscrollTrap: React.FC<TwoAmDoomscrollTrapProps> = ({
  hookTitle,
  punchlineLine1,
  punchlineLine2,
  bgmSrc = "audio/music/Walen - Dark Heart (freetouse.com).mp3",
  bgmStartSec = 19,
  bgmVolume = 0.46,
  enableAudio = true,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Flexible duration scaling: maps any durationSec smoothly onto canonical 1680f choreography
  const storyFrame = (frame / Math.max(1, durationInFrames)) * BASE_FRAMES;
  const s = (canonical: number) => scaleCanonicalFrame(canonical, durationInFrames);

  const endFade = evaluateEndingFade(storyFrame);
  const state = evaluateTwoAmDoomscrollFrame(storyFrame);
  const activeHeader = getActiveHeader(storyFrame, hookTitle);
  const activeBubble = getActiveBubble(storyFrame);

  // 10 Clean Impact SFX dynamically synced to flexible durationInFrames
  const sfxEvents = React.useMemo<SfxEvent[]>(
    () => [
      { frame: s(TIMELINE.A_PHONE_UNLOCK), type: "sfx_ui_tick", volume: 0.46, playbackRate: 1.0 },
      { frame: s(TIMELINE.B_PHONE_DOWN), type: "sfx_work_tick", volume: 0.48, playbackRate: 0.84 },
      { frame: s(TIMELINE.B_BREATH_START), type: "sfx_breath_calm", volume: 0.44, playbackRate: 1.0 },
      { frame: s(TIMELINE.CLOCK_12AM), type: "sfx_sub_rumble_soft", volume: 0.45, playbackRate: 1.0 },
      { frame: s(TIMELINE.CLOCK_2AM), type: "slipWarning", volume: 0.5, playbackRate: 0.92 },
      { frame: s(TIMELINE.B_CHARGE_100_BURST), type: "sfx_coin_final", volume: 0.56, playbackRate: 1.0 },
      { frame: s(TIMELINE.ALARM_7AM_A), type: "sfx_counter_reset", volume: 0.54, playbackRate: 1.15 },
      { frame: s(TIMELINE.A_COLLAPSE_HIT), type: "bodyCollapse", volume: 0.58, playbackRate: 1.0 },
      { frame: s(TIMELINE.STAMP_BURNED_OUT), type: "sfx_stamp_slam", volume: 0.6, playbackRate: 1.0 },
      { frame: s(TIMELINE.PUNCHLINE_TRIGGER), type: "sfx_punchline_drop", volume: 0.58, playbackRate: 1.0 },
    ],
    [durationInFrames]
  );

  // Beat-drop synced studio BGM (19.0s offset aligns Dark Heart's 27s drop -> Act 3 & 44s peak -> Punchline!)
  const audioLayer = (
    <SoundEngine
      muted={!enableAudio}
      events={sfxEvents}
      bgm={{
        src: bgmSrc,
        randomFromLibrary: false,
        baseVolume: bgmVolume,
        trimBefore: Math.round(bgmStartSec * FPS),
        fadeInFrames: 16,
        fadeOutFrames: 18,
        loop: true,
        duckingZones: [
          {
            startFrame: s(TIMELINE.PRE_PUNCHLINE_DUCK_START),
            endFrame: s(TIMELINE.PUNCHLINE_TRIGGER),
            multiplier: 0.66,
            rampFrames: 12,
          },
        ],
      }}
    />
  );

  const { panelA, panelB, camera } = state;
  const hudFade = endFade * (1 - camera.punchlineDim * 0.95);

  const bubblePos = activeBubble
    ? activeBubble.target === "panelA"
      ? {
          x: Math.max(255, Math.min(675, panelA.batteryX + 12)),
          y: Math.max(475, panelA.batteryY - 76),
        }
      : {
          x: Math.max(255, Math.min(675, panelB.batteryX + 12)),
          y: Math.max(1130, panelB.batteryY - 76),
        }
    : null;

  const panelAGlowHex =
    panelA.glowColor === "blue"
      ? COLORS.coldBlue
      : panelA.glowColor === "crimson"
        ? COLORS.crimson
        : "#FAFAFA";

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack, overflow: "hidden" }}>
      {/* =====================================================================
          LAYER 1: STAGE CAMERA (Atmospheric Color Shifts + 4 Literal Props + Smooth Rig)
         ===================================================================== */}
      <AbsoluteFill
        style={{
          transform: `translate(${camera.shakeX.toFixed(2)}px, ${(
            camera.translateY + camera.shakeY
          ).toFixed(2)}px) scale(${camera.scale.toFixed(4)}) rotate(${camera.shakeRotDeg.toFixed(2)}deg)`,
          transformOrigin: "540px 960px",
          opacity: endFade,
        }}
      >
        <svg
          width={LAYOUT.WIDTH}
          height={LAYOUT.HEIGHT}
          viewBox={`0 0 ${LAYOUT.WIDTH} ${LAYOUT.HEIGHT}`}
          style={{ position: "absolute", inset: 0 }}
        >
          <defs>
            {/* Atmospheric #5: Cold Blue-Light Midnight Wash in Panel A */}
            <radialGradient id="atmo-blue-a" cx="35%" cy="72%" r="65%">
              <stop
                offset="0%"
                stopColor="#1D4ED8"
                stopOpacity={(0.22 * panelA.nightBlueAtmosphere).toFixed(3)}
              />
              <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
            </radialGradient>

            {/* Atmospheric #5: Bleak Crimson 7 AM Exhaustion Wash in Panel A */}
            <radialGradient id="atmo-crimson-a" cx="60%" cy="75%" r="58%">
              <stop
                offset="0%"
                stopColor={COLORS.crimson}
                stopOpacity={(0.14 * panelA.bleakMorningAtmosphere).toFixed(3)}
              />
              <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
            </radialGradient>

            {/* Atmospheric #5: Warm Golden Morning Sunrise Horizon in Panel B */}
            <linearGradient id="atmo-sunrise-b" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop
                offset="0%"
                stopColor={COLORS.amber}
                stopOpacity={(0.2 * panelB.sunriseAtmosphere).toFixed(3)}
              />
              <stop
                offset="48%"
                stopColor="#F59E0B"
                stopOpacity={(0.07 * panelB.sunriseAtmosphere).toFixed(3)}
              />
              <stop offset="100%" stopColor="#0B1120" stopOpacity={0} />
            </linearGradient>

            <radialGradient id="doom-glow-a" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={panelAGlowHex}
                stopOpacity={Math.min(0.14, panelA.glowOpacity)}
              />
              <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
            </radialGradient>
            <radialGradient id="doom-glow-b" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={COLORS.amber}
                stopOpacity={Math.min(0.14, panelB.glowOpacity)}
              />
              <stop offset="100%" stopColor={COLORS.bgSlate} stopOpacity={0} />
            </radialGradient>

            <clipPath id="doom-clip-a">
              <rect
                x={0}
                y={LAYOUT.PANEL_A_TOP}
                width={LAYOUT.WIDTH}
                height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP}
              />
            </clipPath>
            <clipPath id="doom-clip-b">
              <rect
                x={0}
                y={LAYOUT.PANEL_B_TOP}
                width={LAYOUT.WIDTH}
                height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP}
              />
            </clipPath>
          </defs>

          <rect
            x={0}
            y={LAYOUT.PANEL_A_TOP}
            width={LAYOUT.WIDTH}
            height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP}
            fill={COLORS.bgBlack}
          />
          <rect
            x={0}
            y={LAYOUT.PANEL_B_TOP}
            width={LAYOUT.WIDTH}
            height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP}
            fill="#0B1120"
          />

          {/* ==================== PANEL A (TOP — 2 AM SCROLL) ==================== */}
          <g clipPath="url(#doom-clip-a)" opacity={panelA.opacity}>
            {/* Subtle Atmospheric Mood Shifts */}
            <rect
              x={0}
              y={LAYOUT.PANEL_A_TOP}
              width={LAYOUT.WIDTH}
              height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP}
              fill="url(#atmo-blue-a)"
            />
            <rect
              x={0}
              y={LAYOUT.PANEL_A_TOP}
              width={LAYOUT.WIDTH}
              height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP}
              fill="url(#atmo-crimson-a)"
            />

            <circle
              cx={panelA.char.x}
              cy={panelA.char.y - 60}
              r={195}
              fill="url(#doom-glow-a)"
            />

            <line
              x1={LAYOUT.SAFE_LEFT}
              y1={LAYOUT.GROUND_Y_A}
              x2={LAYOUT.SAFE_RIGHT + 20}
              y2={LAYOUT.GROUND_Y_A}
              stroke={COLORS.borderSubtle}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <rect
              x={LAYOUT.SAFE_LEFT}
              y={LAYOUT.GROUND_Y_A + 2}
              width={LAYOUT.SAFE_RIGHT - LAYOUT.SAFE_LEFT + 20}
              height={46}
              fill="rgba(24, 24, 27, 0.35)"
            />

            <DigitalClock
              cx={LAYOUT.CLOCK_A_X}
              cy={LAYOUT.CLOCK_A_Y}
              timeText={panelA.timeText}
              mode={panelA.clockMode}
              flipTriggerFrame={
                panelA.clockFlipCanonicalFrame !== undefined
                  ? s(panelA.clockFlipCanonicalFrame)
                  : undefined
              }
              frame={frame}
            />

            <MinimalBed
              leftX={LAYOUT.BED_LEFT_X}
              rightX={LAYOUT.BED_RIGHT_X}
              bedY={LAYOUT.BED_Y_A}
              groundY={LAYOUT.GROUND_Y_A}
              pillowX={LAYOUT.BED_PILLOW_X}
            />

            <StickmanRig
              renderStyle="cinematic"
              pose={panelA.char.pose}
              blendToPose={panelA.char.blendToPose}
              blendFactor={panelA.char.blendFactor}
              poseOffset={panelA.char.poseOffset}
              x={panelA.char.x}
              y={panelA.char.y}
              anchorMode={panelA.char.anchorMode}
              scale={1.04}
              facing={panelA.char.facing}
              expression={panelA.char.expression}
              headIcon={panelA.char.headIcon}
              strainLevel={panelA.char.strainLevel}
              actionPulse={panelA.char.actionPulse}
              headLookTarget={panelA.char.headLookTarget}
              accent={
                panelA.glowColor === "blue"
                  ? "coldBlue"
                  : panelA.glowColor === "crimson"
                    ? "crimson"
                    : "white"
              }
              auraIntensity={panelA.glowColor !== "white" ? 0.28 : 0.12}
              idleSeed={17}
            />

            {panelA.phoneVisible && (
              <GlowingPhone
                x={panelA.phoneX}
                y={panelA.phoneY}
                mode={panelA.phoneMode}
                rotationDeg={panelA.phoneRotDeg}
                siphonFrom={
                  panelA.siphonActive
                    ? { x: panelA.batteryX, y: panelA.batteryY }
                    : null
                }
                frame={frame}
              />
            )}

            <EnergyBatteryBar
              cx={panelA.batteryX}
              cy={panelA.batteryY}
              percent={panelA.energyPercent}
              charging={false}
              blinkCritical={panelA.blinkCritical}
              popTriggerFrame={
                panelA.batteryPopCanonicalFrame !== undefined
                  ? s(panelA.batteryPopCanonicalFrame)
                  : undefined
              }
              frame={frame}
            />

            <ImpactBurst
              variant="dust"
              x={615}
              y={LAYOUT.GROUND_Y_A}
              triggerFrame={s(TIMELINE.A_COLLAPSE_HIT)}
              accent="crimson"
              scale={1.2}
              seed={138}
              exitOpacity={endFade}
            />
          </g>

          {/* ==================== CENTER HAIRLINE DIVIDER ==================== */}
          <line
            x1={LAYOUT.SAFE_LEFT}
            y1={LAYOUT.DIVIDER_Y}
            x2={LAYOUT.SAFE_RIGHT}
            y2={LAYOUT.DIVIDER_Y}
            stroke={COLORS.borderSubtle}
            strokeWidth={2}
          />

          {/* ==================== PANEL B (BOTTOM — 10 PM SLEEP) ==================== */}
          <g clipPath="url(#doom-clip-b)" opacity={panelB.opacity}>
            {/* Atmospheric #5: Warm Golden Morning Sunrise Horizon Glow */}
            <rect
              x={0}
              y={LAYOUT.PANEL_B_TOP}
              width={LAYOUT.WIDTH}
              height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP}
              fill="url(#atmo-sunrise-b)"
            />

            <circle
              cx={panelB.char.x}
              cy={panelB.char.y - 60}
              r={195}
              fill="url(#doom-glow-b)"
            />

            <line
              x1={LAYOUT.SAFE_LEFT}
              y1={LAYOUT.GROUND_Y_B}
              x2={LAYOUT.SAFE_RIGHT + 20}
              y2={LAYOUT.GROUND_Y_B}
              stroke={panelB.sunriseAtmosphere > 0.4 ? "#78350F" : COLORS.borderSubtle}
              strokeWidth={3}
              strokeLinecap="round"
            />
            <rect
              x={LAYOUT.SAFE_LEFT}
              y={LAYOUT.GROUND_Y_B + 2}
              width={LAYOUT.SAFE_RIGHT - LAYOUT.SAFE_LEFT + 20}
              height={46}
              fill="rgba(15, 23, 42, 0.45)"
            />

            <DigitalClock
              cx={LAYOUT.CLOCK_B_X}
              cy={LAYOUT.CLOCK_B_Y}
              timeText={panelB.timeText}
              mode={panelB.clockMode}
              flipTriggerFrame={
                panelB.clockFlipCanonicalFrame !== undefined
                  ? s(panelB.clockFlipCanonicalFrame)
                  : undefined
              }
              frame={frame}
            />

            <MinimalBed
              leftX={LAYOUT.BED_LEFT_X}
              rightX={LAYOUT.BED_RIGHT_X}
              bedY={LAYOUT.BED_Y_B}
              groundY={LAYOUT.GROUND_Y_B}
              pillowX={LAYOUT.BED_PILLOW_X}
            />

            <BreathRing
              x={278}
              y={LAYOUT.BED_Y_B - 36}
              triggerFrame={s(TIMELINE.B_BREATH_START)}
              durationFrames={Math.max(20, s(TIMELINE.B_BREATH_END) - s(TIMELINE.B_BREATH_START))}
              accent="amber"
              maxRadius={96}
              exitOpacity={endFade}
            />

            <StickmanRig
              renderStyle="cinematic"
              pose={panelB.char.pose}
              blendToPose={panelB.char.blendToPose}
              blendFactor={panelB.char.blendFactor}
              poseOffset={panelB.char.poseOffset}
              x={panelB.char.x}
              y={panelB.char.y}
              anchorMode={panelB.char.anchorMode}
              scale={1.04}
              facing={panelB.char.facing}
              expression={panelB.char.expression}
              headIcon={panelB.char.headIcon}
              strainLevel={panelB.char.strainLevel}
              actionPulse={panelB.char.actionPulse}
              headLookTarget={panelB.char.headLookTarget}
              accent={panelB.energyPercent >= 30 ? "amber" : "white"}
              auraIntensity={panelB.energyPercent >= 100 ? 0.34 : 0.14}
              idleSeed={31}
            />

            {panelB.phoneVisible && (
              <GlowingPhone
                x={panelB.phoneX}
                y={panelB.phoneY}
                mode={panelB.phoneMode}
                rotationDeg={panelB.phoneRotDeg}
                frame={frame}
              />
            )}

            <EnergyBatteryBar
              cx={panelB.batteryX}
              cy={panelB.batteryY}
              percent={panelB.energyPercent}
              charging={panelB.charging}
              blinkCritical={false}
              popTriggerFrame={
                panelB.batteryPopCanonicalFrame !== undefined
                  ? s(panelB.batteryPopCanonicalFrame)
                  : undefined
              }
              frame={frame}
            />

            <ImpactBurst
              variant="spark"
              x={panelB.batteryX}
              y={panelB.batteryY}
              triggerFrame={s(TIMELINE.B_CHARGE_100_BURST)}
              accent="amber"
              scale={1.35}
              durationFrames={34}
              seed={230}
              exitOpacity={endFade}
            />
            <ImpactBurst
              variant="ring"
              x={panelB.batteryX}
              y={panelB.batteryY}
              triggerFrame={s(TIMELINE.B_CHARGE_100_BURST)}
              accent="amber"
              scale={1.2}
              durationFrames={30}
              seed={231}
              exitOpacity={endFade}
            />
          </g>
        </svg>

        <EnvironmentFX
          mode="none"
          vignetteStrength={0.44}
          filmGrainOpacity={0.04}
          seed={505}
        />
      </AbsoluteFill>

      {/* =====================================================================
          LAYER 2: FIXED HUD LAYER (ZERO Redundant TIME/ENERGY Clutter!)
         ===================================================================== */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ opacity: endFade }}>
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
              opacity: activeHeader.opacity * endFade,
              zIndex: 25,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "10px 26px",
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
                  fontSize: activeHeader.kind === "hook" ? 42 : 34,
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

        {/* PANEL A ULTRA-CLEAN SINGLE-LINE LABEL (Zero duplicate TIME/ENERGY — Clock & Battery carry them!) */}
        <div
          style={{
            position: "absolute",
            left: LAYOUT.HUD_A_X,
            top: LAYOUT.HUD_A_Y,
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            opacity: panelA.opacity * hudFade,
            zIndex: 22,
          }}
        >
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: 9999,
              backgroundColor: COLORS.coldBlue,
              boxShadow: `0 0 10px ${COLORS.coldBlue}`,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 34,
              letterSpacing: "0.08em",
              lineHeight: 1,
              color: COLORS.textPrimary,
            }}
          >
            2 AM SCROLL
          </span>
        </div>

        {/* PANEL B ULTRA-CLEAN SINGLE-LINE LABEL */}
        <div
          style={{
            position: "absolute",
            left: LAYOUT.HUD_B_X,
            top: LAYOUT.HUD_B_Y,
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            opacity: panelB.opacity * hudFade,
            zIndex: 22,
          }}
        >
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: 9999,
              backgroundColor: COLORS.amber,
              boxShadow: `0 0 10px ${COLORS.amber}`,
            }}
          />
          <span
            style={{
              fontFamily: FONTS.display,
              fontSize: 34,
              letterSpacing: "0.08em",
              lineHeight: 1,
              color: COLORS.textPrimary,
            }}
          >
            10 PM SLEEP
          </span>
        </div>

        {/* SINGLE GLOBAL SPEECH BUBBLE */}
        {activeBubble && bubblePos && (
          <SpeechBubble
            key={activeBubble.id}
            text={activeBubble.text}
            x={bubblePos.x}
            y={bubblePos.y}
            startFrame={s(activeBubble.startFrame)}
            endFrame={s(activeBubble.endFrame)}
            tailPosition={activeBubble.tailPosition}
            fontSize={25}
            exitOpacity={endFade}
          />
        )}

        {/* EARNED BURNED OUT STAMP */}
        {storyFrame >= BURNED_OUT_STAMP_CUE.triggerFrame && (
          <div
            style={{
              position: "absolute",
              left: 452,
              top: 472,
              transform: "scale(0.8)",
              transformOrigin: "left top",
              zIndex: 30,
              opacity:
                storyFrame >= TIMELINE.PUNCHLINE_TRIGGER
                  ? 0.35 * endFade
                  : endFade,
            }}
          >
            <StatusStamp
              variant="stamp"
              text={BURNED_OUT_STAMP_CUE.text}
              subLabel={BURNED_OUT_STAMP_CUE.subLabel}
              triggerFrame={s(BURNED_OUT_STAMP_CUE.triggerFrame)}
              accent="crimson"
              rotationDeg={-6}
              slamSpeed="dramatic"
              exitOpacity={endFade}
            />
          </div>
        )}

        {/* LATE PUNCHLINE OVERLAY — Crisp hold until tight 12f retention fade-out */}
        <PunchlineOverlay
          triggerFrame={s(TIMELINE.PUNCHLINE_TRIGGER)}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accent="crimson"
          backdropOpacity={0.65}
          shakeIntensity={7}
          shakeDurationFrames={14}
          fadeOutStartFrame={s(TIMELINE.FINAL_FADEOUT_START)}
          fadeOutEndFrame={durationInFrames}
          offsetY={-115}
        />
      </AbsoluteFill>

      {audioLayer}
    </AbsoluteFill>
  );
};
