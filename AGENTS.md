---
description: Permanent Psyviko channel visual identity, mandatory dark architect_blueprint (#0B2545) background lock, technical_chalk stickman style, and forensic QA guardrails for all future Remotion videos.
---

# AGENTS.md — Mandatory Channel Style & Production Rules (Psyviko Shorts)

> **HIGHEST-PRIORITY PERMANENT LOCK (USER DIRECTIVE):**
> Every future Remotion composition created in this workspace MUST strictly use the **`FourMinersBlueprint`** visual style (`themeId: "architect_blueprint"`, `renderStyle: "technical_chalk"`, `texture: "blueprint_grid"`).
> **HARD BAN ON WHITE / CREAM / LIGHT BACKGROUNDS:** NEVER use white, cream, off-white, or light themes (`editorial_paper`, `daylight_swiss`, `sage_botanical`, `retro_risograph`) unless the user explicitly overrides this rule in a specific request.

---

## 1. Mandatory Theme & Background Lock (`architect_blueprint`)

Always wrap every new composition in `<ThemeProvider themeId="architect_blueprint">` and source 100% of colors from `useTheme()` (`THEMES.architect_blueprint` in `src/lib/themes.ts`) with **zero hardcoded hex literals** in composition code:

| Visual Element | Theme Token | Locked Value | Usage |
| --- | --- | --- | --- |
| **Canvas Background** | `theme.canvasBg` | **`#0B2545`** | Mandatory deep blueprint navy canvas & clean loop-rest color (NEVER white/cream, NEVER `#000000`) |
| **Stage / Panel Cards** | `theme.panelBg` | **`#0E2F56`** | Rounded panel cards (`borderRadius: 16–20`, subtle `1.5px` border `theme.hudBorder`) |
| **Surface Texture** | `theme.texture` | **`blueprint_grid`** (`0.14`) | Subtle architectural grid rendered via `<EnvironmentFX />` |
| **Stickman Linework** | `theme.characterStroke` | **`#F8FAFC`** | Crisp chalk-white limbs & head outline (`renderStyle="technical_chalk"`) |
| **Primary Headlines / Text** | `theme.textPrimary` | **`#F8FAFC`** | Bold uppercase `Anton`/`Oswald` hook headline & punchline line 1 |
| **Muted Labels / Rulers** | `theme.textMuted` | **`#93C5FD`** | Ice-blue meter rulers, watermark, secondary labels |
| **Accent: Success / Info / Hook Keyword** | `theme.accentSuccess` / `theme.accentInfo` | **`#38BDF8`** | Electric blueprint cyan (highlighted hook word e.g. `FIRST`, winning archetype, glowing props, punchline accent) |
| **Accent: Warm / Energy / Motivation** | `theme.accentWarm` | **`#FB923C`** | Signal warm orange (overhead lamps, momentum, motivation, sparks) |
| **Accent: Danger / Obsession / Crash** | `theme.accentDanger` | **`#F43F5E`** | Safety crimson red (cracks, collapse, danger, burnout, obsession) |
| **Speech Bubbles** | `theme.bubbleBg` / `bubbleText` / `bubbleBorder` | `#F8FAFC` / `#0B2545` / `#38BDF8` | High-contrast crisp white pill with navy text & cyan border |
| **Punchline Scrim** | `theme.punchlineScrim` | `rgba(11, 37, 69, 0.78)` | Deep navy fade behind 2-line white + cyan punchline |

---

## 2. Signature Visual Grammar (Reference: `src/compositions/FourMinersBlueprint/`)

Use `src/compositions/FourMinersBlueprint/` as the canonical visual reference for every new episode:

1. **Character Style (`technical_chalk`):**
   - Always render `<StickmanRig renderStyle="technical_chalk" ... />` with crisp `#F8FAFC` chalk strokes, dark navy `#0B2545` head fill + expressive eyes/mouth, subtle `#38BDF8` drafting joint markers, and semantic accessories (`cap`, `scarf`, `glasses`, `none`) keyed to each archetype's accent color.
2. **Hook Headline & Focal Staging:**
   - Top bold uppercase hook headline (`WHO WILL GET THERE FIRST?` pattern) in `#F8FAFC` with 1 focal keyword accented in `#38BDF8`.
   - Clean rounded dark-navy stage panels (`#0E2F56`, subtle `rgba(147, 197, 253, 0.30)` border, subtle warm ambient lamp glow / environmental depth).
   - Smoothly dim non-focused/eliminated lanes or cards (`opacity: 0.32–0.45`) while keeping the active focal story beat at `100%` clarity.
   - Compact per-panel HUD: colored dot + uppercase archetype name on top-left; `tabular-nums` metric + micro status pill (`SETTLED`, `QUIT`, `CRASHED`, `REACHED`, etc.) on top-right.
3. **Frame 0 Instant Hook & Seamless Navy Loop:**
   - **Frame 0 MUST be 100% active and opaque** (NEVER blank or faded out).
   - Late 2-line punchline enters strictly at `88%–91%` of total duration, exits uniformly into a pure **`#0B2545`** clean rest window (`0%` ghosting), and fades back into Frame 0 at the tail of the timeline.

---

## 3. Mandatory Skill Activation & Forensic QA Gate

- Always read and follow `.agents/skills/stickman-visual-metaphor/SKILL.md` (plus `.agents/skills/sfx-beat-sync/SKILL.md` for audio) before writing any new composition.
- Before delivering any video, ALWAYS pass **all 6 gates** in Section 6 of `.agents/skills/stickman-visual-metaphor/SKILL.md`:
  1. Zero hardcoded hex literals + `npx tsc --noEmit` (0 errors).
  2. Render `10–12` verification stills via `scripts/verify-frames.mjs` **always including `f=0` and the clean `#0B2545` loop-rest frame**.
  3. Visually inspect every PNG via `read_file` for **0px hand-to-prop contact**, **dual-foot terrain/floor grounding**, **slope-aligned shadows**, **zero head/limb/prop collision**, and **upright readable prop text**.
  4. Verify `#0B2545` dark blueprint navy background (never white/cream) and zero safe-zone clipping.
  5. Verify `0%` ghosting on the clean `#0B2545` rest frame.
  6. Self-heal any visual defect and re-verify until 100% pass.
