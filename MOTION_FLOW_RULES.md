# MOTION_FLOW_RULES.md — Psyviko Shorts Architecture Guardrails

Every future Remotion composition in this workspace MUST follow these structural guardrails to preserve our locked **Technical Blueprint (`architect_blueprint`)** visual identity while guaranteeing crystal-clear visual flow, spatial continuity, and 6-inch mobile readability.

---

## 0. Mandatory Channel Style & Background Lock (Reference: `FourMinersBlueprint`)

- **Locked Theme (`themeId`):** ALWAYS **`architect_blueprint`** (`canvasBg: #0B2545`, `panelBg: #0E2F56`, `texture: "blueprint_grid"`).
- **HARD BAN ON WHITE / CREAM / LIGHT BACKGROUNDS:** NEVER use white, cream, or light themes (`editorial_paper`, `daylight_swiss`, `sage_botanical`, `retro_risograph`) on new compositions unless explicitly requested by the user.
- **Locked Character Style:** `renderStyle="technical_chalk"` (`#F8FAFC` chalk-white limbs, `#0B2545` head fill, `#38BDF8` architectural drafting joint markers, semantic accessories `cap` / `scarf` / `glasses` / `none`).
- **Locked Accent Semantics:** `#38BDF8` (Cyan — hook keyword highlight, success, info, punchline accent), `#FB923C` (Warm Orange — lamps, motivation, energy), `#F43F5E` (Crimson Red — obsession, cracks, collapse, danger), `#93C5FD` (Ice Blue — rulers, watermark, muted labels).
- **Clean Loop Rest:** Always fade cleanly to **`#0B2545`** (`theme.canvasBg`) with `0%` ghosting before looping seamlessly into an immediately active Frame `0`.

---

## 1. Decoupled 2-Layer Composition Architecture (`VideoShell` / `MainComposition`)

Import from `src/components` (or `src/components/shell/VideoShell`):

```tsx
import {
  VideoShell,
  STAGE_ANCHORS,
  Stickman,
  parseSrtToCues,
} from "../../components";
```

- **Layer 1 (`VisualSceneLayer`):** Define macro visual scenes as strict half-open intervals `[startFrame, endFrame)` (`from={start}`, `durationInFrames={end - start}`).
  - **Zero blank gaps** (`scene[i].endFrame === scene[i + 1].startFrame`).
  - **Zero 1-frame overlaps** between consecutive scenes.
  - **Frame 0 Instant Visibility:** Scene 1 MUST start at `startFrame: 0`, render at `opacity: 1` immediately with active motion, and use `transition: "instant"` (never fade in from black).
- **Layer 2 (`SubtitleLayer` + `AudioLayer`):** Pass `subtitles` (`SubtitleCue[]` or `parseSrtToCues(srt, fps)`), optional `voiceoverSrc` (e.g. `"audio/voiceover.mp3"`), `bgm`, and `sfxEvents` independently to `VideoShell`. Changing subtitle lines MUST NEVER reset, flicker, or re-trigger visual scene animations.

---

## 2. Mobile-First Shorts Safe Zone & Vertical Band Separation (`SafeZoneStage`)

Import: `src/components/layout/SafeZoneStage` & `SHORTS_SAFE_ZONE` from `src/lib/stageAnchors`.

- **Strict YouTube Shorts Safe Margins (1080×1920):**
  - `top >= 180px` | `bottom >= 420px` | `left >= 80px` | `right >= 160px`
  - Usable safe box: `840px × 1320px`.
- **Two Non-Overlapping Vertical Bands:**
  - **Upper Stage Band (~65% = `858px`):** Characters, desks, and focal props. Scale characters/props by `~1.30x–1.35x` (`SHORTS_SAFE_ZONE.mobileStageScale = 1.32`).
  - **Lower Subtitle Band (~35% = `462px`):** Exclusively reserved for `SubtitleLayer`. Subtitles NEVER overlap stickman faces, hands, or key props.
- **Watermark (`BrandWatermark`):** `P S Y V I K O` is placed subtly centered in the upper safe margin (`~y: 122px`, `opacity: 0.32`), completely out of the YouTube Shorts bottom title/handle dead zone.

---

## 3. Spatial Continuity Lock — 180-Degree Character Rule (`STAGE_ANCHORS`)

Import: `import { STAGE_ANCHORS } from "../../lib/stageAnchors";`

- **Protagonist ("You"):** Strictly anchored at `STAGE_ANCHORS.protagonist.LEFT` (`x: 245, facing: "right"`) or `STAGE_ANCHORS.protagonist.CENTER` (`x: 420, facing: "right"`).
- **Secondary Characters (coworker, friend, crowd):** Strictly enter from and stay on the right: `STAGE_ANCHORS.secondary.RIGHT` (`x: 625, facing: "left"`) or `FAR_RIGHT` (`x: 725, facing: "left"`).
- **Eye-Trace Lock:** Keep primary focal heads/props near `STAGE_ANCHORS.eyeTraceY` (`460`) and grounded on `STAGE_ANCHORS.groundY` (`715`) so viewers never hunt across the screen after a cut.

---

## 4. Purposeful Scene Transitions (`SceneTransition`)

Import: `src/components/motion/SceneTransition` (automatically wired inside `VideoShell`).

All transitions are strictly clamped (`extrapolateLeft: "clamp"`, `extrapolateRight: "clamp"`) and run `6–10` frames (default `8`):
- `instant` — Mandatory for Scene 1 at Frame `0`.
- `snap` — Clean beat cut with micro-settle.
- `slideLeft` — Moving forward in time or situation.
- `pushIn` — Entering mental/metaphor world (e.g., zooming into the head).
- `pullOut` — Returning from metaphor back to real-life desk/world.
- `matchCut` — Carrying a focal prop smoothly across two scenes via `matchCutFromOffset`.

---

## 5. Restrained Camera Rig (`CameraRig`)

Import: `src/components/motion/CameraRig` (automatically wired per scene inside `VideoShell`).

- Default preset is **`static`** (calm, zero restless drift).
- Allowed presets: `static`, `pushIn`, `pullOut`, `impactShake`, `subtlePan`.
- **Rule:** Use at most **ONE** purposeful camera move per scene (e.g., on the punchline or verb impact).

---

## 6. Anatomical Stickman Rig, Expressions & Living Idle (`Stickman` / `StickmanRig`)

Import: `import { Stickman, computeStickmanJoints } from "../../components";`

- **Anatomical Clamping:** All shoulder/elbow/knee angles are clamped via `clampAnatomicalPose()`. Elbows strictly flex forward (`>= 0°`, never backward behind the torso/neck into broken-wing triangles).
- **Exact Prop Attachment:** Attach held props (phones, masks, levers, bags, straps) strictly to exact hand `(x, y)` coordinates using `renderFrontHandProp={(hand) => ...}`, `renderBackHandProp={(hand) => ...}`, or `computeStickmanJoints(...)`.
- **Minimalist Facial Expressions (`expression` prop):**
  - `neutral` | `angry` | `deadpan` | `annoyed` | `panicked` | `relieved`
  - Rendered with crisp dark ink eyes & eyebrows inside the glowing white head circle.
- **Built-in Living Idle (`livingIdle={true}` by default):**
  - Continuous subtle breathing/posture sway (`Math.sin`) and periodic natural blinking run automatically during holds and silent beats. Pass unique `idleSeed` values when multiple characters appear on screen so they don't blink in unison.

---

## 7. Anti-Text-Overload HUD (`TopHUD`)

Import: `src/components/hud/TopHUD` (automatically wired inside `VideoShell` via `scene.topHudLabel`).

- Renders strictly **ONE** clean, high-contrast status pill (`2–4 words max`, `fontSize >= 28px`, default `36px`). Zero microscopic sub-labels or multi-column status readouts.
- **Max-2-Text-Zones Rule:** Whenever a scene already displays a readable speech bubble or prop text, set `topHudLabel: null` so the screen never exceeds **2 text zones** (Subtitles + 1 visual text element).

---

## 8. Mandatory Verification Before Delivery

1. Run `npx tsc --noEmit` (must exit `0`).
2. Run `npm run build` or `node scripts/verify-frames.mjs <CompositionId> --frames=0,...` and visually inspect Frame 0 + key moments to confirm zero clipping, grounded feet, clean elbow anatomy, and readable mobile framing.
