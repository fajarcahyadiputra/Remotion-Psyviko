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
  BROKE_STAMP_CUE,
  evaluateLoopEnvelope,
  getActiveBubble,
  getActiveHeader,
  scaleCanonicalFrame,
} from "./cues";
import {
  BalanceMeter,
  DeliveryBox,
  DeliveryBoxTower,
  OrderPhone,
  SkilletMeal,
} from "./PropsRegistry";
import { evaluateDoorDashHabitFrame } from "./scenes";
import {
  BASE_FRAMES,
  type DoorDashHabitTrapProps,
  FPS,
  LAYOUT,
  TIMELINE,
} from "./timeline";

export const DoorDashHabitTrap: React.FC<DoorDashHabitTrapProps> = ({
  hookTitle,
  punchlineLine1,
  punchlineLine2,
  bgmSrc = "audio/music/Walen - Dark Heart (freetouse.com).mp3",
  bgmStartSec = 14,
  bgmVolume = 0.46,
  enableAudio = true,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const storyFrame = (frame / Math.max(1, durationInFrames)) * BASE_FRAMES;
  const s = (canonical: number) => scaleCanonicalFrame(canonical, durationInFrames);

  const loopEnv = evaluateLoopEnvelope(storyFrame);
  const state = evaluateDoorDashHabitFrame(storyFrame);
  const activeHeader = getActiveHeader(storyFrame, hookTitle);
  const activeBubble = getActiveBubble(storyFrame);

  // Strict 11 Clean SFX Events (<= 12 cap, zero spam, steady volumes 0.44-0.60)
  const sfxEvents = React.useMemo<SfxEvent[]>(
    () => [
      { frame: s(TIMELINE.A_TAP_1), type: "sfx_ui_tick", volume: 0.46, playbackRate: 1.0 },
      { frame: s(TIMELINE.A_BOX_1_LAND), type: "sfx_work_tick", volume: 0.5, playbackRate: 0.85 },
      { frame: s(TIMELINE.B_SKILLET_SFX), type: "sfx_coin_drop", volume: 0.46, playbackRate: 0.92 },
      { frame: s(TIMELINE.B_DEDUCT_1), type: "sfx_ui_tick", volume: 0.44, playbackRate: 1.08 },
      { frame: s(TIMELINE.A_STACK_W2), type: "sfx_work_tick", volume: 0.48, playbackRate: 0.9 },
      { frame: s(TIMELINE.A_STACK_W3), type: "sfx_boulder_thud", volume: 0.52, playbackRate: 1.02 },
      { frame: s(TIMELINE.A_STACK_W4), type: "slipWarning", volume: 0.5, playbackRate: 0.94 },
      { frame: s(TIMELINE.B_SAVINGS_CHIME), type: "sfx_coin_final", volume: 0.56, playbackRate: 1.0 },
      { frame: s(TIMELINE.A_FINAL_SLAM), type: "sfx_avalanche_hit", volume: 0.58, playbackRate: 1.0 },
      { frame: s(TIMELINE.STAMP_BROKE), type: "sfx_stamp_slam", volume: 0.6, playbackRate: 1.0 },
      { frame: s(TIMELINE.PUNCHLINE_TRIGGER), type: "sfx_punchline_drop", volume: 0.58, playbackRate: 1.0 },
    ],
    [durationInFrames]
  );

  // Studio-Stable Real Library Music (14.0s offset aligns Dark Heart's 44.0s peak DEAD-ON Punchline at 30.0s!)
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
        fadeOutFrames: 84,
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

  // Strict 0% Ghosting Guarantee during pure #09090B blackout (f1980-f1996)
  if (loopEnv.isBlackout) {
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
        {audioLayer}
      </AbsoluteFill>
    );
  }

  const { panelA, panelB, camera } = state;
  const hudFade = loopEnv.contentOpacity * (1 - camera.punchlineDim * 0.95);

  // Safe SpeechBubble positioning: stays cleanly above speaking character inside x: [260, 680]
  const bubblePos = activeBubble
    ? activeBubble.target === "panelA"
      ? {
          x: Math.max(290, Math.min(660, panelA.char.x + 28)),
          y: Math.max(485, LAYOUT.GROUND_Y_A - 285),
        }
      : {
          x: Math.max(290, Math.min(660, panelB.char.x + 40)),
          y: Math.max(1135, LAYOUT.GROUND_Y_B - 285),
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
          LAYER 1: STAGE CAMERA (Atmospheric Glows + 4 Core Literal Props + Stickmen)
         ===================================================================== */}
      <AbsoluteFill
        style={{
          transform: `translate(${camera.shakeX.toFixed(2)}px, ${(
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
            <radialGradient id="dd-atmo-crimson-a" cx="34%" cy="76%" r="60%">
              <stop
                offset="0%"
                stopColor={COLORS.crimson}
                stopOpacity={(0.14 * panelA.crimsonDrainAtmo).toFixed(3)}
              />
              <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
            </radialGradient>
            <linearGradient id="dd-atmo-amber-b" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop
                offset="0%"
                stopColor={COLORS.amber}
                stopOpacity={(0.17 * panelB.warmAmberAtmo).toFixed(3)}
              />
              <stop
                offset="50%"
                stopColor={COLORS.amber}
                stopOpacity={(0.05 * panelB.warmAmberAtmo).toFixed(3)}
              />
              <stop offset="100%" stopColor="#0B1120" stopOpacity={0} />
            </linearGradient>

            <radialGradient id="dd-glow-a" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={panelAGlowHex}
                stopOpacity={Math.min(0.14, panelA.glowOpacity)}
              />
              <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
            </radialGradient>
            <radialGradient id="dd-glow-b" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={COLORS.amber}
                stopOpacity={Math.min(0.14, panelB.glowOpacity)}
              />
              <stop offset="100%" stopColor={COLORS.bgSlate} stopOpacity={0} />
            </radialGradient>

            <clipPath id="dd-clip-a">
              <rect
                x={0}
                y={LAYOUT.PANEL_A_TOP}
                width={LAYOUT.WIDTH}
                height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP}
              />
            </clipPath>
            <clipPath id="dd-clip-b">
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

          {/* ==================== PANEL A (TOP — DELIVERY: -$30 / MEAL) ==================== */}
          <g clipPath="url(#dd-clip-a)" opacity={panelA.opacity}>
            <rect
              x={0}
              y={LAYOUT.PANEL_A_TOP}
              width={LAYOUT.WIDTH}
              height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP}
              fill="url(#dd-atmo-crimson-a)"
            />
            <circle
              cx={panelA.char.x}
              cy={LAYOUT.GROUND_Y_A - 115}
              r={190}
              fill="url(#dd-glow-a)"
            />

            {/* Crisp Ground Floor */}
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

            {/* PROP 1: DeliveryBoxTower (Zone x: 150-355px, grounded flush on groundY_A = 835px) */}
            <DeliveryBoxTower
              count={panelA.stackedBoxCount}
              col1X={LAYOUT.STACK_COL1_X}
              col2X={LAYOUT.STACK_COL2_X}
              groundY={LAYOUT.GROUND_Y_A}
              latestLandFrame={
                panelA.latestLandCanonicalFrame !== undefined
                  ? s(panelA.latestLandCanonicalFrame)
                  : undefined
              }
              towerWobbleDeg={panelA.towerWobbleDeg}
              frame={frame}
            />

            {/* Character A */}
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
              accent={
                panelA.glowColor === "blue"
                  ? "coldBlue"
                  : panelA.glowColor === "crimson"
                    ? "crimson"
                    : "white"
              }
              auraIntensity={panelA.glowColor !== "white" ? 0.28 : 0.12}
              idleSeed={19}
            />

            {/* Active Incoming / Caught -$30 DeliveryBox */}
            {panelA.activeBoxVisible && (
              <DeliveryBox
                cx={panelA.activeBoxX}
                bottomY={panelA.activeBoxBottomY}
                rotationDeg={panelA.activeBoxRotDeg}
              />
            )}

            {/* PROP 4: OrderPhone */}
            {panelA.phoneVisible && (
              <OrderPhone
                x={panelA.phoneX}
                y={panelA.phoneY}
                mode={panelA.phoneMode}
                rotationDeg={panelA.phoneRotDeg}
                tapProgress={panelA.phoneTapProgress}
                vibrateOffset={panelA.phoneVibrateOffset}
                frame={frame}
              />
            )}

            {/* Tactile Cardboard Dust Bursts on Week 2 / Week 3 / Week 4 & Final Box Slams */}
            <ImpactBurst
              variant="dust"
              x={LAYOUT.STACK_COL2_X}
              y={LAYOUT.GROUND_Y_A - 2 * 28}
              triggerFrame={s(TIMELINE.A_STACK_W2)}
              accent="crimson"
              scale={0.85}
              seed={131}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="dust"
              x={LAYOUT.STACK_COL1_X}
              y={LAYOUT.GROUND_Y_A - 6 * 28}
              triggerFrame={s(TIMELINE.A_STACK_W3)}
              accent="crimson"
              scale={1.0}
              seed={133}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="dust"
              x={LAYOUT.STACK_COL1_X}
              y={LAYOUT.GROUND_Y_A - 9 * 28}
              triggerFrame={s(TIMELINE.A_STACK_W4)}
              accent="crimson"
              scale={1.1}
              seed={135}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="dust"
              x={LAYOUT.STACK_COL2_X}
              y={LAYOUT.GROUND_Y_A - 9 * 28}
              triggerFrame={s(TIMELINE.A_FINAL_SLAM)}
              accent="crimson"
              scale={1.3}
              seed={137}
              exitOpacity={loopEnv.endStateExitOpacity}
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

          {/* ==================== PANEL B (BOTTOM — HOME COOK: -$6 / MEAL) ==================== */}
          <g clipPath="url(#dd-clip-b)" opacity={panelB.opacity}>
            <rect
              x={0}
              y={LAYOUT.PANEL_B_TOP}
              width={LAYOUT.WIDTH}
              height={LAYOUT.PANEL_B_BOTTOM - LAYOUT.PANEL_B_TOP}
              fill="url(#dd-atmo-amber-b)"
            />
            <circle
              cx={panelB.char.x}
              cy={LAYOUT.GROUND_Y_B - 115}
              r={190}
              fill="url(#dd-glow-b)"
            />

            {/* Crisp Ground Floor */}
            <line
              x1={LAYOUT.SAFE_LEFT}
              y1={LAYOUT.GROUND_Y_B}
              x2={LAYOUT.SAFE_RIGHT + 20}
              y2={LAYOUT.GROUND_Y_B}
              stroke={panelB.warmAmberAtmo > 0.4 ? "#78350F" : COLORS.borderSubtle}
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

            {/* Calm Warm Amber BreathRing */}
            <BreathRing
              x={panelB.char.x}
              y={LAYOUT.GROUND_Y_B - 135}
              triggerFrame={s(TIMELINE.B_BREATH_START)}
              durationFrames={Math.max(20, s(TIMELINE.B_BREATH_END) - s(TIMELINE.B_BREATH_START))}
              accent="amber"
              maxRadius={92}
              exitOpacity={loopEnv.endStateExitOpacity}
            />

            {/* Character B */}
            <StickmanRig
              renderStyle="cinematic"
              pose={panelB.char.pose}
              blendToPose={panelB.char.blendToPose}
              blendFactor={panelB.char.blendFactor}
              poseOffset={panelB.char.poseOffset}
              x={panelB.char.x}
              y={panelB.char.y}
              scale={1.05}
              facing={panelB.char.facing}
              expression={panelB.char.expression}
              headIcon={panelB.char.headIcon}
              strainLevel={panelB.char.strainLevel}
              actionPulse={panelB.char.actionPulse}
              headLookTarget={panelB.char.headLookTarget}
              accent={panelB.savedBadge ? "amber" : "white"}
              auraIntensity={panelB.savedBadge ? 0.34 : 0.14}
              idleSeed={37}
            />

            {/* PROP 2: SkilletMeal (steaming -$6 frying pan with mid-air food flips or warm dinner plate) */}
            {panelB.skilletVisible && (
              <SkilletMeal
                x={panelB.skilletX}
                y={panelB.skilletY}
                mode={panelB.skilletMode}
                flipAngleDeg={panelB.skilletFlipDeg}
                foodTossProgress={panelB.skilletFoodToss}
                showPricePill={panelB.showSkilletPrice}
                groundY={LAYOUT.GROUND_Y_B}
                frame={frame}
              />
            )}

            {/* Brief Phone Glance before decisive pocket */}
            {panelB.phoneVisible && (
              <OrderPhone
                x={panelB.phoneX}
                y={panelB.phoneY}
                mode="activeOrder"
                rotationDeg={panelB.phoneRotDeg}
                frame={frame}
              />
            )}

            {/* Warm Amber $480 SAVED Breakthrough Burst */}
            <ImpactBurst
              variant="spark"
              x={panelB.char.x}
              y={LAYOUT.GROUND_Y_B - 165}
              triggerFrame={s(TIMELINE.B_SAVINGS_CHIME)}
              accent="amber"
              scale={1.35}
              durationFrames={34}
              seed={215}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="ring"
              x={panelB.char.x}
              y={LAYOUT.GROUND_Y_B - 165}
              triggerFrame={s(TIMELINE.B_SAVINGS_CHIME)}
              accent="amber"
              scale={1.2}
              durationFrames={30}
              seed={216}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
          </g>
        </svg>

        <EnvironmentFX
          mode="none"
          vignetteStrength={0.44}
          filmGrainOpacity={0.04}
          seed={606}
        />
      </AbsoluteFill>

      {/* =====================================================================
          LAYER 2: FIXED HUD LAYER (Strict Safe Zone x: 80-900, y: 230-1600)
         ===================================================================== */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ opacity: loopEnv.contentOpacity }}>
          <BrandWatermark text="P S Y V I K O" />
        </div>

        {/* Top Global Header (HookHeader / PhaseHeader) */}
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

        {/* PROP 3 (Panel A): BalanceMeter — Zero duplicate text! */}
        <div
          style={{
            position: "absolute",
            left: LAYOUT.METER_A_X,
            top: LAYOUT.METER_A_Y,
            zIndex: 22,
          }}
        >
          <BalanceMeter
            label="DELIVERY: -$30 / MEAL"
            amount={panelA.balanceAmount}
            variant="delivery"
            popTriggerFrame={
              panelA.popCanonicalFrame !== undefined
                ? s(panelA.popCanonicalFrame)
                : undefined
            }
            deductPopup={
              panelA.deductPopup
                ? {
                    text: panelA.deductPopup.text,
                    triggerFrame: s(panelA.deductPopup.triggerCanonical),
                    accent: panelA.deductPopup.accent,
                  }
                : null
            }
            frame={frame}
            opacity={panelA.opacity * hudFade}
          />
        </div>

        {/* PROP 3 (Panel B): BalanceMeter — Zero duplicate text! */}
        <div
          style={{
            position: "absolute",
            left: LAYOUT.METER_B_X,
            top: LAYOUT.METER_B_Y,
            zIndex: 22,
          }}
        >
          <BalanceMeter
            label="HOME COOK: -$6 / MEAL"
            amount={panelB.balanceAmount}
            variant="homeCook"
            savedBadge={panelB.savedBadge}
            popTriggerFrame={
              panelB.popCanonicalFrame !== undefined
                ? s(panelB.popCanonicalFrame)
                : undefined
            }
            deductPopup={
              panelB.deductPopup
                ? {
                    text: panelB.deductPopup.text,
                    triggerFrame: s(panelB.deductPopup.triggerCanonical),
                    accent: panelB.deductPopup.accent,
                  }
                : null
            }
            frame={frame}
            opacity={panelB.opacity * hudFade}
          />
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
            exitOpacity={loopEnv.endStateExitOpacity}
          />
        )}

        {/* EARNED BROKE STAMP (Open Upper-Right Space, strictly x <= 840, zero overlap) */}
        {storyFrame >= BROKE_STAMP_CUE.triggerFrame && !loopEnv.isLoopReset && (
          <div
            style={{
              position: "absolute",
              left: 505,
              top: 446,
              transform: "scale(0.82)",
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
              text={BROKE_STAMP_CUE.text}
              subLabel={BROKE_STAMP_CUE.subLabel}
              triggerFrame={s(BROKE_STAMP_CUE.triggerFrame)}
              accent="crimson"
              rotationDeg={-7}
              slamSpeed="dramatic"
              exitOpacity={loopEnv.endStateExitOpacity}
            />
          </div>
        )}

        {/* LATE PUNCHLINE OVERLAY (Strictly at f1800 = 88.2%, 2 balanced lines) */}
        {!loopEnv.isLoopReset && (
          <PunchlineOverlay
            triggerFrame={s(TIMELINE.PUNCHLINE_TRIGGER)}
            line1={punchlineLine1}
            line2={punchlineLine2}
            accent="crimson"
            backdropOpacity={0.65}
            shakeIntensity={7}
            shakeDurationFrames={14}
            fadeOutStartFrame={s(TIMELINE.LOOP_FADEOUT_START)}
            fadeOutEndFrame={s(TIMELINE.LOOP_BLACKOUT_START)}
            offsetY={-115}
          />
        )}
      </AbsoluteFill>

      {audioLayer}
    </AbsoluteFill>
  );
};
