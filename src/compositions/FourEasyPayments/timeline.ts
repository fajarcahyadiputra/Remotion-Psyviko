import { z } from "zod";
import { beatToFrame } from "../../lib/timing";

export const FPS = 60;
export const BPM = 120;
export const TOTAL_BEATS = 72;
export const TOTAL_FRAMES = beatToFrame(TOTAL_BEATS, BPM, FPS); // 2160 frames (36.0s)

const b = (beat: number) => beatToFrame(beat, BPM, FPS);

/**
 * Unhurried, crystal-clear 7-Act Timeline (36.0s / 2160f @ 60fps, 120 BPM)
 * One clear focal action at a time so every cause-and-effect reads effortlessly on mute.
 */
export const TIMELINE = {
  // Act Boundaries
  ACT1_START: b(0), // 0    (0.0s)  — Same $400 Sneakers, Panel A taps 4x -> 1st chain ball
  ACT2_START: b(10), // 300  (5.0s)  — Week 1: Panel B saves $100 cash
  ACT3_START: b(19), // 570  (9.5s)  — Week 2-3: Panel A 4x spree (Jacket, Watch, Phone -> 4 balls)
  ACT4_START: b(37), // 1110 (18.5s) — Week 4: Panel B finishes saving $400 cash
  ACT5_START: b(46), // 1380 (23.0s) — Month 2: All 4 bills fuse into giant -$1,600 DUE ball
  ACT6_START: b(55), // 1650 (27.5s) — Wide Payoff: Panel B pays $400 & walks free vs Panel A trapped
  ACT7_START: b(64), // 1920 (32.0s) — Late Punchline (88.9% mark) + clean loop

  // Panel A Concrete Action Anchors
  A_TAP_1: 120, // Sneakers $400 -> 1st ball (-$400)
  A_CHAIN_1: 138,
  A_TAP_2: 645, // Jacket $400 -> 2nd ball (-$800)
  A_CHAIN_2: 660,
  A_TAP_3: 825, // Watch $400 -> 3rd ball (-$1,200)
  A_CHAIN_3: 840,
  A_TAP_4: 1005, // Phone $400 -> 4th ball (-$1,600)
  A_CHAIN_4: 1020,

  // Panel A Due Date Collapse
  FUSE_START: 1410,
  DUE_SLAM: 1485, // Giant -$1,600 DUE iron anchor yanks Panel A down
  TRAPPED_STAMP: 1560, // Earned TRAPPED stamp after comprehension hold

  // Panel B Concrete Saving & Payment Anchors
  B_DROP_1: 420, // $100
  B_DROP_2: 740, // $200 (calm background step)
  B_DROP_3: 960, // $300 (calm background step)
  B_DROP_4: 1260, // $400 FULL!
  B_PAY_START: 1660, // Carries $400 cash stack right to storefront
  B_PAY_HANDOFF: 1735, // Sets $400 cash on counter -> receives PAID Sneakers box
  B_WALK_FREE: 1770, // Walks freely leftward with zero chain

  // Late Punchline & Anti-Ghosting Loop
  PUNCHLINE_TRIGGER: 1920, // 88.9% of 2160f
  LOOP_FADEOUT_START: 2076, // 24f smooth fade-out
  LOOP_BLACKOUT_START: 2100, // 18f pure #09090B blackout (0% ghosting)
  LOOP_BLACKOUT_END: 2118,
  LOOP_FADEIN_END: 2148,
  LOOP_END: 2160,
} as const;

/**
 * Non-Overlapping Spatial Geometry inside 9:16 Safe Zone (x: 80-900, y: 230-1600)
 */
export const LAYOUT = {
  WIDTH: 1080,
  HEIGHT: 1920,
  SAFE_LEFT: 80,
  SAFE_RIGHT: 900, // 180px right margin for TikTok/Reels/Shorts buttons

  HEADER_TOP: 235,
  HEADER_BOTTOM: 305,

  // Panel A (Top — "4 EASY PAYMENTS")
  PANEL_A_TOP: 330,
  PANEL_A_BOTTOM: 925,
  GROUND_Y_A: 830,
  HUD_A_X: 90,
  HUD_A_Y: 350,
  STORE_A_X: 768,
  KIOSK_A_X: 616,

  // Center Divider
  DIVIDER_Y: 950,

  // Panel B (Bottom — "SAVE & PAY FULL")
  PANEL_B_TOP: 975,
  PANEL_B_BOTTOM: 1585,
  GROUND_Y_B: 1490,
  HUD_B_X: 90,
  HUD_B_Y: 995,
  JAR_B_X: 172,
  STORE_B_X: 768,
} as const;

export const FourEasyPaymentsSchema = z.object({
  hookTitle: z.string().default("SAME $400. TWO CHOICES."),
  punchlineLine1: z.string().default("FOUR EASY PAYMENTS"),
  punchlineLine2: z.string().default("BECOME ONE HEAVY CHAIN."),
  bgmSrc: z
    .string()
    .default("audio/music/Walen - Dark Heart (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).max(90).default(8),
  bgmVolume: z.number().min(0).max(0.85).default(0.46),
  enableAudio: z.boolean().default(true),
});

export type FourEasyPaymentsProps = z.infer<typeof FourEasyPaymentsSchema>;
