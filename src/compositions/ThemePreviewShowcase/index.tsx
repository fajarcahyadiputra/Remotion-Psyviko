import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { z } from "zod";
import { CameraRig } from "../../components/CameraRig";
import { EnvironmentFX } from "../../components/fx/EnvironmentFX";
import { MetricCounter } from "../../components/hud/MetricCounter";
import { PunchlineOverlay } from "../../components/hud/PunchlineOverlay";
import { SpeechBubble } from "../../components/hud/SpeechBubble";
import { StatusStamp } from "../../components/hud/StatusStamp";
import { FloatingDelta, MotionLines, TapRipple } from "../../components/InteractionFX";
import { SplitLayout } from "../../components/layout/SplitLayout";
import {
  ContactShadow,
  DeskChairSet,
  MinimalBedSet,
  TimeOfDayWindow,
} from "../../components/RoomEnvironment";
import { StickmanRig } from "../../components/stickman/StickmanRig";
import { ThemeProvider, useTheme } from "../../components/ThemeProvider";
import { FONTS } from "../../lib/theme";
import { THEME_IDS, ThemeIdSchema, type ThemeId } from "../../lib/themes";

export const ThemePreviewShowcaseSchema = z.object({
  /** Optional single theme lock for Studio inspection; leave undefined to cycle all 6 themes (30f each) */
  lockedTheme: ThemeIdSchema.optional(),
});

export type ThemePreviewShowcaseProps = z.infer<typeof ThemePreviewShowcaseSchema>;

const FRAMES_PER_THEME = 30;

const ThemeShowcaseInner: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const theme = useTheme();
  const frame = useCurrentFrame();

  // Trigger Punchline strictly on frames 12..29 of each 30f slice:
  // - localFrame 10 (f10,40,70,100,130,160): NO scrim mounted -> 100% pure theme contrast
  // - localFrame 25 (f25,115): rel=13 -> full scrim + BOTH Line 1 & Line 2 fully visible!
  const sliceStart = frame - localFrame;
  const punchlineTrigger = sliceStart + 12;
  const showPunchline = localFrame >= 12;
  const topAccent = theme.id === "swiss_noir" ? "warm" : "info";

  const groundTop = 580;
  const groundBottom = 570;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg }}>
      <CameraRig zoom={1.03} panX={0} panY={0} driftAmplitude={2}>
        <SplitLayout
          layoutMode="horizontal_split"
          topSafeOffset={210}
          hudRightOffset={180}
          top={{
            label: theme.name,
            accent: topAccent,
            rightHud: (
              <MetricCounter
                mode="reps"
                value={84}
                unit="FOCUS"
                accent={topAccent}
              />
            ),
            content: (
              <svg
                width={1080}
                height={960}
                viewBox="0 0 1080 960"
                style={{ position: "absolute", inset: 0 }}
              >
                {/* Ground line */}
                <line
                  x1={80}
                  y1={groundTop}
                  x2={900}
                  y2={groundTop}
                  stroke={theme.divider}
                  strokeWidth={3}
                  strokeLinecap="round"
                />

                {/* Contextual Living Set: Morning/Daylight Window + Desk & Chair */}
                <TimeOfDayWindow
                  x={220}
                  y={groundTop - 210}
                  width={104}
                  height={118}
                  progress={theme.mode === "light" ? 0.15 : 0.9}
                />
                <DeskChairSet
                  x={640}
                  groundY={groundTop}
                  seatY={groundTop - 58}
                  surfaceY={groundTop - 102}
                  chairSide="left"
                />

                {/* Grounded Stickman with glasses accessory */}
                <ContactShadow cx={380} groundY={groundTop} rx={34} ry={6} />
                <StickmanRig
                  pose="partyChatBounce"
                  x={380}
                  y={groundTop}
                  scale={1.08}
                  facing="right"
                  expression="focused"
                  accessory="glasses"
                  accent="info"
                  idleSeed={5}
                />

                {/* Reusable Micro-Interaction FX */}
                <TapRipple
                  x={520}
                  y={groundTop - 120}
                  triggerFrame={sliceStart + 2}
                  tone="info"
                />
                <FloatingDelta
                  text="+1 FOCUS"
                  x={490}
                  y={groundTop - 180}
                  triggerFrame={sliceStart + 2}
                  tone="success"
                />
                <MotionLines
                  x={325}
                  y={groundTop - 135}
                  triggerFrame={sliceStart + 8}
                  angleDeg={0}
                  tone="warm"
                />
              </svg>
            ),
          }}
          bottom={{
            label: `${theme.defaultRenderStyle.replace("_", " ")}`,
            accent: "success",
            content: (
              <svg
                width={1080}
                height={960}
                viewBox="0 0 1080 960"
                style={{ position: "absolute", inset: 0 }}
              >
                <line
                  x1={80}
                  y1={groundBottom}
                  x2={900}
                  y2={groundBottom}
                  stroke={theme.divider}
                  strokeWidth={3}
                  strokeLinecap="round"
                />

                {/* Contextual Living Set: Dusk/Night Window + Grounded MinimalBedSet */}
                <TimeOfDayWindow
                  x={755}
                  y={groundBottom - 190}
                  width={104}
                  height={118}
                  progress={theme.mode === "light" ? 0.48 : 1.0}
                />
                <MinimalBedSet
                  x={540}
                  groundY={groundBottom}
                  bedY={groundBottom - 56}
                  width={240}
                  compressionPx={2}
                />

                {/* Grounded Stickman with scarf accessory */}
                <ContactShadow cx={290} groundY={groundBottom} rx={34} ry={6} />
                <StickmanRig
                  pose="standTriumph"
                  x={290}
                  y={groundBottom}
                  scale={1.08}
                  facing="right"
                  expression="calm"
                  accessory="scarf"
                  accent="warm"
                  idleSeed={19}
                />
              </svg>
            ),
          }}
        />
      </CameraRig>

      {/* Deterministic Theme Texture Layer (paper_grain / subtle_grid / halftone_dots / blueprint_grid) */}
      <EnvironmentFX seed={42} />

      {/* Fixed HUD Layer (Strictly inside x: 80..900px) */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        {/* Theme ID indicator pill */}
        <div
          style={{
            position: "absolute",
            top: 152,
            left: 80,
            width: 820,
            display: "flex",
            justifyContent: "center",
            zIndex: 35,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.hud,
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: "0.18em",
              color: theme.textMuted,
              backgroundColor: theme.hudBg,
              border: `1.5px solid ${theme.hudBorder}`,
              borderRadius: 9999,
              padding: "4px 16px",
              textTransform: "uppercase",
            }}
          >
            {`${theme.id}  •  ${theme.texture}`}
          </span>
        </div>

        {/* SpeechBubble in bottom panel */}
        <SpeechBubble
          key={`bubble-${theme.id}`}
          text="Clarity beats noise."
          x={330}
          y={1195}
          startFrame={sliceStart}
          endFrame={sliceStart + 22}
          tailPosition="bottom-left"
          fontSize={24}
        />

        {/* Theme-aware StatusStamp in upper-right safe space */}
        <div
          style={{
            position: "absolute",
            left: 515,
            top: 1052,
            transform: "scale(0.76)",
            transformOrigin: "left top",
            zIndex: 32,
          }}
        >
          <StatusStamp
            key={`stamp-${theme.id}`}
            text="VERIFIED"
            subLabel={theme.mode === "light" ? "LIGHT EDITORIAL" : "DARK SYSTEM"}
            triggerFrame={sliceStart}
            tone="success"
            rotationDeg={-6}
            slamSpeed="snappy"
          />
        </div>

        {/* Theme-Aware PunchlineOverlay (mounted ONLY when localFrame >= 12 -> zero pre-dim scrim at f10/40/70/100/130/160, full 2-line punchline at f25 & f115!) */}
        {showPunchline && (
          <PunchlineOverlay
            key={`punch-${theme.id}`}
            triggerFrame={punchlineTrigger}
            line1="DESIGN SETS THE MOOD."
            line2="MOTION TELLS THE STORY."
            accent="danger"
            shakeIntensity={0}
            offsetY={-100}
          />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const ThemePreviewShowcase: React.FC<ThemePreviewShowcaseProps> = ({
  lockedTheme,
}) => {
  const frame = useCurrentFrame();
  const idx = Math.min(
    THEME_IDS.length - 1,
    Math.floor(frame / FRAMES_PER_THEME)
  );
  const activeTheme: ThemeId = lockedTheme ?? THEME_IDS[idx];
  const localFrame = frame % FRAMES_PER_THEME;

  return (
    <ThemeProvider themeId={activeTheme}>
      <ThemeShowcaseInner localFrame={localFrame} />
    </ThemeProvider>
  );
};
