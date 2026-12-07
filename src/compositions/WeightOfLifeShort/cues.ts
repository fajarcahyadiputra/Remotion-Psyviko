import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { TIMELINE } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  speaker: "hero" | "discipline";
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
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info" | "warm" | "neutral";
  x: number;
  y: number;
}

/** Dynamic phase headers evolving cleanly across the 7 Acts */
export const getPhaseHeaderText = (frame: number, hookTitle: string): string => {
  const f =
    frame >= TIMELINE.loopFadeInStart
      ? Math.max(0, frame - TIMELINE.loopFadeInStart)
      : frame;
  if (f < TIMELINE.act1End) return hookTitle;
  if (f < TIMELINE.act2End) return "ALONE IS HEAVY";
  if (f < TIMELINE.act3End) return "BUILD THE FOUNDATION";
  if (f < TIMELINE.act4End) return "THROUGH THE STORM";
  return "THE SUMMIT";
};

/**
 * Exact 4 Dialogue Bubbles (<= 4 words each) synced to pleasant automatic SFX,
 * strictly non-overlapping with every MicroDelta and floating cleanly in open sky!
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Act 2 Near Defeat (QA f510)
  {
    id: "hero-cant-do-this",
    speaker: "hero",
    text: "I can't do this.",
    startFrame: 460,
    endFrame: 556,
    x: 248,
    y: 1096,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.92,
  },
  // Act 3 Discipline arrives (f718..814)
  {
    id: "ally1-hold-line",
    speaker: "discipline",
    text: "Hold the line.",
    startFrame: 718,
    endFrame: 814,
    x: 274,
    y: 1052,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 0.98,
  },
  // Act 4 Almost at the summit (f1352..1448)
  {
    id: "hero-almost-there",
    speaker: "hero",
    text: "Almost there.",
    startFrame: 1352,
    endFrame: 1448,
    x: 615,
    y: 780,
    tailPosition: "bottom-right",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 1.04,
  },
  // Act 5 Summit Golden Merge Reveal (QA f1565)
  {
    id: "hero-always-you",
    speaker: "hero",
    text: "They were always you.",
    startFrame: 1525,
    endFrame: 1621,
    x: 690,
    y: 766,
    tailPosition: "bottom-right",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 0.96,
  },
];

export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-discipline",
    text: "+1 DISCIPLINE",
    triggerFrame: TIMELINE.disciplineJoinFrame, // 655..706 (QA f670)
    durationFrames: 51,
    tone: "info",
    x: 245,
    y: 1125,
  },
  {
    id: "delta-consistency",
    text: "+1 CONSISTENCY",
    triggerFrame: TIMELINE.consistencyJoinFrame, // 825..876 (QA f860)
    durationFrames: 51,
    tone: "info",
    x: 335,
    y: 1045,
  },
  {
    id: "delta-resilience",
    text: "+1 RESILIENCE",
    triggerFrame: TIMELINE.resilienceJoinFrame, // 995..1046
    durationFrames: 51,
    tone: "success",
    x: 415,
    y: 985,
  },
  {
    id: "delta-hope",
    text: "+1 HOPE",
    triggerFrame: TIMELINE.hopeJoinFrame, // 1165..1216 (QA f1210)
    durationFrames: 51,
    tone: "success",
    x: 485,
    y: 915,
  },
  {
    id: "delta-courage",
    text: "+1 COURAGE",
    triggerFrame: TIMELINE.courageJoinFrame, // 1295..1346
    durationFrames: 51,
    tone: "warm",
    x: 565,
    y: 845,
  },
];

export const UNBREAKABLE_STAMP_CUE = {
  text: "UNBREAKABLE",
  subLabel: "BUILT FROM WITHIN",
  triggerFrame: TIMELINE.unbreakableStampFrame, // 1620
  x: 112,
  y: 556,
  rotationDeg: -4,
} as const;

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
        `[WeightOfLifeShort] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[WeightOfLifeShort] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);
