import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { READING_LAYOUT, TIMELINE, type ReaderId } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  reader: ReaderId;
  text: string;
  startFrame: number;
  endFrame: number;
  x: number;
  y: number;
  tailPosition: SpeechBubbleTailPosition;
  fontSize?: number;
  sfxTone: "soft" | "warm";
  sfxRate?: number;
}

export interface MicroDeltaCue {
  id: string;
  reader: ReaderId;
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info" | "warm" | "neutral";
  x: number;
  y: number;
}

/**
 * Exact 4 Dialogue Bubbles (<= 4 words each) synced to pleasant automatic SFX,
 * strictly non-overlapping with every MicroDelta and framed cleanly in the open wall
 * zone between Station HUD (y <= 785) and Character Head (y >= 1110).
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Act 2 Desk 2 (Discipline — QA f450)
  {
    id: "discipline-thirty-min",
    reader: "discipline",
    text: "Thirty minutes. Every day.",
    startFrame: 408,
    endFrame: 516,
    x: READING_LAYOUT.stations.discipline.deskCenterX,
    y: 982,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 0.98,
  },
  // Act 3A Desk 1 (Motivation — QA f700)
  {
    id: "motivation-not-mood",
    reader: "motivation",
    text: "Not in the mood.",
    startFrame: 660,
    endFrame: 756,
    x: READING_LAYOUT.stations.motivation.deskCenterX + 46,
    y: 996,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.92,
  },
  // Act 3B Desk 3 (Obsession — QA f920)
  {
    id: "obsession-one-more",
    reader: "obsession",
    text: "Just one more chapter.",
    startFrame: 876,
    endFrame: 972,
    x: READING_LAYOUT.stations.obsession.deskCenterX - 48,
    y: 974,
    tailPosition: "bottom-right",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 1.09,
  },
  // Act 4 Desk 2 (Discipline — QA f1270: highlights REAL knowledge absorption!)
  {
    id: "discipline-full-book",
    reader: "discipline",
    text: "I actually remember it.",
    startFrame: 1236,
    endFrame: 1338,
    x: READING_LAYOUT.stations.discipline.deskCenterX,
    y: 954,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 1.02,
  },
];

export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-discipline-timer",
    reader: "discipline",
    text: "30:00 · NOTES SAVED",
    triggerFrame: TIMELINE.disciplineTimerDoneFrame, // 336..390
    durationFrames: 54,
    tone: "success",
    x: READING_LAYOUT.stations.discipline.deskCenterX + 8,
    y: READING_LAYOUT.surfaceY - 120,
  },
  {
    id: "delta-motivation-stopped",
    reader: "motivation",
    text: "STOPPED · 8% KEPT",
    triggerFrame: TIMELINE.motivationStoppedFrame, // 768..822
    durationFrames: 54,
    tone: "danger",
    x: READING_LAYOUT.stations.motivation.deskCenterX + 8,
    y: READING_LAYOUT.surfaceY - 102,
  },
  {
    id: "delta-obsession-plus-book",
    reader: "obsession",
    text: "+1 BOOK (SKIMMED)",
    triggerFrame: TIMELINE.obsessionStackBurstFrame, // 984..1038
    durationFrames: 54,
    tone: "warm",
    x: READING_LAYOUT.stations.obsession.deskCenterX + 18,
    y: READING_LAYOUT.surfaceY - 150,
  },
  {
    id: "delta-discipline-pages",
    reader: "discipline",
    text: "+94% KNOWLEDGE KEPT",
    triggerFrame: TIMELINE.disciplinePageDeltaFrame, // 1164..1218
    durationFrames: 54,
    tone: "success",
    x: READING_LAYOUT.stations.discipline.deskCenterX,
    y: READING_LAYOUT.surfaceY - 160,
  },
  {
    id: "delta-obsession-9books",
    reader: "obsession",
    text: "9 BOOKS · 12% KEPT",
    triggerFrame: TIMELINE.obsessionBook9LandFrame, // 1440..1494
    durationFrames: 54,
    tone: "danger",
    x: READING_LAYOUT.stations.obsession.deskCenterX - 6,
    y: READING_LAYOUT.surfaceY - 210,
  },
];

export const MASTERED_STAMP_CUE = {
  text: "MASTERED",
  subLabel: "94% KNOWLEDGE KEPT",
  triggerFrame: TIMELINE.unstoppableStampFrame, // 1536
  x: 368,
  y: 868,
  rotationDeg: -4,
} as const;

export const DIALOGUE_BUBBLE_SFX_EVENTS: SfxEvent[] = buildDialogueSfxEvents(
  SPEECH_BUBBLES.map((b) => ({
    startFrame: b.startFrame,
    tone: b.sfxTone,
    speakerKey: b.reader,
    playbackRate: b.sfxRate,
    volume: b.sfxTone === "warm" ? 0.56 : 0.52,
  }))
);

export const getActiveSpeechBubble = (
  frame: number
): SpeechBubbleCue | undefined =>
  SPEECH_BUBBLES.find((b) => frame >= b.startFrame && frame <= b.endFrame);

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
        `[ThirtyDaysReadingEditorial] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[ThirtyDaysReadingEditorial] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);
