import { z } from "zod";
import {
  CoverCtaConfigSchema,
  getDefaultCoverCtaProps,
  resolveCoverCta,
} from "../../config/coverCtaConfig";
import { beatToFrame } from "../../lib/timing";

export const FPS = 60;
export const BPM = 120; // 30 frames/beat
export const BASE_FRAMES = 2040; // 68 beats = 34.0 seconds canonical storyboard
export const TOTAL_FRAMES = BASE_FRAMES;

const b = (beats: number) => beatToFrame(beats, BPM, FPS);

/**
 * Centralized beat-driven timeline constants for SocialBatteryContrast (120 BPM, 60 FPS).
 * 7 acts with unhurried One-Focus-At-A-Time causal pacing + clean 0%-ghosting loop.
 */
export const TIMELINE = {
  // ACT 1 (f0-f270): Both enter party at 100% -> Extrovert energizes with PartyCrowd
  ACT1_START: b(0), // 0
  WALK_IN_END: b(3), // 90
  A_SPARK_CHIME: 155, // 2.58s — warm amber spark chime
  ACT2_START: b(9), // 270

  // ACT 2 (f270-f540): 30 Minutes In — Introvert polite small talk drains 100% -> 80%
  B_DRAIN_1_START: 405,
  B_DRAIN_1_SFX: 420,
  ACT3_START: b(18), // 540

  // ACT 3 (f540-f1020): 2 Hours of Small Talk — 80% -> 50% -> 25% -> critical 12%
  B_DRAIN_2_SFX: 600, // 80% -> 50%
  B_WAVE_2_START: 700, // 50% -> 25%
  B_WAVE_3_START: 860, // 25% -> 12%
  B_CRITICAL_12_SFX: 910, // critical 12% peak noise + 4px micro-shake
  ACT4_START: b(34), // 1020

  // ACT 4 (f1020-f1290): Party Ends: Still Full — Extrovert follows crowd to round two
  A_ROUND2_CHIME: 1085,
  A_CHASE_START: 1155,
  ACT5_START: b(43), // 1290

  // ACT 5 (f1290-f1530): Home Alone: Charging — door shut -> lamp on -> calmFloorSit -> 100% RECHARGED
  B_DOOR_SHUT: 1325,
  B_LAMP_ON: 1355,
  B_SIT_SETTLE: 1375,
  B_BREATH_START: 1390,
  B_BREATH_END: 1435,
  B_RECHARGE_100: 1455,
  STAMP_RECHARGED: 1465,
  ACT6_START: b(51), // 1530

  // ACT 6 (f1530-f1800): Wide Side-by-Side Payoff (Both at 100%, ZERO punchline text yet)
  PRE_PUNCHLINE_DUCK_START: 1760,
  ACT7_START: b(60), // 1800

  // ACT 7 (f1800-f2040): Late 2-Line Punchline + Anti-Ghosting Clean Loop
  PUNCHLINE_TRIGGER: b(60), // 1800 (88.2%)
  LOOP_FADEOUT_START: 1956, // 24f uniform fade-out
  LOOP_BLACKOUT_START: 1980, // 16f pure #09090B blackout (0% ghosting!)
  LOOP_BLACKOUT_END: 1996, // 44f smooth fade-in into Act 1 opening
  LOOP_END: BASE_FRAMES, // 2040
} as const;

/**
 * Strict Mobile Safe-Area & Non-Overlapping Zone Geometry (1080x1920, 9:16).
 */
export const LAYOUT = {
  WIDTH: 1080,
  HEIGHT: 1920,
  SAFE_LEFT: 80,
  SAFE_RIGHT: 900,
  SAFE_TOP: 230,
  SAFE_BOTTOM: 1600,

  HEADER_TOP: 235,
  HEADER_BOTTOM: 305,

  // Panel A (Top — THE EXTROVERT)
  PANEL_A_TOP: 330,
  PANEL_A_BOTTOM: 925,
  GROUND_Y_A: 835,
  HUD_A_X: 92,
  HUD_A_Y: 350,

  DIVIDER_Y: 950,

  // Panel B (Bottom — THE INTROVERT)
  PANEL_B_TOP: 975,
  PANEL_B_BOTTOM: 1585,
  GROUND_Y_B: 1495,
  HUD_B_X: 92,
  HUD_B_Y: 995,

  // Panel B Quiet Room vs Threshold vs Noisy Party Non-Overlapping Zones
  LAMP_X: 165,
  SIT_X: 285,
  DOOR_X: 425,
  DOOR_HEIGHT: 250,
  INTROVERT_PARTY_X: 530,
  CROWD_B_BASE_X: 735,

  // Panel A Non-Overlapping Zones
  EXTROVERT_CHAT_X: 445,
  CROWD_A_BASE_X: 655,
} as const;

export const SocialBatteryContrastSchema = z.object({
  durationSec: z.number().min(20).max(50).default(34),
  hookTitle: z.string().default("SAME PARTY. TWO BATTERIES."),
  punchlineLine1: z.string().default("SOLITUDE ISN'T LONELINESS."),
  punchlineLine2: z.string().default("IT'S A CHARGER."),
  bgmSrc: z.string().default("audio/music/Epic Spectrum - Ethos (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).max(90).default(8),
  bgmVolume: z.number().min(0).max(1).default(0.62),
  sfxGain: z.number().min(0).max(1.5).default(1.0),
  enableAudio: z.boolean().default(true),
  coverCta: CoverCtaConfigSchema.default(
    getDefaultCoverCtaProps("SocialBatteryContrast")
  ),
});

export type SocialBatteryContrastProps = z.infer<typeof SocialBatteryContrastSchema>;

/** Computes exact frame segments (Cover -> Main Story -> End CTA) dynamically from config/props. */
export function computeSocialBatteryTiming(props: {
  durationSec: number;
  hookTitle: string;
  punchlineLine1: string;
  punchlineLine2: string;
  coverCta?: z.infer<typeof CoverCtaConfigSchema>;
}) {
  const mainFrames = Math.max(600, Math.round(props.durationSec * FPS));
  const resolved = resolveCoverCta({
    config: props.coverCta,
    compositionId: "SocialBatteryContrast",
    sampleTexts: [props.hookTitle, props.punchlineLine1, props.punchlineLine2],
    fallbackCoverTitle: props.hookTitle,
    fps: FPS,
  });

  const coverFrames = resolved.cover.durationFrames;
  // When CTA is enabled, transition smoothly into CTA right after Punchline fades to black (skip loop-back flash)
  const mainPlayFrames = resolved.cta.enabled
    ? Math.round((TIMELINE.LOOP_BLACKOUT_START / BASE_FRAMES) * mainFrames) + 10
    : mainFrames;
  const ctaFrames = resolved.cta.durationFrames;
  const ctaStartFrame = coverFrames + mainPlayFrames;
  const totalFrames = coverFrames + mainPlayFrames + ctaFrames;

  return {
    resolved,
    mainFrames,
    coverFrames,
    mainPlayFrames,
    ctaFrames,
    ctaStartFrame,
    totalFrames,
  };
}
