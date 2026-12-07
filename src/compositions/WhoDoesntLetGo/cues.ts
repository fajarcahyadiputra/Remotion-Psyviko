import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import type { ClimberId } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  speaker: ClimberId;
  text: string;
  startFrame: number;
  endFrame: number;
  tailPosition: SpeechBubbleTailPosition;
  /** Horizontal offset relative to climber's head world X */
  offsetX: number;
  /** Vertical offset relative to climber's head world Y */
  offsetY: number;
  fontSize?: number;
  sfxTone: "soft" | "warm";
}

export interface MicroDeltaCue {
  id: string;
  target: ClimberId | "summitFlag";
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info" | "warm" | "neutral";
  offsetX: number;
  offsetY: number;
}

export interface StampCue {
  text: string;
  subLabel: string;
  triggerFrame: number;
  x: number;
  y: number;
  rotationDeg: number;
}

/**
 * Decoupled SpeechBubble timeline (strictly 5 bubbles, 1.7s each, zero overlap).
 * Anchored dynamically to each active climber's world head position + safe-zone clamped.
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  {
    id: "moti-hype",
    speaker: "motivation",
    text: "LET'S GO!",
    startFrame: 90,
    endFrame: 192,
    tailPosition: "bottom-right",
    offsetX: -62,
    offsetY: -54,
    fontSize: 22,
    sfxTone: "soft",
  },
  {
    id: "moti-cold",
    speaker: "motivation",
    text: "TOO COLD TODAY.",
    startFrame: 360,
    endFrame: 462,
    tailPosition: "bottom-right",
    offsetX: -84,
    offsetY: -56,
    fontSize: 21,
    sfxTone: "soft",
  },
  {
    id: "anger-burnout",
    speaker: "anger",
    text: "NOT WORTH IT!",
    startFrame: 672,
    endFrame: 774,
    tailPosition: "bottom-center",
    offsetX: -12,
    offsetY: -58,
    fontSize: 21,
    sfxTone: "soft",
  },
  {
    id: "obsession-strain",
    speaker: "obsession",
    text: "CAN'T... STOP...",
    startFrame: 930,
    endFrame: 1032,
    tailPosition: "bottom-left",
    offsetX: 98,
    offsetY: -42,
    fontSize: 21,
    sfxTone: "soft",
  },
  {
    id: "discipline-calm",
    speaker: "discipline",
    text: "JUST ONE MORE.",
    startFrame: 1188,
    endFrame: 1290,
    tailPosition: "bottom-left",
    offsetX: 74,
    offsetY: -58,
    fontSize: 22,
    sfxTone: "warm",
  },
];

/**
 * Decoupled FloatingDelta micro-cues (strictly non-overlapping with every SpeechBubble).
 */
export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-moti-320",
    target: "motivation",
    text: "+320 FT",
    triggerFrame: 210,
    durationFrames: 54,
    tone: "danger",
    offsetX: -54,
    offsetY: -42,
  },
  {
    id: "delta-moti-quit",
    target: "motivation",
    text: "QUIT!",
    triggerFrame: 480,
    durationFrames: 54,
    tone: "danger",
    offsetX: -54,
    offsetY: -24,
  },
  {
    id: "delta-anger-fuel",
    target: "anger",
    text: "FUEL: 0%",
    triggerFrame: 792,
    durationFrames: 54,
    tone: "warm",
    offsetX: -16,
    offsetY: -36,
  },
  {
    id: "delta-obsession-cramp",
    target: "obsession",
    text: "CRAMP!",
    triggerFrame: 1044,
    durationFrames: 48,
    tone: "info",
    offsetX: 0,
    offsetY: -34,
  },
  {
    id: "delta-discipline-15",
    target: "discipline",
    text: "+15 FT",
    triggerFrame: 1302,
    durationFrames: 54,
    tone: "success",
    offsetX: 38,
    offsetY: -46,
  },
  {
    id: "delta-summit-1000",
    target: "summitFlag",
    text: "1,000 FT!",
    triggerFrame: 1446,
    durationFrames: 54,
    tone: "success",
    offsetX: 46,
    offsetY: -152,
  },
];

export const SUMMIT_STAMP_CUE: StampCue = {
  text: "SUMMIT REACHED",
  subLabel: "SAME PACE. EVERY DAY.",
  triggerFrame: 1524,
  x: 454,
  y: 440,
  rotationDeg: -5,
};

/**
 * Compile-time / module-load integrity check guaranteeing:
 *  - Zero temporal overlap between any two SpeechBubbles
 *  - Zero temporal overlap between any SpeechBubble and any MicroDelta
 */
export const assertZeroBubbleOverlap = (
  bubbles: readonly SpeechBubbleCue[],
  deltas: readonly MicroDeltaCue[]
): void => {
  for (let i = 0; i < bubbles.length; i++) {
    for (let j = i + 1; j < bubbles.length; j++) {
      const a = bubbles[i];
      const b = bubbles[j];
      if (a.startFrame < b.endFrame && b.startFrame < a.endFrame) {
        throw new Error(
          `[WhoDoesntLetGo] SpeechBubble overlap detected between "${a.id}" and "${b.id}"`
        );
      }
    }
    for (const d of deltas) {
      const dEnd = d.triggerFrame + d.durationFrames;
      const b = bubbles[i];
      if (b.startFrame < dEnd && d.triggerFrame < b.endFrame) {
        throw new Error(
          `[WhoDoesntLetGo] SpeechBubble "${b.id}" overlaps MicroDelta "${d.id}"`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);

/** Mandatory pleasant stereo UI pop SFX synced to every SpeechBubble startFrame. */
export const DIALOGUE_BUBBLE_SFX_EVENTS: SfxEvent[] = buildDialogueSfxEvents(
  SPEECH_BUBBLES.map((b) => ({
    startFrame: b.startFrame,
    tone: b.sfxTone,
    speakerKey: b.speaker,
  }))
);
