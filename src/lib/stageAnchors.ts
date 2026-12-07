/**
 * Spatial Continuity Lock (180-Degree Character Rule) & Shorts Vertical Band Geometry
 * Keeps protagonist orientation and eye-trace predictable across every scene cut.
 *
 * Canvas: 1080 x 1920 (9:16 vertical)
 * YouTube Shorts Safe Margins:
 *   top >= 180px | bottom >= 420px | left >= 80px | right >= 160px
 *   Safe Width  = 1080 - 80 - 160 = 840px (x in [80, 920])
 *   Safe Height = 1920 - 180 - 420 = 1320px (y in [180, 1500])
 */

export const SHORTS_SAFE_ZONE = {
  canvasWidth: 1080,
  canvasHeight: 1920,
  watermarkY: 122,
  top: 180,
  bottom: 420,
  left: 80,
  right: 160,
  width: 840, // 1080 - 80 - 160
  height: 1320, // 1920 - 180 - 420
  /** Upper Stage Band (~65% of safe height): characters, desks, focal props */
  upperStageHeight: 858, // Math.round(1320 * 0.65)
  /** Lower Subtitle Band (~35% of safe height): exclusively reserved for subtitles */
  lowerSubtitleHeight: 462, // 1320 - 858
  /** Default mobile-first character/prop scale boost */
  mobileStageScale: 1.32,
} as const;

/**
 * Local coordinates inside the 840 x 858 Upper Stage Band SVG/container.
 * Protagonist ("You") is strictly anchored LEFT or CENTER (facing right).
 * Secondary characters (coworker, friend, crowd) strictly enter and stay on RIGHT (facing left).
 */
export const STAGE_ANCHORS = {
  /** Local dimensions of the Upper Stage Band */
  stageWidth: SHORTS_SAFE_ZONE.width, // 840
  stageHeight: SHORTS_SAFE_ZONE.upperStageHeight, // 858

  /** Consistent baseline floor across scenes */
  groundY: 715,

  /** Focal eye-trace horizontal axis (keeps viewer gaze steady across cuts) */
  eyeTraceY: 460,

  /** Center horizontal axis of the safe stage */
  centerX: 420,

  /** Protagonist ("You") — strictly LEFT or CENTER */
  protagonist: {
    LEFT: { x: 245, y: 715, facing: "right" as const },
    CENTER: { x: 420, y: 715, facing: "right" as const },
  },

  /** Secondary characters (coworker, friend, crowd) — strictly RIGHT */
  secondary: {
    RIGHT: { x: 625, y: 715, facing: "left" as const },
    FAR_RIGHT: { x: 725, y: 715, facing: "left" as const },
    ENTER_OFFSCREEN_X: 920,
  },

  /** Common focal prop anchors */
  props: {
    centerDesk: { x: 420, y: 715 },
    leftDesk: { x: 280, y: 715 },
    propDropStartY: 160,
  },
} as const;

export type ProtagonistSlot = keyof typeof STAGE_ANCHORS.protagonist;
export type SecondarySlot = keyof typeof STAGE_ANCHORS.secondary;
