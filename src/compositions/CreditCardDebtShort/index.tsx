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
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { computeCreditCardCamera } from "./camera";
import {
  DEBT_FREE_STAMP_CUE,
  DIALOGUE_BUBBLE_SFX_EVENTS,
  getActiveMonthBadge,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
  TRAPPED_STAMP_CUE,
} from "./cues";
import { StudyRoomEnvironment } from "./EnvironmentSet";
import {
  DebtBlockProp,
  InterestArrowProp,
  PaymentCoinProp,
} from "./PropsRegistry";
import { computeCreditCardDebtScene } from "./scenes";
import type { CreditCardDebtProps } from "./schema";
import {
  computeLoopEnvelopes,
  CREDIT_CARD_PHYSICAL_SFX,
  DEBT_LAYOUT,
  EPISODE_FPS,
  EPISODE_TOTAL_FRAMES,
  TIMELINE,
} from "./timeline";

const CreditCardDebtInner: React.FC<CreditCardDebtProps> = ({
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
  const cam = computeCreditCardCamera(frame);
  const scene = computeCreditCardDebtScene(frame);
  const monthBadge = getActiveMonthBadge(frame);

  const charScale = DEBT_LAYOUT.characterScale;
  const topGroundY = DEBT_LAYOUT.topGroundY;
  const topSeatY = DEBT_LAYOUT.topSeatY;
  const topSurfaceY = DEBT_LAYOUT.topSurfaceY;
  const bottomGroundY = DEBT_LAYOUT.bottomGroundYLocal;
  const bottomSeatY = DEBT_LAYOUT.bottomSeatYLocal;
  const bottomSurfaceY = DEBT_LAYOUT.bottomSurfaceYLocal;

  const topBubbles = SPEECH_BUBBLES.filter((b) => b.panel === "top");
  const bottomBubbles = SPEECH_BUBBLES.filter((b) => b.panel === "bottom");
  const topDeltas = MICRO_DELTAS.filter((d) => d.panel === "top");
  const bottomDeltas = MICRO_DELTAS.filter((d) => d.panel === "bottom");

  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.activeOverlayExitOpacity
      : 0;
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 10 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  // Compute screen-space Y of fixed 50/50 SplitLayout divider after CameraRig zoom & clamped panY
  const maxCamPanY = Math.max(0, ((Math.max(0.85, cam.zoom) - 1) * 1920) / 2);
  const clampedCamPanY = Math.max(-maxCamPanY, Math.min(maxCamPanY, cam.panY));
  const screenSplitY =
    960 + (DEBT_LAYOUT.splitY - 960) * cam.zoom + clampedCamPanY;
  const bottomHudStripY = Math.round(
    Math.max(858, Math.min(1020, screenSplitY + 14))
  );

  const charAY =
    scene.charA.anchorMode === "pelvis"
      ? topSeatY + scene.chairCompressionPx
      : topGroundY;

  const topBlockRightX = scene.topBlock.centerX + scene.topBlock.width / 2;
  const bottomBlockLeftX =
    scene.bottomBlock.centerX - scene.bottomBlock.width / 2;

  // =========================================================================
  // PANEL A (TOP): MINIMUM PAYMENT TRACK ($50/mo + 24% APR -> $6,400)
  // =========================================================================
  const topPanelContent = (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg
        width={1080}
        height={DEBT_LAYOUT.topHeight}
        viewBox={`0 0 1080 ${DEBT_LAYOUT.topHeight}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <StudyRoomEnvironment
          groundY={topGroundY}
          seatY={topSeatY}
          surfaceY={topSurfaceY}
          chairCompressionPx={scene.chairCompressionPx}
          windowProgress={scene.topWindowProgress}
          variant="unpaid"
        />

        {/* Character A (Minimum Payer — ink_editorial, scarf, Terracotta accent) */}
        <ContactShadow
          cx={
            scene.charA.anchorMode === "pelvis"
              ? scene.charA.x + 26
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
          renderStyle="ink_editorial"
          accessory="scarf"
          accentColor={theme.accentDanger}
          expression={scene.charA.expression}
          headIcon={scene.charA.headIcon}
          headLookTarget={scene.charA.headLookTarget}
          strainLevel={scene.charA.strainLevel}
          actionPulse={scene.charA.actionPulse}
          speakingIntensity={scene.charA.speakingIntensity}
          idleSeed={9}
          filterId="debt-char-a"
        />

        {/* Hero Prop #1 (Top): Swelling Credit Card Debt Block */}
        <DebtBlockProp block={scene.topBlock} groundY={topGroundY} />

        {/* Hero Prop #2: Terracotta +24% APR Interest Arrow */}
        <InterestArrowProp arrow={scene.aprArrow} groundY={topGroundY} />

        {/* Hero Prop #3 (Top): Tiny $50 Coin */}
        <PaymentCoinProp coin={scene.topCoin} groundY={topGroundY} />

        {/* Panel A InteractionFX */}
        {frame < TIMELINE.cleanCanvasStart && (
          <>
            <TapRipple
              x={scene.topBlock.centerX - scene.topBlock.width / 2}
              y={topGroundY - 102}
              triggerFrame={TIMELINE.minPayHit1Frame}
              durationFrames={18}
              tone="warm"
              maxRadius={24}
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={topBlockRightX + 12}
              y={topGroundY - 96}
              triggerFrame={TIMELINE.aprArrowHit1Frame}
              angleDeg={180}
              durationFrames={5}
              tone="danger"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={topBlockRightX + 12}
              y={topGroundY - 96}
              triggerFrame={TIMELINE.aprArrowHit2Frame}
              angleDeg={180}
              durationFrames={5}
              tone="danger"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={topBlockRightX + 12}
              y={topGroundY - 96}
              triggerFrame={TIMELINE.aprArrowHit3Frame}
              angleDeg={180}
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

      {/* Earned Act 5 StatusStamp("TRAPPED") in clear upper-left negative space */}
      {stampExit > 0.005 && (
        <div
          style={{
            position: "absolute",
            left: TRAPPED_STAMP_CUE.x,
            top: Math.max(368, topGroundY - TRAPPED_STAMP_CUE.offsetAboveGround),
            transform: "scale(0.64)",
            transformOrigin: "left top",
            pointerEvents: "none",
            zIndex: 35,
          }}
        >
          <StatusStamp
            text={TRAPPED_STAMP_CUE.text}
            subLabel={TRAPPED_STAMP_CUE.subLabel}
            triggerFrame={TRAPPED_STAMP_CUE.triggerFrame}
            tone="danger"
            rotationDeg={TRAPPED_STAMP_CUE.rotationDeg}
            slamSpeed="dramatic"
            exitOpacity={stampExit}
          />
        </div>
      )}
    </div>
  );

  // =========================================================================
  // PANEL B (BOTTOM): FULL PAYOFF TRACK ($500/mo -> $0 DEBT)
  // =========================================================================
  const bottomPanelContent = (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg
        width={1080}
        height={DEBT_LAYOUT.bottomHeight}
        viewBox={`0 0 1080 ${DEBT_LAYOUT.bottomHeight}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <StudyRoomEnvironment
          groundY={bottomGroundY}
          seatY={bottomSeatY}
          surfaceY={bottomSurfaceY}
          windowProgress={scene.bottomWindowProgress}
          variant="budget"
        />

        {/* Character B (Full Payer — ink_editorial, glasses, Emerald accent) */}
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
          renderStyle="ink_editorial"
          accessory="glasses"
          accentColor={theme.accentSuccess}
          expression={scene.charB.expression}
          headIcon={scene.charB.headIcon}
          headLookTarget={scene.charB.headLookTarget}
          actionPulse={scene.charB.actionPulse}
          speakingIntensity={scene.charB.speakingIntensity}
          idleSeed={17}
          filterId="debt-char-b"
        />

        {/* Hero Prop #1 (Bottom): Shrinking & Shattering Debt Block */}
        <DebtBlockProp block={scene.bottomBlock} groundY={bottomGroundY} />

        {/* Hero Prop #3 (Bottom): Heavy Bold $500 Coin Disc */}
        <PaymentCoinProp coin={scene.bottomCoin} groundY={bottomGroundY} />

        {/* Panel B InteractionFX */}
        {frame < TIMELINE.cleanCanvasStart && (
          <>
            <TapRipple
              x={bottomBlockLeftX}
              y={bottomGroundY - 102}
              triggerFrame={TIMELINE.fullPayHit1Frame}
              durationFrames={20}
              tone="success"
              maxRadius={38}
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={bottomBlockLeftX - 8}
              y={bottomGroundY - 102}
              triggerFrame={TIMELINE.fullPayHit1Frame}
              angleDeg={0}
              durationFrames={5}
              tone="success"
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <TapRipple
              x={scene.bottomBlock.centerX}
              y={bottomGroundY - 62}
              triggerFrame={TIMELINE.fullPayFinalHitFrame}
              durationFrames={20}
              tone="success"
              maxRadius={42}
              exitOpacity={envelopes.activeOverlayExitOpacity}
            />
            <MotionLines
              x={scene.bottomBlock.centerX}
              y={bottomGroundY - 56}
              triggerFrame={TIMELINE.debtShatterFrame}
              angleDeg={-35}
              durationFrames={5}
              tone="success"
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
            y={Math.max(106, bottomGroundY - b.offsetAboveGround)}
            startFrame={b.startFrame}
            endFrame={b.endFrame}
            tailPosition={b.tailPosition}
            fontSize={b.fontSize ?? 22}
            exitOpacity={envelopes.activeOverlayExitOpacity}
          />
        ))}

      {/* Earned Act 6 StatusStamp("DEBT FREE") cleanly over wide open floor */}
      {stampExit > 0.005 && (
        <div
          style={{
            position: "absolute",
            left: DEBT_FREE_STAMP_CUE.x,
            top: Math.max(
              118,
              bottomGroundY - DEBT_FREE_STAMP_CUE.offsetAboveGround
            ),
            transform: "scale(0.66)",
            transformOrigin: "left top",
            pointerEvents: "none",
            zIndex: 35,
          }}
        >
          <StatusStamp
            text={DEBT_FREE_STAMP_CUE.text}
            subLabel={DEBT_FREE_STAMP_CUE.subLabel}
            triggerFrame={DEBT_FREE_STAMP_CUE.triggerFrame}
            tone="success"
            rotationDeg={DEBT_FREE_STAMP_CUE.rotationDeg}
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
      {/* LAYER 1: STAGE CAMERA + BALANCED 50/50 HORIZONTAL SPLIT             */}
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
              splitRatio={0.5}
              topSafeOffset={DEBT_LAYOUT.topSafeOffset}
              hudOpacity={0}
              watermark={false}
              top={{
                label: "MIN PAY ($50)",
                accent: "danger",
                contentOpacity: scene.topPanelOpacity,
                content: topPanelContent,
              }}
              bottom={{
                label: "FULL PAY ($500)",
                accent: "success",
                contentOpacity: scene.bottomPanelOpacity,
                content: bottomPanelContent,
              }}
            />
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* Subtle Editorial Paper Grain Texture (fades out cleanly to 0 at 2124..2142) */}
      {envelopes.textureFade > 0.01 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={73} />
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
          <BrandWatermark y={184} opacity={0.44} />

          {/* HookHeader + Month Phase Badge (y: 230px, x: 80..900px) */}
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
                border: `2px solid ${theme.hudBorder}`,
                boxShadow: `0 6px 16px ${theme.contactShadow}`,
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

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                padding: "7px 16px",
                borderRadius: 10,
                backgroundColor:
                  monthBadge.tone === "danger"
                    ? theme.accentDanger
                    : monthBadge.tone === "warm"
                      ? theme.accentWarm
                      : theme.accentInfo,
                border: `2px solid ${theme.hudBorder}`,
                boxShadow: `0 4px 12px ${theme.contactShadow}`,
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
                {monthBadge.label}
              </span>
            </div>
          </div>

          {/* Panel A Debt Counter Strip (y: 300px, x: 80..900px) */}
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
              border: `1.8px solid ${theme.hudBorder}`,
              boxShadow: `0 4px 12px ${theme.contactShadow}`,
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
                  letterSpacing: "0.08em",
                  color: theme.textPrimary,
                }}
              >
                MIN PAY ($50)
              </span>
            </div>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 17,
                fontWeight: 900,
                letterSpacing: "0.04em",
                color:
                  scene.topDebt > 5000 ? theme.accentDanger : theme.textPrimary,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`DEBT: $${scene.topDebt.toLocaleString("en-US")}`}
            </span>
          </div>

          {/* Panel B Debt Counter Strip (tracks cleanly below 50/50 divider) */}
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
              border: `1.8px solid ${theme.hudBorder}`,
              boxShadow: `0 4px 12px ${theme.contactShadow}`,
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
                  letterSpacing: "0.08em",
                  color: theme.textPrimary,
                }}
              >
                FULL PAY ($500)
              </span>
            </div>
            <span
              style={{
                fontFamily: FONTS.hud,
                fontSize: 17,
                fontWeight: 900,
                letterSpacing: "0.04em",
                color:
                  scene.bottomDebt < 5000
                    ? theme.accentSuccess
                    : theme.textPrimary,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`DEBT: $${scene.bottomDebt.toLocaleString("en-US")}`}
            </span>
          </div>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (89% -> f1920..f2100, strictly 2 lines)        */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="CHAINS."
          accent="danger"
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
                src: "audio/generated/CreditCardDebtShort_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 72,
              }
            : undefined
        }
        events={[
          ...CREDIT_CARD_PHYSICAL_SFX,
          ...DIALOGUE_BUBBLE_SFX_EVENTS,
        ].sort((a, b) => a.frame - b.frame)}
      />
    </AbsoluteFill>
  );
};

export const CreditCardDebtShort: React.FC<CreditCardDebtProps> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <CreditCardDebtInner {...props} />
    </ThemeProvider>
  );
};
