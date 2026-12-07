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
import { SplitLayout } from "../../components/layout/SplitLayout";
import { ContactShadow } from "../../components/RoomEnvironment";
import {
  computeStickmanJoints,
  StickmanRig,
} from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { computeDeliveryTrapCamera } from "./camera";
import {
  BROKE_STAMP_CUE,
  DIALOGUE_BUBBLE_SFX_EVENTS,
  getActiveWeekBadge,
  MICRO_DELTAS,
  SAVED_STAMP_CUE,
  SPEECH_BUBBLES,
} from "./cues";
import { KitchenCounterSet, MinimalCouchSet } from "./EnvironmentSet";
import {
  CookingPanProp,
  DeliveryBoxProp,
  HandSmartphoneProp,
  MoneyMeterProp,
  WarmDinnerBowlProp,
} from "./PropsRegistry";
import { computeDeliveryTrapScene } from "./scenes";
import type { DeliveryTrapProps } from "./schema";
import {
  computeLoopEnvelopes,
  computeSplitGeometry,
  DELIVERY_TRAP_PHYSICAL_SFX,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  SPLIT_METRICS,
  TIMELINE,
} from "./timeline";

const DeliveryTrapInner: React.FC<DeliveryTrapProps> = ({
  layoutMode,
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
  const cam = computeDeliveryTrapCamera(frame);
  const split = computeSplitGeometry(cam.topRatio, layoutMode);
  const scene = computeDeliveryTrapScene(frame);
  const weekBadge = getActiveWeekBadge(frame);

  const charScale = SPLIT_METRICS.characterScale;
  const topGroundY = split.topGroundY;
  const topSeatY = split.topSeatY;
  const topSurfaceY = split.topSurfaceY;
  const bottomGroundY = split.bottomGroundYLocal;
  const bottomSurfaceY = split.bottomSurfaceYLocal;

  // Compute Character A's exact hand position for TapRipple on smartphone taps!
  const charAY =
    scene.charA.anchorMode === "pelvis"
      ? topSeatY + scene.couchCompressionPx
      : topGroundY;
  const charAJoints = computeStickmanJoints({
    pose: scene.charA.pose,
    x: scene.charA.x,
    y: charAY,
    scale: charScale,
    facing: scene.charA.facing,
    anchorMode: scene.charA.anchorMode,
  });

  // Panel-local cues
  const topBubbles = SPEECH_BUBBLES.filter((b) => b.panel === "top");
  const bottomBubbles = SPEECH_BUBBLES.filter((b) => b.panel === "bottom");
  const topDeltas = MICRO_DELTAS.filter((d) => d.panel === "top");
  const bottomDeltas = MICRO_DELTAS.filter((d) => d.panel === "bottom");

  // Clean zero-ghosting exit for stamps & punchline
  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.activeOverlayExitOpacity
      : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  // Compute exact screen-space Y of SplitLayout divider after CameraRig zoom & clamped panY
  // so Panel B's Fixed HUD balance strip ALWAYS sits cleanly below the divider seam!
  const maxCamPanY = Math.max(0, ((Math.max(0.85, cam.zoom) - 1) * 1920) / 2);
  const clampedCamPanY = Math.max(-maxCamPanY, Math.min(maxCamPanY, cam.panY));
  const screenSplitY = 960 + (split.splitY - 960) * cam.zoom + clampedCamPanY;
  const bottomHudStripY = Math.round(
    Math.max(810, Math.min(1105, screenSplitY + 14))
  );

  const topCashColor =
    scene.topCash <= 150
      ? theme.accentDanger
      : scene.topCash <= 450
        ? theme.accentWarm
        : theme.textPrimary;

  // =========================================================================
  // PANEL A (TOP): DELIVERY LIVING ROOM
  // =========================================================================
  const topPanelContent = (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg
        width={1080}
        height={split.topHeight}
        viewBox={`0 0 1080 ${split.topHeight}`}
        style={{ position: "absolute", inset: 0 }}
      >
        {/* Layer A: Living Room with Couch (seatY), Coffee Table (surfaceY) & Window */}
        <MinimalCouchSet
          groundY={topGroundY}
          seatY={topSeatY}
          surfaceY={topSurfaceY}
          couchCompressionPx={scene.couchCompressionPx}
          windowProgress={scene.topWindowProgress}
        />

        {/* Character A (Delivery — bold_print, cap, Vermilion accent) */}
        <ContactShadow
          cx={
            scene.charA.anchorMode === "pelvis"
              ? scene.charA.x + 28
              : scene.charA.x
          }
          groundY={topGroundY}
          rx={32}
          ry={5.5}
        />
        <StickmanRig
          pose={scene.charA.pose}
          x={scene.charA.x}
          y={charAY}
          scale={charScale}
          facing={scene.charA.facing}
          anchorMode={scene.charA.anchorMode}
          renderStyle="bold_print"
          accessory="cap"
          accentColor={theme.accentDanger}
          expression={scene.charA.expression}
          headIcon={scene.charA.headIcon}
          headLookTarget={scene.charA.headLookTarget}
          strainLevel={scene.charA.strainLevel}
          actionPulse={scene.charA.actionPulse}
          speakingIntensity={scene.charA.speakingIntensity}
          idleSeed={7}
          filterId="delivery-char-a"
          renderBackHandProp={
            scene.charA.showPhone
              ? (hand) => (
                  <HandSmartphoneProp
                    x={hand.x}
                    y={hand.y}
                    glow={scene.charA.phoneGlow}
                  />
                )
              : undefined
          }
        />

        {/* Hero Prop #1: DeliveryBoxProp (0..20 Vermilion takeout boxes & bags on coffee table) */}
        <DeliveryBoxProp
          centerX={SPLIT_METRICS.coffeeTableX}
          surfaceY={topSurfaceY}
          groundY={topGroundY}
          boxCount={scene.boxCount}
          impactWave={scene.boxImpactWave}
        />

        {/* Hero Prop #3 (Top): Vertical Cash Balance Meter ($600 -> $0) */}
        <MoneyMeterProp
          x={SPLIT_METRICS.meterX}
          groundY={topGroundY}
          cash={scene.topCash}
          variant="delivery"
          shudder={scene.topMeterShudder}
          pulse={scene.act1MeterPulse}
        />

        {/* Panel A InteractionFX: TapRipples on phone, MotionLines on box slams, FloatingDeltas */}
        {frame < TIMELINE.cleanCanvasStart && (
          <>
            <TapRipple
              x={charAJoints.world.backHand.x}
              y={charAJoints.world.backHand.y - 8}
              triggerFrame={TIMELINE.phoneTap1Frame}
              durationFrames={20}
              tone="danger"
              maxRadius={34}
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <TapRipple
              x={charAJoints.world.backHand.x}
              y={charAJoints.world.backHand.y - 8}
              triggerFrame={TIMELINE.phoneTap2Frame}
              durationFrames={18}
              tone="danger"
              maxRadius={32}
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <TapRipple
              x={charAJoints.world.backHand.x}
              y={charAJoints.world.backHand.y - 8}
              triggerFrame={TIMELINE.phoneTap3Frame}
              durationFrames={18}
              tone="danger"
              maxRadius={34}
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={SPLIT_METRICS.coffeeTableX}
              y={topSurfaceY - 58}
              triggerFrame={TIMELINE.boxLand1Frame}
              angleDeg={90}
              durationFrames={5}
              tone="danger"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={SPLIT_METRICS.coffeeTableX}
              y={topSurfaceY - 120}
              triggerFrame={TIMELINE.boxLand2Frame}
              angleDeg={90}
              durationFrames={5}
              tone="danger"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={SPLIT_METRICS.coffeeTableX}
              y={topSurfaceY - 175}
              triggerFrame={TIMELINE.boxLand3Frame}
              angleDeg={90}
              durationFrames={5}
              tone="danger"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={SPLIT_METRICS.coffeeTableX}
              y={topSurfaceY - 220}
              triggerFrame={TIMELINE.boxLand4Frame}
              angleDeg={90}
              durationFrames={6}
              tone="danger"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            {topDeltas.map((d) => (
              <FloatingDelta
                key={d.id}
                text={d.text}
                x={d.x}
                y={topGroundY - d.offsetAboveGround}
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

      {/* Panel A SpeechBubbles */}
      {frame < TIMELINE.cleanCanvasStart &&
        topBubbles.map((b) => (
          <SpeechBubble
            key={b.id}
            text={b.text}
            x={b.x}
            y={Math.max(366, topGroundY - b.offsetAboveGround)}
            startFrame={b.startFrame}
            endFrame={b.endFrame}
            tailPosition={b.tailPosition}
            fontSize={b.fontSize ?? 22}
            exitOpacity={envelopes.activeOverlayExitOpacity}
          />
        ))}

      {/* Earned Act 5 StatusStamp("BROKE") in clear upper-left negative space */}
      {stampExit > 0.005 && (
        <div
          style={{
            position: "absolute",
            left: BROKE_STAMP_CUE.x,
            top: Math.max(364, topGroundY - BROKE_STAMP_CUE.offsetAboveGround),
            transform: "scale(0.64)",
            transformOrigin: "left top",
            pointerEvents: "none",
            zIndex: 35,
          }}
        >
          <StatusStamp
            text={BROKE_STAMP_CUE.text}
            subLabel={BROKE_STAMP_CUE.subLabel}
            triggerFrame={BROKE_STAMP_CUE.triggerFrame}
            tone="danger"
            rotationDeg={BROKE_STAMP_CUE.rotationDeg}
            slamSpeed="dramatic"
            exitOpacity={stampExit}
          />
        </div>
      )}
    </div>
  );

  // =========================================================================
  // PANEL B (BOTTOM): HOME KITCHEN
  // =========================================================================
  const bottomPanelContent = (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg
        width={1080}
        height={split.bottomHeight}
        viewBox={`0 0 1080 ${split.bottomHeight}`}
        style={{ position: "absolute", inset: 0 }}
      >
        {/* Layer A: Home Kitchen Counter, Stove Burner, Shelf & Window */}
        <KitchenCounterSet
          groundY={bottomGroundY}
          surfaceY={bottomSurfaceY}
          stoveBurnerGlow={scene.stoveBurnerGlow}
          windowProgress={scene.bottomWindowProgress}
        />

        {/* Hero Prop #2: Sizzling Frying Pan, Steam & -$6 Plated Meal */}
        <CookingPanProp
          stoveX={SPLIT_METRICS.stoveX}
          surfaceY={bottomSurfaceY}
          panFlipAngleDeg={scene.panFlipAngleDeg}
          foodTossArc={scene.foodTossArc}
          steamIntensity={scene.steamIntensity}
          showPlatedMeal={scene.showPlatedMeal}
        />

        {/* Character B (Home Cook — bold_print, glasses, Mint accent) */}
        <ContactShadow
          cx={scene.charB.x}
          groundY={bottomGroundY}
          rx={32}
          ry={5.5}
        />
        <StickmanRig
          pose={scene.charB.pose}
          x={scene.charB.x}
          y={bottomGroundY}
          scale={charScale}
          facing={scene.charB.facing}
          anchorMode={scene.charB.anchorMode}
          renderStyle="bold_print"
          accessory="glasses"
          accentColor={theme.accentSuccess}
          expression={scene.charB.expression}
          headIcon={scene.charB.headIcon}
          headLookTarget={scene.charB.headLookTarget}
          actionPulse={scene.charB.actionPulse}
          speakingIntensity={scene.charB.speakingIntensity}
          idleSeed={19}
          filterId="cook-char-b"
          renderBackHandProp={
            scene.charB.showBowl
              ? (hand) => <WarmDinnerBowlProp x={hand.x} y={hand.y} />
              : undefined
          }
        />

        {/* Hero Prop #3 (Bottom): Vertical Cash Balance Meter ($600 -> $480) */}
        <MoneyMeterProp
          x={SPLIT_METRICS.meterX}
          groundY={bottomGroundY}
          cash={scene.bottomCash}
          variant="cooking"
          pulse={scene.act1MeterPulse}
        />

        {/* Panel B InteractionFX: MotionLines on Pan Flip & FloatingDeltas */}
        {frame < TIMELINE.cleanCanvasStart && (
          <>
            <MotionLines
              x={SPLIT_METRICS.stoveX - 10}
              y={bottomSurfaceY - 36}
              triggerFrame={TIMELINE.panFlipFrame}
              angleDeg={-75}
              durationFrames={5}
              tone="warm"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            {bottomDeltas.map((d) => (
              <FloatingDelta
                key={d.id}
                text={d.text}
                x={d.x}
                y={bottomGroundY - d.offsetAboveGround}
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

      {/* Panel B SpeechBubbles */}
      {frame < TIMELINE.cleanCanvasStart &&
        bottomBubbles.map((b) => (
          <SpeechBubble
            key={b.id}
            text={b.text}
            x={b.x}
            y={Math.max(110, bottomGroundY - b.offsetAboveGround)}
            startFrame={b.startFrame}
            endFrame={b.endFrame}
            tailPosition={b.tailPosition}
            fontSize={b.fontSize ?? 22}
            exitOpacity={envelopes.activeOverlayExitOpacity}
          />
        ))}

      {/* Earned Act 6 StatusStamp("SAVED") in clear upper-left negative space */}
      {stampExit > 0.005 && (
        <div
          style={{
            position: "absolute",
            left: SAVED_STAMP_CUE.x,
            top: Math.max(92, bottomGroundY - SAVED_STAMP_CUE.offsetAboveGround),
            transform: "scale(0.64)",
            transformOrigin: "left top",
            pointerEvents: "none",
            zIndex: 35,
          }}
        >
          <StatusStamp
            text={SAVED_STAMP_CUE.text}
            subLabel={SAVED_STAMP_CUE.subLabel}
            triggerFrame={SAVED_STAMP_CUE.triggerFrame}
            tone="success"
            rotationDeg={SAVED_STAMP_CUE.rotationDeg}
            slamSpeed="snappy"
            exitOpacity={stampExit}
          />
        </div>
      )}
    </div>
  );

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      {/* =================================================================== */}
      {/* LAYER 1: STAGE CAMERA + WEIGHTED SPLIT LAYOUT                       */}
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
            <SplitLayout
              layoutMode={layoutMode}
              focusPanel={split.focusPanel}
              focusRatio={split.focusRatio}
              topSafeOffset={SPLIT_METRICS.topSafeOffset}
              hudOpacity={0}
              watermark={false}
              top={{
                label: "DELIVERY",
                accent: "danger",
                contentOpacity: scene.topPanelOpacity,
                content: topPanelContent,
              }}
              bottom={{
                label: "COOKING",
                accent: "success",
                contentOpacity: scene.bottomPanelOpacity,
                content: bottomPanelContent,
              }}
            />
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* Retro Risograph Halftone Dots Texture (fades out cleanly to 0 at 2010..2028) */}
      {envelopes.textureFade > 0.01 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={42} />
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* LAYER 2: FIXED HUD LAYER (Safe Zone x: 80..900, y: 230..1600)       */}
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
          <BrandWatermark y={184} opacity={0.42} />

          {/* HookHeader + Week Indicator Pill (y: 230px, x: 80..900px) */}
          <div
            style={{
              position: "absolute",
              top: 230,
              left: 80,
              width: 820,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "7px 20px",
                borderRadius: 10,
                backgroundColor: theme.hudBg,
                border: `2.5px solid ${theme.hudBorder}`,
                boxShadow: `4px 4px 0px ${theme.contactShadow}`,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "9999px",
                  backgroundColor: theme.accentDanger,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 33,
                  letterSpacing: "0.06em",
                  lineHeight: 1.05,
                  color: theme.textPrimary,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {hookTitle}
              </span>
            </div>

            {/* Week Phase Badge */}
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "7px 16px",
                borderRadius: 10,
                backgroundColor:
                  weekBadge.tone === "danger"
                    ? theme.accentDanger
                    : weekBadge.tone === "warm"
                      ? theme.accentWarm
                      : theme.textPrimary,
                border: `2.5px solid ${theme.hudBorder}`,
                boxShadow: `3px 3px 0px ${theme.contactShadow}`,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 16,
                  fontWeight: 900,
                  letterSpacing: "0.1em",
                  color: theme.bubbleBg,
                  whiteSpace: "nowrap",
                }}
              >
                {weekBadge.label}
              </span>
            </div>
          </div>

          {/* Panel A Balance Strip (y: 300px, x: 80..900px) */}
          <div
            style={{
              position: "absolute",
              top: 300,
              left: 80,
              width: 820,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "6px 16px",
              borderRadius: 9,
              backgroundColor: theme.hudBg,
              border: `2px solid ${theme.hudBorder}`,
              boxShadow: `3px 3px 0px ${theme.contactShadow}`,
              opacity: Math.max(0.55, scene.topPanelOpacity),
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "9999px",
                  backgroundColor: theme.accentDanger,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 15,
                  fontWeight: 900,
                  letterSpacing: "0.1em",
                  color: theme.textPrimary,
                }}
              >
                DELIVERY
              </span>
            </div>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 17,
                fontWeight: 900,
                letterSpacing: "0.05em",
                color: topCashColor,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`CASH: $${scene.topCash}`}
            </span>
          </div>

          {/* Panel B Balance Strip (glides cleanly below weighted_split divider!) */}
          <div
            style={{
              position: "absolute",
              top: bottomHudStripY,
              left: 80,
              width: 820,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "6px 16px",
              borderRadius: 9,
              backgroundColor: theme.hudBg,
              border: `2px solid ${theme.hudBorder}`,
              boxShadow: `3px 3px 0px ${theme.contactShadow}`,
              opacity: Math.max(0.55, scene.bottomPanelOpacity),
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: "9999px",
                  backgroundColor: theme.accentSuccess,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.hud,
                  fontSize: 15,
                  fontWeight: 900,
                  letterSpacing: "0.1em",
                  color: theme.textPrimary,
                }}
              >
                COOKING
              </span>
            </div>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 17,
                fontWeight: 900,
                letterSpacing: "0.05em",
                color: theme.accentSuccess,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`CASH: $${scene.bottomCash}`}
            </span>
          </div>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (89% -> f1815..f1986, strictly 2 lines)        */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="FREEDOM"
          accent="danger"
          shakeIntensity={0}
          offsetY={-25}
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
                src: "audio/generated/DeliveryTrapShort_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[
          ...DELIVERY_TRAP_PHYSICAL_SFX,
          ...DIALOGUE_BUBBLE_SFX_EVENTS,
        ].sort((a, b) => a.frame - b.frame)}
      />
    </AbsoluteFill>
  );
};

export const DeliveryTrapShort: React.FC<DeliveryTrapProps> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <DeliveryTrapInner {...props} />
    </ThemeProvider>
  );
};
