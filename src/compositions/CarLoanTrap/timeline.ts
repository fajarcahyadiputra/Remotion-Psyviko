import { beatToFrame } from "../../lib/timing";

/**
 * Centralized Beat-Synced Timeline for CarLoanTrap
 * 120 BPM | 60 FPS | 1 beat = 0.5s = 30 frames | 64 beats = 32.0s = 1920 frames
 * Single source of truth for all visual keyframes, prop lifecycles, HUD fades, and audio triggers.
 */
export const createCarLoanTimeline = (bpm: number, fps: number) => {
  const b = (beat: number) => beatToFrame(beat, bpm, fps);

  return {
    // ACT 1: Hook & Setup (0.0s - 2.0s | Beats 0 - 4 | f0 - f120)
    START: b(0), // f0
    DOOR_CLOSE: b(1), // f30
    BOARDING_DONE: b(1.5), // f45
    ENGINE_IGNITE_SUV: b(2), // f60
    ENGINE_IGNITE_SEDAN: b(2.2), // f66
    ACT1_END: b(4), // f120

    // ACT 2: Early Illusion (2.0s - 10.0s | Beats 4 - 20 | f120 - f600)
    ACT2_START: b(4), // f120
    WHOOSH_PASS: b(5), // f150
    SHIMMER_1: b(6), // f180
    SPECTATOR_1_TURN: b(7), // f210
    SPECTATOR_2_TURN: b(9), // f270
    YEAR_1: b(10), // f300
    SPECTATOR_3_TURN: b(11), // f330
    SHIMMER_2: b(12), // f360
    FIRST_COIN_DROP: b(18), // f540
    ACT2_END: b(20), // f600 (YEAR 2)

    // ACT 3: Pattern Interrupt & Trap (10.0s - 19.0s | Beats 20 - 38 | f600 - f1140)
    ACT3_START: b(20), // f600 (YEAR 2, Siphon begins)
    SIPHON_1: b(20), // f600
    CRACK_1_INSURANCE: b(22), // f660 (also Siphon 2 + Coin 2)
    YEAR_3: b(24), // f720 (also Siphon 3)
    CRACK_2_REPAIRS: b(26), // f780 (also Siphon 4 + Coin 3)
    YEAR_4: b(28), // f840 (also Siphon 5)
    CRACK_3_INTEREST: b(30), // f900 (also Siphon 6 + Coin 4)
    YEAR_5: b(32), // f960
    SUV_BREAKDOWN: b(34), // f1020 (YEAR 6 + Coin 5)
    WRECK_POPOUT_START: b(36) - 4, // f1076 (4-frame clean pop-out)
    TRAP_SWAP_LOCK: b(36), // f1080 (New SUV pop-in + DebtShackle + TRAPPED stamp + focus dim)
    TOP_DIM_DONE: b(37), // f1110
    ACT3_END: b(38), // f1140

    // ACT 4: Exponential Escalation + Pre-Drop Silence (19.0s - 25.0s | Beats 38 - 50 | f1140 - f1500)
    ACT4_START: b(38), // f1140 (Golden road breakout + Sedan surge)
    GOLDEN_ROAD_FULL: b(44), // f1320
    PRE_DROP_START: b(48), // f1440 (24.0s: Sharp BGM duck to 0.10 + slow glide)
    HUD_CLEAR_START: b(49.6), // f1488 (8-frame full HUD fade-out)
    HUD_CLEAR_DONE: b(49.6) + 8, // f1496 (HUD strictly opacity 0 before f1500!)
    ACT4_END: b(50), // f1500

    // ACT 5: Climax Punchline & Clean Loop Reset (25.0s - 32.0s | Beats 50 - 64 | f1500 - f1920)
    CLIMAX_HIT: b(50), // f1500 (impact_heavy + Line 1)
    CLIMAX_LINE2: b(51), // f1530 (Line 2 + punchline_sub_tick)
    LOOP_TAIL_FADE_START: b(59.33), // f1780
    LOOP_END_FADE_START: b(60), // f1800 (30f end-state fade-out)
    LOOP_CLEAR_START: b(61), // f1830 (45f pure zero-ghosting clearance window -> f1855 is 100% clean!)
    LOOP_RESET_FADE_IN: b(62.5), // f1875 (45f clean Frame 0 fade-in -> f1915 matches f0!)
    TOTAL_FRAMES: b(64), // f1920
  } as const;
};

export type CarLoanTimeline = ReturnType<typeof createCarLoanTimeline>;

/** Strict Safe Zone & Coordinate Constants (1080 x 1920) */
export const CAR_LOAN_LAYOUT = {
  safeLeft: 80,
  safeRight: 900,
  safeWidth: 820,
  safeCenterX: 490,
  headerTopY: 235,
  topPanelTopY: 320,
  topPanelBottomY: 930,
  topGroundY: 845,
  topCurbY: 795,
  dividerY: 950,
  bottomPanelTopY: 970,
  bottomPanelBottomY: 1580,
  bottomGroundY: 1495,
  bottomCurbY: 1445,
  spectatorXs: [420, 560, 700] as const,
} as const;
