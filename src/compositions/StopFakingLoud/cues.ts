import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { TIMELINE } from "./timeline";

export type PanelTarget = "top" | "bottom";
export type SpeakerRole =
  | "topHero"
  | "topCrowd"
  | "bottomHero"
  | "bottomFriend";

export interface SpeechBubbleCue {
  id: string;
  panel: PanelTarget;
  speaker: SpeakerRole;
  text: string;
  startFrame: number;
  endFrame: number;
  /** Panel-local X coordinate (strictly safe inside 80..900px) */
  x: number;
  /** Offset ABOVE panel's groundY (positive value -> groundY - offsetAboveGround) */
  offsetAboveGround: number;
  tailPosition: SpeechBubbleTailPosition;
  fontSize?: number;
  sfxTone: "soft" | "warm";
  sfxRate?: number;
}

export interface MicroDeltaCue {
  id: string;
  panel: PanelTarget;
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info";
  x: number;
  offsetAboveGround: number;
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
    endFrame: TIMELINE.act1End - 1,
    text: "TWO INTROVERTS. ONE CROWD.",
    tone: "neutral",
  },
  {
    startFrame: TIMELINE.act2Start,
    endFrame: TIMELINE.act2End - 1,
    text: "SAME ROOM. DIFFERENT CHOICE.",
    tone: "success",
  },
  {
    startFrame: TIMELINE.act3Start,
    endFrame: TIMELINE.act3End - 1,
    text: "THE COST OF FAKING",
    tone: "danger",
  },
  {
    startFrame: TIMELINE.act4Start,
    endFrame: TIMELINE.act4End - 1,
    text: "QUIET RESPECT",
    tone: "success",
  },
  {
    startFrame: TIMELINE.act5Start,
    endFrame: TIMELINE.act5End - 1,
    text: "BEHIND CLOSED DOORS",
    tone: "danger",
  },
  {
    startFrame: TIMELINE.act6Start,
    endFrame: TIMELINE.act6End - 1,
    text: "10:00 PM • END OF DAY",
    tone: "neutral",
  },
];

/**
 * Interactive back-and-forth dialogue cues (Preserving all 4 spec anchor bubbles at f180, f450, f875, f1220
 * + proactive back-and-forth replies per Section 5.5 Permanent Dialogue & Auto Bubble SFX Law).
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Act 1: Top Panel Mask Wearer forces loud extroversion (QA f180)
  {
    id: "top-louder",
    panel: "top",
    speaker: "topHero",
    text: "Gotta be louder!",
    startFrame: TIMELINE.loudBubbleStart, // 135
    endFrame: TIMELINE.loudBubbleEnd, // 237
    x: 410,
    offsetAboveGround: 318,
    tailPosition: "bottom-center",
    fontSize: 24,
    sfxTone: "soft",
    sfxRate: 1.05,
  },

  // Act 2: Bottom Panel interactive welcome -> Authentic Introvert declines mask (QA f450) -> warm reply
  {
    id: "bottom-friend-invite",
    panel: "bottom",
    speaker: "bottomFriend",
    text: "Want a quiet seat?",
    startFrame: 325,
    endFrame: 392,
    x: 690,
    offsetAboveGround: 300,
    tailPosition: "bottom-right",
    fontSize: 23,
    sfxTone: "warm",
    sfxRate: 0.96,
  },
  {
    id: "bottom-myself",
    panel: "bottom",
    speaker: "bottomHero",
    text: "I'll just be myself.",
    startFrame: TIMELINE.myselfBubbleStart, // 405
    endFrame: TIMELINE.myselfBubbleEnd, // 507
    x: 345,
    offsetAboveGround: 312,
    tailPosition: "bottom-left",
    fontSize: 24,
    sfxTone: "warm",
    sfxRate: 1.03,
  },
  {
    id: "bottom-friend-affirm",
    panel: "bottom",
    speaker: "bottomFriend",
    text: "Best choice all day.",
    startFrame: 520,
    endFrame: 586,
    x: 688,
    offsetAboveGround: 300,
    tailPosition: "bottom-right",
    fontSize: 23,
    sfxTone: "warm",
    sfxRate: 0.95,
  },

  // Act 3: Crowd demands more -> Mask Wearer straining under 80 LB stone (QA f875)
  {
    id: "top-crowd-push",
    panel: "top",
    speaker: "topCrowd",
    text: "Tell another story!",
    startFrame: 734,
    endFrame: 812,
    x: 655,
    offsetAboveGround: 312,
    tailPosition: "bottom-right",
    fontSize: 23,
    sfxTone: "soft",
    sfxRate: 1.09,
  },
  {
    id: "top-keep-smiling",
    panel: "top",
    speaker: "topHero",
    text: "Keep smiling... don't stop.",
    startFrame: TIMELINE.keepSmilingStart, // 825
    endFrame: TIMELINE.keepSmilingEnd, // 927
    x: 385,
    offsetAboveGround: 315,
    tailPosition: "bottom-center",
    fontSize: 23,
    sfxTone: "soft",
    sfxRate: 0.9,
  },

  // Act 4: Bottom Panel genuine conversation volley -> "Glad we actually talked." (QA f1220)
  {
    id: "bottom-friend-respect",
    panel: "bottom",
    speaker: "bottomFriend",
    text: "You actually listen.",
    startFrame: 1112,
    endFrame: 1162,
    x: 695,
    offsetAboveGround: 302,
    tailPosition: "bottom-right",
    fontSize: 23,
    sfxTone: "warm",
    sfxRate: 0.96,
  },
  {
    id: "bottom-real-talk",
    panel: "bottom",
    speaker: "bottomHero",
    text: "Glad we actually talked.",
    startFrame: TIMELINE.realTalkBubbleStart, // 1170
    endFrame: TIMELINE.realTalkBubbleEnd, // 1272
    x: 505,
    offsetAboveGround: 304,
    tailPosition: "bottom-center",
    fontSize: 23,
    sfxTone: "warm",
    sfxRate: 1.03,
  },

  // Act 5: Brief exhausted exhale behind locked bedroom door (strictly before BURNED OUT stamp at f1540)
  {
    id: "top-exhausted-whisper",
    panel: "top",
    speaker: "topHero",
    text: "So exhausted...",
    startFrame: 1472,
    endFrame: 1532,
    x: 645,
    offsetAboveGround: 245,
    tailPosition: "bottom-center",
    fontSize: 23,
    sfxTone: "soft",
    sfxRate: 0.87,
  },
];

export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-claps",
    panel: "top",
    text: "+10 CLAPS",
    triggerFrame: TIMELINE.clapsDeltaFrame, // 245 (strictly after f237)
    durationFrames: 51, // 0.85s
    tone: "info",
    x: 625,
    offsetAboveGround: 315,
  },
  {
    id: "delta-energy-1",
    panel: "top",
    text: "-20% ENERGY",
    triggerFrame: TIMELINE.energyDrop1DeltaFrame, // 670
    durationFrames: 51,
    tone: "danger",
    x: 318,
    offsetAboveGround: 332,
  },
  {
    id: "delta-energy-2",
    panel: "top",
    text: "-35% ENERGY",
    triggerFrame: TIMELINE.energyDrop2DeltaFrame, // 1005 (strictly after f927)
    durationFrames: 51,
    tone: "danger",
    x: 318,
    offsetAboveGround: 325,
  },
  {
    id: "delta-bonds",
    panel: "bottom",
    text: "+2 REAL BONDS",
    triggerFrame: TIMELINE.bondsDeltaFrame, // 1285 (strictly after f1272)
    durationFrames: 51,
    tone: "success",
    x: 590,
    offsetAboveGround: 315,
  },
];

export const BURNED_OUT_STAMP_CUE = {
  text: "BURNED OUT",
  subLabel: "FAKING ALL DAY",
  triggerFrame: TIMELINE.burnedOutStampFrame, // 1540
  x: 112,
  /** Offset above topGroundY so stamp sits cleanly in open upper-left hall completely clear of TimeOfDayWindow */
  offsetAboveGround: 335,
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
    volume: b.sfxTone === "warm" ? 0.58 : 0.55,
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
        `[StopFakingLoud] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[StopFakingLoud] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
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
      endFrame: TIMELINE.act1End - 1,
      text: defaultHookTitle,
      tone: "neutral",
    };
  }
  return found.startFrame === 0
    ? { ...found, text: defaultHookTitle }
    : found;
};
