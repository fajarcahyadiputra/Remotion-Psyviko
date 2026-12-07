import { interpolate, spring } from "remotion";
import {
  STICKMAN_POSES,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
} from "../../components/stickman/StickmanRig";
import {
  applyCharacterLife,
  computeSpeakingCadence,
  transitionPoseWithCraft,
} from "../../lib/characterMotion";
import { easing } from "../../lib/timing";
import { getActiveSpeechBubble } from "./cues";
import {
  computeDayFloat,
  EPISODE_FPS,
  TIMELINE,
  type ReaderId,
} from "./timeline";

export type ReaderStatusTag = "" | "STOPPED" | "MASTERED" | "SKIMMED";

export interface ReaderState {
  id: ReaderId;
  booksFinished: number;
  /** Pages in current book (0..300) */
  currentPages: number;
  /** Total cumulative pages across 30 days */
  totalPages: number;
  /** Honest real-world knowledge retention percentage (0..100%) */
  knowledgePct: number;
  /** Visual glow intensity for Discipline's absorbed knowledge lightbulb (0..1) */
  knowledgeGlow: number;
  /** Forgotten-page / "?" wisp evaporation intensity for Obsession's shallow skimming (0..1) */
  skimEvaporateIntensity: number;
  statusTag: ReaderStatusTag;
  /** Focus opacity: 1.0 active, 0.44 dimmed non-focus, 1.0 in Act 1 & 6 */
  stationOpacity: number;
  /** Open vs closed desk book */
  bookMode: "open" | "closed";
  /** Continuous page-flip cycle phase (0..1) for active readers */
  pageFlipPhase: number;
  /** Desk lamp warm glow intensity (0 = off, 1 = full glow) */
  lampGlow: number;
  /** Physical compression (0..3px) when closing book or landing finished book onto stack */
  bookCompressionPx: number;
  /** Newly landed book drop progress (0..1) for top book in stack */
  topBookDropProgress: number;
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  headLookTarget: number;
  strainLevel: number;
  actionPulse: number;
  speakingIntensity: number;
}

export interface ThirtyDaysReadingSceneState {
  storyFrame: number;
  dayFloat: number;
  dayNumber: number;
  /** Deterministic TimeOfDayWindow progress (0 morning -> 0.5 dusk -> 1 night) */
  windowProgress: number;
  /** Discipline 30-minute desk timer fill (0..1) and formatted MM:SS */
  disciplineTimerProgress: number;
  disciplineTimerLabel: string;
  readers: Record<ReaderId, ReaderState>;
}

const bouncePulse = (frame: number, trigger: number, duration = 12): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI);
};

const impactCompress = (
  frame: number,
  trigger: number,
  duration = 16
): number => {
  const rel = frame - trigger;
  if (rel < 0 || rel > duration) return 0;
  return Math.sin((rel / duration) * Math.PI) * 3.0;
};

/** Procedural seated reading pose with periodic organic page-turn lift */
const makeReadingPose = (
  frame: number,
  basePose: StickmanPose,
  turnFreq: number,
  seed: number,
  speakingIntensity: number,
  energy: number
): { pose: StickmanPose; flipPhase: number } => {
  const rawCycle = ((frame * turnFreq + seed * 0.17) % 1 + 1) % 1;
  // Crisp page turn occurs during 0.78..0.98 of each cycle
  const turnLift =
    rawCycle > 0.78
      ? Math.sin(((rawCycle - 0.78) / 0.22) * Math.PI)
      : 0;
  const withTurn = transitionPoseWithCraft(
    basePose,
    STICKMAN_POSES.turnPage,
    turnLift * 0.65,
    { anticipation: 0, overshoot: 0 }
  );
  const alive = applyCharacterLife(withTurn, {
    frame,
    fps: EPISODE_FPS,
    seed,
    gesture: speakingIntensity > 0.05 ? "talk_calm" : "none",
    speakingIntensity,
    seated: true,
    energy,
  });
  return { pose: alive, flipPhase: turnLift };
};

export const computeThirtyDaysReadingScene = (
  rawFrame: number
): ThirtyDaysReadingSceneState => {
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const dayFloat = computeDayFloat(f);
  const dayNumber = Math.max(1, Math.min(30, Math.round(dayFloat)));

  // Active SpeechBubble lip-sync cadence
  const activeBubble = getActiveSpeechBubble(f);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame: f,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 19,
        pace: activeBubble.reader === "obsession" ? "fast" : "calm",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const getSpeak = (id: ReaderId) =>
    activeBubble?.reader === id ? speakCadence.speakingIntensity : 0;

  // =========================================================================
  // 1. WINDOW TIME-OF-DAY CYCLE (0 morning -> 0.5 dusk -> 1 night)
  // =========================================================================
  let windowProgress: number;
  if (f >= TIMELINE.act6Start) {
    // Act 6 Day 30 Wide Payoff: clean bright morning dawn across all 3 windows
    const settleT = interpolate(f, [TIMELINE.act6Start, TIMELINE.act6Start + 48], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: easing.easeOutCubic,
    });
    windowProgress = 0.85 * (1 - settleT) + 0.14 * settleT;
  } else if (f >= TIMELINE.act3BStart && f < TIMELINE.act4Start) {
    // Act 3B Obsession overdrive: visibly deep late-night reading (moon & stars!) -> dawn
    windowProgress = 0.5 + 0.48 * Math.sin(((f - TIMELINE.act3BStart) / 96) * Math.PI + 0.4);
  } else if (f >= TIMELINE.act5Start && f < TIMELINE.act6Start) {
    // Act 5 Day 30 late-night climax landing Book 9
    windowProgress = 0.86;
  } else if (f >= TIMELINE.act3AStart && f < TIMELINE.act3BStart) {
    // Act 3A Day 9 afternoon slump
    windowProgress = 0.42;
  } else {
    // Smooth living diurnal oscillation driven by dayFloat
    windowProgress = 0.5 - 0.44 * Math.cos((dayFloat - 1) * Math.PI * 0.9);
  }

  // =========================================================================
  // 2. STATION FOCUS OPACITY (Active = 1.0, Non-Focus = 0.44, All = 1.0 in Act 1 & 6)
  //    In Act 5, spotlight switches from Obsession (1392..1494) -> DISCIPLINE HERO (1494..1656)!
  // =========================================================================
  const computeStationOpacity = (id: ReaderId): number => {
    if (f < TIMELINE.act2Start || f >= TIMELINE.act6Start) return 1.0;
    const active: ReaderId =
      f < TIMELINE.act3AStart
        ? "discipline"
        : f < TIMELINE.act3BStart
          ? "motivation"
          : f < TIMELINE.act4Start
            ? "obsession"
            : f < TIMELINE.act5Start
              ? "discipline"
              : f < 1494
                ? "obsession"
                : "discipline";
    const transitions = [
      TIMELINE.act2Start,
      TIMELINE.act3AStart,
      TIMELINE.act3BStart,
      TIMELINE.act4Start,
      TIMELINE.act5Start,
      1494,
    ];
    const nearest = transitions.reduce((acc, s) => (f >= s ? s : acc), 0);
    const prev: ReaderId | "all" =
      nearest === TIMELINE.act2Start
        ? "all"
        : nearest === TIMELINE.act3AStart
          ? "discipline"
          : nearest === TIMELINE.act3BStart
            ? "motivation"
            : nearest === TIMELINE.act4Start
              ? "obsession"
              : nearest === TIMELINE.act5Start
                ? "discipline"
                : "obsession";
    const t = interpolate(f, [nearest, nearest + 28], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const fromOp = prev === "all" || prev === id ? 1.0 : 0.44;
    const toOp = active === id ? 1.0 : 0.44;
    return fromOp + (toOp - fromOp) * t;
  };

  // =========================================================================
  // 3. DESK 1 — MOTIVATION (Fast burst Day 1-4 -> 187/300 -> Quits Day 9!)
  // =========================================================================
  const motPages =
    f <= TIMELINE.act1End
      ? Math.round(
          interpolate(f, [0, TIMELINE.act1End], [0, 187], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easing.easeOutCubic,
          })
        )
      : 187;

  const motSpeak = getSpeak("motivation");
  const motClosed = f >= TIMELINE.motivationCloseBookFrame;
  const motComp = impactCompress(f, TIMELINE.motivationCloseBookFrame, 16);

  let motPose: StickmanPose;
  let motFlip = 0;
  let motExpr: StickmanExpression = "excited";
  let motIcon: StickmanHeadIcon = "none";
  let motLamp = 0.85;
  let motPulse = bouncePulse(f, TIMELINE.openBooksFrame, 10);

  if (f < 260) {
    // Early energetic burst faster than Discipline!
    const r = makeReadingPose(f, STICKMAN_POSES.sitReadIntense, 0.022, 7, motSpeak, 1.15);
    motPose = r.pose;
    motFlip = r.flipPhase;
    motExpr = "excited";
    motLamp = 0.88;
  } else if (f < TIMELINE.motivationCloseBookFrame) {
    // Losing steam Day 5..9: slows down, bored, fidgeting
    const slowT = interpolate(f, [260, TIMELINE.motivationCloseBookFrame], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.sitReadCalm,
      STICKMAN_POSES.slumpDesk,
      slowT * 0.45
    );
    motPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: slowT > 0.55 ? "fidget_impatient" : "none",
      seated: true,
      energy: 0.65,
    });
    motFlip = slowT < 0.4 ? Math.max(0, Math.sin(f * 0.04)) * 0.35 : 0;
    motExpr = slowT > 0.5 ? "tired" : "neutral";
    motIcon = slowT > 0.65 ? "sweat" : "none";
    motLamp = 0.65 - slowT * 0.35;
  } else {
    // Closes book at f=648 and slumps defeated over desk (slumpDesk!)
    const slumpT = interpolate(
      f,
      [TIMELINE.motivationCloseBookFrame, TIMELINE.motivationCloseBookFrame + 36],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.sitReadCalm,
      STICKMAN_POSES.slumpDesk,
      slumpT
    );
    motPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: motSpeak > 0.05 ? "talk_calm" : "wheeze_exhausted",
      speakingIntensity: motSpeak,
      seated: true,
      energy: 0.45,
    });
    motExpr = f < 780 ? "annoyed" : "tired";
    motIcon = f < 780 ? "sweat" : f < 1392 ? "sigh" : "zzz";
    motLamp = interpolate(
      f,
      [TIMELINE.motivationCloseBookFrame, TIMELINE.motivationStoppedFrame],
      [0.3, 0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    motPulse = Math.max(motPulse, bouncePulse(f, TIMELINE.motivationCloseBookFrame, 12));
  }

  // =========================================================================
  // 4. DESK 2 — DISCIPLINE (Steady 30 min/day -> 88/300 Day 9 -> 1 BOOK 300/300 Day 30)
  // =========================================================================
  let discTotalPages = 0;
  if (f <= TIMELINE.act1End) {
    discTotalPages = interpolate(f, [0, TIMELINE.act1End], [0, 40], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f <= TIMELINE.act2End) {
    discTotalPages = interpolate(
      f,
      [TIMELINE.act2Start, TIMELINE.act2End],
      [40, 88],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (f <= TIMELINE.act3AEnd) {
    discTotalPages = 88;
  } else if (f <= TIMELINE.act3BEnd) {
    discTotalPages = interpolate(
      f,
      [TIMELINE.act3BStart, TIMELINE.act3BEnd],
      [88, 180],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (f <= TIMELINE.disciplineBook1DoneFrame) {
    discTotalPages = interpolate(
      f,
      [TIMELINE.act4Start, TIMELINE.disciplineBook1DoneFrame],
      [180, 300],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else {
    discTotalPages = 300;
  }

  const discBooks = f >= TIMELINE.disciplineBook1DoneFrame ? 1 : 0;
  const discCurrentPages = Math.min(300, Math.round(discTotalPages));
  const discSpeak = getSpeak("discipline");
  const discDone = f >= TIMELINE.disciplineBook1DoneFrame;
  const discComp = impactCompress(f, TIMELINE.disciplineBook1DoneFrame, 16);

  // 30-Minute Desk Timer synced to hit 30:00 right at f=336 (and cleanly filled when done)
  let disciplineTimerProgress: number;
  if (discDone) {
    disciplineTimerProgress = 1.0;
  } else if (f <= TIMELINE.disciplineTimerDoneFrame) {
    disciplineTimerProgress = interpolate(
      f,
      [TIMELINE.act2Start - 40, TIMELINE.disciplineTimerDoneFrame],
      [0.18, 1.0],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (f < TIMELINE.disciplineTimerDoneFrame + 72) {
    disciplineTimerProgress = 1.0;
  } else {
    disciplineTimerProgress = ((f - TIMELINE.disciplineTimerDoneFrame) % 180) / 180;
  }
  const timerMins = Math.min(30, Math.round(disciplineTimerProgress * 30));
  const disciplineTimerLabel = `${String(timerMins).padStart(2, "0")}:00`;

  let discPose: StickmanPose;
  let discFlip = 0;
  let discExpr: StickmanExpression = "calm";
  let discIcon: StickmanHeadIcon = "none";
  let discPulse = Math.max(
    bouncePulse(f, TIMELINE.openBooksFrame, 10),
    bouncePulse(f, TIMELINE.disciplineBook1DoneFrame, 14)
  );

  if (discDone) {
    const closeT = interpolate(
      f,
      [TIMELINE.disciplineBook1DoneFrame, TIMELINE.disciplineBook1DoneFrame + 28],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easing.easeOutCubic }
    );
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.sitReadCalm,
      STICKMAN_POSES.closeBookNeat,
      closeT,
      { anticipation: 0.04, overshoot: 0.05 }
    );
    discPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 19,
      gesture: discSpeak > 0.05 ? "talk_calm" : "admire_nod",
      speakingIntensity: discSpeak,
      seated: true,
      energy: 0.78,
    });
    discExpr = "proud";
    discIcon = f < TIMELINE.act5Start ? "spark" : "none";
  } else {
    const r = makeReadingPose(f, STICKMAN_POSES.sitReadCalm, 0.013, 19, discSpeak, 0.85);
    discPose = r.pose;
    discFlip = r.flipPhase;
    discExpr = f >= TIMELINE.disciplineTimerDoneFrame && f < TIMELINE.act3AStart ? "warm" : "calm";
  }

  const discDrop =
    discBooks > 0
      ? spring({
          frame: Math.max(0, f - TIMELINE.disciplineBook1DoneFrame),
          fps: EPISODE_FPS,
          config: { damping: 14, stiffness: 210, mass: 0.85 },
        })
      : 0;

  // =========================================================================
  // 5. DESK 3 — OBSESSION (Relentless all-day -> 2 BOOKS 264/300 Day 9 -> 9 BOOKS 180/300 Day 30!)
  // =========================================================================
  let obsTotalPages = 0;
  if (f <= TIMELINE.obsessionBook1Frame) {
    obsTotalPages = interpolate(f, [0, TIMELINE.obsessionBook1Frame], [0, 300], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  } else if (f <= TIMELINE.act2End) {
    obsTotalPages = interpolate(
      f,
      [TIMELINE.obsessionBook1Frame, TIMELINE.act2End],
      [300, 864], // 2 BOOKS · 264/300 at Day 9!
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (f <= TIMELINE.act3AEnd) {
    obsTotalPages = 864; // Exact Day 9 iconic match: 2 BOOKS, 264/300
  } else if (f <= TIMELINE.obsessionStackBurstFrame) {
    obsTotalPages = interpolate(
      f,
      [TIMELINE.act3BStart, TIMELINE.obsessionStackBurstFrame],
      [864, 1500], // Hits Book 5 right at f=984!
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (f <= TIMELINE.act3BEnd) {
    obsTotalPages = interpolate(
      f,
      [TIMELINE.obsessionStackBurstFrame, TIMELINE.act3BEnd],
      [1500, 1710], // 5 BOOKS · 210/300 at Day 18
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else if (f < TIMELINE.obsessionBook9LandFrame) {
    obsTotalPages = interpolate(
      f,
      [TIMELINE.act4Start, TIMELINE.obsessionBook9LandFrame],
      [1710, 2698], // 8 BOOKS · 298/300 right before landing Book #9!
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  } else {
    // Book #9 lands at f=1440, immediately opens Book #10 -> 180/300 by Day 30!
    obsTotalPages = interpolate(
      f,
      [TIMELINE.obsessionBook9LandFrame, TIMELINE.act6Start],
      [2700, 2880], // 9 BOOKS · 180/300!
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
  }

  const obsBooks = Math.min(9, Math.floor(obsTotalPages / 300));
  const obsCurrentPages = Math.min(299, Math.round(obsTotalPages % 300));
  const obsSpeak = getSpeak("obsession");
  const obsComp = Math.max(
    impactCompress(f, TIMELINE.obsessionBook1Frame, 14),
    impactCompress(f, TIMELINE.obsessionStackBurstFrame, 16),
    impactCompress(f, TIMELINE.obsessionBook9LandFrame, 18)
  );
  const obsReading = makeReadingPose(
    f,
    STICKMAN_POSES.sitReadIntense,
    0.036,
    31,
    obsSpeak,
    1.3
  );
  const obsExpr: StickmanExpression =
    f >= TIMELINE.obsessionBook9LandFrame
      ? "confused"
      : f >= TIMELINE.act3BStart
        ? "strained"
        : "focused";
  const obsIcon: StickmanHeadIcon =
    f >= TIMELINE.obsessionBook9LandFrame
      ? "question"
      : f >= TIMELINE.obsessionStackBurstFrame && f < TIMELINE.act4Start
        ? "sweat"
        : "none";

  // Honest Real-World Knowledge Retention Curves (0..100%)
  const motKnowledge = Math.round(
    f < TIMELINE.act1End
      ? interpolate(f, [0, TIMELINE.act1End], [0, 26], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : interpolate(f, [TIMELINE.act1End, TIMELINE.motivationStoppedFrame], [26, 8], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
  );
  const discKnowledge = Math.round(
    interpolate(f, [0, TIMELINE.disciplineBook1DoneFrame], [0, 94], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const discKnowledgeGlow = interpolate(
    f,
    [TIMELINE.act2Start, TIMELINE.disciplineBook1DoneFrame],
    [0.18, 1.0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const obsKnowledge = Math.round(
    f < TIMELINE.act3BStart
      ? interpolate(f, [0, TIMELINE.act3BStart], [0, 22], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : interpolate(f, [TIMELINE.act3BStart, TIMELINE.obsessionBook9LandFrame], [22, 12], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
  );
  const obsSkimEvaporate = interpolate(
    f,
    [TIMELINE.act3BStart, TIMELINE.obsessionBook9LandFrame],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  const obsPulse = Math.max(
    bouncePulse(f, TIMELINE.openBooksFrame, 10),
    bouncePulse(f, TIMELINE.obsessionStackBurstFrame, 12),
    bouncePulse(f, TIMELINE.obsessionBook9LandFrame, 14)
  );

  // Smooth spring drop for the latest book landing onto Obsession's stack
  const lastObsMilestone =
    f >= TIMELINE.obsessionBook9LandFrame
      ? TIMELINE.obsessionBook9LandFrame
      : f >= TIMELINE.obsessionStackBurstFrame
        ? TIMELINE.obsessionStackBurstFrame
        : TIMELINE.obsessionBook1Frame;
  const obsDrop =
    obsBooks > 0
      ? spring({
          frame: Math.max(0, f - lastObsMilestone),
          fps: EPISODE_FPS,
          config: { damping: 13, stiffness: 220, mass: 0.8 },
        })
      : 0;

  // Apply conversational head nod + entry pop to active speaker
  const applySpeakBump = (r: ReaderState): ReaderState => {
    if (activeBubble?.reader !== r.id) return r;
    return {
      ...r,
      actionPulse: Math.max(r.actionPulse, speakCadence.entryPulse),
      pose: {
        ...r.pose,
        headTilt: r.pose.headTilt + speakCadence.headNodDeg * 0.6,
      },
    };
  };

  const readers: Record<ReaderId, ReaderState> = {
    motivation: applySpeakBump({
      id: "motivation",
      booksFinished: 0,
      currentPages: motPages,
      totalPages: motPages,
      knowledgePct: motKnowledge,
      knowledgeGlow: 0,
      skimEvaporateIntensity: 0,
      statusTag: f >= TIMELINE.motivationStoppedFrame ? "STOPPED" : "",
      stationOpacity: computeStationOpacity("motivation"),
      bookMode: motClosed ? "closed" : "open",
      pageFlipPhase: motFlip,
      lampGlow: motLamp,
      bookCompressionPx: motComp,
      topBookDropProgress: 1,
      pose: motPose,
      expression: motExpr,
      headIcon: motIcon,
      headLookTarget: motClosed ? 16 : 8,
      strainLevel: 0,
      actionPulse: motPulse,
      speakingIntensity: motSpeak,
    }),
    discipline: applySpeakBump({
      id: "discipline",
      booksFinished: discBooks,
      currentPages: discCurrentPages,
      totalPages: Math.round(discTotalPages),
      knowledgePct: discKnowledge,
      knowledgeGlow: discKnowledgeGlow,
      skimEvaporateIntensity: 0,
      statusTag: discDone ? "MASTERED" : "",
      stationOpacity: computeStationOpacity("discipline"),
      bookMode: discDone ? "closed" : "open",
      pageFlipPhase: discFlip,
      lampGlow: discDone ? 0.86 : 0.92,
      bookCompressionPx: discComp,
      topBookDropProgress: discDrop,
      pose: discPose,
      expression: discExpr,
      headIcon: discIcon,
      headLookTarget: discDone ? 2 : 10,
      strainLevel: 0,
      actionPulse: discPulse,
      speakingIntensity: discSpeak,
    }),
    obsession: applySpeakBump({
      id: "obsession",
      booksFinished: obsBooks,
      currentPages: obsCurrentPages,
      totalPages: Math.round(obsTotalPages),
      knowledgePct: obsKnowledge,
      knowledgeGlow: 0,
      skimEvaporateIntensity: obsSkimEvaporate,
      statusTag: f >= TIMELINE.obsessionBook9LandFrame ? "SKIMMED" : "",
      stationOpacity: computeStationOpacity("obsession"),
      bookMode: "open",
      pageFlipPhase: obsReading.flipPhase,
      lampGlow: 1.0,
      bookCompressionPx: obsComp,
      topBookDropProgress: obsDrop,
      pose: obsReading.pose,
      expression: obsExpr,
      headIcon: obsIcon,
      headLookTarget: 14,
      strainLevel: f >= TIMELINE.act3BStart && f < TIMELINE.act6Start ? 0.32 : 0,
      actionPulse: obsPulse,
      speakingIntensity: obsSpeak,
    }),
  };

  return {
    storyFrame: f,
    dayFloat,
    dayNumber,
    windowProgress,
    disciplineTimerProgress,
    disciplineTimerLabel,
    readers,
  };
};
