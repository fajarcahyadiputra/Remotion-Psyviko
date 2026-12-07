import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import type { ThemeTone } from "../../lib/themes";
import { RAIL_LAYOUT, TIMELINE, type LaneId } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  speaker: LaneId;
  text: string;
  startFrame: number;
  endFrame: number;
  x: number;
  y: number;
  tailPosition: SpeechBubbleTailPosition;
  tone: "soft" | "warm";
}

export interface MicroDeltaCue {
  id: string;
  lane: LaneId;
  text: string;
  triggerFrame: number;
  durationFrames: number;
  x: number;
  y: number;
  tone: ThemeTone;
}

/** 4 Conversational SpeechBubbles strictly non-overlapping in time & cleanly clear of HUD/carts */
export const SPEECH_BUBBLES: readonly SpeechBubbleCue[] = [
  {
    id: "motivation-hype",
    speaker: "motivation",
    text: "Feeling unstoppable today!",
    startFrame: 330,
    endFrame: 426,
    x: 472,
    y: RAIL_LAYOUT.lanes.motivation.cardTopY + 62,
    tailPosition: "bottom-left",
    tone: "soft",
  },
  {
    id: "overthinking-ready",
    speaker: "overthinking",
    text: "Almost ready to start.",
    startFrame: 630,
    endFrame: 726,
    x: 416,
    y: RAIL_LAYOUT.lanes.overthinking.cardTopY + 60,
    tailPosition: "bottom-left",
    tone: "soft",
  },
  {
    id: "obsession-harder",
    speaker: "obsession",
    text: "No rest. Push harder!",
    startFrame: 870,
    endFrame: 966,
    x: 530,
    y: RAIL_LAYOUT.lanes.obsession.cardTopY + 60,
    tailPosition: "bottom-left",
    tone: "soft",
  },
  {
    id: "discipline-moving",
    speaker: "discipline",
    text: "Just keep moving.",
    startFrame: 1200,
    endFrame: 1296,
    x: 565,
    y: RAIL_LAYOUT.lanes.discipline.cardTopY + 56,
    tailPosition: "bottom-left",
    tone: "warm",
  },
];

/** 6 Precision Micro-Delta Telemetry Popups cleanly clear of characters, carts, and bubbles */
export const MICRO_DELTAS: readonly MicroDeltaCue[] = [
  {
    id: "delta-fast",
    lane: "motivation",
    text: "+20m FAST",
    triggerFrame: 210,
    durationFrames: 54,
    x: 445,
    y: RAIL_LAYOUT.lanes.motivation.cardTopY + 86,
    tone: "warm",
  },
  {
    id: "delta-hype-zero",
    lane: "motivation",
    text: "HYPE: 0%",
    triggerFrame: 450,
    durationFrames: 54,
    x: 380,
    y: RAIL_LAYOUT.lanes.motivation.cardTopY + 86,
    tone: "danger",
  },
  {
    id: "delta-zero-m",
    lane: "overthinking",
    text: "0.0m",
    triggerFrame: 740,
    durationFrames: 54,
    x: 350,
    y: RAIL_LAYOUT.lanes.overthinking.cardTopY + 94,
    tone: "neutral",
  },
  {
    id: "delta-overheat",
    lane: "obsession",
    text: "OVERHEAT!",
    triggerFrame: 1010,
    durationFrames: 54,
    x: 645,
    y: RAIL_LAYOUT.lanes.obsession.cardTopY + 82,
    tone: "danger",
  },
  {
    id: "delta-steady",
    lane: "discipline",
    text: "+10m STEADY",
    triggerFrame: 1320,
    durationFrames: 54,
    x: 680,
    y: RAIL_LAYOUT.lanes.discipline.cardTopY + 82,
    tone: "success",
  },
  {
    id: "delta-finish",
    lane: "discipline",
    text: "100m DONE!",
    triggerFrame: 1470,
    durationFrames: 54,
    x: 740,
    y: RAIL_LAYOUT.lanes.discipline.cardTopY + 80,
    tone: "success",
  },
];

/** Earned WINNER stamp positioned cleanly in empty left-center of Lane 2 (zero overlap!) */
export const WINNER_STAMP_CUE = {
  text: "WINNER",
  subLabel: "STEADY ALWAYS FINISHES",
  triggerFrame: TIMELINE.winnerStampFrame, // 1545
  x: 158,
  y: RAIL_LAYOUT.lanes.discipline.cardTopY + 114,
  rotationDeg: -4,
} as const;

export const getActiveSpeechBubble = (
  frame: number
): SpeechBubbleCue | undefined =>
  SPEECH_BUBBLES.find((b) => frame >= b.startFrame && frame <= b.endFrame);

/** Runtime guard guaranteeing zero temporal overlap among speech bubbles or micro-deltas */
export const assertZeroBubbleOverlap = (
  bubbles: readonly SpeechBubbleCue[] = SPEECH_BUBBLES,
  deltas: readonly MicroDeltaCue[] = MICRO_DELTAS
): void => {
  for (let i = 0; i < bubbles.length; i++) {
    for (let j = i + 1; j < bubbles.length; j++) {
      const a = bubbles[i];
      const b = bubbles[j];
      if (a.startFrame < b.endFrame && b.startFrame < a.endFrame) {
        throw new Error(
          `[MindsetRailRaceShort] Overlapping SpeechBubbles: ${a.id} & ${b.id}`
        );
      }
    }
    for (const d of deltas) {
      const dEnd = d.triggerFrame + d.durationFrames;
      if (bubbles[i].startFrame < dEnd && d.triggerFrame < bubbles[i].endFrame) {
        throw new Error(
          `[MindsetRailRaceShort] Bubble ${bubbles[i].id} overlaps MicroDelta ${d.id}`
        );
      }
    }
  }
};

assertZeroBubbleOverlap();

/** Pleasant stereo UI pop SFX synced automatically to every SpeechBubble startFrame */
export const DIALOGUE_BUBBLE_SFX_EVENTS: SfxEvent[] = buildDialogueSfxEvents(
  SPEECH_BUBBLES.map((b) => ({
    startFrame: b.startFrame,
    speaker: b.speaker,
    tone: b.tone,
  }))
);
