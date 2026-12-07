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
import { computeVaultCamera } from "./camera";
import {
  COMPOUND_WIN_STAMP_CUE,
  DIALOGUE_BUBBLE_SFX_EVENTS,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
} from "./cues";
import {
  GlassVaultPedestalBack,
  GlassVaultPedestalFront,
  StationWindowAndShadows,
  VaultGalleryBackdrop,
} from "./EnvironmentSet";
import {
  CashStackProp,
  CompoundingGearsProp,
  DroppingBillProp,
  IcedCoffeeCupProp,
  InflationErosionProp,
  SpenderBoxesProp,
} from "./PropsRegistry";
import { computeTwoHundredScene } from "./scenes";
import type { TwoHundredTwentyYearsEditorialProps } from "./schema";
import {
  computeLoopEnvelopes,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  PERSON_ORDER,
  TIMELINE,
  VAULT_LAYOUT,
  VAULT_PHYSICAL_SFX,
  type VaultPersonId,
} from "./timeline";

const PERSON_ACCESSORIES: Record<VaultPersonId, "cap" | "scarf" | "glasses"> = {
  spender: "cap",
  saver: "scarf",
  investor: "glasses",
};

const TwoHundredTwentyYearsInner: React.FC<
  TwoHundredTwentyYearsEditorialProps
> = ({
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
  const cam = computeVaultCamera(frame);
  const scene = computeTwoHundredScene(frame);

  // Fade StatusStamp out cleanly before Act 7 Punchline so zero stamp bleeds behind punchline text
  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.hudOpacity * envelopes.activeOverlayExitOpacity
      : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  const personAccent = (id: VaultPersonId): string => {
    if (id === "spender") return theme.accentDanger;
    if (id === "saver") return theme.accentWarm;
    return theme.accentSuccess;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* Warm Editorial Paper Grain Texture (faded cleanly to 0 at f=2100..2118 for 0% ghosting!) */}
      {envelopes.textureFade > 0.004 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={20} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA (Warm Editorial 3-Vault Financial Gallery)    */}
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
              {/* Layer A-Backdrop: Gallery Wall, Scale Guides ($50K/$100K/$150K) & Floor Line */}
              <VaultGalleryBackdrop />

              {/* Per-Station Single Composite Group (ZERO x-ray bleed on dimmed stations!) */}
              {PERSON_ORDER.map((id, idx) => {
                const st = VAULT_LAYOUT.stations[id];
                const state = scene.stations[id];
                const accent = personAccent(id);

                return (
                  <g key={`station-${id}`} opacity={state.stationOpacity}>
                    {/* Editorial Window & Ground ContactShadows */}
                    <StationWindowAndShadows
                      station={st}
                      windowProgress={scene.windowProgress}
                    />

                    {/* Spender Empty Delivery Box Pile behind/left of vault on groundY=1455 */}
                    {id === "spender" && (
                      <SpenderBoxesProp
                        baseX={st.vaultLeftX - 24}
                        groundY={VAULT_LAYOUT.groundY}
                        count={scene.spenderBoxCount}
                        compressionPx={state.compressionPx}
                      />
                    )}

                    {/* Glass Vault Back Pane */}
                    <GlassVaultPedestalBack station={st} />

                    {/* Physical Bundled Money Stack Inside Glass Vault */}
                    <CashStackProp
                      vaultCenterX={st.vaultCenterX}
                      surfaceY={VAULT_LAYOUT.surfaceY}
                      heightPx={state.stackHeightPx}
                      accentColor={accent}
                      compressionPx={state.compressionPx}
                      baseOffsetY={id === "investor" ? 34 : 0}
                    />

                    {/* Hero Prop #4: Investor Compounding Precision Gears & Bursting Bills */}
                    {id === "investor" && (
                      <CompoundingGearsProp
                        vaultCenterX={st.vaultCenterX}
                        surfaceY={VAULT_LAYOUT.surfaceY}
                        angleDeg={scene.investorGearAngleDeg}
                        burstProgress={scene.investorLidBurst}
                        frame={frame}
                      />
                    )}

                    {/* Hero Prop #3: Cash Saver Inflation Erosion (-3%/YR) */}
                    {id === "saver" && (
                      <InflationErosionProp
                        vaultCenterX={st.vaultCenterX}
                        vaultLeftX={st.vaultLeftX}
                        vaultRightX={st.vaultRightX}
                        surfaceY={VAULT_LAYOUT.surfaceY}
                        realHeightPx={state.stackHeightPx}
                        nominalHeightPx={state.nominalLineHeightPx}
                        intensity={scene.saverInflationIntensity}
                        frame={frame}
                      />
                    )}

                    {/* Dropping $200 Bill into Glass Vault Slot */}
                    <DroppingBillProp
                      x={st.vaultCenterX}
                      y={VAULT_LAYOUT.vaultTopY - 26}
                      progress={state.billDropProgress}
                      accentColor={accent}
                    />

                    {/* Glass Vault Front Rim, Hinged Lid & Editorial Pedestal Nameplate */}
                    <GlassVaultPedestalFront
                      station={st}
                      accentColor={accent}
                      lidBurstProgress={
                        id === "investor" ? scene.investorLidBurst : 0
                      }
                    />

                    {/* Grounded Standing Editorial Character (feet flush on groundY=1455, facing vault!) */}
                    <StickmanRig
                      pose={state.pose}
                      x={st.charX}
                      y={VAULT_LAYOUT.groundY}
                      scale={VAULT_LAYOUT.characterScale}
                      facing="left"
                      anchorMode="ground"
                      renderStyle={theme.defaultRenderStyle}
                      accessory={PERSON_ACCESSORIES[id]}
                      accentColor={accent}
                      expression={state.expression}
                      headIcon={state.headIcon}
                      headLookTarget={state.headLookTarget}
                      strainLevel={state.strainLevel}
                      actionPulse={state.actionPulse}
                      speakingIntensity={state.speakingIntensity}
                      idleSeed={7 + idx * 12}
                      filterId={`vault-person-${id}`}
                      renderFrontHandProp={(hand) =>
                        id === "spender" && state.holdCoffee ? (
                          <IcedCoffeeCupProp x={hand.x} y={hand.y} />
                        ) : null
                      }
                    />
                  </g>
                );
              })}

              {/* InteractionFX: TapRipples, MotionLines & FloatingDeltas */}
              {frame < TIMELINE.cleanCanvasStart && (
                <>
                  {/* Act 1 Deposit Ripples */}
                  <TapRipple
                    x={VAULT_LAYOUT.stations.saver.vaultCenterX}
                    y={VAULT_LAYOUT.vaultTopY}
                    triggerFrame={TIMELINE.firstDepositFrame}
                    durationFrames={20}
                    tone="warm"
                    maxRadius={30}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <TapRipple
                    x={VAULT_LAYOUT.stations.investor.vaultCenterX}
                    y={VAULT_LAYOUT.vaultTopY}
                    triggerFrame={TIMELINE.firstDepositFrame}
                    durationFrames={20}
                    tone="success"
                    maxRadius={30}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 2 Investor early drop ripple */}
                  <TapRipple
                    x={VAULT_LAYOUT.stations.investor.vaultCenterX}
                    y={VAULT_LAYOUT.vaultTopY}
                    triggerFrame={TIMELINE.investorEarlyDropFrame}
                    durationFrames={22}
                    tone="success"
                    maxRadius={34}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 3A Spender delivery box landing motion */}
                  <MotionLines
                    x={VAULT_LAYOUT.stations.spender.vaultLeftX - 24}
                    y={VAULT_LAYOUT.groundY - 140}
                    triggerFrame={TIMELINE.spenderBoxDropFrame}
                    angleDeg={90}
                    durationFrames={6}
                    tone="danger"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 4 Investor compounding surge ripple + gear motion */}
                  <TapRipple
                    x={VAULT_LAYOUT.stations.investor.vaultCenterX}
                    y={VAULT_LAYOUT.surfaceY - 18}
                    triggerFrame={TIMELINE.investorGrowthSurgeFrame}
                    durationFrames={24}
                    tone="success"
                    maxRadius={46}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={VAULT_LAYOUT.stations.investor.vaultCenterX}
                    y={VAULT_LAYOUT.surfaceY - 36}
                    triggerFrame={TIMELINE.investorGrowthSurgeFrame}
                    angleDeg={-90}
                    durationFrames={6}
                    tone="success"
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />

                  {/* Act 5 Year 20 Glass Lid Burst Radiance! */}
                  <TapRipple
                    x={VAULT_LAYOUT.stations.investor.vaultCenterX}
                    y={VAULT_LAYOUT.vaultTopY - 8}
                    triggerFrame={TIMELINE.vaultBurstFrame}
                    durationFrames={24}
                    tone="success"
                    maxRadius={68}
                    exitOpacity={envelopes.activeOverlayExitOpacity}
                  />
                  <MotionLines
                    x={VAULT_LAYOUT.stations.investor.vaultCenterX}
                    y={VAULT_LAYOUT.vaultTopY - 22}
                    triggerFrame={TIMELINE.vaultBurstFrame}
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
                      fontSize={20}
                      exitOpacity={envelopes.activeOverlayExitOpacity}
                    />
                  ))}
                </>
              )}
            </svg>

            {/* Per-Station Honest Real-Metric Wealth HUD Cards ($0 / $35,700 / $152,000) */}
            {envelopes.hudOpacity > 0.004 &&
              PERSON_ORDER.map((id) => {
                const st = VAULT_LAYOUT.stations[id];
                const state = scene.stations[id];
                const accent = personAccent(id);

                return (
                  <div
                    key={`hud-${id}`}
                    style={{
                      position: "absolute",
                      top: VAULT_LAYOUT.stationHudTopY,
                      left: st.stationCenterX - 110,
                      width: 220,
                      padding: "10px 12px",
                      borderRadius: 12,
                      backgroundColor: theme.hudBg,
                      border: `2px solid ${
                        id === "investor" && scene.investorLidBurst > 0.2
                          ? theme.accentSuccess
                          : id === "spender" && frame >= TIMELINE.spenderEmptyTapFrame
                            ? theme.accentDanger
                            : theme.hudBorder
                      }`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 4,
                      opacity:
                        Math.max(0.46, state.stationOpacity) *
                        envelopes.hudOpacity,
                      pointerEvents: "none",
                      zIndex: 30,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 40,
                        lineHeight: 1.0,
                        color: accent,
                        fontVariantNumeric: "tabular-nums",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {`$${state.displayDollars.toLocaleString("en-US")}`}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.hud,
                        fontSize: 12,
                        fontWeight: 900,
                        letterSpacing: "0.08em",
                        color:
                          id === "saver" && scene.saverInflationIntensity > 0.4
                            ? theme.accentDanger
                            : theme.textMuted,
                        fontVariantNumeric: "tabular-nums",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {state.metricSubLabel}
                    </span>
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

            {/* Earned Act 5 StatusStamp ("COMPOUND WIN") cleanly above Investor's overflowing vault */}
            {stampExit > 0.005 && (
              <div
                style={{
                  position: "absolute",
                  left: COMPOUND_WIN_STAMP_CUE.x,
                  top: COMPOUND_WIN_STAMP_CUE.y,
                  transform: "scale(0.50)",
                  transformOrigin: "left top",
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                  zIndex: 38,
                }}
              >
                <StatusStamp
                  text={COMPOUND_WIN_STAMP_CUE.text}
                  subLabel={COMPOUND_WIN_STAMP_CUE.subLabel}
                  triggerFrame={COMPOUND_WIN_STAMP_CUE.triggerFrame}
                  tone="success"
                  rotationDeg={COMPOUND_WIN_STAMP_CUE.rotationDeg}
                  slamSpeed="snappy"
                  exitOpacity={stampExit}
                />
              </div>
            )}
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD (Watermark, Editorial Title & YEAR 1..20 Bar)    */}
      {/* =================================================================== */}
      {envelopes.hudOpacity > 0.004 && (
        <AbsoluteFill
          style={{
            opacity: envelopes.hudOpacity,
            pointerEvents: "none",
            zIndex: 48,
          }}
        >
          <BrandWatermark y={114} opacity={0.44} />

          <div
            style={{
              position: "absolute",
              top: VAULT_LAYOUT.hookHeaderY,
              left: VAULT_LAYOUT.safeLeftX,
              width: VAULT_LAYOUT.safeRightX - VAULT_LAYOUT.safeLeftX,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 56,
                letterSpacing: "0.03em",
                lineHeight: 0.98,
                color: theme.textPrimary,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                textShadow: `0 6px 20px ${theme.contactShadow}`,
              }}
            >
              {(() => {
                const upper = hookTitle.toUpperCase();
                const idx = upper.indexOf("20 YEARS");
                if (idx >= 0) {
                  return (
                    <>
                      {upper.slice(0, idx)}
                      <span style={{ color: theme.accentSuccess }}>20 YEARS</span>
                      {upper.slice(idx + 8)}
                    </>
                  );
                }
                return upper;
              })()}
            </div>

            {/* Global Timeline Bar: YEAR 1 / 20 · $200/MONTH (tabular-nums, Ink Blue) */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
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
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: "0.12em",
                  color: theme.accentInfo,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {`YEAR ${scene.yearNumber} / 20  ·  $200/MO`}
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
          accentWord="multiplies"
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
                src: "audio/generated/TwoHundredTwentyYearsEditorial_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[...VAULT_PHYSICAL_SFX, ...DIALOGUE_BUBBLE_SFX_EVENTS].sort(
          (a, b) => a.frame - b.frame
        )}
      />
    </AbsoluteFill>
  );
};

export const TwoHundredTwentyYearsEditorial: React.FC<
  TwoHundredTwentyYearsEditorialProps
> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <TwoHundredTwentyYearsInner {...props} />
    </ThemeProvider>
  );
};
