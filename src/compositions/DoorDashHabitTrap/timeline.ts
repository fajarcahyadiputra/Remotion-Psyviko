import { z } from "zod";
import { beatToFrame } from "../../lib/timing";

export const FPS = 60;
export const BPM = 120;
export const BASE_BEATS = 68;
export const BASE_FRAMES = beatToFrame(BASE_BEATS, BPM, FPS); // 2040 frames (34.0s)

const b = (beat: number) => beatToFrame(beat, BPM, FPS);

/**
 * Centralized Beat-Locked Timeline Anchors for DoorDashHabitTrap (120 BPM, 2040f = 34.0s)
 * Scales cleanly if `durationSec` is adjusted in Remotion Studio via `calculateMetadata`.
 */
export const TIMELINE = {
  // Act Boundaries
  ACT1_START: b(0), // 0     (0.0s)  — Both start with $600; Panel A orders first -$30 box
  ACT2_START: b(9), // 270   (4.5s)  — Night 1: Panel B cooks -$6 skillet meal ($594)
  ACT3_START: b(18), // 540   (9.0s)  — 4 Weeks Later: Panel A box tower grows 1 -> 19 ($30 left)
  ACT4_START: b(34), // 1020  (17.0s) — Month End: Panel B well-fed with $480 SAVED!
  ACT5_START: b(43), // 1290  (21.5s) — Final -$30 box -> $0 DECLINED + BROKE stamp
  ACT6_START: b(51), // 1530  (25.5s) — Wide Side-by-Side Payoff ($0 vs $480 SAVED)
  ACT7_START: b(60), // 1800  (30.0s) — Late Punchline (88.2%, synced to 44.0s track peak!)

  // Key Event Anchors
  WALK_IN_END: 80,
  A_PHONE_OUT: 110,
  A_TAP_1: 145,
  A_BOX_1_DROP: 165,
  A_BOX_1_LAND: 185, // $600 -> $570

  B_POCKET_PHONE: 315,
  B_BREATH_START: 325,
  B_BREATH_END: 365,
  B_COOK_START: 395,
  B_SKILLET_SFX: 405,
  B_DEDUCT_1: 480, // $600 -> $594

  A_TAP_W2: 570,
  A_STACK_W2: 615, // 6 boxes, $420
  A_TAP_W3: 745,
  A_STACK_W3: 780, // 13 boxes, $240
  A_TAP_W4: 895,
  A_STACK_W4: 950, // 19 boxes, $30 left (critical!)

  B_COOK_20_START: 1035,
  B_SAVINGS_CHIME: 1215, // $480 SAVED!

  A_TAP_FINAL: 1315,
  A_FINAL_SLAM: 1370, // 20th box -> $0!
  A_SLUMP_START: 1385,
  STAMP_BROKE: 1457,

  PRE_PUNCHLINE_DUCK_START: 1760,
  PUNCHLINE_TRIGGER: 1800, // 30.0s + 14.0s bgmStartSec = 44.0s track peak!

  // Clean Anti-Ghosting Loop (f1956-f2040)
  LOOP_FADEOUT_START: 1956,
  LOOP_BLACKOUT_START: 1980, // 16f pure #09090B blackout (0% ghosting at f1988)
  LOOP_BLACKOUT_END: 1996,
  LOOP_END: 2040,
} as const;

/**
 * Exact Non-Overlapping Spatial Geometry inside 9:16 Safe Zone (x: 80-900, y: 230-1600)
 */
export const LAYOUT = {
  WIDTH: 1080,
  HEIGHT: 1920,
  SAFE_LEFT: 80,
  SAFE_RIGHT: 900, // min 180px right margin clear of TikTok/Reels/Shorts buttons

  HEADER_TOP: 235,
  HEADER_BOTTOM: 305,

  // Panel A (Top — "DELIVERY: -$30 / MEAL")
  PANEL_A_TOP: 330,
  PANEL_A_BOTTOM: 925,
  GROUND_Y_A: 835,
  METER_A_X: 92,
  METER_A_Y: 350,
  STACK_COL1_X: 198,
  STACK_COL2_X: 302,

  // Center Divider
  DIVIDER_Y: 950,

  // Panel B (Bottom — "HOME COOK: -$6 / MEAL")
  PANEL_B_TOP: 975,
  PANEL_B_BOTTOM: 1585,
  GROUND_Y_B: 1495,
  METER_B_X: 92,
  METER_B_Y: 995,
  SKILLET_B_X: 272,
  SKILLET_B_Y: 1392,
} as const;

export const DoorDashHabitTrapSchema = z.object({
  /** Flexible total duration in seconds (default 34s = 2040f matching QA timeline; adjustable 24-45s in Studio) */
  durationSec: z.number().min(24).max(45).default(34),
  hookTitle: z.string().default("BOTH START WITH $600."),
  punchlineLine1: z.string().default("CONVENIENCE TODAY"),
  punchlineLine2: z.string().default("COSTS FREEDOM TOMORROW."),
  bgmSrc: z
    .string()
    .default("audio/music/Walen - Dark Heart (freetouse.com).mp3"),
  /** 14.0s offset aligns Dark Heart's 27s drop -> Act 3 Escalation (13s) & 44s peak -> Punchline (30s)! */
  bgmStartSec: z.number().min(0).max(90).default(14),
  bgmVolume: z.number().min(0).max(0.85).default(0.46),
  enableAudio: z.boolean().default(true),
});

export type DoorDashHabitTrapProps = z.infer<typeof DoorDashHabitTrapSchema>;
