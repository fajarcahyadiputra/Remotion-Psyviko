import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { BLUEPRINT_LAYOUT, TIMELINE, type MinerId } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  lane: MinerId;
  text: string;
  /** Optional cinematic split-color header style (e.g. "FASTER." cyan + "FASTER." red!) */
  cinematicHeadline?: { left: string; right: string };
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
  lane: MinerId;
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info" | "neutral";
  x: number;
  y: number;
}

/**
 * Exact 4 Dialogue/Callout Cues synced to automatic pleasant SFX
 * (zero overlap with each other or MicroDeltas!).
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Act 2 Lane 4 (Talent — QA f450)
  {
    id: "talent-one-gem",
    lane: "talent",
    text: "One gem is enough.",
    startFrame: 420,
    endFrame: 528,
    x: 468,
    y: BLUEPRINT_LAYOUT.lanes.talent.ceilingY + 12,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 1.04,
  },
  // Act 3A Lane 2 (Motivation — QA f690)
  {
    id: "motivation-unstoppable",
    lane: "motivation",
    text: "I feel unstoppable!",
    startFrame: 618,
    endFrame: 714,
    x: 470,
    y: BLUEPRINT_LAYOUT.lanes.motivation.ceilingY + 26,
    tailPosition: "bottom-left",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 1.08,
  },
  // Act 3B Lane 3 (Obsession — iconic "FASTER. FASTER." reference callout!)
  {
    id: "obsession-faster",
    lane: "obsession",
    text: "FASTER. FASTER.",
    cinematicHeadline: { left: "FASTER.", right: "FASTER." },
    startFrame: 858,
    endFrame: 954,
    x: 460,
    y: BLUEPRINT_LAYOUT.lanes.obsession.cardTopY + 18,
    tailPosition: "bottom-left",
    fontSize: 34,
    sfxTone: "soft",
    sfxRate: 1.12,
  },
  // Act 4 Lane 1 (Discipline — QA f1240)
  {
    id: "discipline-steady",
    lane: "discipline",
    text: "Steady. Every single day.",
    startFrame: 1200,
    endFrame: 1308,
    x: 332,
    y: BLUEPRINT_LAYOUT.lanes.discipline.ceilingY + 16,
    tailPosition: "bottom-right",
    fontSize: 21,
    sfxTone: "warm",
    sfxRate: 0.96,
  },
];

export const MICRO_DELTAS: MicroDeltaCue[] = [
  {
    id: "delta-talent-gem",
    lane: "talent",
    text: "+1 GEM",
    triggerFrame: 360,
    durationFrames: 54,
    tone: "info",
    x: 325,
    y: BLUEPRINT_LAYOUT.lanes.talent.groundY - 145,
  },
  {
    id: "delta-motivation-empty",
    lane: "motivation",
    text: "ENERGY: 0%",
    triggerFrame: 720,
    durationFrames: 54,
    tone: "danger",
    x: 525,
    y: BLUEPRINT_LAYOUT.lanes.motivation.groundY - 155,
  },
  {
    id: "delta-obsession-supports",
    lane: "obsession",
    text: "NO SUPPORTS!",
    triggerFrame: 960,
    durationFrames: 54,
    tone: "danger",
    x: 355,
    y: BLUEPRINT_LAYOUT.lanes.obsession.ceilingY + 60,
  },
  {
    id: "delta-discipline-beam",
    lane: "discipline",
    text: "+10m · BEAM SET",
    triggerFrame: 1140,
    durationFrames: 54,
    tone: "info",
    x: 490,
    y: BLUEPRINT_LAYOUT.lanes.discipline.ceilingY + 52,
  },
  {
    id: "delta-discipline-100m",
    lane: "discipline",
    text: "100m REACHED!",
    triggerFrame: 1440,
    durationFrames: 54,
    tone: "info",
    x: 455,
    y: BLUEPRINT_LAYOUT.lanes.discipline.ceilingY + 86,
  },
];

export const FIRST_TO_FINISH_STAMP_CUE = {
  text: "FIRST TO FINISH",
  subLabel: "BUILT TO LAST",
  triggerFrame: TIMELINE.firstToFinishStampFrame, // 1536
  x: 195,
  y: 382,
  rotationDeg: -4,
} as const;

export const DIALOGUE_BUBBLE_SFX_EVENTS: SfxEvent[] = buildDialogueSfxEvents(
  SPEECH_BUBBLES.map((b) => ({
    startFrame: b.startFrame,
    tone: b.sfxTone,
    speakerKey: b.lane,
    playbackRate: b.sfxRate,
    volume: b.sfxTone === "warm" ? 0.54 : 0.5,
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
        `[FourMinersBlueprint] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[FourMinersBlueprint] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);
