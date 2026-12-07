---
name: stickman-visual-metaphor
description: >
  Master visual direction, layout system, color semantics, typography, procedural SVG stickman animation,
  and visual QA workflow for 9:16 (1080x1920, 60fps) Visual Metaphor / Minimalist Stickman Comparison
  short-form videos (silent motivation). ALWAYS activate when creating, editing, refactoring, or reviewing
  stickman comparison videos, visual metaphors, archetype contrast split-screens, or silent motivation Shorts/Reels/TikToks.
  Has HIGHEST PRIORITY and overrides generic aesthetic rules from third-party skills.
---

# Stickman Visual Metaphor — Channel Visual Direction (PRIORITY OVERRIDE)

> **PRIORITY RULE (STRICT OVERRIDE):** If any third-party skill (such as `remocn`, `motion-design-skills`, `tiktok-video-skills`, or generic templates) suggests gradients, neon rainbow palettes, busy cards, glassmorphism, or decorative clutter, **this skill ALWAYS wins**. Keep the canvas brutally minimalist: monochrome base + razor-sharp semantic accent contrast.

## 1. Canvas, Framerate & Short-Form Safe Zones (9:16)

- **Resolution:** `1080 x 1920` (vertical 9:16).
- **Framerate:** `60 fps` (mandatory for silky procedural SVG limbs and micro-shakes).
- **Default Duration:** `15–35 seconds` (`900–2100 frames`).
- **Platform Safe-Zone Rules (TikTok / Reels / YouTube Shorts):**
  - **Brand Watermark (`P S Y V I K O`):** Placed subtly centered in the upper safe margin (`~y: 116px`, via `BrandWatermark`) — NEVER in the bottom UI dead zone where YouTube Shorts titles and channel handles cover it.
  - **Bottom 15% (`288px`, `y >= 1632`):** NEVER place critical HUD counters, archetype labels, punchlines, or stickman focal points here (covered by captions/progress bar).
  - **Right Margin (`>= 150px`, `x >= 930`):** Keep all HUD metrics, badges, and stage props clear of Like/Comment/Share buttons.
  - **Left Margin (`>= 80px`, `x <= 80`):** Maintain clean mobile breathing room from left edge.
  - **Top HUD (`y >= 178px`):** Simplified to 1 clean, high-contrast pill or 2–4 word status label (`fontSize >= 28px`, typically `40px`) — zero microscopic sub-labels or multi-column clutter unreadable on 6-inch phones.
  - **Mobile Stage Scale:** Scale primary stickman characters (`scale: 1.22–1.35`) and core props so they fill the center vertical space cleanly without huge empty voids.
  - **Frame 0 Active Hook:** Frame 0 MUST already display active visual motion and key hook elements immediately (zero static waiting frames; action verbs like dropping a task/crate animate in from above/hands and slam with spring impact).
  - **Anatomical Rigging & Facial Expressions (`StickmanRig`):** Elbows are strictly clamped to natural forward flexion (`>= 0°`, never backward triangular "wings"); resting arms hang naturally along torso/forward; held props attach strictly to exact hand `(x, y)` coordinates via `computeStickmanJoints` or `renderFrontHandProp`/`renderBackHandProp`; glowing white head supports crisp dark minimalist expressions (`neutral`, `angry`, `deadpan`, `annoyed`, `panicked`, `relieved`).

## 2. Mandatory Channel Visual Identity Lock (`architect_blueprint` — Reference: `FourMinersBlueprint`)

> **PERMANENT CHANNEL STYLE & BACKGROUND LOCK (STRICT OVERRIDE):**
> ALL future videos MUST use **`themeId: "architect_blueprint"`**, **`renderStyle: "technical_chalk"`**, and **`texture: "blueprint_grid"`** with the exact deep blueprint navy background **`#0B2545`** (matching `src/compositions/FourMinersBlueprint/`).
> - **HARD BAN ON WHITE / CREAM / LIGHT BACKGROUNDS:** NEVER use white, cream, off-white, or light themes (`editorial_paper`, `daylight_swiss`, `sage_botanical`, `retro_risograph`) for any new composition unless the user explicitly requests a light background for that specific video.
> - Wrap every new composition in `<ThemeProvider themeId="architect_blueprint">` and read ALL colors via `useTheme()` (zero hardcoded hex literals in composition code).

### 2.1 Locked Primary Theme Tokens (`architect_blueprint` in `src/lib/themes.ts`)
| Token | Locked Value | Visual Role (Matching `FourMinersBlueprint`) |
| --- | --- | --- |
| `theme.canvasBg` | **`#0B2545`** | Mandatory deep blueprint navy canvas & clean loop-rest background (NEVER white/cream) |
| `theme.panelBg` | **`#0E2F56`** | Rounded dark-navy stage/panel cards (`1.5px` border `theme.hudBorder`) |
| `theme.texture` | **`blueprint_grid`** (`0.14`) | Subtle technical blueprint grid via `<EnvironmentFX />` |
| `theme.characterStroke` | **`#F8FAFC`** | Crisp chalk-white `technical_chalk` stickman limbs, head outline & joint markers |
| `theme.textPrimary` | **`#F8FAFC`** | Bold uppercase `Anton`/`Oswald` hook headline & punchline primary text |
| `theme.textMuted` | **`#93C5FD`** | Soft ice-blue rulers, watermark (`P S Y V I K O`), and secondary metadata |
| `theme.accentSuccess` / `theme.accentInfo` | **`#38BDF8`** | Electric blueprint cyan (highlighted hook keyword like `FIRST`, winning archetype, glowing focal props, punchline accent) |
| `theme.accentWarm` | **`#FB923C`** | Signal warm orange (ambient overhead bulbs, momentum, motivation, sparks) |
| `theme.accentDanger` | **`#F43F5E`** | Safety crimson red (obsession, cracks, collapse, burnout, danger) |
| `theme.bubbleBg` / `bubbleText` / `bubbleBorder` | `#F8FAFC` / `#0B2545` / `#38BDF8` | Crisp white speech pill with navy text & cyan border |
| `theme.punchlineScrim` | `rgba(11, 37, 69, 0.78)` | Deep blueprint navy scrim behind 2-line white + cyan punchline |

> *Note on legacy themes in `src/lib/themes.ts`:* `editorial_paper`, `daylight_swiss`, `sage_botanical`, `retro_risograph`, and `swiss_noir` remain in code ONLY for backward compatibility with older episodes. **Do NOT select any light/white theme for new compositions.**

### 2.2 Multi-Layout Modes (`src/components/layout/SplitLayout.tsx`)
- `horizontal_split`: Classic 50/50 top-vs-bottom archetype comparison.
- `weighted_split`: Dynamic focus split (`focusPanel: "top" | "bottom" | "none"`, `focusRatio: 0.50..0.64`) expanding the active panel smoothly.
- `vertical_split`: Clean left-vs-right columns bounded inside safe margins (`x: 80–900px`) for vertical climb/tower/ladder metaphors.
- `single_stage`: Uninterrupted full canvas for solo arcs or two distinct characters (`accessory: "glasses" | "cap" | "scarf"`) sharing one space.

### 2.3 Mandatory Architecture Rules for All New Compositions
1. **Theme & Background Lock:** Wrap every composition root in `<ThemeProvider themeId="architect_blueprint">` and read colors via `useTheme()` — never hardcode hex literals and **NEVER use white/cream/light backgrounds**.
2. **Loop Reset Rule (`#0B2545`):** Loop reset fades MUST transition to **`theme.canvasBg` (`#0B2545` deep blueprint navy)** — NEVER flash white, cream, or pure `#000000`!
3. **Blueprint Card & Focal Hierarchy (`FourMinersBlueprint` Grammar):** Frame comparison lanes or stages inside clean rounded dark-navy cards (`theme.panelBg` `#0E2F56`, `1.5px` ice-blue border `theme.hudBorder`), dim non-focused/eliminated cards smoothly (`opacity: 0.32–0.45`), and pair each card with compact top-left colored-dot archetype labels and top-right `tabular-nums` metric + micro status pill (`SETTLED`, `QUIT`, `CRASHED`, `REACHED`).
4. **Cinematic Camera (`src/components/CameraRig.tsx`):** Wrap `StageCamera` inside `<CameraRig zoom panX panY recoilX recoilY driftAmplitude />` (separate from `FixedHudLayer`) for automatic edge-leak clamping.
5. **Living Sets & Grounded Environments:** Never float characters in an empty void. Ground scenes inside tactile blueprint schematics, strata/floor lines, overhead warm amber bulbs (`theme.accentWarm`), meter/progress rulers (`theme.textMuted`), and `ContactShadow` (`groundY`, `elevationPx`).
6. **Micro-Interactions (`src/components/InteractionFX.tsx`):** Pair physical actions with `TapRipple` (`18–24f`), `FloatingDelta` (`45–55f`, `tone: "danger" | "success" | "info" | "neutral"`), and `MotionLines` (`4–6f`).

### 2.4 Technical Chalk Stickman & Blueprint Stage Standards
- **Render Style Lock:** Always use `renderStyle="technical_chalk"` on `<StickmanRig>` (chalk-white `#F8FAFC` strokes, `#0B2545` dark-filled outline head with crisp expressions, subtle `#38BDF8` architectural drafting joint dots, and semantic accessories `cap` / `scarf` / `glasses` / `none` colored by archetype accent).
- Always set `strokeLinecap="round"` and `strokeLinejoin="round"` on stickman joints and procedural props.
- **High-Contrast Focal Glows:** Accentuate key goal props (e.g., diamond cluster, summit beacon, compounding core) with subtle `#38BDF8` cyan or `#FB923C` warm amber radial glows so mute viewers grasp the objective in `< 1 second`.
- **Clean Visual Hierarchy (`SpeechBubble` + `expression` + `headIcon`):** Use crisp white `SpeechBubble` pills (`#F8FAFC` fill, `#0B2545` navy text, `#38BDF8` border, 2–5 words) paired with `StickmanRig` expressions & `headIcon`s. NEVER stack overlapping gauges or popups on screen simultaneously.

## 3. Typography Rules

- **Fonts (via `@remotion/google-fonts`):**
  - Headlines, Archetype Labels, Punchlines: `Anton` or `Oswald` (weight 700, uppercase).
  - Counters & Supporting HUD: `Montserrat` (weights 700/800/900) with `fontVariantNumeric: "tabular-nums"`.
- **Copy Density:** Maximum **1–6 words per screen/moment**. Never write paragraphs or explanatory sentences. Silent motivation relies on instant visual recognition.
- **Hierarchy & Contrast:**
  - Pure `#F8FAFC` (`theme.textPrimary`) or semantic cyan/warm/crimson accents on `#0B2545` (`theme.canvasBg`) (contrast ratio > 11:1).
  - Clean tracking (`0.06em`–`0.14em` for uppercase labels, `0.02em`–`0.04em` for massive punchlines).

## 4. Mandatory Layout Patterns

Always compose scenes using the reusable layout components in `src/components/layout/SplitLayout.tsx`:

1. **`TwoWaySplit` (Top / Bottom):** Classic archetype contrast (e.g., *Doer vs. Overthinker*, *Discipline vs. Motivation*). Animated horizontal divider sweeps in on beat; each panel carries a crisp archetype badge within safe bounds.
2. **`ThreeWaySplit` (3 Stacked Rows or 3 Columns):** Progression or tier comparison (e.g., *Day 1 / Day 30 / Day 365* or *Beginner / Amateur / Master*).
3. **`SingleStage` (Spotlight / Isometric):** Hook frame, solo struggle metaphor, breathing/mindfulness piece, or full-screen climax punchline.

## 5. Procedural Animation & 12 Principles of Motion

- **STRICT BAN on CSS animations/transitions:** NEVER use CSS `@keyframes`, `transition`, or Tailwind `animate-*` / `transition-*` classes. Every single pixel change MUST be deterministic from `useCurrentFrame()`, `interpolate()`, and `spring()`.
- **Procedural Rigging (`StickmanRig`):** Animate characters via joint-angle interpolation (`idle`, `pushing`, `thinking`, `exhausted`, `pullupUp`, `pullupDown`, `breathing`) plus procedural walk/push cycles layered on top using sine waves driven by `frame`.
- **Organic Motion Craft (aligned with `animation-principles`):**
  - **Anticipation:** Slight lean-back or crouch before pushing, lifting, or stamping.
  - **Follow-Through & Overlapping Action:** Head tilt and arm lag 3–6 frames behind torso drive; dust/sparks linger after contact.
  - **Weight & Effort:** Pushing a heavy square block uses slower stride cadence, forward torso lean (`25°–38°`), and subtle strain jitter; once rounded, posture opens up and cadence accelerates smoothly.
  - **Staging & Silhouette:** Keep chalk-white (`#F8FAFC`) stickman silhouettes unmistakable against `#0B2545` / `#0E2F56` blueprint cards with subtle ambient glow behind the focal point.
  - **Climax Impact:** Pair punchline text with `spring()` scale slam, subtle damped camera shake (`3–8px` decaying over `12–18` frames), and brief `8–15%` white/accent flash.

### 5.1 Earned & Delayed Elimination Law (Anti-Rushed `OUT` / `TRAPPED` / `BURNOUT`)
- **HARD BAN:** NEVER slam `OUT`, `TRAPPED`, `QUIT`, or `BURNOUT` early in the video or on the exact same frame a problem first appears.
- Every character failure/elimination MUST progress through **4 Earned Stages**:
  1. **Stage 1 — Early Warning (`1.5–2.5s`):** `StrainGauge` climbs above `75%` (shifting `#FAFAFA → #F59E0B → #E11D48`), `StickmanRig` `strainLevel` triggers deterministic arm/torso tremor (`> 0.3`) and sweat/tension marks (`> 0.7`), and the first crack/obstacle appears.
  2. **Stage 2 — Struggle & Failed Recovery (`1.5–2.5s`):** The character visibly fights back, braces, or attempts to recover once—creating real tension and interactive stakes for the viewer.
  3. **Stage 3 — Breaking Point + Comprehension Hold (`0.6–1.0s` / `36–60 frames`):** The prop snaps, drops, or locks + character collapses + `ImpactBurst` (`crack` / `dust` / `spark`) fires. ALWAYS hold 36–60 frames so the viewer clearly reads the *physical cause* before any stamp appears.
  4. **Stage 4 — Earned Stamp Slam:** Only then does `StatusStamp` (`OUT`/`TRAPPED` with `subLabel` cause + 6f lock-in outline + spring slam + shockwave ring + `exitOpacity` anti-ghosting) land, followed by gradual panel dimming.

### 5.2 Tactile Action-Reaction Law
- Every primary character action (step, lift, push, drop, slip, breakthrough) MUST trigger **at least 2 of 3 simultaneous responses**:
  1. **Physical Prop Reaction:** Vibration, bend, bounce, or `ImpactBurst` (`spark`, `dust`, `crack`, `ring`) from `src/components/fx/InteractiveFX.tsx`.
  2. **Character Micro-Physics:** `actionPulse` (`±4%` squash/stretch recoil), `strainLevel` (tremor + sweat), or `headLookTarget` (`-25°..+25°` eye-line glance toward moving props/rival panels).
  3. **Telemetry Feedback:** Floating `DeltaPopup` (`+$10K`, `-$850`, `+1%`, `1 BREATH`) or reactive `StrainGauge` surge / `FocusSpotlight` shift.

### 5.3 Multi-Scenario Density Law
- Every 34–45 second episode MUST contain at least **7–8 visually distinct micro-scenarios** so the story never feels rushed or repetitive: opening parity, early show-off/illusion, warning cracks, *failed comeback* struggle, seasonal/environmental escalation, *near-quit moment* + recovery, and a **2.0–3.0 second Visual Payoff Hold** showing the full visual contrast **before** any punchline text enters.

### 5.4 Late Punchline Law (90% Rule)
- **HARD BAN:** `PunchlineOverlay` MUST NOT appear before **88%–91% of total composition duration**.
- Keep the final sequence tight and punchy: **2.5–2.8 seconds** of sharp punchline display + **1.2 seconds** of clean zero-ghosting loop reset (total finale `3.7–4.0s`, NEVER `6–7s`).
- Enforce balanced **2-line typography** via explicit `line1`/`line2`, generous container width, and `textWrap: "balance"` / adaptive sizing so no single *orphan word* ever strands alone in the middle line. Keep the lower-stage scrim lighter (`y > 1050`) so hero silhouettes remain legible beneath the punchline.

### 5.5 Proactive Interactive Dialogue & Mandatory Bubble SFX Law (ALWAYS ON)
- **PROACTIVE INTERACTIVE DIALOGUE (Even When Prompt Omits It):** Whenever an episode features characters interacting, contrasting, or reacting emotionally, **automatically craft concise back-and-forth dialogue exchanges** (`SpeechBubble`, 2–5 words per bubble, punchy conversational English/matching target language) even if the user prompt does not explicitly specify every line. Never leave multi-character scenes purely one-sided or mute when short reactive replies (e.g., awkward response, defensive excuse, honest realization, warm follow-up) make the scene dramatically clearer and more engaging.
- **Live Speaker & Listener Body Reactions:** Sync every active `SpeechBubble` to deterministic character animation:
  - Active speaker gets a subtle entry `actionPulse` bounce, rhythmic head nod, and expressive hand/arm cadence.
  - Listening character visibly reacts in real time (stiffening/recoil on tension, warm head nod/lean-in on empathy).
  - Always enforce `assertZeroBubbleOverlap()` so no two bubbles or `FloatingDelta` popups ever collide visually or temporally.
- **MANDATORY PLEASANT SFX ON EVERY DIALOGUE BOX:** Every single `SpeechBubble` appearance MUST trigger a soft, pleasant, non-harsh stereo UI pop synced to its exact `startFrame` via `SoundEngine` (or `buildDialogueSfxEvents()`):
  - `dialogPopSoft` (`audio/sfx/dialog_pop_soft.wav`, warm liquid-marimba pop) for neutral, awkward, everyday, or tense dialogue (`volume: 0.52–0.58`).
  - `dialogPopWarm` (`audio/sfx/dialog_pop_warm.wav`, soothing two-note kalimba/celesta bloom) for breakthrough, empathetic, calm, or emotional-turn dialogue (`volume: 0.56–0.60`).
  - Vary `playbackRate` subtly per speaker (`0.88–1.09`) so viewers hear conversational ping-pong naturally without ear fatigue.
- **MUSIC LIBRARY SYNC CHECK:** Before setting `bgmSrc` on any new episode, verify the file physically exists in `public/audio/music/` (run `npm run sync:music` if `src/lib/musicCatalog.ts` is out of sync) so background music is NEVER silently missing.

### 5.6 Expressive Character Motion, Biomechanical Limbs & Rich Mood Engine (ALWAYS ON)
- **REUSABLE ENGINE (`src/lib/characterMotion.ts`):** NEVER write raw stiff static poses or single-sine robotic arm waves in new episodes. ALWAYS drive character motion through `src/lib/characterMotion.ts`:
  - **`applyCharacterLife(basePose, opts)`:** Layers deterministic organic breathing, **overlapping action** (forearms trail upper arms by `~0.55 rad`; head trails torso), **grounded standing leg weight-shift** (knee flex & hip distribution so standing characters never look frozen), and high-level gesture presets (`talk_enthusiastic`, `talk_calm`, `talk_frantic`, `point_emphasize`, `listen_attentive`, `listen_skeptical`, `listen_overwhelmed`, `wheeze_exhausted`, `fidget_impatient`, `admire_nod`, `calm_present`). Set `seated: true` on seated poses and `lockFrontArm: true` whenever holding a precision prop.
  - **`transitionPoseWithCraft(fromPose, toPose, t, opts)`:** Adds Disney anticipation, ease-in-out, arm/head follow-through lag, and settle overshoot while keeping legs cleanly grounded.
  - **`computeImpactActionPose(...)`:** Full 3-phase impact grammar (*Anticipation wind-up -> 4f Snap impact -> Damped recoil rebound*) for slams, drops, hits, or decisive prop placements.
  - **`computeSpeakingCadence(...)`:** Drives `StickmanRig`'s `speakingIntensity` (`0..1`) for deterministic **animated talking lip-sync**, conversational head nod, and entry pop whenever a character speaks in a `SpeechBubble`.
  - **`computeExpressiveWalk(distancePx, opts)`:** Zero-slip biomechanical walk with contralateral forearm lag and head stabilization.
  - **`resolveMoodPreset(mood)`:** Maps narrative moods (`confident_pitch`, `smug_mock`, `frantic_chaos`, `exhausted_defeat`, `calm_observe`, `skeptical_watch`, `overwhelmed_lost`, `eureka_insight`, `shocked_stunned`, `warm_awe`, `quiet_triumph`) directly to `{ expression, headIcon, gesture, energy }`.
- **RICH FACIAL MOODS & ORGANIC RIG (`StickmanRig.tsx`):**
  - Use the full expressive mood vocabulary (`excited`, `warm`, `proud`, `awe`, `skeptical`, `confused`, `shocked`, `strained`, `smug`, `focused`, `tired`, `sad`, `pain`, `panicked`, `annoyed`, `calm`) paired with theme-aware `headIcon`s (`spark`, `sweat`, `question`, `exclamation`, `sigh`, `anger_vein`, `heart`, `bandage`, `zzz`) so emotional arcs evolve clearly every 3–5 seconds even on mute.
  - Always wire `speakingIntensity` when a character has an active `SpeechBubble`, keep `enableSpineCurve` enabled (default `true`) for natural curved posture, and assign distinct `idleSeed` values per character so blinking and breathing are never synchronized.

## 6. Mandatory Forensic Visual & Contact-Geometry QA Gate

Before finishing ANY composition, refactor, or visual polish pass, you MUST pass **ALL 6 gates** below without exception:

1. **Zero Hardcoded Hex & TypeScript Gate:**
   - Verify zero hardcoded hex literals (`#[0-9A-Fa-f]{3,6}`) inside `src/compositions/<Episode>/` (all colors come from `useTheme()`).
   - Run `npx tsc --noEmit` with **0 errors**.
2. **Mandatory 10–12 Frame Render (ALWAYS Including Frame `0` & Clean Loop Rest):**
   - Run `node scripts/verify-frames.mjs <CompositionId> --frames=0,<key_beats>,<clean_rest_frame> --out=tmp/verify/<CompositionId>`.
   - **HARD BAN ON BLANK FRAME `0`:** Frame `0` MUST ALWAYS be rendered and verified to be **100% active, opaque, and visually legible** (never faded to blank background!). Put any seamless loop fade-in strictly at the **tail** of the timeline (`loopFadeInStart..loopFadeInEnd`) *after* the clean `theme.canvasBg` rest window.
3. **Forensic Contact-Geometry & Biomechanics Audit (Zoomed Visual Inspection):**
   Visually inspect EVERY rendered PNG via `read_file` and actively hunt for these exact failure modes:
   - **Hand-to-Prop Surface Contact (`0px` air gap, `0px` head penetration):** Whenever a character pushes, pulls, grabs, or holds a prop (e.g., boulder, bar, door, desk, partner's back), solve character X/Y via `computeStickmanJoints()` + exact prop surface/circle-line intersection so palms press **flush onto the outer rim/surface** while head, face, and prop labels remain **100% outside and unobstructed**.
   - **Dual-Foot Terrain & Slope Grounding:** On flat floors AND inclined slopes/hills, BOTH front and back feet MUST rest cleanly on `getTerrainY(footWorldX)` (zero floating back foot, zero floating front foot, zero foot sinking below the floor/slope line!). Keep standing/pushing spines gravity-upright (`slopeDeg = 0`) and adapt front/back knee bend dynamically to local slope angle instead of rigidly tilting the character.
   - **Slope-Aligned Contact Shadows:** On angled terrain, hide flat horizontal shadows (`hideContactShadow={true}` on `StickmanRig`) and render shadows rotated to `getTerrainAngleDeg(x)` directly along the surface so no shadow ellipse floats in mid-air.
   - **Multi-Character Spacing & Clearance:** In team/crowd formations, verify explicit center-to-center spacing (`>= 70px` at scale `0.85`) so heads, limbs, and background props (houses, furniture, walls) NEVER collide or tangle.
   - **Upright Readable Prop Labels:** Rolling or moving props with text (e.g., `LIFE`, `$200`, `DEBT`) MUST keep their typography legible/counter-rocked rather than spinning upside-down.
4. **Layout, Background Lock, Safe-Zone & Overlay Integrity:**
   - Confirm canvas background is strictly **`#0B2545`** (`architect_blueprint` dark blueprint navy — **REJECT** any white, cream, or light background!).
   - Zero text clipping, overflow, or collision outside 9:16 safe zones (`x: 80..900`, `y: 230..1600`).
   - Zero overlap between `SpeechBubble`, `FloatingDelta`, `StatusStamp`, HUD cards, and characters.
   - `PunchlineOverlay` strictly obeys the Late Punchline Law (0% visible during the visual payoff hold; crisp 2-line white + `#38BDF8` cyan contrast at `88%–91%`).
5. **Clean Loop-Rest Zero-Ghosting Check:**
   - Inspect the dedicated clean-rest frame between punchline exit and loop fade-in: canvas MUST be **100% pure `theme.canvasBg` (`#0B2545`)** with `0%` ghosting from characters, props, stamps, or particles.
6. **Self-Healing Loop (No Compromises):**
   - If ANY contact gap, floating foot, floating shadow, head overlap, or blank Frame `0` is spotted, fix the root math immediately, re-run `npx tsc --noEmit`, re-render, and re-inspect ALL affected PNGs until **100% of rendered frames pass every check** before reporting completion.
