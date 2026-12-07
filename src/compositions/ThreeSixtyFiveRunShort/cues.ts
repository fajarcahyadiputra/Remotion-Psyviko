import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import type { TrackId } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  speaker: TrackId;
  text: string;
  startFrame: number;
  endFrame: number;
  /** Offset relative to speaker's solved head world X */
  offsetX: number;
  /** Offset relative to speaker's solved head world Y */
  offsetY: number;
  tailPosition: SpeechBubbleTailPosition;
  fontSize?: number;
  sfxTone: "soft" | "warm";
}

export interface MicroDeltaCue {
  id: string;
  track: TrackId;
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info" | "warm" | "neutral";
  x: number;
  y: number;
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
 * Decoupled 6 SpeechBubbles (punchy narrative arc with ironic Day 1 setup -> quit -> quota -> excuse -> grit -> boats).
 * Strictly zero overlap across all bubbles and deltas!
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  {
    id: "moti-hype-day1",
    speaker: "motivation",
    text: "Easy. Watch me!",
    startFrame: 92,
    endFrame: 178,
    offsetX: 118,
    offsetY: -32,
    tailPosition: "bottom-left",
    fontSize: 21,
    sfxTone: "soft",
  },
  {
    id: "moti-done",
    speaker: "motivation",
    text: "I'm done for good.",
    startFrame: 388,
    endFrame: 484,
    offsetX: 142,
    offsetY: -36,
    tailPosition: "bottom-left",
    fontSize: 21,
    sfxTone: "soft",
  },
  {
    id: "disc-enough",
    speaker: "discipline",
    text: "Goal hit. See you tomorrow.",
    startFrame: 500,
    endFrame: 594,
    offsetX: 176,
    offsetY: -44,
    tailPosition: "bottom-left",
    fontSize: 20,
    sfxTone: "warm",
  },
  {
    id: "moti-lucky",
    speaker: "motivation",
    text: "He's just lucky.",
    startFrame: 918,
    endFrame: 1014,
    offsetX: 132,
    offsetY: -36,
    tailPosition: "bottom-left",
    fontSize: 21,
    sfxTone: "soft",
  },
  {
    id: "obs-keep-going",
    speaker: "obsession",
    text: "Not enough. Keep going.",
    startFrame: 1030,
    endFrame: 1126,
    offsetX: 162,
    offsetY: -48,
    tailPosition: "bottom-left",
    fontSize: 20,
    sfxTone: "soft",
  },
  {
    id: "obs-carry-boats",
    speaker: "obsession",
    text: "Carry the boats.",
    startFrame: 1502,
    endFrame: 1598,
    offsetX: 256,
    offsetY: 4,
    tailPosition: "left",
    fontSize: 21,
    sfxTone: "warm",
  },
];

/**
 * Decoupled 5 Micro-Deltas (0.85s each, strictly non-overlapping with every SpeechBubble).
 */
export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-day1-45",
    track: "obsession",
    text: "+45 MI",
    triggerFrame: 192,
    durationFrames: 51,
    tone: "danger",
    x: 618,
    y: 1272,
  },
  {
    id: "delta-moti-quit",
    track: "motivation",
    text: "QUIT: 12 MI",
    triggerFrame: 320,
    durationFrames: 51,
    tone: "warm",
    x: 562,
    y: 468,
  },
  {
    id: "delta-day30-1396",
    track: "obsession",
    text: "+1,396 MI",
    triggerFrame: 660,
    durationFrames: 51,
    tone: "danger",
    x: 616,
    y: 1278,
  },
  {
    id: "delta-tape-up",
    track: "obsession",
    text: "TAPE UP",
    triggerFrame: 1290,
    durationFrames: 51,
    tone: "danger",
    x: 604,
    y: 1348,
  },
  {
    id: "delta-boat-22400",
    track: "obsession",
    text: "22,400+ MI",
    triggerFrame: 1445,
    durationFrames: 51,
    tone: "warm",
    x: 782,
    y: 1268,
  },
];

export const RELENTLESS_STAMP_CUE: StampCue = {
  text: "RELENTLESS",
  subLabel: "22,417 MI IN THE STORM",
  triggerFrame: 1668,
  x: 726,
  y: 1202,
  rotationDeg: -6,
};

/**
 * Compile-time / module-load invariant guaranteeing ZERO temporal overlap between SpeechBubbles
 * and ZERO overlap between any SpeechBubble and any MicroDelta.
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
          `[ThreeSixtyFiveRunShort] SpeechBubble overlap: "${a.id}" vs "${b.id}"`
        );
      }
    }
    for (const d of deltas) {
      const dEnd = d.triggerFrame + d.durationFrames;
      const b = bubbles[i];
      if (b.startFrame < dEnd && d.triggerFrame < b.endFrame) {
        throw new Error(
          `[ThreeSixtyFiveRunShort] SpeechBubble "${b.id}" overlaps MicroDelta "${d.id}"`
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
