import React from "react";
import { Audio } from "@remotion/media";
import {
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { pickRandomMusic } from "../../lib/musicCatalog";

export type BuiltInSfxType =
  | "tick"
  | "whoosh"
  | "impact"
  | "stamp"
  | "heartbeat"
  | "breath"
  | "paycheckDrop"
  | "chainClank"
  | "seedPlant"
  | "stairRise"
  | "glassShatter"
  | "chainLock"
  | "crackSnap"
  | "siphonDrain"
  | "coinCompound"
  | "goldenShimmerRise"
  | "headTurnPop"
  | "carDoorHeavy"
  | "engineRevSuv"
  | "engineHumOld"
  | "engineStall"
  | "tensionRiser"
  | "counterTick"
  | "punchlineSubTick"
  | "whooshPass"
  | "plateClank"
  | "markerScribble"
  | "backSnap"
  | "barbellCrash"
  | "dustPoof"
  | "weatherShift"
  | "breathExhale"
  | "plateUpgrade"
  | "strainCreak"
  | "slipWarning"
  | "dustPuff"
  | "deltaPop"
  | "recoveryBreath"
  | "footstepGroup"
  | "crowdScoff"
  | "crowdMurmurStop"
  | "stoneWhoosh"
  | "stoneHit"
  | "stoneStack"
  | "toolDrop"
  | "megaphoneBlast"
  | "megaphoneCrack"
  | "megaphoneShatter"
  | "bodyCollapse"
  | "kneeImpact"
  | "heavyLiftRumble"
  | "towerIgnite"
  | "bubblePop"
  | "dayTick"
  | "slipThud"
  | "stampX"
  | "breathIn"
  | "stampSlam"
  | "stepSteady"
  | "repLift"
  | "whooshDrop"
  | "dumbbellDrop"
  | "couchPlop"
  | "swipeReject"
  | "rewindSnap"
  | "sfx_boulder_thud"
  | "sfx_pebble_split"
  | "sfx_pebble_tap"
  | "sfx_coin_drop"
  | "sfx_coin_final"
  | "sfx_swat_impact"
  | "sfx_air_swish"
  | "sfx_boulder_fuse"
  | "sfx_avalanche_hit"
  | "sfx_stamp_slam"
  | "sfx_punchline_drop"
  | "sfx_counter_reset"
  | "sfx_ui_tick"
  | "sfx_work_tick"
  | "sfx_bag_rustle"
  | "sfx_sub_rumble_soft"
  | "sfx_breath_calm"
  | "sfx_clean_footstep"
  | "sfx_loop_riser"
  | "dialogPopSoft"
  | "dialogPopWarm";

export const SFX_ASSET_MAP: Record<
  BuiltInSfxType,
  { path: string; defaultDurationFrames: number; defaultVolume: number }
> = {
  tick: { path: "audio/sfx/tick.wav", defaultDurationFrames: 16, defaultVolume: 0.28 },
  whoosh: { path: "audio/sfx/whoosh.wav", defaultDurationFrames: 42, defaultVolume: 0.44 },
  impact: { path: "audio/sfx/impact_heavy.wav", defaultDurationFrames: 126, defaultVolume: 0.82 },
  stamp: { path: "audio/sfx/stamp_out.wav", defaultDurationFrames: 42, defaultVolume: 0.72 },
  heartbeat: { path: "audio/sfx/heartbeat.wav", defaultDurationFrames: 64, defaultVolume: 0.62 },
  breath: { path: "audio/sfx/breath.wav", defaultDurationFrames: 165, defaultVolume: 0.52 },
  paycheckDrop: { path: "audio/sfx/paycheck_drop.wav", defaultDurationFrames: 36, defaultVolume: 0.62 },
  chainClank: { path: "audio/sfx/chain_clank.wav", defaultDurationFrames: 44, defaultVolume: 0.62 },
  seedPlant: { path: "audio/sfx/seed_plant.wav", defaultDurationFrames: 42, defaultVolume: 0.52 },
  stairRise: { path: "audio/sfx/stair_rise.wav", defaultDurationFrames: 36, defaultVolume: 0.48 },
  glassShatter: { path: "audio/sfx/glass_shatter.wav", defaultDurationFrames: 50, defaultVolume: 0.55 },
  chainLock: { path: "audio/sfx/chain_lock.wav", defaultDurationFrames: 30, defaultVolume: 0.55 },
  crackSnap: { path: "audio/sfx/crack_snap.wav", defaultDurationFrames: 24, defaultVolume: 0.52 },
  siphonDrain: { path: "audio/sfx/siphon_drain.wav", defaultDurationFrames: 28, defaultVolume: 0.38 },
  coinCompound: { path: "audio/sfx/coin_compound.wav", defaultDurationFrames: 26, defaultVolume: 0.38 },
  goldenShimmerRise: { path: "audio/sfx/golden_shimmer_rise.wav", defaultDurationFrames: 102, defaultVolume: 0.42 },
  headTurnPop: { path: "audio/sfx/head_turn_pop.wav", defaultDurationFrames: 12, defaultVolume: 0.35 },
  carDoorHeavy: { path: "audio/sfx/car_door_heavy.wav", defaultDurationFrames: 18, defaultVolume: 0.45 },
  engineRevSuv: { path: "audio/sfx/engine_rev_suv.wav", defaultDurationFrames: 45, defaultVolume: 0.5 },
  engineHumOld: { path: "audio/sfx/engine_hum_old.wav", defaultDurationFrames: 45, defaultVolume: 0.3 },
  engineStall: { path: "audio/sfx/engine_stall.wav", defaultDurationFrames: 38, defaultVolume: 0.45 },
  tensionRiser: { path: "audio/sfx/tension_riser.wav", defaultDurationFrames: 64, defaultVolume: 0.35 },
  counterTick: { path: "audio/sfx/counter_tick.wav", defaultDurationFrames: 8, defaultVolume: 0.22 },
  punchlineSubTick: { path: "audio/sfx/punchline_sub_tick.wav", defaultDurationFrames: 20, defaultVolume: 0.42 },
  whooshPass: { path: "audio/sfx/whoosh_pass.wav", defaultDurationFrames: 34, defaultVolume: 0.4 },
  plateClank: { path: "audio/sfx/plate_clank.wav", defaultDurationFrames: 26, defaultVolume: 0.42 },
  markerScribble: { path: "audio/sfx/marker_scribble.wav", defaultDurationFrames: 28, defaultVolume: 0.28 },
  backSnap: { path: "audio/sfx/back_snap.wav", defaultDurationFrames: 24, defaultVolume: 0.58 },
  barbellCrash: { path: "audio/sfx/barbell_crash.wav", defaultDurationFrames: 42, defaultVolume: 0.62 },
  dustPoof: { path: "audio/sfx/dust_poof.wav", defaultDurationFrames: 26, defaultVolume: 0.28 },
  weatherShift: { path: "audio/sfx/weather_shift.wav", defaultDurationFrames: 44, defaultVolume: 0.34 },
  breathExhale: { path: "audio/sfx/breath_exhale.wav", defaultDurationFrames: 54, defaultVolume: 0.42 },
  plateUpgrade: { path: "audio/sfx/plate_upgrade.wav", defaultDurationFrames: 32, defaultVolume: 0.42 },
  strainCreak: { path: "audio/sfx/strain_creak.wav", defaultDurationFrames: 42, defaultVolume: 0.44 },
  slipWarning: { path: "audio/sfx/slip_warning.wav", defaultDurationFrames: 14, defaultVolume: 0.48 },
  dustPuff: { path: "audio/sfx/dust_puff.wav", defaultDurationFrames: 14, defaultVolume: 0.36 },
  deltaPop: { path: "audio/sfx/delta_pop.wav", defaultDurationFrames: 10, defaultVolume: 0.34 },
  recoveryBreath: { path: "audio/sfx/recovery_breath.wav", defaultDurationFrames: 58, defaultVolume: 0.52 },
  footstepGroup: { path: "audio/sfx/footstep_group.wav", defaultDurationFrames: 24, defaultVolume: 0.28 },
  crowdScoff: { path: "audio/sfx/crowd_scoff.wav", defaultDurationFrames: 24, defaultVolume: 0.36 },
  crowdMurmurStop: { path: "audio/sfx/crowd_murmur_stop.wav", defaultDurationFrames: 18, defaultVolume: 0.34 },
  stoneWhoosh: { path: "audio/sfx/stone_whoosh.wav", defaultDurationFrames: 14, defaultVolume: 0.32 },
  stoneHit: { path: "audio/sfx/stone_hit.wav", defaultDurationFrames: 16, defaultVolume: 0.48 },
  stoneStack: { path: "audio/sfx/stone_stack.wav", defaultDurationFrames: 18, defaultVolume: 0.42 },
  toolDrop: { path: "audio/sfx/tool_drop.wav", defaultDurationFrames: 20, defaultVolume: 0.42 },
  megaphoneBlast: { path: "audio/sfx/megaphone_blast.wav", defaultDurationFrames: 26, defaultVolume: 0.5 },
  megaphoneCrack: { path: "audio/sfx/megaphone_crack.wav", defaultDurationFrames: 18, defaultVolume: 0.52 },
  megaphoneShatter: { path: "audio/sfx/megaphone_shatter.wav", defaultDurationFrames: 36, defaultVolume: 0.58 },
  bodyCollapse: { path: "audio/sfx/body_collapse.wav", defaultDurationFrames: 22, defaultVolume: 0.52 },
  kneeImpact: { path: "audio/sfx/knee_impact.wav", defaultDurationFrames: 18, defaultVolume: 0.5 },
  heavyLiftRumble: { path: "audio/sfx/heavy_lift_rumble.wav", defaultDurationFrames: 34, defaultVolume: 0.42 },
  towerIgnite: { path: "audio/sfx/tower_ignite.wav", defaultDurationFrames: 76, defaultVolume: 0.58 },
  bubblePop: { path: "audio/sfx/bubble_pop.wav", defaultDurationFrames: 8, defaultVolume: 0.35 },
  dayTick: { path: "audio/sfx/day_tick.wav", defaultDurationFrames: 6, defaultVolume: 0.42 },
  slipThud: { path: "audio/sfx/slip_thud.wav", defaultDurationFrames: 12, defaultVolume: 0.65 },
  stampX: { path: "audio/sfx/stamp_x.wav", defaultDurationFrames: 8, defaultVolume: 0.45 },
  breathIn: { path: "audio/sfx/breath_in.wav", defaultDurationFrames: 30, defaultVolume: 0.38 },
  stampSlam: { path: "audio/sfx/stamp_slam.wav", defaultDurationFrames: 16, defaultVolume: 0.78 },
  stepSteady: { path: "audio/sfx/step_steady.wav", defaultDurationFrames: 6, defaultVolume: 0.35 },
  repLift: { path: "audio/sfx/rep_lift.wav", defaultDurationFrames: 14, defaultVolume: 0.42 },
  whooshDrop: { path: "audio/sfx/whoosh_drop.wav", defaultDurationFrames: 14, defaultVolume: 0.36 },
  dumbbellDrop: { path: "audio/sfx/dumbbell_drop.wav", defaultDurationFrames: 22, defaultVolume: 0.56 },
  couchPlop: { path: "audio/sfx/couch_plop.wav", defaultDurationFrames: 20, defaultVolume: 0.48 },
  swipeReject: { path: "audio/sfx/swipe_reject.wav", defaultDurationFrames: 16, defaultVolume: 0.48 },
  rewindSnap: { path: "audio/sfx/rewind_snap.wav", defaultDurationFrames: 22, defaultVolume: 0.52 },
  sfx_boulder_thud: { path: "audio/sfx/sfx_boulder_thud.wav", defaultDurationFrames: 14, defaultVolume: 0.68 },
  sfx_pebble_split: { path: "audio/sfx/sfx_pebble_split.wav", defaultDurationFrames: 12, defaultVolume: 0.52 },
  sfx_pebble_tap: { path: "audio/sfx/sfx_pebble_tap.wav", defaultDurationFrames: 8, defaultVolume: 0.36 },
  sfx_coin_drop: { path: "audio/sfx/sfx_coin_drop.wav", defaultDurationFrames: 12, defaultVolume: 0.46 },
  sfx_coin_final: { path: "audio/sfx/sfx_coin_final.wav", defaultDurationFrames: 20, defaultVolume: 0.56 },
  sfx_swat_impact: { path: "audio/sfx/sfx_swat_impact.wav", defaultDurationFrames: 10, defaultVolume: 0.54 },
  sfx_air_swish: { path: "audio/sfx/sfx_air_swish.wav", defaultDurationFrames: 14, defaultVolume: 0.36 },
  sfx_boulder_fuse: { path: "audio/sfx/sfx_boulder_fuse.wav", defaultDurationFrames: 22, defaultVolume: 0.64 },
  sfx_avalanche_hit: { path: "audio/sfx/sfx_avalanche_hit.wav", defaultDurationFrames: 26, defaultVolume: 0.78 },
  sfx_stamp_slam: { path: "audio/sfx/sfx_stamp_slam.wav", defaultDurationFrames: 14, defaultVolume: 0.72 },
  sfx_punchline_drop: { path: "audio/sfx/sfx_punchline_drop.wav", defaultDurationFrames: 30, defaultVolume: 0.74 },
  sfx_counter_reset: { path: "audio/sfx/sfx_counter_reset.wav", defaultDurationFrames: 8, defaultVolume: 0.42 },
  sfx_ui_tick: { path: "audio/sfx/sfx_ui_tick.wav", defaultDurationFrames: 6, defaultVolume: 0.34 },
  sfx_work_tick: { path: "audio/sfx/sfx_work_tick.wav", defaultDurationFrames: 6, defaultVolume: 0.32 },
  sfx_bag_rustle: { path: "audio/sfx/sfx_bag_rustle.wav", defaultDurationFrames: 10, defaultVolume: 0.38 },
  sfx_sub_rumble_soft: { path: "audio/sfx/sfx_sub_rumble_soft.wav", defaultDurationFrames: 28, defaultVolume: 0.44 },
  sfx_breath_calm: { path: "audio/sfx/sfx_breath_calm.wav", defaultDurationFrames: 34, defaultVolume: 0.42 },
  sfx_clean_footstep: { path: "audio/sfx/sfx_clean_footstep.wav", defaultDurationFrames: 6, defaultVolume: 0.34 },
  sfx_loop_riser: { path: "audio/sfx/sfx_loop_riser.wav", defaultDurationFrames: 26, defaultVolume: 0.36 },
  dialogPopSoft: { path: "audio/sfx/dialog_pop_soft.wav", defaultDurationFrames: 14, defaultVolume: 0.56 },
  dialogPopWarm: { path: "audio/sfx/dialog_pop_warm.wav", defaultDurationFrames: 18, defaultVolume: 0.58 },
};

export interface SfxEvent {
  /** Frame when this SFX starts playing */
  frame: number;
  /** Built-in SFX preset type */
  type: BuiltInSfxType;
  /** Optional custom staticFile path override */
  src?: string;
  /** Volume 0..0.9 (defaults to preset safe level) */
  volume?: number;
  /** Playback rate (0.5..2.0, useful for subtle tick variation) */
  playbackRate?: number;
  /** Clip duration in frames (defaults to preset duration) */
  durationInFrames?: number;
}

export interface DuckingZone {
  startFrame: number;
  endFrame: number;
  /** Multiplier applied to baseVolume during ducking (e.g. 0.25) */
  multiplier: number;
  /** Smooth ramp duration in frames (default 8) */
  rampFrames?: number;
}

export interface BgmTrackProps {
  /** Path inside public/ (ignored if randomFromLibrary is true) */
  src?: string;
  /** Deterministically pick a random track from public/audio/music/ */
  randomFromLibrary?: boolean;
  /** Seed used when randomFromLibrary is true (change seed to shuffle track) */
  musicSeed?: number;
  /** Base volume (0..0.9, default 0.58) */
  baseVolume?: number;
  /** Optional volume boost starting at a climax beat-drop frame (e.g. 0.55 -> 0.65 at Beat 38) */
  climaxBoost?: { frame: number; volume: number; rampFrames?: number };
  /** Fade-in frames at start of composition */
  fadeInFrames?: number;
  /** Fade-out frames at end of composition */
  fadeOutFrames?: number;
  /** Optional tension/quiet ducking windows */
  duckingZones?: DuckingZone[];
  /** Loop track if composition is longer than audio */
  loop?: boolean;
  /** Trim audio start in frames */
  trimBefore?: number;
  /** Mute BGM (handy for studio toggle via Zod props) */
  muted?: boolean;
}

export const BgmTrack: React.FC<BgmTrackProps> = ({
  src = "audio/bgm/bgm_placeholder.wav",
  randomFromLibrary = false,
  musicSeed = 1,
  baseVolume = 0.58,
  climaxBoost,
  fadeInFrames = 24,
  fadeOutFrames = 36,
  duckingZones = [],
  loop = true,
  trimBefore = 0,
  muted = false,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const resolvedSrc = randomFromLibrary
    ? pickRandomMusic(musicSeed, src)
    : src;

  const fadeIn =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const fadeOut =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [durationInFrames - fadeOutFrames, durationInFrames],
          [1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        )
      : 1;

  let duckMult = 1;
  for (const zone of duckingZones) {
    const ramp = Math.max(2, zone.rampFrames ?? 8);
    if (frame >= zone.startFrame && frame <= zone.endFrame) {
      const enter = interpolate(
        frame,
        [zone.startFrame, zone.startFrame + ramp],
        [1, zone.multiplier],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
      const exit = interpolate(
        frame,
        [zone.endFrame - ramp, zone.endFrame],
        [zone.multiplier, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      );
      const zoneMult = Math.max(enter, exit);
      duckMult = Math.min(duckMult, zoneMult);
    }
  }

  const effectiveBase = climaxBoost
    ? interpolate(
        frame,
        [climaxBoost.frame, climaxBoost.frame + Math.max(1, climaxBoost.rampFrames ?? 4)],
        [baseVolume, climaxBoost.volume],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
      )
    : baseVolume;

  const safeVolume = Math.max(
    0,
    Math.min(0.9, effectiveBase * fadeIn * fadeOut * duckMult)
  );

  return (
    <Audio
      src={staticFile(resolvedSrc)}
      loop={loop}
      trimBefore={trimBefore}
      volume={muted ? 0 : safeVolume}
    />
  );
};

interface SfxClipProps {
  src: string;
  volume: number;
  playbackRate: number;
  durationInFrames: number;
}

/**
 * Internal clip wrapper with 1-frame anti-pop envelope at head and 2-frame fade-out at tail.
 */
const SfxClip: React.FC<SfxClipProps> = ({
  src,
  volume,
  playbackRate,
  durationInFrames,
}) => {
  const localFrame = useCurrentFrame();

  const headRamp = interpolate(localFrame, [0, 2], [0.15, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tailStart = Math.max(2, durationInFrames - 4);
  const tailRamp = interpolate(
    localFrame,
    [tailStart, Math.max(tailStart + 1, durationInFrames)],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  const clampedVol = Math.max(0, Math.min(0.9, volume * headRamp * tailRamp));

  return (
    <Audio
      src={staticFile(src)}
      volume={clampedVol}
      playbackRate={playbackRate}
    />
  );
};

export interface DialogueSfxCueInput {
  startFrame: number;
  /** "soft" (liquid marimba pop for everyday/tense) or "warm" (kalimba bloom for empathy/breakthrough) */
  tone?: "soft" | "warm";
  /** Optional speaker key/index to apply subtle deterministic pitch differentiation (0.90..1.08) */
  speakerKey?: string | number;
  volume?: number;
  playbackRate?: number;
}

const SPEAKER_RATE_PRESETS = [1.04, 0.93, 1.07, 0.97, 0.9, 1.02] as const;

/**
 * Reusable helper: automatically converts any episode's SpeechBubble cue array
 * into pleasant, headroom-safe per-bubble SFX events for <SoundEngine />.
 */
export const buildDialogueSfxEvents = (
  cues: readonly DialogueSfxCueInput[]
): SfxEvent[] => {
  const speakerOrder = new Map<string | number, number>();
  return cues.map((cue, idx) => {
    let rate = cue.playbackRate;
    if (rate === undefined) {
      const key = cue.speakerKey ?? idx;
      if (!speakerOrder.has(key)) {
        speakerOrder.set(key, speakerOrder.size);
      }
      const slot = speakerOrder.get(key) ?? 0;
      rate = SPEAKER_RATE_PRESETS[slot % SPEAKER_RATE_PRESETS.length];
    }
    const isWarm = cue.tone === "warm";
    return {
      frame: Math.round(cue.startFrame),
      type: isWarm ? "dialogPopWarm" : "dialogPopSoft",
      volume: cue.volume ?? (isWarm ? 0.58 : 0.55),
      playbackRate: rate,
    };
  });
};

export interface RetentionLayerProps {
  /** Path inside public/ to offline-rendered Tone.js WAV (e.g. "audio/generated/StopFakingLoud_retention_score.wav") */
  src: string;
  /** Layer mix volume (0..0.75, default 0.36 for clean Hybrid blend over MP3 BGM) */
  volume?: number;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  muted?: boolean;
}

const RetentionLayerTrack: React.FC<RetentionLayerProps> = ({
  src,
  volume = 0.36,
  fadeInFrames = 12,
  fadeOutFrames = 60,
  muted = false,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeIn =
    fadeInFrames > 0
      ? interpolate(frame, [0, fadeInFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;
  const fadeOut =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [durationInFrames - fadeOutFrames, durationInFrames],
          [1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        )
      : 1;

  const safeVol = Math.max(0, Math.min(0.75, volume * fadeIn * fadeOut));
  return <Audio src={staticFile(src)} volume={muted ? 0 : safeVol} />;
};

export interface SoundEngineProps {
  /** Array of frame-synced SFX events */
  events: SfxEvent[];
  /** Optional BGM configuration */
  bgm?: BgmTrackProps;
  /** Optional Tone.js pre-rendered Curiosity-Retention stem layered cleanly in Hybrid mode */
  retentionLayer?: RetentionLayerProps;
  /** Master mute toggle */
  muted?: boolean;
  /** Maximum combined SFX headroom cap (default 0.90 per sfx-beat-sync rule) */
  maxSfxHeadroom?: number;
}

export const SoundEngine: React.FC<SoundEngineProps> = ({
  events,
  bgm,
  retentionLayer,
  muted = false,
  maxSfxHeadroom = 0.9,
}) => {
  const { durationInFrames } = useVideoConfig();

  // Pre-normalize simultaneous overlapping SFX volumes so total sum never exceeds maxSfxHeadroom (0.9)
  const normalizedEvents = React.useMemo(() => {
    const resolved = events
      .filter((e) => e.frame >= 0 && e.frame < durationInFrames)
      .map((e, idx) => {
        const preset = SFX_ASSET_MAP[e.type];
        const dur = Math.min(
          e.durationInFrames ?? preset.defaultDurationFrames,
          durationInFrames - e.frame
        );
        return {
          key: `${e.type}-${e.frame}-${idx}`,
          frame: Math.round(e.frame),
          src: e.src ?? preset.path,
          rawVolume: Math.min(maxSfxHeadroom, e.volume ?? preset.defaultVolume),
          playbackRate: e.playbackRate ?? 1,
          durationInFrames: Math.max(2, dur),
        };
      });

    return resolved.map((ev) => {
      // Check peak simultaneous SFX sum at ev.frame
      const concurrentSum = resolved.reduce((acc, other) => {
        const activeAtStart =
          ev.frame >= other.frame &&
          ev.frame < other.frame + Math.min(other.durationInFrames, 12);
        return activeAtStart ? acc + other.rawVolume : acc;
      }, 0);

      const scale =
        concurrentSum > maxSfxHeadroom ? maxSfxHeadroom / concurrentSum : 1;

      return {
        ...ev,
        volume: Number((ev.rawVolume * scale).toFixed(3)),
      };
    });
  }, [events, durationInFrames, maxSfxHeadroom]);

  if (muted) {
    return null;
  }

  return (
    <>
      {bgm && <BgmTrack {...bgm} muted={bgm.muted ?? muted} />}
      {retentionLayer && (
        <RetentionLayerTrack
          {...retentionLayer}
          muted={retentionLayer.muted ?? muted}
        />
      )}
      {normalizedEvents.map((ev) => (
        <Sequence
          key={ev.key}
          from={ev.frame}
          durationInFrames={ev.durationInFrames}
          layout="none"
        >
          <SfxClip
            src={ev.src}
            volume={ev.volume}
            playbackRate={ev.playbackRate}
            durationInFrames={ev.durationInFrames}
          />
        </Sequence>
      ))}
    </>
  );
};
