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
  fadeOutStart: number;
  fadeOutEnd: number;
}

/**
 * SECTION B: Decoupled Text, SpeechBubble & Stamp Timeline (12 exact cues)
 */
export const HEADER_CUES: readonly HeaderCue[] = [
  {
    id: "cue-1-hook",
    kind: "hook",
    startFrame: 0,
    endFrame: 270,
    text: "BOTH START WITH $600.",
  },
  {
    id: "cue-3-night1",
    kind: "phase",
    startFrame: 270,
    endFrame: 540,
    text: "NIGHT 1: $30 VS. $6",
  },
  {
    id: "cue-5-4weeks",
    kind: "phase",
    startFrame: 540,
    endFrame: 1020,
    text: "4 WEEKS LATER: 4-5x / WEEK",
  },
  {
    id: "cue-7-cooking",
    kind: "phase",
    startFrame: 1020,
    endFrame: 1290,
    text: "MONTH END: COOKING PAYS OFF",
  },
  {
    id: "cue-8-empty",
    kind: "phase",
    startFrame: 1290,
    endFrame: 1530,
    text: "MONTH END: EMPTY ACCOUNT",
  },
  {
    id: "cue-11-same600",
    kind: "phase",
    startFrame: 1530,
    endFrame: 1800,
    text: "SAME $600. DIFFERENT MONTH.",
  },
] as const;

export const SPEECH_CUES: readonly BubbleCue[] = [
  {
    id: "cue-2-too-tired",
    target: "panelA",
    startFrame: 120,
    endFrame: 222,
    text: "Too tired to cook.",
    tailPosition: "bottom-center",
  },
  {
    id: "cue-4-six-bucks",
    target: "panelB",
    startFrame: 330,
    endFrame: 432,
    text: "Six bucks. Takes ten minutes.",
    tailPosition: "bottom-center",
  },
  {
    id: "cue-6-earned-it",
    target: "panelA",
    startFrame: 720,
    endFrame: 822,
    text: "Just tonight. I earned it.",
    tailPosition: "bottom-center",
  },
  {
    id: "cue-9-where-go",
    target: "panelA",
    startFrame: 1340,
    endFrame: 1436,
    text: "Wait... where'd $600 go?",
    tailPosition: "bottom-center",
  },
] as const;

export const BROKE_STAMP_CUE: StampCue = {
  id: "cue-10-broke",
  target: "panelA",
  triggerFrame: TIMELINE.STAMP_BROKE, // 1457
  text: "BROKE",
  subLabel: "$600 GONE ON DELIVERY",
  fadeOutStart: TIMELINE.LOOP_FADEOUT_START, // 1956
  fadeOutEnd: TIMELINE.LOOP_BLACKOUT_START, // 1980
};

/**
 * Dev Assertion: Guarantee strictly ZERO frame overlap across all SpeechBubble cues.
 */
export function assertZeroBubbleOverlap(cues: readonly BubbleCue[]): void {
  const sorted = [...cues].sort((a, b) => a.startFrame - b.startFrame);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.startFrame < prev.endFrame) {
      throw new Error(
        `[DoorDashHabitTrap/cues.ts] SpeechBubble overlap detected: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame}).`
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

export interface LoopEnvelope {
  contentOpacity: number;
  endStateExitOpacity: number;
  loopResetOpacity: number;
  isBlackout: boolean;
  isLoopReset: boolean;
}

export function evaluateLoopEnvelope(storyFrame: number): LoopEnvelope {
  const endStateExitOpacity =
    storyFrame < TIMELINE.LOOP_FADEOUT_START
      ? 1
      : storyFrame >= TIMELINE.LOOP_BLACKOUT_START
        ? 0
        : interpolate(
            storyFrame,
            [TIMELINE.LOOP_FADEOUT_START, TIMELINE.LOOP_BLACKOUT_START],
            [1, 0],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: easing.easeInOutCubic,
            }
          );

  const isBlackout =
    storyFrame >= TIMELINE.LOOP_BLACKOUT_START &&
    storyFrame < TIMELINE.LOOP_BLACKOUT_END;
  const isLoopReset = storyFrame >= TIMELINE.LOOP_BLACKOUT_END;

  const loopResetOpacity = !isLoopReset
    ? 0
    : interpolate(
        storyFrame,
        [TIMELINE.LOOP_BLACKOUT_END, TIMELINE.LOOP_END - 8],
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
  storyFrame: number,
  hookOverride?: string
): { text: string; kind: "hook" | "phase"; opacity: number } | null {
  const env = evaluateLoopEnvelope(storyFrame);
  if (env.isBlackout) return null;

  if (env.isLoopReset) {
    return {
      text: hookOverride || HEADER_CUES[0].text,
      kind: "hook",
      opacity: env.loopResetOpacity,
    };
  }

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
        opacity: fadeIn * fadeOut * env.endStateExitOpacity,
      };
    }
  }
  return null;
}

export function getActiveBubble(storyFrame: number): BubbleCue | null {
  if (storyFrame >= TIMELINE.LOOP_BLACKOUT_START) return null;
  for (const cue of SPEECH_CUES) {
    if (storyFrame >= cue.startFrame && storyFrame <= cue.endFrame) {
      return cue;
    }
  }
  return null;
}
