import { beatToFrame } from "../../lib/timing";

/**
 * Centralized Beat-Synced Timeline for LookingRichKeepsYouBroke
 * 120 BPM | 60 FPS | 1 beat = 30 frames | 48 beats = 24.0s = 1440 frames
 * Zero magic numbers in JSX — all transitions, poses, HUD keyframes, shatter triggers,
 * and audio ducking derive strictly from this object.
 */
export const createTimeline = (bpm: number, fps: number) => {
  const b = (beat: number) => beatToFrame(beat, bpm, fps);

  return {
    // Phase 1: Hook & Setup (0.0s - 1.5s | Beat 0 - 3)
    START: b(0),
    PAYCHECK_1_DROP: b(1),
    HOOK_END: b(3),

    // Phase 2: Cycle 1 — First Split (1.5s - 5.5s | Beat 3 - 11)
    CYCLE_1_START: b(3),
    CYCLE_1_COFFEE_SWAP: b(3.5), // f105: Crate 1 pops out (4f), Coffee pops in cleanly
    CYCLE_1_LUXURY_FLASH: b(4.2), // f126: Coffee flashes crimson -> chain 1 locks
    CYCLE_1_CHAIN_LOCK: b(5.2), // f156
    CYCLE_1_SEED_PLANT: b(5.5), // f165: Low kneeling plantSeed
    PAYCHECK_2_DROP: b(6.2), // f186: Crate 2 lands cleanly
    CYCLE_1_SNEAKER_SWAP: b(6.5), // f195: Crate 2 pops out (4f), Sneaker pops in at f199 (clean at f200!)
    CYCLE_1_END: b(11),

    // Phase 3: Cycle 2 — Escalation & Illusion (5.5s - 10.5s | Beat 11 - 21)
    CYCLE_2_START: b(11),
    PAYCHECK_3_DROP: b(12.5), // f375: Crate 3 lands
    CYCLE_2_CAR_SWAP: b(13.2), // f396: Crate 3 pops out (4f), Sports Car pops in cleanly
    CYCLE_2_CAR_FLASH: b(14.0), // f420: Car flashes crimson -> chain 2 locks
    CYCLE_2_CHAIN_2_LOCK: b(15.2), // f456
    PAYCHECK_4_DROP: b(17),
    CYCLE_2_CHAIN_3_LOCK: b(19),
    CYCLE_2_END: b(21),

    // Phase 4: Pattern Interrupt — Age 35 Inflection (10.5s - 14.5s | Beat 21 - 29)
    INFLECTION_AGE_35: b(21),
    STAMP_OUT_IMPACT: b(22), // f660 (11.0s): Brutal OUT stamp + stamp_out.wav
    TOP_PANEL_DIM_START: b(22.5),
    SEED_CRACK_GLOW: b(24),
    INFLECTION_END: b(29),

    // Phase 5: Exponential Breakout & Pre-Drop Silence (14.5s - 19.0s | Beat 29 - 38)
    BREAKOUT_START: b(29), // f870 (14.5s)
    STAIR_STEP_1: b(30), // f900
    STAIR_STEP_2: b(31), // f930
    CEILING_CRACK_START: b(31.6), // f948 (~15.8s): Steps 3/4 contact ceiling -> cracks + 2f micro-shake
    STAIR_STEP_3: b(32), // f960
    STAIR_STEP_4: b(33), // f990
    CEILING_SHATTER_IMPACT: b(33.2), // f996 (~16.6s): Summit & stickman punch through ceiling + glass_shatter.wav!
    CLIMB_SUMMIT_ARRIVE: b(35.6), // f1068 (~17.8s): Lands squarely on summit -> immediate standTriumph!
    PRE_DROP_START: b(36), // f1080 (18.0s): Sharp BGM tension ducking to 0.10
    PRE_DROP_END: b(38), // f1140 (19.0s)

    // Phase 6: Climax & Punchline Drop (19.0s - 23.0s | Beat 38 - 46)
    CLIMAX_DROP: b(38), // f1140 (19.0s): BGM -> 0.65, impact_heavy.wav, HUD fades out in 8f
    CLIMAX_END: b(46), // f1380 (23.0s)

    // Phase 7: Seamless 2-Stage Loop Reset (23.0s - 24.0s | Beat 46 - 48)
    LOOP_RESET_START: b(46), // f1380: End state fades to 0 cleanly by f1400
    LOOP_END_CLEAR: b(46) + 20, // f1400: 0% OUT stamp / chain / staircase remaining
    LOOP_RESET_END: b(48), // f1440: Frame 0 state at 100%
  } as const;
};

export type EpisodeTimeline = ReturnType<typeof createTimeline>;
