import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { TIMELINE } from "./timeline";

export type DebtSpeaker = "minPayer" | "fullPayer";

export interface SpeechBubbleCue {
  id: string;
  panel: "top" | "bottom";
  speaker: DebtSpeaker;
  text: string;
  startFrame: number;
  endFrame: number;
  x: number;
  offsetAboveGround: number;
  tailPosition: SpeechBubbleTailPosition;
  fontSize?: number;
  sfxTone: "soft" | "warm";
  sfxRate?: number;
}

export interface MicroDeltaCue {
  id: string;
  panel: "top" | "bottom";
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info" | "neutral";
  x: number;
  offsetAboveGround: number;
}

export interface MonthBadgePhase {
  startFrame: number;
  endFrame: number;
  label: string;
  tone: "info" | "danger" | "warm" | "neutral";
}

export const MONTH_BADGE_PHASES: MonthBadgePhase[] = [
  { startFrame: 0, endFrame: 779, label: "MONTH 1", tone: "info" },
  { startFrame: 780, endFrame: 959, label: "MONTH 6", tone: "warm" },
  { startFrame: 960, endFrame: 1919, label: "MONTH 12", tone: "danger" },
];

export const getActiveMonthBadge = (frame: number): MonthBadgePhase => {
  const found = MONTH_BADGE_PHASES.find(
    (p) => frame >= p.startFrame && frame <= p.endFrame
  );
  return found ?? MONTH_BADGE_PHASES[0];
};

/**
 * Decoupled SpeechBubble cues preserving ALL 5 spec anchor bubbles verbatim
 * + 1 concise proactive Act 1 reply on Panel B (zero overlap with deltas or QA frames!)
 * + automatic pleasant per-bubble SFX via buildDialogueSfxEvents().
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Spec #2: Act 1 Top — "Same $5,000 card bill." (QA f120)
  {
    id: "act1-same-bill",
    panel: "top",
    speaker: "minPayer",
    text: "Same $5,000 card bill.",
    startFrame: 95,
    endFrame: 197,
    x: 375,
    offsetAboveGround: 286,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.96,
  },
  // Proactive Act 1 contrast response on Panel B before Act 2 focus
  {
    id: "act1-not-staying",
    panel: "bottom",
    speaker: "fullPayer",
    text: "Not staying in debt.",
    startFrame: 212,
    endFrame: 286,
    x: 375,
    offsetAboveGround: 286,
    tailPosition: "bottom-left",
    fontSize: 21,
    sfxTone: "warm",
    sfxRate: 1.03,
  },
  // Spec #3: Act 2 Bottom — "Cut extras. Pay $500."
  {
    id: "act2-cut-extras",
    panel: "bottom",
    speaker: "fullPayer",
    text: "Cut extras. Pay $500.",
    startFrame: 330,
    endFrame: 432,
    x: 385,
    offsetAboveGround: 288,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 1.05,
  },
  // Spec #5: Act 3 Top — "Minimum $50 is fine." (QA f660)
  {
    id: "act3-min-fine",
    panel: "top",
    speaker: "minPayer",
    text: "Minimum $50 is fine.",
    startFrame: 615,
    endFrame: 717,
    x: 370,
    offsetAboveGround: 286,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.94,
  },
  // Spec #11: Act 4 Bottom — "Final $500. All done!"
  {
    id: "act4-final-500",
    panel: "bottom",
    speaker: "fullPayer",
    text: "Final $500. All done!",
    startFrame: 1170,
    endFrame: 1272,
    x: 425,
    offsetAboveGround: 288,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 1.08,
  },
  // Spec #13: Act 5 Top — "Why is it bigger?!"
  {
    id: "act5-why-bigger",
    panel: "top",
    speaker: "minPayer",
    text: "Why is it bigger?!",
    startFrame: 1413,
    endFrame: 1506,
    x: 295,
    offsetAboveGround: 292,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.9,
  },
];

/**
 * Exact 7 MicroDelta cues from Section B — strictly zero temporal overlap with SpeechBubbles!
 */
export const MICRO_DELTAS: MicroDeltaCue[] = [
  // Spec #4: Act 2 Bottom (-$500, QA f475)
  {
    id: "delta-full-1",
    panel: "bottom",
    text: "-$500",
    triggerFrame: 465,
    durationFrames: 54,
    tone: "success",
    x: 595,
    offsetAboveGround: 218,
  },
  // Spec #6: Act 3 Cycle 1 Top (+24% APR, QA f735)
  {
    id: "delta-apr-1",
    panel: "top",
    text: "+24% APR",
    triggerFrame: 725,
    durationFrames: 48,
    tone: "danger",
    x: 645,
    offsetAboveGround: 235,
  },
  // Spec #7: Act 3 Cycle 2 Top (-$50)
  {
    id: "delta-min-2",
    panel: "top",
    text: "-$50",
    triggerFrame: 815,
    durationFrames: 48,
    tone: "neutral",
    x: 480,
    offsetAboveGround: 215,
  },
  // Spec #8: Act 3 Cycle 2 Top (+24% APR)
  {
    id: "delta-apr-2",
    panel: "top",
    text: "+24% APR",
    triggerFrame: 885,
    durationFrames: 54,
    tone: "danger",
    x: 605,
    offsetAboveGround: 255,
  },
  // Spec #9: Act 3 Cycle 3 Top (-$50)
  {
    id: "delta-min-3",
    panel: "top",
    text: "-$50",
    triggerFrame: 990,
    durationFrames: 48,
    tone: "neutral",
    x: 430,
    offsetAboveGround: 225,
  },
  // Spec #10: Act 3 Cycle 3 Top (+24% APR, QA f1070)
  {
    id: "delta-apr-3",
    panel: "top",
    text: "+24% APR",
    triggerFrame: 1055,
    durationFrames: 54,
    tone: "danger",
    x: 565,
    offsetAboveGround: 280,
  },
  // Spec #12: Act 4 Bottom (-$500, QA f1315)
  {
    id: "delta-full-final",
    panel: "bottom",
    text: "-$500",
    triggerFrame: 1295,
    durationFrames: 54,
    tone: "success",
    x: 590,
    offsetAboveGround: 205,
  },
];

export const TRAPPED_STAMP_CUE = {
  text: "TRAPPED",
  subLabel: "MIN $50 + 24% APR",
  triggerFrame: TIMELINE.trappedStampFrame, // 1578
  x: 112,
  offsetAboveGround: 372,
  rotationDeg: -7,
} as const;

export const DEBT_FREE_STAMP_CUE = {
  text: "DEBT FREE",
  subLabel: "$500/MO PAID OFF",
  triggerFrame: TIMELINE.debtFreeStampFrame, // 1710
  x: 495,
  offsetAboveGround: 315,
  rotationDeg: -4,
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
    volume: b.sfxTone === "warm" ? 0.54 : 0.5,
  }))
);

export const getActiveSpeechBubble = (
  frame: number
): SpeechBubbleCue | undefined =>
  SPEECH_BUBBLES.find((b) => frame >= b.startFrame && frame <= b.endFrame);

/**
 * Compile-time / runtime zero-overlap assertion guard:
 * Validates zero SpeechBubble overlaps AND zero MicroDelta collisions with active SpeechBubbles.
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
        `[CreditCardDebtShort] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[CreditCardDebtShort] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);
