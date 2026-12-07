// Spatial Continuity Constants (180-Degree Character Rule & Shorts Safe Zone)
export {
  STAGE_ANCHORS,
  SHORTS_SAFE_ZONE,
  type ProtagonistSlot,
  type SecondarySlot,
} from "../lib/stageAnchors";

// Core Decoupled 2-Layer Shell
export {
  VideoShell,
  MainComposition,
  type VideoShellProps,
  type VisualSceneDef,
} from "./shell/VideoShell";

// Safe-Zone & Split Layouts
export { SafeZoneStage, type SafeZoneStageProps } from "./layout/SafeZoneStage";
export {
  TwoWaySplit,
  ThreeWaySplit,
  SingleStage,
  ArchetypeBadge,
  type TwoWaySplitProps,
  type ThreeWaySplitProps,
  type SingleStageProps,
} from "./layout/SplitLayout";

// Motion Craft: Transitions & Restrained Camera
export {
  SceneTransition,
  type SceneTransitionProps,
  type SceneTransitionType,
} from "./motion/SceneTransition";
export {
  CameraRig,
  type CameraRigProps,
  type CameraPreset,
} from "./motion/CameraRig";

// Anatomical Stickman Rig & Living Idle
export {
  StickmanRig,
  Stickman,
  STICKMAN_POSES,
  STICKMAN_BONES,
  clampAnatomicalPose,
  computeStickmanJoints,
  interpolatePose,
  type StickmanRigProps,
  type StickmanPose,
  type StickmanPoseName,
  type StickmanExpression,
  type StickmanJoints,
  type Point2D,
} from "./stickman/StickmanRig";

// Mobile-First HUD & Subtitles
export { TopHUD, type TopHUDProps } from "./hud/TopHUD";
export {
  SubtitleLayer,
  parseSrtToCues,
  type SubtitleLayerProps,
  type SubtitleCue,
  type SubtitleWord,
} from "./hud/SubtitleLayer";
export { BrandWatermark, type BrandWatermarkProps } from "./hud/BrandWatermark";
export { DayCounter, type DayCounterProps } from "./hud/DayCounter";
export { MetricCounter, type MetricCounterProps } from "./hud/MetricCounter";
export { StatusStamp, type StatusStampProps } from "./hud/StatusStamp";
export {
  PunchlineOverlay,
  type PunchlineOverlayProps,
} from "./hud/PunchlineOverlay";

// FX & Audio
export { EnvironmentFX, type EnvironmentFXProps } from "./fx/EnvironmentFX";
export {
  ImpactRing,
  FloatingDelta,
  EmotionLines,
  type ImpactRingProps,
  type FloatingDeltaProps,
  type EmotionLinesProps,
} from "./fx/ActionFX";
export {
  SoundEngine,
  BgmTrack,
  SFX_ASSET_MAP,
  type SoundEngineProps,
  type BgmTrackProps,
  type SfxEvent,
  type BuiltInSfxType,
} from "./audio/SoundEngine";
