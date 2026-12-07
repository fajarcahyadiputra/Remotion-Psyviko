import {
  buildDialogueSfxEvents,
  type BuiltInSfxType,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { TIMELINE } from "./timeline";

export type SpeakerId = "guest1" | "guest2" | "introvert" | "deepListener";

export interface SpeechBubbleCue {
  id: string;
  target: SpeakerId;
  text: string;
  startFrame: number;
  endFrame: number;
  /** World-stage anchor X/Y (inside StageCamera so bubble tracks character cleanly) */
  x: number;
  y: number;
  tailPosition: SpeechBubbleTailPosition;
  fontSize?: number;
  /** Pleasant UI chat pop SFX synced automatically to this bubble's startFrame */
  sfxType: Extract<BuiltInSfxType, "dialogPopSoft" | "dialogPopWarm">;
  sfxVolume: number;
  sfxRate: number;
}

export interface MicroDeltaCue {
  id: string;
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success";
  /** World-stage X/Y near SocialBatteryMeter */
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
    endFrame: TIMELINE.act3End - 1, // f0..f1019
    text: "THE INTROVERT BATTERY",
    tone: "neutral",
  },
  {
    startFrame: TIMELINE.act4Start, // f1020
    endFrame: TIMELINE.act5End - 1, // f1649
    text: "ONE REAL QUESTION",
    tone: "success",
  },
  {
    startFrame: TIMELINE.act6Start, // f1650
    endFrame: TIMELINE.act6End - 1, // f1919
    text: "3.5 HOURS LATER",
    tone: "success",
  },
];

/**
 * 12 interactive back-and-forth dialogue cues spanning Acts 1–6.
 * Every single bubble automatically triggers a pleasant marimba/kalimba pop SFX
 * with subtle per-speaker pitch differentiation and ZERO overlap.
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Act 1: Small talk volley #1
  {
    id: "guest1-weather",
    target: "guest1",
    text: "Nice weather, huh?",
    startFrame: 120,
    endFrame: 196,
    x: 605,
    y: 1015,
    tailPosition: "bottom-left",
    fontSize: 25,
    sfxType: "dialogPopSoft",
    sfxVolume: 0.56,
    sfxRate: 1.05,
  },
  {
    id: "introvert-awkward-1",
    target: "introvert",
    text: "Uh... yeah, crazy.",
    startFrame: 204,
    endFrame: 262,
    x: 442,
    y: 992,
    tailPosition: "bottom-left",
    fontSize: 24,
    sfxType: "dialogPopSoft",
    sfxVolume: 0.54,
    sfxRate: 0.93,
  },

  // Act 2: Small talk escalation volley #2
  {
    id: "guest2-busy",
    target: "guest2",
    text: "Crazy busy week?",
    startFrame: 380,
    endFrame: 458,
    x: 595,
    y: 1015,
    tailPosition: "bottom-left",
    fontSize: 25,
    sfxType: "dialogPopSoft",
    sfxVolume: 0.58,
    sfxRate: 1.07,
  },
  {
    id: "introvert-awkward-2",
    target: "introvert",
    text: "Ha... you know it.",
    startFrame: 466,
    endFrame: 524,
    x: 444,
    y: 992,
    tailPosition: "bottom-left",
    fontSize: 24,
    sfxType: "dialogPopSoft",
    sfxVolume: 0.54,
    sfxRate: 0.91,
  },
  {
    id: "guest2-traffic",
    target: "guest2",
    text: "Traffic was wild too!",
    startFrame: 584,
    endFrame: 648,
    x: 615,
    y: 1015,
    tailPosition: "bottom-left",
    fontSize: 24,
    sfxType: "dialogPopSoft",
    sfxVolume: 0.58,
    sfxRate: 1.09,
  },

  // Act 3: Exhausted retreat monologue on bench
  {
    id: "introvert-leave",
    target: "introvert",
    text: "Need to leave...",
    startFrame: 745,
    endFrame: 845,
    x: 550,
    y: 1015,
    tailPosition: "bottom-center",
    fontSize: 25,
    sfxType: "dialogPopSoft",
    sfxVolume: 0.52,
    sfxRate: 0.87,
  },

  // Act 4: Quiet turning point — real question & spark reply
  {
    id: "listener-question",
    target: "deepListener",
    text: "What scares you most?",
    startFrame: 1105,
    endFrame: 1200,
    x: 702,
    y: 1005,
    tailPosition: "bottom-right",
    fontSize: 24,
    sfxType: "dialogPopWarm",
    sfxVolume: 0.6,
    sfxRate: 0.98,
  },
  {
    id: "introvert-spark",
    target: "introvert",
    text: "Wait... for real?",
    startFrame: 1210,
    endFrame: 1294,
    x: 562,
    y: 1005,
    tailPosition: "bottom-center",
    fontSize: 24,
    sfxType: "dialogPopWarm",
    sfxVolume: 0.6,
    sfxRate: 1.04,
  },

  // Act 5: Deep animated back-and-forth flow
  {
    id: "introvert-dream",
    target: "introvert",
    text: "Honestly, my biggest dream...",
    startFrame: 1385,
    endFrame: 1482,
    x: 545,
    y: 1002,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxType: "dialogPopWarm",
    sfxVolume: 0.6,
    sfxRate: 1.02,
  },
  {
    id: "listener-hooked",
    target: "deepListener",
    text: "Tell me everything.",
    startFrame: 1492,
    endFrame: 1566,
    x: 716,
    y: 1005,
    tailPosition: "bottom-right",
    fontSize: 24,
    sfxType: "dialogPopWarm",
    sfxVolume: 0.6,
    sfxRate: 0.96,
  },

  // Act 6: Midnight wide payoff exchange (finishes cleanly before f1920 punchline)
  {
    id: "introvert-midnight",
    target: "introvert",
    text: "Wait... it's midnight?!",
    startFrame: 1700,
    endFrame: 1770,
    x: 558,
    y: 1005,
    tailPosition: "bottom-center",
    fontSize: 23,
    sfxType: "dialogPopWarm",
    sfxVolume: 0.58,
    sfxRate: 1.05,
  },
  {
    id: "listener-keepgoing",
    target: "deepListener",
    text: "Keep going, I'm hooked.",
    startFrame: 1778,
    endFrame: 1856,
    x: 696,
    y: 1005,
    tailPosition: "bottom-right",
    fontSize: 23,
    sfxType: "dialogPopWarm",
    sfxVolume: 0.58,
    sfxRate: 0.98,
  },
];

export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-weather",
    text: "-27%",
    triggerFrame: 268, // strictly after f262 awkward reply
    durationFrames: 46,
    tone: "danger",
    x: 284,
    y: 965,
  },
  {
    id: "delta-busy",
    text: "-34%",
    triggerFrame: 530, // strictly after f524 & before f584
    durationFrames: 46,
    tone: "danger",
    x: 274,
    y: 965,
  },
  {
    id: "delta-bench",
    text: "-16%",
    triggerFrame: 852, // strictly after f845
    durationFrames: 48,
    tone: "danger",
    x: 438,
    y: 1020,
  },
  {
    id: "delta-recharge",
    text: "+75%",
    triggerFrame: 1572, // strictly after f1566
    durationFrames: 48,
    tone: "success",
    x: 438,
    y: 1020,
  },
];

export const DRAINED_STAMP_CUE = {
  text: "DRAINED",
  subLabel: "SMALL TALK OVERLOAD",
  triggerFrame: TIMELINE.drainedStampFrame, // 930
  fadeStartFrame: TIMELINE.drainedStampFadeStart, // 1180
  fadeEndFrame: TIMELINE.drainedStampFadeEnd, // 1210
  x: 225,
  y: 925,
  rotationDeg: -7,
} as const;

/**
 * Generates one pleasant SFX event automatically for EVERY SpeechBubble pop-in
 * using the reusable SoundEngine helper.
 */
export const DIALOGUE_BUBBLE_SFX_EVENTS: SfxEvent[] = buildDialogueSfxEvents(
  SPEECH_BUBBLES.map((b) => ({
    startFrame: b.startFrame,
    tone: b.sfxType === "dialogPopWarm" ? "warm" : "soft",
    speakerKey: b.target,
    volume: b.sfxVolume,
    playbackRate: b.sfxRate,
  }))
);

/**
 * Returns the currently active dialogue bubble (if any) so characters can
 * perform live speaking & listening micro-reactions in sync with dialogue.
 */
export const getActiveSpeechBubble = (
  frame: number
): SpeechBubbleCue | undefined =>
  SPEECH_BUBBLES.find((b) => frame >= b.startFrame && frame <= b.endFrame);

/**
 * Deterministic overlap guard ensuring zero simultaneous SpeechBubbles
 * and zero MicroDelta overlap against active SpeechBubbles.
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
        `[IntrovertsHateSmallTalk] SpeechBubble overlap detected: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[IntrovertsHateSmallTalk] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

// Execute verification guard immediately on module load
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
      endFrame: TIMELINE.act3End - 1,
      text: defaultHookTitle,
      tone: "neutral",
    };
  }
  return found.startFrame === 0
    ? { ...found, text: defaultHookTitle }
    : found;
};
