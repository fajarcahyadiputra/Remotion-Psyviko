import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { TIMELINE } from "./timeline";

export type DeliverySpeaker = "delivery" | "cook";

export interface SpeechBubbleCue {
  id: string;
  panel: "top" | "bottom";
  speaker: DeliverySpeaker;
  text: string;
  startFrame: number;
  endFrame: number;
  /** X coordinate inside 1080px panel width (strictly inside x: 80..900px) */
  x: number;
  /** Offset above panel-local groundY so bubble tracks weighted_split smoothly */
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

export interface WeekBadgePhase {
  startFrame: number;
  endFrame: number;
  label: string;
  tone: "neutral" | "danger" | "success" | "warm";
}

export const WEEK_BADGE_PHASES: WeekBadgePhase[] = [
  { startFrame: 0, endFrame: 749, label: "WEEK 1", tone: "warm" },
  { startFrame: 750, endFrame: 914, label: "WEEK 2–3", tone: "danger" },
  { startFrame: 915, endFrame: 1319, label: "WEEK 4", tone: "warm" },
  { startFrame: 1320, endFrame: 1814, label: "END OF MONTH", tone: "neutral" },
];

export const getActiveWeekBadge = (frame: number): WeekBadgePhase => {
  const found = WEEK_BADGE_PHASES.find(
    (p) => frame >= p.startFrame && frame <= p.endFrame
  );
  return found ?? WEEK_BADGE_PHASES[0];
};

/**
 * Decoupled SpeechBubble cues preserving ALL 5 spec anchor bubbles at exact frames
 * + 1 concise proactive contrast reply in Act 1 (zero overlap with deltas or QA frames!)
 * + automatic pleasant per-bubble SFX via buildDialogueSfxEvents().
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Spec #2: Act 1 Top — "Long day. I'm starving." (fully popped in on QA f090!)
  {
    id: "act1-delivery-starving",
    panel: "top",
    speaker: "delivery",
    text: "Long day. I'm starving.",
    startFrame: 82,
    endFrame: 192,
    x: 345,
    offsetAboveGround: 286,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.96,
  },
  // Proactive Act 1 contrast response on Bottom before Act 2 focus shift
  {
    id: "act1-cook-same",
    panel: "bottom",
    speaker: "cook",
    text: "Tired too. Still cooking.",
    startFrame: 204,
    endFrame: 266,
    x: 365,
    offsetAboveGround: 284,
    tailPosition: "bottom-left",
    fontSize: 21,
    sfxTone: "warm",
    sfxRate: 1.02,
  },
  // Spec #3: Act 2 Bottom — "Ten minutes. Easy meal." (QA f360)
  {
    id: "act2-cook-easy",
    panel: "bottom",
    speaker: "cook",
    text: "Ten minutes. Easy meal.",
    startFrame: 315,
    endFrame: 417,
    x: 415,
    offsetAboveGround: 290,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 1.04,
  },
  // Spec #5: Act 3 Top — "Too tired to cook." (QA f640)
  {
    id: "act3-delivery-tired",
    panel: "top",
    speaker: "delivery",
    text: "Too tired to cook.",
    startFrame: 590,
    endFrame: 692,
    x: 335,
    offsetAboveGround: 274,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.92,
  },
  // Spec #10: Act 4 Bottom — "Hot meal. Budget safe." (QA f1200)
  {
    id: "act4-cook-safe",
    panel: "bottom",
    speaker: "cook",
    text: "Hot meal. Budget safe.",
    startFrame: 1130,
    endFrame: 1232,
    x: 415,
    offsetAboveGround: 290,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 1.06,
  },
  // Spec #12: Act 5 Top — "Where did it go?"
  {
    id: "act5-delivery-where",
    panel: "top",
    speaker: "delivery",
    text: "Where did it go?",
    startFrame: 1350,
    endFrame: 1440,
    x: 335,
    offsetAboveGround: 288,
    tailPosition: "bottom-left",
    fontSize: 23,
    sfxTone: "soft",
    sfxRate: 0.9,
  },
];

/**
 * Exact 6 MicroDelta cues from Section B — strictly zero temporal overlap with SpeechBubbles!
 */
export const MICRO_DELTAS: MicroDeltaCue[] = [
  // Spec #4: Act 2 Bottom (-$6)
  {
    id: "delta-cook-wk1",
    panel: "bottom",
    text: "-$6",
    triggerFrame: 450,
    durationFrames: 54,
    tone: "success",
    x: 525,
    offsetAboveGround: 235,
  },
  // Spec #6: Act 3 Cycle 1 Top (QA f725)
  {
    id: "delta-delivery-1",
    panel: "top",
    text: "TAP! -$30",
    triggerFrame: 705,
    durationFrames: 48,
    tone: "danger",
    x: 530,
    offsetAboveGround: 185,
  },
  // Spec #7: Act 3 Cycle 2a Top
  {
    id: "delta-delivery-2",
    panel: "top",
    text: "-$30",
    triggerFrame: 810,
    durationFrames: 54,
    tone: "danger",
    x: 530,
    offsetAboveGround: 235,
  },
  // Spec #8: Act 3 Cycle 2b Top
  {
    id: "delta-delivery-3",
    panel: "top",
    text: "-$30",
    triggerFrame: 875,
    durationFrames: 48,
    tone: "danger",
    x: 555,
    offsetAboveGround: 265,
  },
  // Spec #9: Act 3 Cycle 3 Top (QA f995)
  {
    id: "delta-delivery-4",
    panel: "top",
    text: "-$30",
    triggerFrame: 980,
    durationFrames: 54,
    tone: "danger",
    x: 540,
    offsetAboveGround: 300,
  },
  // Spec #11: Act 4 Bottom (-$6)
  {
    id: "delta-cook-wk4",
    panel: "bottom",
    text: "-$6",
    triggerFrame: 1250,
    durationFrames: 54,
    tone: "success",
    x: 525,
    offsetAboveGround: 235,
  },
];

export const BROKE_STAMP_CUE = {
  text: "BROKE",
  subLabel: "20 DELIVERY ORDERS",
  triggerFrame: TIMELINE.brokeStampFrame, // 1512
  x: 108,
  offsetAboveGround: 365,
  rotationDeg: -7,
} as const;

export const SAVED_STAMP_CUE = {
  text: "SAVED",
  subLabel: "$480 KEPT",
  triggerFrame: TIMELINE.savedStampFrame, // 1620
  x: 108,
  offsetAboveGround: 375,
  rotationDeg: -5,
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
 * Guarantees no two SpeechBubbles overlap AND no MicroDelta overlaps any active SpeechBubble.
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
        `[DeliveryTrapShort] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[DeliveryTrapShort] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);
