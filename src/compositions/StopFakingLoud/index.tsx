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
  BreathRing,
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
import { computeStopFakingCamera } from "./camera";
import {
  BURNED_OUT_STAMP_CUE,
  DIALOGUE_BUBBLE_SFX_EVENTS,
  getActiveHookHeader,
  MICRO_DELTAS,
  SPEECH_BUBBLES,
} from "./cues";
import {
  BEDROOM_DOOR_X,
  BottomPanelEnvironment,
  COZY_TABLE_HEIGHT,
  COZY_TABLE_X,
  ENTRY_TABLE_HEIGHT,
  ENTRY_TABLE_X,
  TopPanelEnvironment,
} from "./EnvironmentSet";
import {
  ApplauseHandIcons,
  BedroomDeadboltDoor,
  GiantSmileMask,
  WarmCoffeeMugs,
} from "./PropsRegistry";
import { computeStopFakingScene } from "./scenes";
import type { StopFakingLoudProps } from "./schema";
import {
  computeLoopEnvelopes,
  computeSplitGeometry,
  EPISODE_FPS,
  SPLIT_METRICS,
  STOP_FAKING_PHYSICAL_SFX,
  TIMELINE,
} from "./timeline";

const StopFakingLoudInner: React.FC<StopFakingLoudProps> = ({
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
  const cam = computeStopFakingCamera(frame);
  const split = computeSplitGeometry(cam.topRatio);
  const scene = computeStopFakingScene(frame);
  const hookHeader = getActiveHookHeader(frame, hookTitle);

  const charScale = SPLIT_METRICS.characterScale;
  const topGroundY = split.topGroundY;
  const bottomGroundY = split.bottomGroundYLocal;
  const topEntrySurfaceY = topGroundY - ENTRY_TABLE_HEIGHT;
  const bottomEntrySurfaceY = bottomGroundY - ENTRY_TABLE_HEIGHT;
  const bottomCoffeeSurfaceY = bottomGroundY - COZY_TABLE_HEIGHT;

  // Compute exact head coordinates for GiantSmileMask worn by Top Hero
  const topHeroJoints = computeStickmanJoints({
    pose: scene.topHero.pose,
    x: scene.topHero.x,
    y: topGroundY + scene.topHero.yOffsetFromGround,
    scale: charScale,
    facing: scene.topHero.facing,
    anchorMode: scene.topHero.anchorMode,
  });

  // Panel-local bubble filters
  const topBubbles = SPEECH_BUBBLES.filter((b) => b.panel === "top");
  const bottomBubbles = SPEECH_BUBBLES.filter((b) => b.panel === "bottom");
  const topDeltas = MICRO_DELTAS.filter((d) => d.panel === "top");
  const bottomDeltas = MICRO_DELTAS.filter((d) => d.panel === "bottom");

  // BURNED OUT stamp strictly cleared during clean theme-canvas loop reset (0% ghosting at f2106!)
  const stampExit =
    frame < TIMELINE.cleanCanvasStart
      ? envelopes.activeOverlayExitOpacity
      : 0;

  // Mount PunchlineOverlay ONLY during Act 7 window (zero accidental pre-dim scrim in Act 6!)
  const mountPunchline =
    frame >= TIMELINE.punchlineStart - 8 &&
    frame <= TIMELINE.punchlineFadeOutEnd + 2;

  // Compute exact screen-space Y of SplitLayout's divider AFTER CameraRig's zoom & clamped panY
  // so Bottom Metric Strip ALWAYS glides cleanly 16px BELOW the divider line (zero line-through!)
  const maxCamPanY = Math.max(0, ((Math.max(0.85, cam.zoom) - 1) * 1920) / 2);
  const clampedCamPanY = Math.max(-maxCamPanY, Math.min(maxCamPanY, cam.panY));
  const screenSplitY = 960 + (split.splitY - 960) * cam.zoom + clampedCamPanY;
  const bottomMetricStripY = Math.round(
    Math.max(842, Math.min(1158, screenSplitY + 16))
  );

  const topEnergyRounded = Math.round(scene.topEnergyPct);
  const bottomEnergyRounded = Math.round(scene.bottomEnergyPct);
  const topEnergyColor =
    topEnergyRounded <= 25
      ? theme.accentDanger
      : topEnergyRounded <= 60
        ? theme.accentWarm
        : theme.textPrimary;

  // =========================================================================
  // PANEL A (TOP): FAKE LOUD CONTENT
  // =========================================================================
  const topPanelContent = (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg
        width={1080}
        height={split.topHeight}
        viewBox={`0 0 1080 ${split.topHeight}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <TopPanelEnvironment
          groundY={topGroundY}
          windowProgress={scene.windowProgress}
          bedroomOpacity={scene.topBedroomOpacity}
        />

        {/* Crowd silhouettes (using StickmanRig — zero inline SVG stickmen!) */}
        {scene.topCrowdOpacity > 0.01 && (
          <g opacity={scene.topCrowdOpacity * 0.56}>
            {[
              { x: 588, seed: 4 },
              { x: 678, seed: 13 },
              { x: 768, seed: 29 },
            ].map((c, idx) => (
              <g key={idx}>
                <ContactShadow
                  cx={c.x}
                  groundY={topGroundY}
                  rx={26}
                  ry={4.5}
                  opacityMultiplier={scene.topCrowdOpacity * 0.6}
                />
                <StickmanRig
                  pose={idx === 1 ? "partyChatBounce" : "chatCasual"}
                  x={c.x}
                  y={topGroundY}
                  scale={charScale * 0.94}
                  facing="left"
                  renderStyle="bold_print"
                  expression="smug"
                  idleSeed={c.seed}
                  filterId={`crowd-${idx}`}
                />
              </g>
            ))}
          </g>
        )}

        {/* Hero Prop #2: ApplauseHandIcons above crowd */}
        <ApplauseHandIcons
          positions={[
            { x: 588, y: topGroundY - 265 },
            { x: 678, y: topGroundY - 274 },
            { x: 768, y: topGroundY - 262 },
          ]}
          opacity={scene.topApplauseOpacity}
        />

        {/* Hero Prop #4: BedroomDeadboltDoor (Act 5-6) */}
        <BedroomDeadboltDoor
          x={BEDROOM_DOOR_X}
          groundY={topGroundY}
          opacity={scene.topBedroomOpacity}
          locked={scene.topDoorLocked}
          lockProgress={scene.topDoorLockProgress}
        />

        {/* Panel A Hero: The Mask Wearer (accessory="none", accentDanger) */}
        <ContactShadow
          cx={scene.topHero.x}
          groundY={topGroundY}
          rx={scene.topMaskMode === "dropped" ? 42 : 34}
          ry={5.5}
        />
        <StickmanRig
          pose={scene.topHero.pose}
          x={scene.topHero.x}
          y={topGroundY + scene.topHero.yOffsetFromGround}
          scale={charScale}
          facing={scene.topHero.facing}
          anchorMode={scene.topHero.anchorMode}
          renderStyle="bold_print"
          accessory="none"
          accentColor={theme.accentDanger}
          expression={scene.topHero.expression}
          headIcon={scene.topHero.headIcon}
          strainLevel={scene.topHero.strainLevel}
          actionPulse={scene.topHero.actionPulse}
          idleSeed={7}
          filterId="top-hero"
        />

        {/* Hero Prop #1: GiantSmileMask (on EntryTable -> worn on face -> dropped 120 LB stone on floor!) */}
        {scene.topMaskMode === "table" && (
          <GiantSmileMask
            x={ENTRY_TABLE_X}
            y={topEntrySurfaceY}
            stoneProgress={0}
            scale={0.84}
            anchor="surface"
          />
        )}
        {scene.topMaskMode === "wearing" && (
          <GiantSmileMask
            x={topHeroJoints.world.head.x + 12}
            y={topHeroJoints.world.head.y + 4}
            stoneProgress={scene.topMaskStoneProgress}
            weightLabel={scene.topMaskWeightLabel}
            scale={0.96 + scene.topMaskStoneProgress * 0.14}
            anchor="center"
          />
        )}
        {scene.topMaskMode === "dropped" && (
          <g>
            <ContactShadow cx={720} groundY={topGroundY} rx={42} ry={6} />
            <GiantSmileMask
              x={720}
              y={topGroundY}
              stoneProgress={1}
              weightLabel="120 LB"
              scale={1.0}
              anchor="surface"
            />
          </g>
        )}

        {/* InteractionFX: TapRipples (mask snap f120 & deadbolt lock f1430) + MotionLines */}
        {frame < TIMELINE.cleanCanvasStart && (
          <>
            <TapRipple
              x={topHeroJoints.world.head.x + 10}
              y={topHeroJoints.world.head.y}
              triggerFrame={TIMELINE.maskSnapFrame}
              tone="warm"
              maxRadius={42}
            />
            <TapRipple
              x={BEDROOM_DOOR_X + 12}
              y={topGroundY - 166}
              triggerFrame={TIMELINE.doorLockFrame}
              tone="danger"
              maxRadius={36}
            />
            <MotionLines
              x={472}
              y={topGroundY - 210}
              triggerFrame={165}
              angleDeg={-35}
              durationFrames={5}
              tone="warm"
            />
            <MotionLines
              x={712}
              y={topGroundY - 45}
              triggerFrame={TIMELINE.stoneDropFrame}
              angleDeg={90}
              durationFrames={5}
              tone="danger"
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
                fontSize={22}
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
            y={Math.max(396, topGroundY - b.offsetAboveGround)}
            startFrame={b.startFrame}
            endFrame={b.endFrame}
            tailPosition={b.tailPosition}
            fontSize={b.fontSize ?? 23}
            exitOpacity={envelopes.activeOverlayExitOpacity}
          />
        ))}

      {/* Earned Act 5 BURNED OUT Stamp in open left-hall room space */}
      {stampExit > 0.005 && (
        <div
          style={{
            position: "absolute",
            left: BURNED_OUT_STAMP_CUE.x,
            top: Math.max(418, topGroundY - BURNED_OUT_STAMP_CUE.offsetAboveGround),
            transform: "scale(0.68)",
            transformOrigin: "left top",
            pointerEvents: "none",
            zIndex: 35,
          }}
        >
          <StatusStamp
            text={BURNED_OUT_STAMP_CUE.text}
            subLabel={BURNED_OUT_STAMP_CUE.subLabel}
            triggerFrame={BURNED_OUT_STAMP_CUE.triggerFrame}
            tone="danger"
            rotationDeg={BURNED_OUT_STAMP_CUE.rotationDeg}
            slamSpeed="dramatic"
            exitOpacity={stampExit}
          />
        </div>
      )}
    </div>
  );

  // =========================================================================
  // PANEL B (BOTTOM): STAY QUIET CONTENT
  // =========================================================================
  const bottomPanelContent = (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg
        width={1080}
        height={split.bottomHeight}
        viewBox={`0 0 1080 ${split.bottomHeight}`}
        style={{ position: "absolute", inset: 0 }}
      >
        <BottomPanelEnvironment
          groundY={bottomGroundY}
          windowProgress={scene.windowProgress}
          cushionComp={scene.bottomCushionComp}
          warmGlowOpacity={scene.bottomWarmGlowOpacity}
        />

        {/* Hero Prop #1 (Bottom): Identical GiantSmileMask resting untouched at 0 LB on EntryTable */}
        <GiantSmileMask
          x={ENTRY_TABLE_X}
          y={bottomEntrySurfaceY + scene.bottomMaskLiftY}
          stoneProgress={0}
          weightLabel={scene.storyFrame >= TIMELINE.woodSetDownFrame ? "0 LB" : ""}
          scale={0.84}
          anchor="surface"
        />

        {/* BreathRing calm mint wave in Act 4 (f1300) */}
        {frame < TIMELINE.cleanCanvasStart && (
          <BreathRing
            x={COZY_TABLE_X}
            y={bottomGroundY - 175}
            triggerFrame={TIMELINE.breathRingFrame}
            durationFrames={46}
            maxRadius={150}
            accent={theme.accentSuccess}
            exitOpacity={envelopes.activeOverlayExitOpacity}
          />
        )}

        {/* Attentive Friend 2 (Act 4 standing warmly nearby) */}
        {scene.bottomFriend2.visible && scene.bottomFriend2.opacity > 0.01 && (
          <g opacity={scene.bottomFriend2.opacity}>
            <ContactShadow
              cx={scene.bottomFriend2.x}
              groundY={bottomGroundY}
              rx={30}
              ry={5}
              opacityMultiplier={scene.bottomFriend2.opacity}
            />
            <StickmanRig
              pose={scene.bottomFriend2.pose}
              x={scene.bottomFriend2.x}
              y={bottomGroundY + scene.bottomFriend2.yOffsetFromGround}
              scale={charScale * 0.96}
              facing={scene.bottomFriend2.facing}
              renderStyle="bold_print"
              accessory="cap"
              accentColor={theme.accentInfo}
              expression={scene.bottomFriend2.expression}
              headLookTarget={scene.bottomFriend2.headLookTarget}
              idleSeed={41}
              filterId="bottom-friend-2"
            />
          </g>
        )}

        {/* Attentive Friend 1 (Seated across coffee table) */}
        {scene.bottomFriend1.visible && scene.bottomFriend1.opacity > 0.01 && (
          <g opacity={scene.bottomFriend1.opacity}>
            <ContactShadow
              cx={scene.bottomFriend1.x - 14}
              groundY={bottomGroundY}
              rx={30}
              ry={5}
              opacityMultiplier={scene.bottomFriend1.opacity}
            />
            <StickmanRig
              pose={scene.bottomFriend1.pose}
              x={scene.bottomFriend1.x}
              y={bottomGroundY + scene.bottomFriend1.yOffsetFromGround}
              scale={charScale}
              facing={scene.bottomFriend1.facing}
              anchorMode={scene.bottomFriend1.anchorMode}
              renderStyle="bold_print"
              accessory="scarf"
              accentColor={theme.accentWarm}
              expression={scene.bottomFriend1.expression}
              headLookTarget={scene.bottomFriend1.headLookTarget}
              actionPulse={scene.bottomFriend1.actionPulse}
              idleSeed={19}
              filterId="bottom-friend-1"
            />
          </g>
        )}

        {/* Panel B Hero: Authentic Introvert (accessory="glasses", accentSuccess) */}
        <ContactShadow
          cx={
            scene.bottomHero.anchorMode === "pelvis"
              ? scene.bottomHero.x + 14
              : scene.bottomHero.x
          }
          groundY={bottomGroundY}
          rx={32}
          ry={5}
        />
        <StickmanRig
          pose={scene.bottomHero.pose}
          x={scene.bottomHero.x}
          y={bottomGroundY + scene.bottomHero.yOffsetFromGround}
          scale={charScale}
          facing={scene.bottomHero.facing}
          anchorMode={scene.bottomHero.anchorMode}
          renderStyle="bold_print"
          accessory="glasses"
          accentColor={theme.accentSuccess}
          expression={scene.bottomHero.expression}
          headIcon={scene.bottomHero.headIcon}
          actionPulse={scene.bottomHero.actionPulse}
          idleSeed={3}
          filterId="bottom-hero"
        />

        {/* Hero Prop #3: WarmCoffeeMugs steaming on round cafe table */}
        <WarmCoffeeMugs
          tableX={COZY_TABLE_X}
          surfaceY={bottomCoffeeSurfaceY}
          toastProgress={scene.bottomMugToastProgress}
          showRightMug={scene.bottomFriend1.visible}
        />

        {/* InteractionFX: Gentle TapRipple on table set-down (f390) + FloatingDelta */}
        {frame < TIMELINE.cleanCanvasStart && (
          <>
            <TapRipple
              x={ENTRY_TABLE_X}
              y={bottomEntrySurfaceY}
              triggerFrame={TIMELINE.woodSetDownFrame}
              tone="success"
              maxRadius={36}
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
                fontSize={22}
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
            y={Math.max(115, bottomGroundY - b.offsetAboveGround)}
            startFrame={b.startFrame}
            endFrame={b.endFrame}
            tailPosition={b.tailPosition}
            fontSize={b.fontSize ?? 23}
            exitOpacity={envelopes.activeOverlayExitOpacity}
          />
        ))}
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
                label: "FAKE LOUD",
                accent: "danger",
                contentOpacity: scene.topPanelOpacity,
                content: topPanelContent,
              }}
              bottom={{
                label: "STAY QUIET",
                accent: "success",
                contentOpacity: scene.bottomPanelOpacity,
                content: bottomPanelContent,
              }}
            />
          </CameraRig>
        </AbsoluteFill>
      )}

      {/* Deterministic Retro Risograph Halftone Dots Texture (fades out cleanly at f2097..f2115) */}
      {envelopes.textureFade > 0.01 && (
        <AbsoluteFill
          style={{ opacity: envelopes.textureFade, pointerEvents: "none" }}
        >
          <EnvironmentFX seed={31} />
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
          {/* Upper Safe Margin Watermark */}
          <BrandWatermark opacity={0.42} />

          {/* Hook / Phase Header (y: 232px, x: 80..900px) */}
          <div
            style={{
              position: "absolute",
              top: 230,
              left: 80,
              width: 820,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "8px 24px",
                borderRadius: 10,
                backgroundColor: theme.hudBg,
                border: `2.5px solid ${theme.hudBorder}`,
                boxShadow: `4px 4px 0px ${theme.contactShadow}`,
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: "9999px",
                  backgroundColor:
                    hookHeader.tone === "danger"
                      ? theme.accentDanger
                      : hookHeader.tone === "success"
                        ? theme.accentSuccess
                        : theme.accentWarm,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 36,
                  letterSpacing: "0.06em",
                  lineHeight: 1.05,
                  color: theme.textPrimary,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {hookHeader.text}
              </span>
            </div>
          </div>

          {/* Panel Top Metric Strip (y: 318px, x: 90..890px, tabular-nums) */}
          <div
            style={{
              position: "absolute",
              top: 318,
              left: 90,
              width: 800,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "8px 18px",
              borderRadius: 10,
              backgroundColor: theme.hudBg,
              border: `2px solid ${theme.hudBorder}`,
              opacity: 0.45 + 0.55 * scene.topPanelOpacity,
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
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
                  fontSize: 24,
                  letterSpacing: "0.08em",
                  color: theme.textPrimary,
                  whiteSpace: "nowrap",
                }}
              >
                FAKE LOUD
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontFamily: FONTS.hud,
                fontSize: 17,
                fontWeight: 900,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ color: topEnergyColor }}>
                {`ENERGY: ${topEnergyRounded}%`}
              </span>
              <span style={{ color: theme.textMuted }}>•</span>
              <span
                style={{
                  color:
                    scene.topMaskLbs >= 40
                      ? theme.accentDanger
                      : theme.textPrimary,
                }}
              >
                {`MASK: ${scene.topMaskLbs} LB`}
              </span>
              <span style={{ color: theme.textMuted }}>•</span>
              <span style={{ color: theme.textMuted }}>{scene.timeLabel}</span>
            </div>
          </div>

          {/* Panel Bottom Metric Strip (smoothly tracks weighted_split divider, x: 90..890px) */}
          <div
            style={{
              position: "absolute",
              top: bottomMetricStripY,
              left: 90,
              width: 800,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "8px 18px",
              borderRadius: 10,
              backgroundColor: theme.hudBg,
              border: `2px solid ${theme.hudBorder}`,
              opacity: 0.45 + 0.55 * scene.bottomPanelOpacity,
              boxSizing: "border-box",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "9999px",
                  backgroundColor: theme.accentSuccess,
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 24,
                  letterSpacing: "0.08em",
                  color: theme.textPrimary,
                  whiteSpace: "nowrap",
                }}
              >
                STAY QUIET
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                fontFamily: FONTS.hud,
                fontSize: 17,
                fontWeight: 900,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ color: theme.accentSuccess }}>
                {`ENERGY: ${bottomEnergyRounded}%`}
              </span>
              <span style={{ color: theme.textMuted }}>•</span>
              <span style={{ color: theme.textPrimary }}>
                {`REAL BONDS: ${scene.bottomRealBonds}`}
              </span>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* =================================================================== */}
      {/* ACT 7 LATE PUNCHLINE (~88.9% -> f1920..f2076, strictly 2 lines)     */}
      {/* =================================================================== */}
      {mountPunchline && (
        <PunchlineOverlay
          triggerFrame={TIMELINE.punchlineStart}
          line1={punchlineLine1}
          line2={punchlineLine2}
          accentWord="FIT IN."
          accent="danger"
          shakeIntensity={0}
          offsetY={-105}
          fadeOutStartFrame={TIMELINE.punchlineFadeOutStart}
          fadeOutEndFrame={TIMELINE.punchlineFadeOutEnd}
        />
      )}

      {/* =================================================================== */}
      {/* STUDIO-STABLE HYBRID AUDIO (Library BGM + Tone.js Retention + SFX)  */}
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
              endFrame: TIMELINE.bgmDuckEnd,
              multiplier: 0.65,
              rampFrames: 18,
            },
          ],
          loop: true,
        }}
        retentionLayer={
          enableRetentionLayer
            ? {
                src: "audio/generated/StopFakingLoud_retention_score.wav",
                volume: retentionLayerVolume,
                fadeInFrames: 12,
                fadeOutFrames: 64,
              }
            : undefined
        }
        events={[...STOP_FAKING_PHYSICAL_SFX, ...DIALOGUE_BUBBLE_SFX_EVENTS].sort(
          (a, b) => a.frame - b.frame
        )}
      />
    </AbsoluteFill>
  );
};

export const StopFakingLoud: React.FC<StopFakingLoudProps> = (props) => {
  return (
    <ThemeProvider themeId={props.themeId}>
      <StopFakingLoudInner {...props} />
    </ThemeProvider>
  );
};
