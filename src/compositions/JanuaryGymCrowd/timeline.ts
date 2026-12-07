import { beatToFrame } from "../../lib/timing";

/**
 * Centralized Beat-Synced 8-Scenario Timeline for JanuaryGymCrowd
 * 120 BPM | 60 FPS | 1 beat = 0.50s = 30 frames | 88 beats = 44.0s = 2640 frames
 *
 * Strictly obeys:
 * - Multi-Scenario Density Law (8 distinct interactive visual scenarios)
 * - Earned & Delayed Elimination Law (4-stage failure arc before OUT stamps)
 * - Late Punchline Law (PunchlineOverlay held until f2400 = 40.0s = 90.9% duration)
 */
export const createGymCrowdTimeline = (bpm: number, fps: number) => {
  const b = (beat: number) => beatToFrame(beat, bpm, fps);

  return {
    // SCENARIO 1: Opening Parity (0.0s - 3.0s | Beats 0 - 6 | f0 - f180)
    START: b(0), // f0
    READY_CLAP: b(1.6), // f48 (actionPulse + dust_puff)
    PREMISE_FADE_START: b(5.5), // f165
    SCENARIO_1_END: b(6), // f180

    // SCENARIO 2: Ego Show-Off vs Analysis vs Humble Start (3.0s - 8.5s | Beats 6 - 17 | f180 - f510)
    SPOT_COL1_START: b(6), // f180
    PLATE_CLANK_1: b(6), // f180 (115 LBS)
    PLATE_CLANK_2: b(6.67), // f200 (175 LBS)
    PLATE_CLANK_3: b(7.33), // f220 (225 LBS)
    HYPE_LIFT_START: b(8), // f240 (EGO LIFT + smug headLookTarget +18deg)
    SPOT_COL2_START: b(9.5), // f285 (PlanningBoard pop-in)
    SCRIBBLE_1: b(10), // f300
    PLANNER_CALLOUT_START: b(10.5), // f315 (0 REPS DeltaPopup)
    SCRIBBLE_2: b(12), // f360
    SPOT_COL3_START: b(13.17), // f395 (Col 3 humble 65 LBS start)
    SHOWUP_CALLOUT_START: b(14), // f420 (+1 REP DeltaPopup)
    SPOT_ALL_RETURN: b(17), // f510

    // SCENARIO 3: Col 1 Warning, Failed Comeback & Earned OUT (8.5s - 14.0s | Beats 17 - 28 | f510 - f840)
    COL1_WARN_START: b(17), // f510 (StrainGauge 78% -> 95%, tremor + sweat)
    COL1_COMEBACK_START: b(21), // f630 (barbell dips to shoulders, refuses to quit & pushes back up!)
    COL1_COMEBACK_PEAK: b(23.67), // f710
    BACK_SNAP: b(23.8), // f714 (BackInjuryCrack + backSnap SFX)
    BARBELL_CRASH: b(24.2), // f726 (barbell crashes to GROUND_Y + ImpactBurst('dust') -> 54f hold!)
    ELIM_1_STAMP: b(26), // f780 (Earned OUT • INJURED • JAN 18)
    CRACK_UNMOUNT: b(26) + 24, // f804
    SCENARIO_3_END: b(28), // f840

    // SCENARIO 4: Col 2 "Plan V2" Loop, Dust & Earned OUT (14.0s - 20.5s | Beats 28 - 41 | f840 - f1230)
    PLAN_V2_START: b(28), // f840 (Plan V2 + DustCobweb begins)
    SCRIBBLE_3: b(29), // f870
    COL2_STRUGGLE_START: b(32), // f960 (headLookTarget down to dusty bar, StrainGauge OVERTHINK)
    PLANNER_DROP_SIT: b(35.33), // f1060 (marker drops + ImpactBurst('dust') + sits slumped -> 110f hold!)
    ELIM_2_STAMP: b(39), // f1170 (Earned OUT • 0 REPS • MAR 2)
    SCENARIO_4_END: b(41), // f1230

    // SCENARIO 5: Spring Rain & Summer Heat Grind (20.5s - 26.0s | Beats 41 - 52 | f1230 - f1560)
    SEASON_RAIN: b(41), // f1230 (APR • RAIN, StageCamera begins zoom/pan to Col 3)
    RAIN_SLIP: b(42.67), // f1280 (brief foot slip + slipWarning SFX)
    PLATE_UPGRADE_1: b(44), // f1320 (135 LBS, +40 LBS)
    SEASON_SUMMER: b(46), // f1380 (JUL • HEAT)
    PLATE_UPGRADE_2: b(49), // f1470 (165 LBS, +30 LBS)
    SCENARIO_5_END: b(52), // f1560

    // SCENARIO 6: Autumn Wind & Winter Failed Lift (26.0s - 31.5s | Beats 52 - 63 | f1560 - f1890)
    SEASON_AUTUMN: b(52), // f1560 (OCT • WIND)
    PLATE_UPGRADE_3: b(54), // f1620 (195 LBS)
    SEASON_WINTER: b(57), // f1710 (DEC • STORM + loads 225 LBS final plate)
    WINTER_ATTEMPT: b(59), // f1770 (attempts 225 LBS -> strains 92% crimson!)
    WINTER_FAIL_CRASH: b(61), // f1830 (FAILS midway, barbell crashes to floor! f1835 QA!)
    SCENARIO_6_END: b(63), // f1890

    // SCENARIO 7: "One Breath" Recovery & Gritty Final Ascent (31.5s - 36.0s | Beats 63 - 72 | f1890 - f2160)
    BREATH_RING_START: b(63), // f1890 (exhausted_breathe + BreathRing + ONE BREATH + recovery_breath.wav)
    FINAL_GRIP: b(67), // f2010 (looks up steady + ImpactBurst('spark') on grip)
    FINAL_ASCENT_START: b(68.33), // f2050 (gritty slow ascent floor -> shoulders -> overhead)
    SCENARIO_7_END: b(72), // f2160

    // SCENARIO 8: Visual Payoff Hold & 3-Column Contrast Reveal (36.0s - 40.0s | Beats 72 - 80 | f2160 - f2400)
    PRE_DROP_SILENCE: b(72), // f2160 (DEC 31, storm clears abruptly, BGM ducks 0.10, tension_riser)
    VICTORY_REVEAL: b(74), // f2220 (Camera pulls out -> 3.0s FULL visual contrast hold, f2280 QA!)
    HUD_CLEAR_START: b(79.67), // f2390 (8f HUD fade-out)
    HUD_CLEAR_DONE: b(79.67) + 8, // f2398 (strictly 0 before f2400!)
    SCENARIO_8_END: b(80), // f2400

    // FINAL SLAP: Late Punchline (90.9% duration!) & Clean Loop Reset (40.0s - 44.0s | Beats 80 - 88 | f2400 - f2640)
    CLIMAX_HIT: b(80), // f2400 (impact_heavy + Line 1)
    CLIMAX_LINE2: b(80.27), // f2408 (Line 2)
    LOOP_END_FADE_START: b(85.5), // f2565 (25f end-state & punchline fade-out)
    LOOP_CLEAR_START: b(86.33), // f2590 (25f pure zero-ghosting dark canvas -> f2600 = 0% ghosting!)
    LOOP_RESET_FADE_IN: b(87.17), // f2615 (25f clean Frame 0 fade-in -> f2640)
    TOTAL_FRAMES: b(88), // f2640
  } as const;
};

export type GymCrowdTimeline = ReturnType<typeof createGymCrowdTimeline>;

/** Strict Safe Zone Bounding Box (x: 80..900, y: 230..1600) */
export const GYM_LAYOUT = {
  safeLeft: 80,
  safeRight: 900,
  safeWidth: 820,
  colWidth: 820 / 3,
  col1Left: 80,
  col1X: 216,
  col2Left: 353,
  col2X: 490,
  col3Left: 626,
  col3X: 763,
  premiseY: 238,
  calendarY: 282,
  labelY: 368,
  metricY: 416,
  calloutY: 1040,
  groundY: 1360,
  weightBadgeY: 1398,
} as const;
