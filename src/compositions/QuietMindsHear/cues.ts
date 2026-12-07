import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { TIMELINE } from "./timeline";

export type BoardroomSpeaker =
  | "loudOne"
  | "introvert"
  | "colleague1"
  | "colleague2"
  | "colleague3";

export interface SpeechBubbleCue {
  id: string;
  speaker: BoardroomSpeaker;
  text: string;
  startFrame: number;
  endFrame: number;
  /** World-stage anchor X/Y (strictly inside x: 80..900px) */
  x: number;
  y: number;
  tailPosition: SpeechBubbleTailPosition;
  fontSize?: number;
  sfxTone: "soft" | "warm";
  sfxRate?: number;
}

export interface MicroDeltaCue {
  id: string;
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info";
  x: number;
  y: number;
}

export interface HookHeaderPhase {
  startFrame: number;
  endFrame: number;
  text: string;
  tone: "danger" | "success" | "neutral";
}

export const HOOK_HEADER_PHASES: HookHeaderPhase[] = [
  {
    startFrame: 0,
    endFrame: TIMELINE.act2End - 1, // f0..f569
    text: "BIG PROBLEM. 2 REACTIONS.",
    tone: "neutral",
  },
  {
    startFrame: TIMELINE.act3Start, // f570
    endFrame: TIMELINE.act3End - 1, // f1019
    text: "THE NOISE ESCALATES",
    tone: "danger",
  },
  {
    startFrame: TIMELINE.act4Start, // f1020
    endFrame: TIMELINE.act5End - 1, // f1559
    text: "THE QUIET OBSERVER",
    tone: "success",
  },
  {
    startFrame: TIMELINE.act6Start, // f1560
    endFrame: TIMELINE.act6End - 1, // f1817
    text: "RESULT SPEAKS",
    tone: "success",
  },
];

/**
 * Interactive back-and-forth boardroom dialogue cues:
 * Preserves ALL 4 spec anchor bubbles at exact QA frames (f160, f410, f760-862, f1150)
 * + proactive back-and-forth colleague & introvert responses with automatic pleasant SFX!
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Act 1: Loud One jumps in loudly (QA f160)
  {
    id: "loud-20-ideas",
    speaker: "loudOne",
    text: "I've got 20 ideas!",
    startFrame: 120,
    endFrame: 222,
    x: 268,
    y: 942,
    tailPosition: "bottom-left",
    fontSize: 24,
    sfxTone: "soft",
    sfxRate: 1.06,
  },

  // Act 2: Early impressed colleague -> Loud One mocks Introvert (QA f410) -> Introvert calm reply
  {
    id: "colleague-bold",
    speaker: "colleague1",
    text: "Sounds bold!",
    startFrame: 300,
    endFrame: 352,
    x: 375,
    y: 938,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 1.01,
  },
  {
    id: "loud-got-nothing",
    speaker: "loudOne",
    text: "Got nothing?",
    startFrame: 360,
    endFrame: 462,
    x: 272,
    y: 942,
    tailPosition: "bottom-left",
    fontSize: 24,
    sfxTone: "soft",
    sfxRate: 1.09,
  },
  {
    id: "introvert-still-listening",
    speaker: "introvert",
    text: "Still listening.",
    startFrame: 472,
    endFrame: 548,
    x: 745,
    y: 942,
    tailPosition: "bottom-right",
    fontSize: 23,
    sfxTone: "warm",
    sfxRate: 0.94,
  },

  // Act 3: Overwhelmed colleague -> Loud One panics "Wait—one more!"
  {
    id: "colleague-lost",
    speaker: "colleague2",
    text: "We're totally lost...",
    startFrame: 688,
    endFrame: 750,
    x: 495,
    y: 925,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.93,
  },
  {
    id: "loud-one-more",
    speaker: "loudOne",
    text: "Wait—one more!",
    startFrame: 760,
    endFrame: 862,
    x: 268,
    y: 942,
    tailPosition: "bottom-left",
    fontSize: 24,
    sfxTone: "soft",
    sfxRate: 1.08,
  },

  // Act 4: Quiet Observer connects the pattern (QA f1150)
  {
    id: "introvert-root",
    speaker: "introvert",
    text: "Here's the root.",
    startFrame: 1110,
    endFrame: 1212,
    x: 735,
    y: 868,
    tailPosition: "bottom-right",
    fontSize: 24,
    sfxTone: "warm",
    sfxRate: 1.01,
  },

  // Act 6 opening colleague praise (cleanly finishes at f1645 so QA f1680 is pure visual hold!)
  {
    id: "colleague-respect",
    speaker: "colleague3",
    text: "That fixed everything.",
    startFrame: 1568,
    endFrame: 1644,
    x: 598,
    y: 925,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 0.98,
  },
];

export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-noise",
    text: "+12 NOISE",
    triggerFrame: 240,
    durationFrames: 54,
    tone: "danger",
    x: 490,
    y: 965,
  },
  {
    id: "delta-chaos",
    text: "MORE CHAOS",
    triggerFrame: 625,
    durationFrames: 54,
    tone: "danger",
    x: 490,
    y: 948,
  },
  {
    id: "delta-breath",
    text: "OUT OF BREATH",
    triggerFrame: 915,
    durationFrames: 54,
    tone: "danger",
    x: 208,
    y: 958,
  },
  {
    id: "delta-solved",
    text: "SOLVED 100%",
    triggerFrame: 1385,
    durationFrames: 60,
    tone: "success",
    x: 490,
    y: 945,
  },
];

export const ALL_NOISE_STAMP_CUE = {
  text: "ALL NOISE",
  subLabel: "610 WORDS • 0% FIX",
  triggerFrame: TIMELINE.allNoiseStampFrame, // 1470
  x: 96,
  y: 830,
  rotationDeg: -7,
} as const;

/**
 * Automatic pleasant per-bubble SFX events powered by SoundEngine's reusable helper.
 */
export const DIALOGUE_BUBBLE_SFX_EVENTS: SfxEvent[] = buildDialogueSfxEvents(
  SPEECH_BUBBLES.map((b) => ({
    startFrame: b.startFrame,
    tone: b.sfxTone,
    speakerKey: b.speaker,
    playbackRate: b.sfxRate,
    volume: b.sfxTone === "warm" ? 0.56 : 0.52,
  }))
);

export const getActiveSpeechBubble = (
  frame: number
): SpeechBubbleCue | undefined =>
  SPEECH_BUBBLES.find((b) => frame >= b.startFrame && frame <= b.endFrame);

/**
 * Deterministic zero-overlap validation guard for all SpeechBubbles and MicroDeltas.
 */
export const assertZeroBubbleOverlap = (
  bubbles: readonly SpeechBubbleCue[],
  deltas: readonly MicroDeltaCue[] = MICRO_DELTAS
): void => {
  const sorted = [...bubbles].sort((a, b) => a.startFrame - b.startFrame);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.startFrame <= prev.endFrame) {
      throw new Error(
        `[QuietMindsHear] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[QuietMindsHear] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);

export const getActiveHookHeader = (
  frame: number,
  defaultHookTitle: string
): HookHeaderPhase => {
  if (frame >= TIMELINE.loopFadeInStart) {
    return {
      startFrame: TIMELINE.loopFadeInStart,
      endFrame: TIMELINE.act7End,
      text: defaultHookTitle,
      tone: "neutral",
    };
  }
  const found = HOOK_HEADER_PHASES.find(
    (p) => frame >= p.startFrame && frame <= p.endFrame
  );
  if (!found) {
    return {
      startFrame: 0,
      endFrame: TIMELINE.act2End - 1,
      text: defaultHookTitle,
      tone: "neutral",
    };
  }
  return found.startFrame === 0
    ? { ...found, text: defaultHookTitle }
    : found;
};
