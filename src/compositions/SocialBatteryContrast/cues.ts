import { interpolate } from "remotion";
import { easing } from "../../lib/timing";
import { BASE_FRAMES, TIMELINE } from "./timeline";

export interface HeaderCue {
  id: string;
  kind: "hook" | "phase";
  startFrame: number;
  endFrame: number;
  text: string;
}

export interface SpeechBubbleCue {
  id: string;
  target: "panelA" | "panelB";
  startFrame: number;
  endFrame: number;
  text: string;
  tailPosition: "bottom-left" | "bottom-center" | "bottom-right";
}

export interface StampCue {
  id: string;
  triggerFrame: number;
  text: string;
  subLabel: string;
}

export const HEADER_CUES: HeaderCue[] = [
  {
    id: "hook",
    kind: "hook",
    startFrame: 0,
    endFrame: 270,
    text: "SAME PARTY. TWO BATTERIES.",
  },
  {
    id: "phase-act2",
    kind: "phase",
    startFrame: 270,
    endFrame: 540,
    text: "30 MINUTES IN",
  },
  {
    id: "phase-act3",
    kind: "phase",
    startFrame: 540,
    endFrame: 1020,
    text: "2 HOURS OF SMALL TALK",
  },
  {
    id: "phase-act4",
    kind: "phase",
    startFrame: 1020,
    endFrame: 1290,
    text: "PARTY ENDS: STILL FULL",
  },
  {
    id: "phase-act5",
    kind: "phase",
    startFrame: 1290,
    endFrame: 1530,
    text: "HOME ALONE: CHARGING",
  },
  {
    id: "phase-act6",
    kind: "phase",
    startFrame: 1530,
    endFrame: 1800,
    text: "BOTH AT 100%. DIFFERENT CHARGERS.",
  },
];

/**
 * Strictly 5 total SpeechBubbles, zero temporal overlap enforced by assertZeroBubbleOverlap().
 */
export const SPEECH_CUES: SpeechBubbleCue[] = [
  {
    id: "bubble-a-life",
    target: "panelA",
    startFrame: 120,
    endFrame: 222,
    text: "This crowd gives me life!",
    tailPosition: "bottom-center",
  },
  {
    id: "bubble-b-smile",
    target: "panelB",
    startFrame: 330,
    endFrame: 432,
    text: "Just smile and keep talking.",
    tailPosition: "bottom-center",
  },
  {
    id: "bubble-b-home",
    target: "panelB",
    startFrame: 870,
    endFrame: 972,
    text: "I need to go home.",
    tailPosition: "bottom-center",
  },
  {
    id: "bubble-a-round2",
    target: "panelA",
    startFrame: 1060,
    endFrame: 1162,
    text: "Round two! Who's coming?",
    tailPosition: "bottom-center",
  },
  {
    id: "bubble-b-quiet",
    target: "panelB",
    startFrame: 1345,
    endFrame: 1441,
    text: "Finally. Quiet again.",
    tailPosition: "bottom-left",
  },
];

export const RECHARGED_STAMP_CUE: StampCue = {
  id: "stamp-recharged",
  triggerFrame: TIMELINE.STAMP_RECHARGED, // 1465
  text: "RECHARGED",
  subLabel: "SOLITUDE RESTORED 100%",
};

export function assertZeroBubbleOverlap(cues: SpeechBubbleCue[]): void {
  const sorted = [...cues].sort((a, b) => a.startFrame - b.startFrame);
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (curr.startFrame < prev.endFrame) {
      throw new Error(
        `[SocialBatteryContrast] Overlapping SpeechBubbles detected: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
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
  isBlackout: boolean;
  isLoopReset: boolean;
  contentOpacity: number;
  endStateExitOpacity: number;
  loopResetOpacity: number;
}

export function evaluateLoopEnvelope(storyFrame: number): LoopEnvelope {
  if (
    storyFrame >= TIMELINE.LOOP_BLACKOUT_START &&
    storyFrame < TIMELINE.LOOP_BLACKOUT_END
  ) {
    return {
      isBlackout: true,
      isLoopReset: false,
      contentOpacity: 0,
      endStateExitOpacity: 0,
      loopResetOpacity: 0,
    };
  }

  if (storyFrame >= TIMELINE.LOOP_BLACKOUT_END) {
    const resetOpacity = interpolate(
      storyFrame,
      [TIMELINE.LOOP_BLACKOUT_END, TIMELINE.LOOP_END],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: easing.easeOutCubic,
      }
    );
    return {
      isBlackout: false,
      isLoopReset: true,
      contentOpacity: resetOpacity,
      endStateExitOpacity: 0,
      loopResetOpacity: resetOpacity,
    };
  }

  const exitOpacity =
    storyFrame >= TIMELINE.LOOP_FADEOUT_START
      ? interpolate(
          storyFrame,
          [TIMELINE.LOOP_FADEOUT_START, TIMELINE.LOOP_BLACKOUT_START],
          [1, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easing.easeInOutCubic,
          }
        )
      : 1;

  return {
    isBlackout: false,
    isLoopReset: false,
    contentOpacity: exitOpacity,
    endStateExitOpacity: exitOpacity,
    loopResetOpacity: 0,
  };
}

export function getActiveHeader(
  storyFrame: number,
  hookTitleOverride?: string
): { text: string; kind: "hook" | "phase"; opacity: number } | null {
  const env = evaluateLoopEnvelope(storyFrame);
  if (env.isBlackout) return null;

  if (env.isLoopReset) {
    return {
      text: hookTitleOverride || HEADER_CUES[0].text,
      kind: "hook",
      opacity: env.loopResetOpacity,
    };
  }

  if (storyFrame >= TIMELINE.PUNCHLINE_TRIGGER - 10) {
    const fadeOut = interpolate(
      storyFrame,
      [TIMELINE.PUNCHLINE_TRIGGER - 10, TIMELINE.PUNCHLINE_TRIGGER],
      [1, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    if (fadeOut <= 0.01) return null;
    const last = HEADER_CUES[HEADER_CUES.length - 1];
    return { text: last.text, kind: last.kind, opacity: fadeOut * env.endStateExitOpacity };
  }

  const cue = HEADER_CUES.find(
    (c) => storyFrame >= c.startFrame && storyFrame < c.endFrame
  );
  if (!cue) return null;

  const text = cue.kind === "hook" && hookTitleOverride ? hookTitleOverride : cue.text;
  const fadeIn =
    cue.startFrame === 0
      ? 1
      : interpolate(storyFrame, [cue.startFrame, cue.startFrame + 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutCubic,
        });
  const fadeOut =
    cue.endFrame < TIMELINE.PUNCHLINE_TRIGGER
      ? interpolate(storyFrame, [cue.endFrame - 8, cue.endFrame], [1, 0], {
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

export function getActiveBubble(storyFrame: number): SpeechBubbleCue | null {
  const env = evaluateLoopEnvelope(storyFrame);
  if (env.isBlackout || env.isLoopReset) return null;
  return (
    SPEECH_CUES.find((c) => storyFrame >= c.startFrame && storyFrame <= c.endFrame) ??
    null
  );
}
