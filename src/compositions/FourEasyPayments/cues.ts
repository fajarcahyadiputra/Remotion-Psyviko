import { interpolate } from "remotion";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { easing } from "../../lib/timing";
import { TIMELINE } from "./timeline";

export interface HeaderCue {
  id: string;
  kind: "hook" | "phase";
  startFrame: number;
  endFrame: number;
  text: string;
}

export interface BubbleCue {
  id: string;
  target: "panelA" | "panelB";
  startFrame: number;
  endFrame: number;
  text: string;
  tailPosition: SpeechBubbleTailPosition;
}

export interface StampCue {
  id: string;
  target: "panelA";
  triggerFrame: number;
  text: string;
  subLabel: string;
  fadeOutStart: number;
  fadeOutEnd: number;
}

/**
 * Decoupled Text, SpeechBubble & Stamp Timeline.
 * Strictly max 1 SpeechBubble active globally at any frame.
 */
export const HEADER_CUES: readonly HeaderCue[] = [
  {
    id: "hdr-1-hook",
    kind: "hook",
    startFrame: TIMELINE.ACT1_START,
    endFrame: TIMELINE.ACT2_START,
    text: "SAME $400. TWO CHOICES.",
  },
  {
    id: "hdr-2-week1",
    kind: "phase",
    startFrame: TIMELINE.ACT2_START,
    endFrame: TIMELINE.ACT3_START,
    text: "WEEK 1: SAVE INSTEAD",
  },
  {
    id: "hdr-3-spree",
    kind: "phase",
    startFrame: TIMELINE.ACT3_START,
    endFrame: TIMELINE.ACT4_START,
    text: "WEEK 2–3: THE 4x TRAP",
  },
  {
    id: "hdr-4-saved",
    kind: "phase",
    startFrame: TIMELINE.ACT4_START,
    endFrame: TIMELINE.ACT5_START,
    text: "WEEK 4: $400 SAVED",
  },
  {
    id: "hdr-5-due",
    kind: "phase",
    startFrame: TIMELINE.ACT5_START,
    endFrame: TIMELINE.ACT6_START,
    text: "MONTH 2: ALL BILLS DUE",
  },
  {
    id: "hdr-6-payoff",
    kind: "phase",
    startFrame: TIMELINE.ACT6_START,
    endFrame: TIMELINE.ACT7_START,
    text: "PAID IN FULL • ZERO DEBT",
  },
] as const;

export const BUBBLE_CUES: readonly BubbleCue[] = [
  {
    id: "bub-1-a-easy",
    target: "panelA",
    startFrame: 155,
    endFrame: 265,
    text: "Only $100 today!",
    tailPosition: "bottom-center",
  },
  {
    id: "bub-2-b-wait",
    target: "panelB",
    startFrame: 440,
    endFrame: 545,
    text: "I'll save and pay full.",
    tailPosition: "bottom-center",
  },
  {
    id: "bub-3-a-spree",
    target: "panelA",
    startFrame: 845,
    endFrame: 950,
    text: "So easy. Just 4x it.",
    tailPosition: "bottom-center",
  },
  {
    id: "bub-4-b-ready",
    target: "panelB",
    startFrame: 1275,
    endFrame: 1368,
    text: "$400 cash. Zero debt.",
    tailPosition: "bottom-center",
  },
  {
    id: "bub-5-a-due",
    target: "panelA",
    startFrame: 1435,
    endFrame: 1535,
    text: "All $1,600 due now?!",
    tailPosition: "bottom-center",
  },
] as const;

export const TRAPPED_STAMP_CUE: StampCue = {
  id: "stamp-trapped",
  target: "panelA",
  triggerFrame: TIMELINE.TRAPPED_STAMP, // 1560
  text: "TRAPPED",
  subLabel: "4 BILLS DUE AT ONCE",
  fadeOutStart: TIMELINE.LOOP_FADEOUT_START, // 2076
  fadeOutEnd: TIMELINE.LOOP_BLACKOUT_START, // 2100
};

function assertZeroBubbleOverlap(cues: readonly BubbleCue[]): void {
  const sorted = [...cues].sort((a, b) => a.startFrame - b.startFrame);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.startFrame < prev.endFrame) {
      throw new Error(
        `[FourEasyPayments/cues.ts] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame}).`
      );
    }
  }
}

assertZeroBubbleOverlap(BUBBLE_CUES);

export interface LoopEnvelope {
  contentOpacity: number;
  endStateExitOpacity: number;
  loopResetOpacity: number;
  isBlackout: boolean;
  isLoopReset: boolean;
}

export function evaluateLoopEnvelope(frame: number): LoopEnvelope {
  const endStateExitOpacity =
    frame < TIMELINE.LOOP_FADEOUT_START
      ? 1
      : frame >= TIMELINE.LOOP_BLACKOUT_START
        ? 0
        : interpolate(
            frame,
            [TIMELINE.LOOP_FADEOUT_START, TIMELINE.LOOP_BLACKOUT_START],
            [1, 0],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: easing.easeInOutCubic,
            }
          );

  const isBlackout =
    frame >= TIMELINE.LOOP_BLACKOUT_START && frame < TIMELINE.LOOP_BLACKOUT_END;
  const isLoopReset = frame >= TIMELINE.LOOP_BLACKOUT_END;

  const loopResetOpacity = !isLoopReset
    ? 0
    : interpolate(
        frame,
        [TIMELINE.LOOP_BLACKOUT_END, TIMELINE.LOOP_FADEIN_END],
        [0, 1],
        {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        }
      );

  const contentOpacity = isBlackout
    ? 0
    : isLoopReset
      ? loopResetOpacity
      : endStateExitOpacity;

  return {
    contentOpacity,
    endStateExitOpacity,
    loopResetOpacity,
    isBlackout,
    isLoopReset,
  };
}

export function getActiveHeader(
  frame: number,
  hookOverride?: string
): { text: string; kind: "hook" | "phase"; opacity: number } | null {
  const env = evaluateLoopEnvelope(frame);
  if (env.isBlackout) return null;

  if (env.isLoopReset) {
    return {
      text: hookOverride || HEADER_CUES[0].text,
      kind: "hook",
      opacity: env.loopResetOpacity,
    };
  }

  if (frame >= TIMELINE.PUNCHLINE_TRIGGER) return null;

  for (const cue of HEADER_CUES) {
    if (frame >= cue.startFrame && frame < cue.endFrame) {
      const text = cue.kind === "hook" && hookOverride ? hookOverride : cue.text;
      const fadeIn =
        cue.startFrame === 0
          ? 1
          : interpolate(frame, [cue.startFrame, cue.startFrame + 8], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
      const fadeOut =
        cue.endFrame === TIMELINE.PUNCHLINE_TRIGGER
          ? interpolate(frame, [cue.endFrame - 12, cue.endFrame], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          : 1;
      return {
        text,
        kind: cue.kind,
        opacity: fadeIn * fadeOut * env.endStateExitOpacity,
      };
    }
  }
  return null;
}

export function getActiveBubble(frame: number): BubbleCue | null {
  if (frame >= TIMELINE.LOOP_BLACKOUT_START) return null;
  for (const cue of BUBBLE_CUES) {
    if (frame >= cue.startFrame && frame <= cue.endFrame) {
      return cue;
    }
  }
  return null;
}
