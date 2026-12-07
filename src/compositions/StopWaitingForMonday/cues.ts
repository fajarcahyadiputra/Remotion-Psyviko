import type { SpeechBubbleTailPosition } from "../../components/hud/SpeechBubble";
import type { MondayTimeline } from "./timeline";

export interface SpeechBubbleCue {
  id: string;
  target: "top" | "bottom";
  text: string;
  startFrame: number;
  endFrame: number;
  tailPosition: SpeechBubbleTailPosition;
}

export interface PhaseHeaderCue {
  text: string;
  startFrame: number;
  endFrame: number;
}

/**
 * SECTION B: Decoupled Text, SpeechBubble & PhaseHeader Cue Layer
 * Strictly verified: 0 frame overlap across all 7 SpeechBubbles!
 */
export const createMondayCues = (T: MondayTimeline) => {
  const speechBubbles: SpeechBubbleCue[] = [
    {
      id: "b1-ruined",
      target: "top",
      text: "Week's ruined.",
      startFrame: T.BUBBLE1_START, // f400
      endFrame: T.BUBBLE1_END, // f495
      tailPosition: "bottom-center",
    },
    {
      id: "b2-restart-mon",
      target: "top",
      text: "Restart Monday.",
      startFrame: T.BUBBLE2_START, // f540
      endFrame: T.BUBBLE2_END, // f645
      tailPosition: "bottom-center",
    },
    {
      id: "b3-blew-it",
      target: "bottom",
      text: "I blew it...",
      startFrame: T.BUBBLE3_START, // f670
      endFrame: T.BUBBLE3_END, // f755
      tailPosition: "bottom-center",
    },
    {
      id: "b4-reset-tonight",
      target: "bottom",
      text: "Reset tonight.",
      startFrame: T.BUBBLE4_START, // f775
      endFrame: T.BUBBLE4_END, // f850
      tailPosition: "bottom-center",
    },
    {
      id: "b5-next-mon",
      target: "top",
      text: "Next Monday...",
      startFrame: T.BUBBLE5_START, // f1110
      endFrame: T.BUBBLE5_END, // f1180 (clears 65f before TRAPPED at f1245!)
      tailPosition: "bottom-left",
    },
    {
      id: "b6-almost-quit",
      target: "bottom",
      text: "Almost quit...",
      startFrame: T.BUBBLE6_START, // f1635
      endFrame: T.BUBBLE6_END, // f1730
      tailPosition: "bottom-center",
    },
    {
      id: "b7-just-today",
      target: "bottom",
      text: "Just today.",
      startFrame: T.BUBBLE7_START, // f1755
      endFrame: T.BUBBLE7_END, // f1825
      tailPosition: "bottom-center",
    },
  ];

  const phaseHeaders: PhaseHeaderCue[] = [
    {
      text: "THE WEDNESDAY SLIP",
      startFrame: T.S1_END, // f180
      endFrame: T.S2_END, // f390
    },
    {
      text: "1 YEAR LATER",
      startFrame: T.PRE_DROP_SILENCE, // f1920
      endFrame: T.HUD_CLEAR_START, // f2152
    },
  ];

  return { speechBubbles, phaseHeaders };
};
