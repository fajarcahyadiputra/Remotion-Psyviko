import { z } from "zod";
import { beatToFrame } from "../../lib/timing";

export const FPS = 60;
export const BPM = 120;

/**
 * Canonical internal choreography timeline (1680f = 28.0s @ 60fps).
 * Sculpted Tempo: Fast Conflict Start -> Accelerando Drain (1.8s -> 1.4s -> 1.0s) -> 0.5s Tension Pause -> Beat-Drop Punchline -> Tight 12f Ending.
 * Actual duration remains 100% flexible via `durationSec` prop + `calculateMetadata`.
 */
export const BASE_BEATS = 56;
export const BASE_FRAMES = beatToFrame(BASE_BEATS, BPM, FPS); // 1680 canonical frames

const b = (beat: number) => beatToFrame(beat, BPM, FPS);

export const TIMELINE = {
  // Act Boundaries (Canonical 1680f = 28.0s)
  ACT1_START: b(0), // 0    (0.0s)  — Fast Hook: already at bed edge, Panel A scrolls by 1.4s!
  ACT2_START: b(7.5), // 225  (3.75s) — Panel B flips phone face-down & sleeps
  ACT3_START: b(15), // 450  (7.5s)  — Accelerando Drain (aligned to 27s track drop!)
  ACT4_START: b(28), // 840  (14.0s) — 2 AM -> 7 AM Golden Sunrise Full Recharge
  ACT5_START: b(36), // 1080 (18.0s) — 7 AM Alarm Crash, 0.5s pause -> Collapse + BURNED OUT
  ACT6_START: b(44), // 1320 (22.0s) — Wide Payoff: Sunrise 100% Stride vs Cold 15% Collapse
  ACT7_START: b(50), // 1500 (25.0s) — Late Punchline aligned DEAD-ON 44.0s track peak!

  // Fast Hook Start (0.0s-1.4s)
  WALK_TO_BED_END: 32,
  SIT_ON_BED_END: 56,
  A_RECLINE_END: 84,
  A_PHONE_UNLOCK: 84,

  // Act 2: Deliberate Choice
  B_PHONE_DOWN: 278,
  B_RECLINE_START: 305,
  B_RECLINE_END: 335,
  B_BREATH_START: 345,
  B_BREATH_END: 395,
  B_CHARGE_30: 405,

  // Act 3: Accelerando Escalation (1.8s -> 1.4s -> 1.0s — time slips faster!)
  CLOCK_11PM: 455, // +108f (1.8s)
  CLOCK_12AM: 563, // +84f  (1.4s)
  A_HESITATE_LOWER: 636,
  CLOCK_1AM: 647, // +60f  (1.0s)
  A_PULL_BACK: 678,
  CLOCK_2AM: 707, // Critical 15%
  A_PHONE_DROP_CHEST: 738,

  // Act 4: Sunrise Recharge
  SUNRISE_START: 920,
  CLOCK_7AM_B: 990,
  B_CHARGE_100_BURST: 995,
  B_SITUP_START: 1002,
  B_SITUP_END: 1030,
  B_STANDUP_END: 1058,

  // Act 5: 7 AM Crash with Anticipation & 0.5s Beat Pause
  ALARM_7AM_A: 1092,
  A_ANTICIPATION_START: 1098,
  A_SITUP_START: 1106,
  A_SITUP_END: 1132,
  A_STAND_END: 1154,
  A_PAUSE_START: 1196, // 0.45s dramatic beat pause before collapse
  A_COLLAPSE_START: 1222,
  A_COLLAPSE_HIT: 1244,
  STAMP_BURNED_OUT: 1286,

  // Act 6 & 7: Wide Payoff -> Beat-Drop Punchline -> Tight 12f Retention Ending
  B_STRIDE_START: 1335,
  PRE_PUNCHLINE_DUCK_START: 1470, // 0.5s breath before 44.0s musical peak!
  PUNCHLINE_TRIGGER: 1500, // 25.0s = 44.0s peak in Dark Heart (89.3% mark)
  FINAL_FADEOUT_START: 1668, // Tight 12-frame (0.2s) fade-out — ZERO long black tail!
  FINAL_END: 1680,
} as const;

export const LAYOUT = {
  WIDTH: 1080,
  HEIGHT: 1920,
  SAFE_LEFT: 80,
  SAFE_RIGHT: 900,

  HEADER_TOP: 235,
  HEADER_BOTTOM: 305,

  // Panel A (Top — "2 AM SCROLL")
  PANEL_A_TOP: 330,
  PANEL_A_BOTTOM: 925,
  GROUND_Y_A: 835,
  BED_Y_A: 785,
  HUD_A_X: 92,
  HUD_A_Y: 356,
  CLOCK_A_X: 740,
  CLOCK_A_Y: 410,

  // Center Divider
  DIVIDER_Y: 950,

  // Panel B (Bottom — "10 PM SLEEP")
  PANEL_B_TOP: 975,
  PANEL_B_BOTTOM: 1585,
  GROUND_Y_B: 1495,
  BED_Y_B: 1445,
  HUD_B_X: 92,
  HUD_B_Y: 1002,
  CLOCK_B_X: 740,
  CLOCK_B_Y: 1055,

  // Shared Bed X-Span
  BED_LEFT_X: 160,
  BED_RIGHT_X: 460,
  BED_PILLOW_X: 185,
  PHONE_REST_B_X: 435,
  PHONE_REST_B_Y: 1440,
} as const;

export const TwoAmDoomscrollTrapSchema = z.object({
  /** Flexible total video duration in seconds (default 28s, adjustable 18-45s in Remotion Studio) */
  durationSec: z.number().min(18).max(45).default(28),
  hookTitle: z.string().default("10 PM. 20% ENERGY LEFT."),
  punchlineLine1: z.string().default("SCROLLING AT 2 AM"),
  punchlineLine2: z.string().default("STEALS YOUR TOMORROW."),
  bgmSrc: z
    .string()
    .default("audio/music/Walen - Dark Heart (freetouse.com).mp3"),
  /** 19.0s offset aligns Dark Heart's 27s drop with Act 3 Drain & 44s peak DEAD-ON Punchline (25.0s)! */
  bgmStartSec: z.number().min(0).max(90).default(19),
  bgmVolume: z.number().min(0).max(0.85).default(0.46),
  enableAudio: z.boolean().default(true),
});

export type TwoAmDoomscrollTrapProps = z.infer<typeof TwoAmDoomscrollTrapSchema>;
