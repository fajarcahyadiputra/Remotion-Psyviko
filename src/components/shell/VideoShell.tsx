import React from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { type SemanticAccent } from "../../lib/theme";
import {
  SoundEngine,
  type BgmTrackProps,
  type SfxEvent,
} from "../audio/SoundEngine";
import { EnvironmentFX } from "../fx/EnvironmentFX";
import { SubtitleLayer, type SubtitleCue } from "../hud/SubtitleLayer";
import { TopHUD } from "../hud/TopHUD";
import { SafeZoneStage } from "../layout/SafeZoneStage";
import { CameraRig, type CameraRigProps } from "../motion/CameraRig";
import {
  SceneTransition,
  type SceneTransitionType,
} from "../motion/SceneTransition";

export interface VisualSceneDef {
  /** Unique scene identifier */
  id: string;
  /** Inclusive start frame (half-open interval [startFrame, endFrame)) */
  startFrame: number;
  /** Exclusive end frame — must equal next scene's startFrame (zero gaps / zero overlaps) */
  endFrame: number;
  /** Purposeful cause-and-effect transition (Scene 1 at frame 0 is forced "instant") */
  transition?: SceneTransitionType;
  /** Transition duration in frames (6-10 frames recommended, default 8) */
  transitionFrames?: number;
  /** Optional prop match-cut starting offset when transition === "matchCut" */
  matchCutFromOffset?: { x: number; y: number; scale?: number };
  /** Optional single restrained camera move for this scene (defaults to calm "static") */
  camera?: Omit<CameraRigProps, "children">;
  /**
   * Optional single clean TopHUD pill (2-4 words, >= 28px).
   * Pass `null` whenever the scene renders a speech bubble or prop text (max 2 text zones rule).
   */
  topHudLabel?: string | null;
  topHudAccent?: SemanticAccent | string;
  /** Optional scene spotlight accent */
  stageAccent?: SemanticAccent | string;
  /** Render function for the scene's visual stage (mounted inside Upper Stage Band) */
  render: () => React.ReactNode;
}

export interface VideoShellProps {
  /** Layer 1: Sequential macro visual scenes using strict half-open intervals [start, end) */
  scenes: VisualSceneDef[];
  /** Layer 2A: Independent subtitle cues rendered exclusively in the Lower Subtitle Band */
  subtitles?: SubtitleCue[];
  /** Highlight accent for active spoken subtitle words */
  subtitleAccent?: SemanticAccent | string;
  /** Layer 2B: Optional voiceover track path inside public/ (e.g. "audio/voiceover.mp3") */
  voiceoverSrc?: string;
  /** Voiceover volume (default 0.9) */
  voiceoverVolume?: number;
  /** Optional BGM configuration (supports randomFromLibrary + duckingZones) */
  bgm?: BgmTrackProps;
  /** Optional frame-synced micro-SFX events */
  sfxEvents?: SfxEvent[];
  /** Master mute toggle */
  muteAudio?: boolean;
  /** Upper safe-margin watermark (default "P S Y V I K O"; pass false to hide) */
  watermark?: string | false;
  /** Optional subtle Swiss-noir film grain (default true) */
  enableFilmGrain?: boolean;
  /** Optional debug safe-zone guides */
  showDebugGuides?: boolean;
}

/**
 * Decoupled 2-Layer Composition Shell (`VideoShell` / `MainComposition`)
 *
 * - Layer 1 (`VisualSceneLayer`): Sequential macro scenes on strict half-open [start, end)
 *   intervals with zero gaps, zero 1-frame overlaps, and guaranteed Frame 0 instant visibility.
 * - Layer 2 (`SubtitleLayer` + `AudioLayer`): Completely independent captions, voiceover,
 *   BGM, and micro-SFX running on the same master clock so subtitle line changes NEVER reset,
 *   flicker, or re-trigger visual scene animations.
 */
export const VideoShell: React.FC<VideoShellProps> = ({
  scenes,
  subtitles = [],
  subtitleAccent = "amber",
  voiceoverSrc,
  voiceoverVolume = 0.9,
  bgm,
  sfxEvents = [],
  muteAudio = false,
  watermark = "P S Y V I K O",
  enableFilmGrain = true,
  showDebugGuides = false,
}) => {
  const frame = useCurrentFrame();

  // Resolve active scene metadata for TopHUD & stage spotlight (strictly half-open [start, end))
  const activeScene =
    scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ??
    scenes[scenes.length - 1];

  return (
    <AbsoluteFill>
      {/* LAYER 2B: Independent AudioLayer (Voiceover + BGM + Synced Micro-SFX) */}
      {!muteAudio && voiceoverSrc && (
        <Audio
          src={staticFile(voiceoverSrc)}
          volume={Math.max(0, Math.min(1, voiceoverVolume))}
        />
      )}
      <SoundEngine muted={muteAudio} bgm={bgm} events={sfxEvents} />

      {/* Mobile-First SafeZoneStage separating Upper Stage (65%) and Lower Subtitles (35%) */}
      <SafeZoneStage
        accent={activeScene?.stageAccent ?? "white"}
        watermark={watermark}
        showDebugGuides={showDebugGuides}
        topHud={
          <TopHUD
            label={activeScene?.topHudLabel ?? null}
            accent={activeScene?.topHudAccent ?? "white"}
          />
        }
        subtitleSlot={
          subtitles.length > 0 ? (
            <SubtitleLayer cues={subtitles} highlightAccent={subtitleAccent} />
          ) : undefined
        }
      >
        {/* LAYER 1: Independent VisualSceneLayer (strict half-open [startFrame, endFrame)) */}
        {scenes.map((scene, index) => {
          const duration = Math.max(1, scene.endFrame - scene.startFrame);
          const isOpeningScene = index === 0 && scene.startFrame === 0;
          return (
            <Sequence
              key={scene.id}
              name={scene.id}
              from={scene.startFrame}
              durationInFrames={duration}
            >
              <SceneTransition
                type={isOpeningScene ? "instant" : scene.transition ?? "snap"}
                durationInFrames={scene.transitionFrames ?? 8}
                matchCutFromOffset={scene.matchCutFromOffset}
                isOpeningScene={isOpeningScene}
              >
                <CameraRig {...(scene.camera ?? { preset: "static" })}>
                  {scene.render()}
                </CameraRig>
              </SceneTransition>
            </Sequence>
          );
        })}
      </SafeZoneStage>

      {/* Optional subtle dark-noir film grain */}
      {enableFilmGrain && (
        <EnvironmentFX mode="none" filmGrainOpacity={0.045} seed={808} />
      )}
    </AbsoluteFill>
  );
};

/** Alias matching Psyviko 2-layer architecture convention */
export const MainComposition = VideoShell;
