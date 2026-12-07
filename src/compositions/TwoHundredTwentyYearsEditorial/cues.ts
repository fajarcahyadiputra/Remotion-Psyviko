import {
  buildDialogueSfxEvents,
  type SfxEvent,
} from "../../components/audio/SoundEngine";
import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import { TIMELINE, VAULT_LAYOUT, type VaultPersonId } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  person: VaultPersonId;
  text: string;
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
  person: VaultPersonId | "all";
  text: string;
  triggerFrame: number;
  durationFrames: number;
  tone: "danger" | "success" | "info" | "warm" | "neutral";
  x: number;
  y: number;
}

/**
 * Exact 4 Dialogue Bubbles (<= 5 words each) synced to pleasant automatic SFX,
 * strictly non-overlapping with every MicroDelta and positioned cleanly in open
 * editorial gallery space above each character without touching vaults or HUD!
 */
export const SPEECH_BUBBLES: SpeechBubbleCue[] = [
  // Act 2 Station 3 (Investor — QA f450)
  {
    id: "investor-slow-now",
    person: "investor",
    text: "Slow now. Worth it later.",
    startFrame: 408,
    endFrame: 510,
    x: 682,
    y: 758,
    tailPosition: "bottom-right",
    fontSize: 21,
    sfxTone: "warm",
    sfxRate: 0.98,
  },
  // Act 3A Station 1 (Spender — QA f700)
  {
    id: "spender-treat",
    person: "spender",
    text: "I deserve a treat.",
    startFrame: 654,
    endFrame: 750,
    x: 274,
    y: 766,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 1.06,
  },
  // Act 3B Station 2 (Cash Saver — QA f930)
  {
    id: "saver-safe",
    person: "saver",
    text: "At least it's safe.",
    startFrame: 894,
    endFrame: 990,
    x: 520,
    y: 766,
    tailPosition: "bottom-center",
    fontSize: 22,
    sfxTone: "soft",
    sfxRate: 0.93,
  },
  // Act 4 Station 3 (Investor — QA f1260)
  {
    id: "investor-money-works",
    person: "investor",
    text: "Now the money works.",
    startFrame: 1218,
    endFrame: 1320,
    x: 690,
    y: 758,
    tailPosition: "bottom-right",
    fontSize: 22,
    sfxTone: "warm",
    sfxRate: 1.03,
  },
];

export const MICRO_DELTAS: MicroDeltaCue[] = [
  // Act 1 Simultaneous +$200/MO (QA f160)
  {
    id: "delta-all-200-spender",
    person: "spender",
    text: "+$200/MO",
    triggerFrame: TIMELINE.firstDepositFrame, // 132..186
    durationFrames: 54,
    tone: "info",
    x: VAULT_LAYOUT.stations.spender.vaultCenterX,
    y: 830,
  },
  {
    id: "delta-all-200-saver",
    person: "saver",
    text: "+$200/MO",
    triggerFrame: TIMELINE.firstDepositFrame,
    durationFrames: 54,
    tone: "info",
    x: VAULT_LAYOUT.stations.saver.vaultCenterX,
    y: 830,
  },
  {
    id: "delta-all-200-investor",
    person: "investor",
    text: "+$200/MO",
    triggerFrame: TIMELINE.firstDepositFrame,
    durationFrames: 54,
    tone: "info",
    x: VAULT_LAYOUT.stations.investor.vaultCenterX,
    y: 830,
  },
  // Act 2 Investor early deposit
  {
    id: "delta-investor-early",
    person: "investor",
    text: "+$200 INVESTED",
    triggerFrame: TIMELINE.investorEarlyDropFrame, // 336..390
    durationFrames: 54,
    tone: "success",
    x: VAULT_LAYOUT.stations.investor.vaultCenterX,
    y: 830,
  },
  // Act 3A Spender spending & empty vault
  {
    id: "delta-spender-spent",
    person: "spender",
    text: "-$200 SPENT",
    triggerFrame: 594, // 594..648
    durationFrames: 54,
    tone: "danger",
    x: VAULT_LAYOUT.stations.spender.vaultCenterX,
    y: 832,
  },
  {
    id: "delta-spender-zero",
    person: "spender",
    text: "VAULT: $0",
    triggerFrame: TIMELINE.spenderEmptyTapFrame, // 756..810
    durationFrames: 54,
    tone: "danger",
    x: VAULT_LAYOUT.stations.spender.vaultCenterX,
    y: 1090,
  },
  // Act 3B Cash Saver inflation erosion
  {
    id: "delta-saver-inflation",
    person: "saver",
    text: "-3%/YR INFLATION",
    triggerFrame: 834, // 834..888
    durationFrames: 54,
    tone: "danger",
    x: VAULT_LAYOUT.stations.saver.vaultCenterX,
    y: 1060,
  },
  // Act 4 Investor compounding surge
  {
    id: "delta-investor-growth",
    person: "investor",
    text: "+$12,400 GROWTH",
    triggerFrame: TIMELINE.investorGrowthSurgeFrame, // 1140..1194
    durationFrames: 54,
    tone: "success",
    x: VAULT_LAYOUT.stations.investor.vaultCenterX,
    y: 830,
  },
  // Act 5 Year 20 Breakthrough
  {
    id: "delta-investor-152k",
    person: "investor",
    text: "$152,000!",
    triggerFrame: TIMELINE.vaultBurstFrame, // 1440..1494
    durationFrames: 54,
    tone: "success",
    x: VAULT_LAYOUT.stations.investor.vaultCenterX,
    y: 785,
  },
];

export const COMPOUND_WIN_STAMP_CUE = {
  text: "COMPOUND WIN",
  subLabel: "3.2X MORE WEALTH",
  triggerFrame: TIMELINE.compoundWinStampFrame, // 1536
  x: 492,
  y: 716,
  rotationDeg: -3,
} as const;

export const DIALOGUE_BUBBLE_SFX_EVENTS: SfxEvent[] = buildDialogueSfxEvents(
  SPEECH_BUBBLES.map((b) => ({
    startFrame: b.startFrame,
    tone: b.sfxTone,
    speakerKey: b.person,
    playbackRate: b.sfxRate,
    volume: b.sfxTone === "warm" ? 0.56 : 0.52,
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
        `[TwoHundredTwentyYearsEditorial] SpeechBubble overlap: "${prev.id}" (${prev.startFrame}-${prev.endFrame}) overlaps "${curr.id}" (${curr.startFrame}-${curr.endFrame})`
      );
    }
  }
  for (const d of deltas) {
    const dEnd = d.triggerFrame + d.durationFrames;
    for (const b of sorted) {
      if (d.triggerFrame <= b.endFrame && dEnd >= b.startFrame) {
        throw new Error(
          `[TwoHundredTwentyYearsEditorial] MicroDelta "${d.id}" (${d.triggerFrame}-${dEnd}) overlaps SpeechBubble "${b.id}" (${b.startFrame}-${b.endFrame})`
        );
      }
    }
  }
};

assertZeroBubbleOverlap(SPEECH_BUBBLES, MICRO_DELTAS);
