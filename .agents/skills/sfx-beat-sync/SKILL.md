---
name: sfx-beat-sync
description: >
  Audio architecture, beat-grid synchronization, volume automation/ducking, procedural SFX layering,
  and anti-clipping standards for silent-motivation Remotion videos. ALWAYS activate when configuring
  music (BGM), sound effects (SFX), beat drops, audio transitions, counter ticks, or synchronizing
  visual events to musical tempo in Remotion.
---

# SFX & Beat-Sync Architecture — Silent Motivation Audio System

## 1. Core Principle: Silent Motivation (Zero Voiceover)

In a silent-motivation stickman video, **music + precision SFX replace the narrator**.
- Every meaningful visual event MUST have an audio counterpart:
  - Counter increment (`DAY 1 -> DAY 100`) -> `tick`
  - Split divider reveal / panel swipe / prop shift -> `whoosh`
  - Elimination / failure / status stamp (`OUT`, `QUIT`) -> `stamp` (`stamp_out.wav`)
  - Tension / close-up / internal anxiety -> `heartbeat`
  - Calm / mindfulness / inhale-exhale -> `breath`
  - Climax / breakthrough / punchline reveal -> `impact` (`impact_heavy.wav`) aligned exactly to the BGM beat-drop.

## 2. Beat Grid Math (Frame-Exact Sync)

Never eyeball timing in raw magic frame numbers when syncing to music. Always import helpers from `src/lib/timing.ts`:

```ts
import { beatToFrame, secondsToFrame } from "../lib/timing";

// Example at 120 BPM, 60 fps:
// 1 beat = 0.5s = 30 frames
// 1 bar (4 beats) = 2.0s = 120 frames
const dropFrame = beatToFrame(24, 120, 60); // frame 720 (12.0s)
```

- **Transition Alignment:** Major visual transitions, state flips (e.g., square block becoming round), and punchline slams MUST land on strong beats (`beat % 2 === 0` or `beat % 4 === 0`).
- **Pre-Drop Breath (Tension Window):** Mute or duck the BGM by `55–75%` for `0.5–1.0` beat (`15–30 frames` at 120 BPM) right before the climax `impact_heavy` so the drop hits harder.

## 3. Three-Layer Audio Architecture

Use `src/components/audio/SoundEngine.tsx` (`<SoundEngine />` and `<BgmTrack />`) built on `@remotion/media`'s `<Audio>` and `staticFile()`:

1. **Layer 1 — Primary BGM (`BgmTrack`):**
   - **Default Production Library:** `public/audio/music/` (indexed automatically into `src/lib/musicCatalog.ts` via `npm run sync:music`).
   - Pass `bgm={{ randomFromLibrary: true, musicSeed, trimBefore: Math.round(bgmStartSec * fps) }}` to pick a deterministic random track per composition/seed (falls back to `public/audio/bgm/bgm_placeholder.wav` if empty).
   - Always apply smooth fade-in (`0.4–0.6s`), intentional ducking zones during tension/quiet moments, full boost at beat-drop, and smooth tail fade-out (`0.5–1.0s`).
2. **Layer 2 — Ambient / Weather Bed (Optional):**
   - Low-level continuous bed (`volume: 0.12–0.25`) for rain, wind, room tone, or pulsing heartbeat loop during high-tension scenes.
3. **Layer 3 — Precision SFX (`SfxEvent[]`):**
   - Triggered via `<Sequence from={event.frame} durationInFrames={...}>` wrapping `<Audio src={staticFile(...)} />`.
   - Supported built-in event types:
     - `tick` -> `audio/sfx/tick.wav`
     - `whoosh` -> `audio/sfx/whoosh.wav`
     - `impact` -> `audio/sfx/impact_heavy.wav`
     - `stamp` -> `audio/sfx/stamp_out.wav`
     - `heartbeat` -> `audio/sfx/heartbeat.wav`
     - `breath` -> `audio/sfx/breath.wav`
     - `strainCreak` -> `audio/sfx/strain_creak.wav` (Stage 1–2 rising tension warning before failure)
     - `slipWarning` -> `audio/sfx/slip_warning.wav` (Stage 2 slip / near-quit alert)
     - `dustPuff` -> `audio/sfx/dust_puff.wav` (soft landing / step / prop drop)
     - `deltaPop` -> `audio/sfx/delta_pop.wav` (crisp subtle pop synced to `DeltaPopup`)
     - `recoveryBreath` -> `audio/sfx/recovery_breath.wav` (organic inhale-exhale when character rallies)
     - `dialogPopSoft` -> `audio/sfx/dialog_pop_soft.wav` (pleasant liquid-marimba UI chat pop for everyday/tense/awkward `SpeechBubble`)
     - `dialogPopWarm` -> `audio/sfx/dialog_pop_warm.wav` (soothing two-note kalimba bloom for warm/empathetic/breakthrough `SpeechBubble`)

### 3.0 Mandatory Per-Dialogue-Box SFX Rule
- **EVERY `SpeechBubble` MUST PLAY A PLEASANT POP SFX:** Never render silent dialogue boxes. Always attach `dialogPopSoft` or `dialogPopWarm` at every bubble's exact `startFrame` (use `buildDialogueSfxEvents()` from `src/components/audio/SoundEngine.tsx` to generate headroom-safe, pitch-varied events automatically from your bubble cue array).
- Differentiate speakers cleanly via subtle `playbackRate` offsets (`0.88–1.09`) and keep volume balanced at `0.52–0.60` so dialogue pops sit clearly and pleasantly over BGM.
- Always verify that the chosen `bgmSrc` file physically exists in `public/audio/music/` (run `npm run sync:music` whenever tracks are added or replaced).

### 3.1 Earned Elimination & Tactile Action-Reaction Audio Rules
- **4-Stage Elimination Audio Arc (Never Rushed):** Pair Stage 1–2 (`strainCreak` + `slipWarning`) -> Stage 3 Breaking Point (`backSnap`/`crackSnap` + `barbellCrash`/`dustPuff`) -> 36–60 frame comprehension beat -> Stage 4 `stamp` synced to the `StatusStamp` landing frame (`triggerFrame + 10` for 6f lock-in + 4f slam).
- **Tactile Action-Reaction Sync:** Every `ImpactBurst` or `DeltaPopup` MUST pair with its matching lightweight micro-SFX (`dustPuff`, `deltaPop`, `recoveryBreath`) at subtle headroom-safe volume (`0.25–0.48`) with deterministic `playbackRate` variation (`0.95–1.05`).

## 4. Anti-Clipping & Click/Pop Prevention Rules

- **Headroom Cap:** Simultaneous SFX volume sum MUST NEVER exceed `0.90`. Individual SFX default volumes should stay in `0.25–0.75` (`tick`: `0.28–0.38`, `whoosh`: `0.40–0.55`, `impact`: `0.78–0.85`, `stamp`: `0.70–0.80`).
- **Zero Pop/Click Envelopes:** Always apply a short volume ramp (`1–2` frames fade-in/fade-out via `volume` callback or interpolated frame value) when trimming or stopping audio mid-clip so waveform discontinuities never click.
- **Anti-Machine-Gun Ticks:** For rapid counter ticks (e.g., Day 1 -> Day 100), space audio triggers cleanly (e.g., every 4–8 frames or synced to subdivisions of the beat) and subtly vary `playbackRate` (`0.96–1.08` deterministic per step) so it sounds crisp and mechanical rather than harsh phase-stacking.
- **Production Asset Swap:** Keep filenames in `public/audio/sfx/` and `public/audio/bgm/` stable so replacing placeholder `.wav` files with studio `.wav`/`.mp3` masters requires zero code changes (or a single prop override).

## 5. Hybrid Tone.js Curiosity-Retention Audio Engine (ALWAYS USE FOR NEW EPISODES)

- **CRITICAL REMOTION RULE:** NEVER run live `Tone.start()` inside a React composition component (Remotion offline MP4 rendering does not capture live Web Audio API output). ALWAYS pre-render Tone.js offline via `npm run gen:score -- <EpisodeId>` (`scripts/render-tone-score.mjs` running `Tone.Offline()` inside Remotion's bundled headless Chromium) into `public/audio/generated/<EpisodeId>_retention_score.wav`, then pass it via `<SoundEngine retentionLayer={{ src: "audio/generated/<EpisodeId>_retention_score.wav", volume: 0.36 }} />`.
- **Hybrid Mix Strategy:** Keep real human MP3 BGM (`public/audio/music/`, `baseVolume: 0.40–0.44`) as the musical bed, and layer the Tone.js Retention Stem (`volume: 0.34–0.38`) + physical/dialogue SFX on top for maximum psychological retention without muddying the mix.
- **5-Phase Curiosity-Retention Thinking Logic (`src/lib/audioDirector.ts` -> `AudioStoryCurve`):**
  1. **Open Loop (`openLoopRange`):** Start Acts 1–3 with a sparse, unresolved `sus2 / add9` felt-marimba ostinato (Zeigarnik Effect — brain craves harmonic resolution and refuses to swipe).
  2. **Harmonic Creep (`tensionArc`):** Map story stress (`0.0 -> 1.0`) to a low-pass filter sweep (`380Hz -> 1730Hz`) + muffled `Tone.MembraneSynth` heartbeat sub-pulse (double-beat pulse at peak strain `>= 0.78`).
  3. **Vacuum Drop (`vacuumDrops`):** Cut the tension layer abruptly for `24–30 frames` (`0.4–0.5s`) before key turns, stamps, and the punchline, inserting a subtle sweeping pink-noise breath swell before a clean sub-anchor lands on `impactFrame`.
  4. **Dopamine Resolution (`resolveWindows`):** Release the unresolved tension into a lush warm `Maj7 / Maj9` `Tone.PolySynth` pad + gentle `Tone.FMSynth` celesta bloom right at the turning point / visual payoff.
  5. **Melodic Call-and-Response (`melodicDialogues`):** Pair dialogue bubbles with subtle key-matched harmonic intervals (`ask` rising unresolved, `awkward` damped/flat, `warm` major 3rd, `realize` octave bloom) + smooth tail fade for seamless looping.
