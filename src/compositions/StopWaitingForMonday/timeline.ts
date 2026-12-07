import { beatToFrame } from "../../lib/timing";

/**
 * Centralized 9-Scene Concrete Beat-Synced Timeline for StopWaitingForMonday
 * 120 BPM | 60 FPS | 1 beat = 0.50s = 30 frames | 80 beats = 40.0s = 2400 frames
 */
export const createMondayTimeline = (bpm: number, fps: number) => {
  const b = (beat: number) => beatToFrame(beat, bpm, fps);

  return {
    // SCENE 1 (0.0s - 3.0s | B0-6 | f0-180): Concrete Dumbbell Reps Mon & Tue
    START: b(0), // f0
    S1_REP1_PEAK: b(1), // f30
    DAY_MON_DONE: b(1.5), // f45 (f45 QA!)
    S1_STEP_START: b(3), // f90
    S1_REP2_PEAK: b(3.67), // f110
    DAY_TUE_DONE: b(4), // f120
    S1_END: b(6), // f180

    // SCENE 2 (3.0s - 6.5s | B6-13 | f180-390): Temptation Drops & Wednesday Slip
    BURGER1_DROP: b(6), // f180
    BURGER1_LAND: b(6.6), // f198
    DUMBBELL_DROP: b(7), // f210 (f215 QA!)
    SLIP1_IMPACT: b(8.5), // f255 (kneelRegret + W red X)
    S2_PAUSE: b(10.5), // f315
    S2_END: b(13), // f390

    // SCENE 3 (6.5s - 11.0s | B13-22 | f390-660): Top Dismisses Week & Collapses on Couch
    S3_START: b(13), // f390
    BUBBLE1_START: b(13.33), // f400 ("Week's ruined." -> f440 QA!)
    TOP_KICK_DB: b(13.5), // f405
    BUBBLE1_END: b(16.5), // f495
    COUCH_SPAWN: b(16.83), // f505
    COUCH_PLOP: b(17.33), // f520
    BUBBLE2_START: b(18), // f540 ("Restart Monday." -> f580 QA!)
    TOP_X_THU: b(18), // f540
    TOP_X_FRI: b(19), // f570
    TOP_X_SAT: b(20), // f600
    TOP_X_SUN: b(21), // f630
    BUBBLE2_END: b(21.5), // f645
    S3_END: b(22), // f660

    // SCENE 4 (11.0s - 16.0s | B22-32 | f660-960): Bottom Frustration -> Breath -> Swats Burger -> Reps!
    S4_START: b(22), // f660
    BUBBLE3_START: b(22.33), // f670 ("I blew it...")
    BUBBLE3_END: b(25.17), // f755
    BOT_BREATH1_START: b(25.83), // f775
    BUBBLE4_START: b(25.83), // f775 ("Reset tonight." -> f830 QA!)
    BOT_PUSH_BURGER1: b(27.5), // f825 (pushAway swats burger off-screen!)
    BUBBLE4_END: b(28.33), // f850
    BOT_PICKUP_DB: b(28.67), // f860
    BOT_THU_DONE: b(29), // f870
    BOT_FRI_DONE: b(29.83), // f895
    BOT_SAT_DONE: b(30.67), // f920
    BOT_SUN_DONE: b(31.5), // f945
    S4_END: b(32), // f960

    // SCENE 5 (16.0s - 22.0s | B32-44 | f960-1320): 26-Week Loop -> Point UP at M -> 60f Hold -> TRAPPED
    S5_START: b(32), // f960
    LOOP1_BURGER: b(33.5), // f1005
    LOOP1_COUCH: b(34.17), // f1025
    LOOP1_SNAP_START: b(34.83), // f1045
    LOOP1_SNAP_END: b(35.83), // f1075
    LOOP2_START: b(36), // f1080
    LOOP2_SNAP: b(37), // f1110 (snaps back to START x=200, pointUpMonday -> f1145 QA!)
    BUBBLE5_START: b(37), // f1110 ("Next Monday...")
    BUBBLE5_END: b(39.33), // f1180
    HOLD_START: b(39.5), // f1185 (60f Comprehension Hold — ZERO stamp!)
    TRAPPED_STAMP: b(41.5), // f1245 (Earned TRAPPED • LOOPING DAY 1 -> f1280 QA!)
    S5_END: b(44), // f1320

    // SCENE 6 (22.0s - 27.0s | B44-54 | f1320-1620): Visible Reps + Second Burger Swat at WK 38
    S6_START: b(44), // f1320
    S6_REP1: b(45), // f1350
    S6_REP2: b(47), // f1410
    BURGER2_DROP: b(48), // f1440 (Second temptation test at WK 38!)
    BURGER2_LAND: b(48.5), // f1455
    BOT_PUSH_BURGER2: b(49), // f1470 (Effortless swat away! f1475 QA!)
    S6_MOMENTUM: b(51), // f1530
    S6_END: b(54), // f1620

    // SCENE 7 (27.0s - 32.0s | B54-64 | f1620-1920): Near-Quit Rain -> One Breath -> Final Push
    S7_START: b(54), // f1620
    BOT_DB_SET_DOWN: b(54.27), // f1628
    BUBBLE6_START: b(54.5), // f1635 ("Almost quit...")
    BUBBLE6_END: b(57.67), // f1730
    BOT_BREATH2_START: b(58.33), // f1750
    BUBBLE7_START: b(58.5), // f1755 ("Just today.")
    BUBBLE7_END: b(60.83), // f1825
    BOT_FINAL_GRIP: b(61.17), // f1835
    BOT_FINAL_REP: b(61.67), // f1850
    S7_END: b(64), // f1920

    // SCENE 8 (32.0s - 36.0s | B64-72 | f1920-2160): Pre-Drop Silence + 3.0s Visual Payoff Hold (NO PUNCHLINE!)
    PRE_DROP_SILENCE: b(64), // f1920 (2-beat BGM duck to 0.10)
    PAYOFF_HOLD_START: b(66), // f1980 (WEEK 52 • 1 YEAR LATER -> f2040 QA!)
    HUD_CLEAR_START: b(71.73), // f2152 (8f HUD fade to 0)
    HUD_CLEAR_DONE: b(72), // f2160

    // SCENE 9 (36.0s - 40.0s | B72-80 | f2160-2400): Late Punchline (90%) + Zero-Ghosting Clean Loop
    CLIMAX_HIT: b(72), // f2160 (f2220 QA!)
    LOOP_END_FADE_START: b(77.4), // f2322 (15f full fade-out)
    LOOP_CLEAR_START: b(77.9), // f2337 (30f pure dark matte #09090B -> f2350 QA!)
    LOOP_RESET_FADE_IN: b(78.9), // f2367 (33f clean Frame 0 fade-in)
    TOTAL_FRAMES: b(80), // f2400
  } as const;
};

export type MondayTimeline = ReturnType<typeof createMondayTimeline>;

/** Strict Safe Zone Coordinates (x: 80..900, y: 230..1600) */
export const MONDAY_LAYOUT = {
  safeLeft: 80,
  safeRight: 900,
  safeWidth: 820,
  headerY: 245,
  // Panel Top — MONDAY ONLY
  topLabelY: 370,
  topCalendarY: 445,
  topGroundY: 820,
  // Center Divider
  dividerY: 950,
  // Panel Bottom — SAME-DAY RESET
  botLabelY: 1005,
  botCalendarY: 1080,
  botGroundY: 1480,
  // Milestones
  startX: 200,
  finishX: 800,
} as const;
