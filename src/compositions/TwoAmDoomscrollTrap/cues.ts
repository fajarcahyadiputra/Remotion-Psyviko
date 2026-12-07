import { interpolate } from "remotion";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { easing } from "../../lib/timing";
import { BASE_FRAMES, TIMELINE } from "./timeline";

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
}

export const HEADER_CUES: readonly HeaderCue[] = [
  {
    id: "cue-1-hook",
    kind: "hook",
    startFrame: TIMELINE.ACT1_START,
    endFrame: TIMELINE.ACT2_START,
    text: "10 PM. 20% ENERGY LEFT.",
  },
  {
    id: "cue-3-choice",
    kind: "phase",
    startFrame: TIMELINE.ACT2_START,
    endFrame: TIMELINE.ACT3_START,
    text: "10:00 PM: THE CHOICE",
  },
  {
    id: "cue-5-drain",
    kind: "phase",
    startFrame: TIMELINE.ACT3_START,
    endFrame: TIMELINE.ACT4_START,
    text: "11 PM - 2 AM: THE DRAIN",
  },
  {
    id: "cue-7-recharge",
    kind: "phase",
    startFrame: TIMELINE.ACT4_START,
    endFrame: TIMELINE.ACT5_START,
    text: "2 AM - 7 AM: FULL RECHARGE",
  },
  {
    id: "cue-8-reality",
    kind: "phase",
    startFrame: TIMELINE.ACT5_START,
    endFrame: TIMELINE.ACT6_START,
    text: "7:00 AM: REALITY HITS",
  },
  {
    id: "cue-11-morning",
    kind: "phase",
    startFrame: TIMELINE.ACT6_START,
    endFrame: TIMELINE.ACT7_START,
    text: "SAME MORNING. DIFFERENT ENERGY.",
  },
] as const;

export const SPEECH_CUES: readonly BubbleCue[] = [
  {
    id: "cue-2-five-mins",
    target: "panelA",
    startFrame: 96,
    endFrame: 202,
    text: "Just 5 more minutes.",
    tailPosition: "bottom-center",
  },
  {
    id: "cue-4-phone-down",
    target: "panelB",
    startFrame: 252,
    endFrame: 350,
    text: "Phone down. Sleep now.",
    tailPosition: "bottom-center",
  },
  {
    id: "cue-6-one-last",
    target: "panelA",
    startFrame: 610,
    endFrame: 702,
    text: "Okay, one last video.",
    tailPosition: "bottom-center",
  },
  {
    id: "cue-9-so-dead",
    target: "panelA",
    startFrame: 1170,
    endFrame: 1270,
    text: "Why am I so dead?",
    tailPosition: "bottom-center",
  },
] as const;

export const BURNED_OUT_STAMP_CUE: StampCue = {
  id: "cue-10-burned-out",
  target: "panelA",
  triggerFrame: TIMELINE.STAMP_BURNED_OUT, // 1286
  text: "BURNED OUT",
  subLabel: "5 HOURS LOST TO SCROLLING",
};

export function assertZeroBubbleOverlap(cues: readonly BubbleCue[]): void {
  const sorted = [...cues].sort((a, b) => a.startFrame - b.startFrame);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.startFrame < prev.endFrame) {
      throw new Error(
        `[TwoAmDoomscrollTrap/cues.ts] SpeechBubble overlap detected: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame}).`
      );
    }
  }
}

assertZeroBubbleOverlap(SPEECH_CUES);

export function scaleCanonicalFrame(
  canonicalFrame: number,
  durationInFrames: number
): number {
  return Math.round((canonicalFrame / BASE_FRAMES) * durationInFrames);
}

/**
 * Tight Retention Ending Envelope:
 * Keeps Punchline razor-sharp all the way to the last 12 canonical frames (0.2s),
 * then executes a crisp rapid fade-out — ZERO long black tail!
 */
export function evaluateEndingFade(storyFrame: number): number {
  if (storyFrame < TIMELINE.FINAL_FADEOUT_START) return 1;
  return interpolate(
    storyFrame,
    [TIMELINE.FINAL_FADEOUT_START, TIMELINE.FINAL_END],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    }
  );
}

export function getActiveHeader(
  storyFrame: number,
  hookOverride?: string
): { text: string; kind: "hook" | "phase"; opacity: number } | null {
  if (storyFrame >= TIMELINE.PUNCHLINE_TRIGGER) return null;

  for (const cue of HEADER_CUES) {
    if (storyFrame >= cue.startFrame && storyFrame < cue.endFrame) {
      const text = cue.kind === "hook" && hookOverride ? hookOverride : cue.text;
      const fadeIn =
        cue.startFrame === 0
          ? 1
          : interpolate(storyFrame, [cue.startFrame, cue.startFrame + 8], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
      const fadeOut =
        cue.endFrame === TIMELINE.PUNCHLINE_TRIGGER
          ? interpolate(storyFrame, [cue.endFrame - 12, cue.endFrame], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          : 1;
      return {
        text,
        kind: cue.kind,
        opacity: fadeIn * fadeOut,
      };
    }
  }
  return null;
}

export function getActiveBubble(storyFrame: number): BubbleCue | null {
  for (const cue of SPEECH_CUES) {
    if (storyFrame >= cue.startFrame && storyFrame <= cue.endFrame) {
      return cue;
    }
  }
  return null;
}
