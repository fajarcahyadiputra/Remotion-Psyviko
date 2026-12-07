import { beatToFrame } from "../../lib/timing";

/**
 * Centralized Beat-Synced 8-Scenario Timeline for BuildFromStones
 * 120 BPM | 60 FPS | 1 beat = 0.50s = 30 frames | 84 beats = 42.0s = 2520 frames
 *
 * Strictly enforces:
 * - 3.0s Visual Payoff Hold (f2100..f2280) with ZERO punchline text
 * - Late Punchline Rule at Beat 76 = f2280 (38.0s = 90.48% of total duration)
 * - 30-frame Zero-Ghosting Dark Clearance Window (f2460..f2490) before clean f0 fade-in
 */
export const createBuildFromStonesTimeline = (bpm: number, fps: number) => {
  const b = (beat: number) => beatToFrame(beat, bpm, fps);

  return {
    // SCENARIO 1: Instant Premise Hook (0.0s - 3.0s | Beats 0 - 6 | f0 - f180)
    START: b(0), // f0
    STEP_OUT_END: b(2), // f60 (f60 QA: all 3 builders stepped out on groundY)
    CROWD_MOCK_START: b(3), // f90 (all 3 crowds snap into crowd_mock)
    STONE_1_LAUNCH: b(4), // f120
    P1_STONE_HIT_1: b(6), // f180

    // SCENARIO 2: Early Illusion, Show-Off & Quitter's Retreat (3.0s - 9.0s | Beats 6 - 18 | f180 - f540)
    P1_STONE_HIT_2: b(8), // f240 (Quitter cowers)
    P1_TOOL_DROP: b(9), // f270 (drops StarterTool)
    P2_TOOL_SWAP_START: b(9.87), // f296 (4f pop-out f296..f300)
    P2_MEGAPHONE_SPAWN: b(10), // f300 (MegaphoneProp spawns; Builder takes stone)
    P1_RETREAT_START: b(10), // f300 (sprints back into crowd f300..f390)
    P2_BLAST_1: b(11), // f330 ("+1 ARGUMENT" illusion)
    P3_BLOCK_1: b(12), // f360 (1m amber base block)
    P1_RETREAT_DONE: b(13), // f390 (60f Comprehension Hold f390..f450 without stamp!)
    P1_OUT_STAMP: b(15), // f450 (Earned OUT • HID IN THE CROWD + P2 blast #2)
    P2_BLAST_2: b(15), // f450
    WEEK_2_MARK: b(10), // f300
    MONTH_1_MARK: b(16), // f480
    SCENARIO_2_END: b(18), // f540

    // SCENARIO 3: Early Warning & Failed Recovery — The Ego (9.0s - 15.0s | Beats 18 - 30 | f540 - f900)
    P2_STRAIN_START: b(18), // f540 (StrainGauge fades in)
    P2_STONE_1: b(19), // f570
    P2_BLAST_3: b(20), // f600 (MONTH 3)
    MONTH_3_MARK: b(20), // f600
    P2_STONE_2: b(22), // f660 (P3 stacks 2m)
    P3_BLOCK_2: b(22), // f660
    P2_RECOVERY_START: b(23), // f690 (Failed recovery attempt)
    P2_BLAST_MAX: b(24), // f720 (Max counter-blast -> f750 QA mid-struggle, NO Ego stamp!)
    P2_STONE_3: b(26), // f780 (MONTH 6)
    MONTH_6_MARK: b(26), // f780
    P2_MEGAPHONE_CRACK: b(28), // f840 (Megaphone fractures; P3 stacks 3m)
    P3_BLOCK_3: b(28), // f840
    P2_STONE_4: b(29), // f870
    SCENARIO_3_END: b(30), // f900

    // SCENARIO 4: Physical Collapse + 90f Hold -> Earned Stamp (15.0s - 21.0s | Beats 30 - 42 | f900 - f1260)
    P2_SHATTER_POPOUT: b(30.87), // f926 (4f pop-out f926..f930)
    P2_MEGAPHONE_SHATTER: b(31), // f930 (4 shards scatter to groundY = 1110)
    P2_COLLAPSE: b(32), // f960 (collapse_empty flat on floor; MONTH 10 -> 90f hold f960..f1050! f1005 QA!)
    MONTH_10_MARK: b(32), // f960
    P2_OUT_STAMP: b(35), // f1050 (Earned OUT • 0 BUILT. BURNED OUT. — 10.0s after Quitter!)
    P3_SPOTLIGHT_LOCK: b(36), // f1080
    YEAR_1_MARK: b(38), // f1140 (P3 stacks 6m)
    P3_BLOCK_4: b(38), // f1140
    P3_TOOL_STOW_START: b(41.87), // f1256 (4f pop-out f1256..f1260)
    SCENARIO_4_END: b(42), // f1260

    // SCENARIO 5: The Boring / Hard Grind (21.0s - 27.5s | Beats 42 - 55 | f1260 - f1650)
    P3_GRIND_HIT_1: b(44), // f1320
    P3_GRIND_STACK_1: b(46), // f1380 (14m, YEAR 2; f1410 QA!)
    YEAR_2_MARK: b(46), // f1380
    P3_GRIND_HIT_2: b(48), // f1440
    P3_GRIND_STACK_2: b(50), // f1500 (22m)
    P3_GRIND_HIT_3: b(52), // f1560 (YEAR 3)
    YEAR_3_MARK: b(52), // f1560
    P3_GRIND_STACK_3: b(54), // f1620 (28m)
    SCENARIO_5_END: b(55), // f1650

    // SCENARIO 6: Climax Crisis / Near-Quit Moment (27.5s - 32.5s | Beats 55 - 65 | f1650 - f1950)
    YEAR_4_MARK: b(55), // f1650
    P3_CRISIS_HIT_1: b(56), // f1680 (Oversized boulder #1)
    P3_CRISIS_HIT_2: b(57), // f1710 (Oversized boulder #2)
    P3_CRISIS_HIT_3: b(58), // f1740 (Oversized boulder #3 -> kneel_exhausted! f1770 QA!)
    P3_RECOVERY_BREATH: b(61), // f1830 (Single resolute breath, strainLevel 0.92 -> 0.10)
    P3_STAND_HOIST: b(63), // f1890 (Stands tall shoulderScale 1.12, hoists final boulder)
    P3_LIFT_APEX: b(64), // f1920
    SCENARIO_6_END: b(65), // f1950

    // SCENARIO 7: Visual Payoff Hold — 3.0s ZERO Punchline Text! (32.5s - 38.0s | Beats 65 - 76 | f1950 - f2280)
    P3_KEYSTONE_LOCK: b(66), // f1980 (40m, towerTopY = 1285, stand_summit, YEAR 5)
    YEAR_5_MARK: b(66), // f1980
    CROWD_SILENCE_SNAP: b(68), // f2040 (Crowd drops stones -> crowd_silent_gaze; camera pull-out begins; BGM ducks 0.10)
    PAYOFF_HOLD_START: b(70), // f2100 (Camera wide 1.0 -> 3.0s Visual Payoff Hold f2100..f2280! f2190 QA!)
    TENSION_RISER_START: b(74), // f2220
    HUD_CLEAR_START: b(75.73), // f2272 (8f HUD fade-out)
    HUD_CLEAR_DONE: b(76), // f2280 (strictly 0 before Beat 76!)

    // SCENARIO 8: Late Punchline Slap (90.48%!) & Clean Loop Reset (38.0s - 42.0s | Beats 76 - 84 | f2280 - f2520)
    CLIMAX_HIT: b(76), // f2280 (Beat 76 = 38.0s = 90.48% -> f2340 QA!)
    CLIMAX_SUB_TICK: b(76.8), // f2304
    LOOP_END_FADE_START: b(81.4), // f2442 (18f end-state fade-out f2442..f2460)
    LOOP_CLEAR_START: b(82), // f2460 (30f zero-ghosting dark clearance f2460..f2490! f2475 QA!)
    LOOP_RESET_FADE_IN: b(83), // f2490 (30f clean Frame 0 fade-in f2490..f2520)
    TOTAL_FRAMES: b(84), // f2520
  } as const;
};

export type BuildFromStonesTimeline = ReturnType<typeof createBuildFromStonesTimeline>;

/** Strict Safe Zone & 3-Panel Pixel Coordinate Map (x: 80..900, y: 235..1595) */
export const STONES_LAYOUT = {
  safeLeft: 80,
  safeRight: 900,
  safeWidth: 820,
  headerTop: 235,
  // Panel 1 — THE QUITTER
  p1Top: 305,
  p1Bottom: 725,
  p1GroundY: 675,
  div1Y: 732,
  // Panel 2 — THE EGO
  p2Top: 740,
  p2Bottom: 1160,
  p2GroundY: 1110,
  div2Y: 1167,
  // Panel 3 — THE BUILDER
  p3Top: 1175,
  p3Bottom: 1595,
  p3GroundY: 1545,
  // Horizontal Zones
  crowdMaxX: 235,
  buildPadX: 560,
  towerLeft: 560,
  towerWidth: 150,
  towerCenterX: 635,
  towerSummitY: 1285,
} as const;
