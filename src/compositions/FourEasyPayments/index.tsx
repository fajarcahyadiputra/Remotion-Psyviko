import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { SoundEngine, type SfxEvent } from "../../components/audio/SoundEngine";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { ImpactBurst } from "../../components/fx/InteractiveFX";
import { BrandWatermark } from "../../components/hud/BrandWatermark";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { SpeechBubble } from "../../components/hud/SpeechBubble";
import { StatusStamp } from "../../components/hud/StatusStamp";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { COLORS, FONTS } from "../../lib/theme";
import {
  TRAPPED_STAMP_CUE,
  evaluateLoopEnvelope,
  getActiveBubble,
  getActiveHeader,
} from "./cues";
import {
  AnkleDebtChain,
  CarriedItemStack,
  CashBankJar,
  CashCoin,
  PaidSneakerBox,
  SplitKioskButton,
  StorefrontDisplay,
} from "./PropsRegistry";
import { evaluateFourEasyPaymentsFrame } from "./scenes";
import {
  type FourEasyPaymentsProps,
  FPS,
  LAYOUT,
  TIMELINE,
} from "./timeline";

/**
 * Clean, Minimal, Rock-Solid 10-Event SFX Mix (Zero rapid-fire clutter, even comfortable volumes)
 */
const SFX_EVENTS: SfxEvent[] = [
  { frame: TIMELINE.A_TAP_1, type: "sfx_ui_tick", volume: 0.42, playbackRate: 1.0 },
  { frame: TIMELINE.A_CHAIN_1, type: "chainClank", volume: 0.5, playbackRate: 1.0 },
  { frame: TIMELINE.B_DROP_1, type: "sfx_coin_drop", volume: 0.46, playbackRate: 1.0 },
  { frame: TIMELINE.A_CHAIN_2, type: "chainClank", volume: 0.5, playbackRate: 0.97 },
  { frame: TIMELINE.A_CHAIN_3, type: "chainClank", volume: 0.52, playbackRate: 0.94 },
  { frame: TIMELINE.A_CHAIN_4, type: "chainClank", volume: 0.55, playbackRate: 0.91 },
  { frame: TIMELINE.B_DROP_4, type: "sfx_coin_final", volume: 0.54, playbackRate: 1.0 },
  { frame: TIMELINE.DUE_SLAM, type: "sfx_avalanche_hit", volume: 0.62, playbackRate: 1.0 },
  { frame: TIMELINE.TRAPPED_STAMP, type: "sfx_stamp_slam", volume: 0.58, playbackRate: 1.0 },
  { frame: TIMELINE.PUNCHLINE_TRIGGER, type: "sfx_punchline_drop", volume: 0.6, playbackRate: 1.0 },
];

export const FourEasyPayments: React.FC<FourEasyPaymentsProps> = ({
  hookTitle,
  punchlineLine1,
  punchlineLine2,
  bgmSrc = "audio/music/Walen - Dark Heart (freetouse.com).mp3",
  bgmStartSec = 8,
  bgmVolume = 0.46,
  enableAudio = true,
}) => {
  const frame = useCurrentFrame();
  const loopEnv = evaluateLoopEnvelope(frame);
  const state = evaluateFourEasyPaymentsFrame(frame);
  const activeHeader = getActiveHeader(frame, hookTitle);
  const activeBubble = getActiveBubble(frame);

  // Rock-solid studio music track: steady volume, 1 subtle pre-punchline dip, smooth tail fade-out (ZERO volume bounce!)
  const audioLayer = (
    <SoundEngine
      muted={!enableAudio}
      events={SFX_EVENTS}
      bgm={{
        src: bgmSrc,
        randomFromLibrary: false,
        baseVolume: bgmVolume,
        trimBefore: Math.round(bgmStartSec * FPS),
        fadeInFrames: 18,
        fadeOutFrames: 96,
        loop: true,
        duckingZones: [
          {
            startFrame: TIMELINE.PUNCHLINE_TRIGGER - 50,
            endFrame: TIMELINE.PUNCHLINE_TRIGGER,
            multiplier: 0.65,
            rampFrames: 18,
          },
        ],
      }}
    />
  );

  // Strict 0% Ghosting Guarantee during pure #09090B blackout (f2100-f2118)
  if (loopEnv.isBlackout) {
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack }}>
        {audioLayer}
      </AbsoluteFill>
    );
  }

  const { panelA, panelB, camera } = state;
  const hudFade = loopEnv.contentOpacity * (1 - camera.punchlineDim * 0.95);

  // SpeechBubble anchor cleanly spaced above speaking character inside safe zone (x: 240..700)
  const bubblePos = activeBubble
    ? activeBubble.target === "panelA"
      ? {
          x: Math.max(240, Math.min(700, panelA.char.x)),
          y: Math.max(460, LAYOUT.GROUND_Y_A - 296),
        }
      : {
          x: Math.max(240, Math.min(700, panelB.char.x)),
          y: Math.max(1110, LAYOUT.GROUND_Y_B - 296),
        }
    : null;

  // Hand anchor for Panel A's carried item boxes
  const handAX =
    panelA.char.facing === "right" ? panelA.char.x + 34 : panelA.char.x - 34;
  const handAY = LAYOUT.GROUND_Y_A - 108;

  // Hand anchor for Panel B's carried cash / paid sneaker box
  const handBX =
    panelB.char.facing === "right" ? panelB.char.x + 36 : panelB.char.x - 36;
  const handBY = LAYOUT.GROUND_Y_B - 112;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgBlack, overflow: "hidden" }}>
      {/* =====================================================================
          LAYER 1: STAGE CAMERA (Clean Single-Metaphor Visual Storytelling)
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
            <radialGradient id="glow-a" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={panelA.isDueNow ? COLORS.crimson : "#FAFAFA"}
                stopOpacity={Math.min(0.15, panelA.glowOpacity)}
              />
              <stop offset="100%" stopColor={COLORS.bgBlack} stopOpacity={0} />
            </radialGradient>
            <radialGradient id="glow-b" cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={COLORS.amber}
                stopOpacity={Math.min(0.15, panelB.glowOpacity)}
              />
              <stop offset="100%" stopColor={COLORS.bgSlate} stopOpacity={0} />
            </radialGradient>
            <clipPath id="clip-a">
              <rect
                x={0}
                y={LAYOUT.PANEL_A_TOP}
                width={LAYOUT.WIDTH}
                height={LAYOUT.PANEL_A_BOTTOM - LAYOUT.PANEL_A_TOP}
              />
            </clipPath>
            <clipPath id="clip-b">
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

          {/* ==================== PANEL A (TOP — 4 EASY PAYMENTS) ==================== */}
          <g clipPath="url(#clip-a)" opacity={panelA.opacity}>
            <circle
              cx={panelA.char.x}
              cy={LAYOUT.GROUND_Y_A - 115}
              r={190}
              fill="url(#glow-a)"
            />

            {/* Crisp Floor Line */}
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

            {/* Literal Product Storefront Display */}
            <StorefrontDisplay
              x={LAYOUT.STORE_A_X}
              groundY={LAYOUT.GROUND_Y_A}
              item={panelA.storeItem}
              accent={COLORS.coldBlue}
            />

            {/* Crimson [4x PAY • $100 NOW] Kiosk */}
            {panelA.kioskOpacity > 0.01 && (
              <g opacity={panelA.kioskOpacity}>
                <SplitKioskButton
                  x={LAYOUT.KIOSK_A_X}
                  groundY={LAYOUT.GROUND_Y_A}
                  pressed={panelA.kioskPressed}
                  frame={frame}
                />
              </g>
            )}

            {/* Literal Ankle Iron Chain + -$400 Balls -> Giant -$1,600 DUE Anchor */}
            <AnkleDebtChain
              ankleX={panelA.char.x - 16}
              groundY={LAYOUT.GROUND_Y_A}
              ballCount={panelA.ballCount}
              fuseProgress={panelA.fuseProgress}
              tugPullPx={panelA.tugPullPx}
              frame={frame}
            />

            {/* Dropped boxes on floor during Due Date */}
            {panelA.itemsDropped && (
              <CarriedItemStack
                items={panelA.carriedItems}
                handX={handAX}
                handY={handAY}
                groundY={LAYOUT.GROUND_Y_A}
                dropped={true}
                dropProgress={panelA.itemsDropProgress}
              />
            )}

            {/* Character A */}
            <StickmanRig
              renderStyle="cinematic"
              pose={panelA.char.pose}
              poseOffset={panelA.char.poseOffset}
              x={panelA.char.x}
              y={panelA.char.y}
              scale={1.06}
              facing={panelA.char.facing}
              expression={panelA.char.expression}
              headIcon={panelA.char.headIcon}
              strainLevel={panelA.char.strainLevel}
              actionPulse={panelA.char.actionPulse}
              headLookTarget={panelA.char.headLookTarget}
              accent={panelA.isDueNow ? "crimson" : "white"}
              auraIntensity={panelA.isDueNow ? 0.32 : 0.14}
              idleSeed={11}
            />

            {/* Held boxes stack */}
            {!panelA.itemsDropped && panelA.carriedItems.length > 0 && (
              <CarriedItemStack
                items={panelA.carriedItems}
                handX={handAX}
                handY={handAY}
                groundY={LAYOUT.GROUND_Y_A}
                dropped={false}
                dropProgress={0}
              />
            )}

            {/* Clean Impact Bursts on Chain Locks & Due Date Slam */}
            {[
              TIMELINE.A_CHAIN_1,
              TIMELINE.A_CHAIN_2,
              TIMELINE.A_CHAIN_3,
              TIMELINE.A_CHAIN_4,
            ].map((tf, i) => (
              <ImpactBurst
                key={tf}
                variant="spark"
                x={panelA.char.x - 16}
                y={LAYOUT.GROUND_Y_A - 12}
                triggerFrame={tf}
                accent="crimson"
                scale={0.85}
                seed={120 + i}
                exitOpacity={loopEnv.endStateExitOpacity}
              />
            ))}
            <ImpactBurst
              variant="dust"
              x={275}
              y={LAYOUT.GROUND_Y_A}
              triggerFrame={TIMELINE.DUE_SLAM}
              accent="crimson"
              scale={1.5}
              seed={148}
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

          {/* ==================== PANEL B (BOTTOM — SAVE & PAY FULL) ==================== */}
          <g clipPath="url(#clip-b)" opacity={panelB.opacity}>
            <circle
              cx={panelB.char.x}
              cy={LAYOUT.GROUND_Y_B - 115}
              r={190}
              fill="url(#glow-b)"
            />

            {/* Crisp Floor Line */}
            <line
              x1={LAYOUT.SAFE_LEFT}
              y1={LAYOUT.GROUND_Y_B}
              x2={LAYOUT.SAFE_RIGHT + 20}
              y2={LAYOUT.GROUND_Y_B}
              stroke={COLORS.borderSubtle}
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

            {/* Literal Cash Bank Jar ($0 -> $400) */}
            <CashBankJar
              x={LAYOUT.JAR_B_X}
              groundY={LAYOUT.GROUND_Y_B}
              savedAmount={panelB.savedAmount}
              visible={panelB.jarVisible}
            />

            {/* Literal Sneakers Storefront Display (becomes $400 PAID counter at handoff!) */}
            <StorefrontDisplay
              x={LAYOUT.STORE_B_X}
              groundY={LAYOUT.GROUND_Y_B}
              item={panelB.storeItem}
              accent={panelB.paidInFull ? COLORS.amber : COLORS.coldBlue}
              paidCashOnCounter={panelB.paidCashOnCounter}
            />

            {/* Character B — Zero chains, calm upright posture */}
            <StickmanRig
              renderStyle="cinematic"
              pose={panelB.char.pose}
              poseOffset={panelB.char.poseOffset}
              x={panelB.char.x}
              y={panelB.char.y}
              scale={1.06}
              facing={panelB.char.facing}
              expression={panelB.char.expression}
              headIcon={panelB.char.headIcon}
              strainLevel={panelB.char.strainLevel}
              actionPulse={panelB.char.actionPulse}
              headLookTarget={panelB.char.headLookTarget}
              accent={panelB.paidInFull ? "amber" : "white"}
              auraIntensity={panelB.paidInFull ? 0.34 : 0.14}
              idleSeed={29}
            />

            {/* Dropping $100 Cash Bill */}
            {panelB.coinVisible && (
              <CashCoin x={panelB.coinX} y={panelB.coinY} label="$100" />
            )}

            {/* Carrying $400 Cash Stack to Storefront Counter */}
            {panelB.carriedCashVisible && (
              <CashCoin x={handBX} y={handBY} label="$400" />
            )}

            {/* Carrying Glowing PAID • OWNED Sneakers Box Freely */}
            {panelB.paidBoxCarried && (
              <PaidSneakerBox x={handBX} y={handBY} />
            )}

            {/* Clean Warm Amber Breakthrough Bursts */}
            <ImpactBurst
              variant="ring"
              x={LAYOUT.JAR_B_X}
              y={LAYOUT.GROUND_Y_B - 115}
              triggerFrame={TIMELINE.B_DROP_1}
              accent="amber"
              scale={0.75}
              seed={201}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="spark"
              x={LAYOUT.JAR_B_X}
              y={LAYOUT.GROUND_Y_B - 115}
              triggerFrame={TIMELINE.B_DROP_4}
              accent="amber"
              scale={1.35}
              durationFrames={34}
              seed={204}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
            <ImpactBurst
              variant="ring"
              x={LAYOUT.STORE_B_X}
              y={LAYOUT.GROUND_Y_B - 85}
              triggerFrame={TIMELINE.B_PAY_HANDOFF}
              accent="amber"
              scale={1.2}
              seed={206}
              exitOpacity={loopEnv.endStateExitOpacity}
            />
          </g>
        </svg>

        <EnvironmentFX
          mode="none"
          vignetteStrength={0.44}
          filmGrainOpacity={0.04}
          seed={404}
        />
      </AbsoluteFill>

      {/* =====================================================================
          LAYER 2: FIXED HUD LAYER (Strict Safe Zone x: 80-900, y: 230-1600)
         ===================================================================== */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ opacity: loopEnv.contentOpacity }}>
          <BrandWatermark text="P S Y V I K O" />
        </div>

        {/* Top Global Phase Header */}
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
                  fontSize: activeHeader.kind === "hook" ? 42 : 36,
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

        {/* PANEL A HONEST REAL-MONEY HUD (DEBT: -$0 -> -$1,600) */}
        <div
          style={{
            position: "absolute",
            left: LAYOUT.HUD_A_X,
            top: LAYOUT.HUD_A_Y,
            width: LAYOUT.SAFE_RIGHT - LAYOUT.HUD_A_X,
            opacity: panelA.opacity * hudFade,
            zIndex: 22,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 9999,
                  backgroundColor: COLORS.crimson,
                  boxShadow: `0 0 10px ${COLORS.crimson}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 32,
                  letterSpacing: "0.08em",
                  lineHeight: 1,
                  color: COLORS.textPrimary,
                }}
              >
                BUY NOW, PAY LATER (4x)
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 24,
                  fontWeight: 900,
                  letterSpacing: "0.04em",
                  fontVariantNumeric: "tabular-nums",
                  color: panelA.debtAmount > 0 ? COLORS.crimson : COLORS.textPrimary,
                }}
              >
                DEBT: {panelA.debtAmount > 0 ? `-$${panelA.debtAmount.toLocaleString("en-US")}` : "$0"}
              </span>

              {panelA.ballCount > 0 && (
                <span
                  style={{
                    padding: "4px 12px",
                    borderRadius: 6,
                    backgroundColor: panelA.isDueNow
                      ? "rgba(225, 29, 72, 0.28)"
                      : "rgba(225, 29, 72, 0.14)",
                    border: `1.5px solid ${COLORS.crimson}88`,
                    fontFamily: FONTS.hud,
                    fontSize: 15,
                    fontWeight: 900,
                    letterSpacing: "0.08em",
                    fontVariantNumeric: "tabular-nums",
                    color: COLORS.crimson,
                  }}
                >
                  {panelA.isDueNow
                    ? "OVERDUE • ALL DUE"
                    : `${panelA.ballCount} ACTIVE ${panelA.ballCount === 1 ? "PLAN" : "PLANS"}`}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* PANEL B HONEST REAL-MONEY HUD (CASH: $0 -> $400 | DEBT: $0) */}
        <div
          style={{
            position: "absolute",
            left: LAYOUT.HUD_B_X,
            top: LAYOUT.HUD_B_Y,
            width: LAYOUT.SAFE_RIGHT - LAYOUT.HUD_B_X,
            opacity: panelB.opacity * hudFade,
            zIndex: 22,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 9999,
                  backgroundColor: COLORS.amber,
                  boxShadow: `0 0 10px ${COLORS.amber}`,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 32,
                  letterSpacing: "0.08em",
                  lineHeight: 1,
                  color: COLORS.textPrimary,
                }}
              >
                SAVE &amp; PAY IN FULL
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 24,
                  fontWeight: 900,
                  letterSpacing: "0.04em",
                  fontVariantNumeric: "tabular-nums",
                  color: COLORS.amber,
                  textShadow: panelB.paidInFull
                    ? `0 0 18px ${COLORS.amber}88`
                    : undefined,
                }}
              >
                {panelB.paidInFull
                  ? "OWNED: 100% • DEBT: $0"
                  : `CASH: $${panelB.savedAmount} / $400  •  DEBT: $0`}
              </span>
            </div>
          </div>
        </div>

        {/* SINGLE GLOBAL SPEECH BUBBLE */}
        {activeBubble && bubblePos && (
          <SpeechBubble
            key={activeBubble.id}
            text={activeBubble.text}
            x={bubblePos.x}
            y={bubblePos.y}
            startFrame={activeBubble.startFrame}
            endFrame={activeBubble.endFrame}
            tailPosition={activeBubble.tailPosition}
            fontSize={26}
            exitOpacity={loopEnv.endStateExitOpacity}
          />
        )}

        {/* EARNED TRAPPED STAMP (Upper-Left Open Area in Panel A) */}
        {frame >= TRAPPED_STAMP_CUE.triggerFrame && !loopEnv.isLoopReset && (
          <div
            style={{
              position: "absolute",
              left: 112,
              top: 468,
              zIndex: 30,
              opacity:
                frame >= TIMELINE.PUNCHLINE_TRIGGER
                  ? 0.35 * loopEnv.endStateExitOpacity
                  : loopEnv.endStateExitOpacity,
            }}
          >
            <StatusStamp
              variant="stamp"
              text={TRAPPED_STAMP_CUE.text}
              subLabel={TRAPPED_STAMP_CUE.subLabel}
              triggerFrame={TRAPPED_STAMP_CUE.triggerFrame}
              accent="crimson"
              rotationDeg={-7}
              slamSpeed="dramatic"
              exitOpacity={loopEnv.endStateExitOpacity}
            />
          </div>
        )}

        {/* LATE PUNCHLINE OVERLAY (Strictly at f1920 = 88.9%, 2 balanced lines) */}
        {!loopEnv.isLoopReset && (
          <PunchlineOverlay
            triggerFrame={TIMELINE.PUNCHLINE_TRIGGER}
            line1={punchlineLine1}
            line2={punchlineLine2}
            accent="crimson"
            backdropOpacity={0.65}
            shakeIntensity={7}
            shakeDurationFrames={14}
            fadeOutStartFrame={TIMELINE.LOOP_FADEOUT_START}
            fadeOutEndFrame={TIMELINE.LOOP_BLACKOUT_START}
            offsetY={-115}
          />
        )}
      </AbsoluteFill>

      {audioLayer}
    </AbsoluteFill>
  );
};
