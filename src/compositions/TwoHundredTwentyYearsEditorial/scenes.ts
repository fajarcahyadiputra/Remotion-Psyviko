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
import { getActiveSpeechBubble } from "./cues";
import {
  computeYearFloat,
  dollarsToStackHeight,
  EPISODE_FPS,
  TIMELINE,
  type VaultPersonId,
} from "./timeline";

export interface VaultStationState {
  id: VaultPersonId;
  /** Honest displayed wealth value ($0, $35,700 real, $152,000 compounded) */
  displayDollars: number;
  /** Nominal cumulative contribution ($200/mo x months -> $48,000 by Year 20) */
  nominalContributed: number;
  /** Physical cash stack height inside glass vault in px */
  stackHeightPx: number;
  /** Nominal dashed reference line height (used by Cash Saver to expose inflation gap!) */
  nominalLineHeightPx: number;
  /** Sub-label beneath HUD dollar counter */
  metricSubLabel: string;
  /** Focus opacity: 1.0 active, 0.44 dimmed non-focus, 1.0 in Act 1 & 6 */
  stationOpacity: number;
  /** Tactile compression on stack/boxes when impact lands (0..3px) */
  compressionPx: number;
  /** Show $200 cash bill drop animation in hand / into slot (0..1) */
  billDropProgress: number;
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  headLookTarget: number;
  strainLevel: number;
  actionPulse: number;
  speakingIntensity: number;
  /** Hold iced coffee cup in front hand (Spender) */
  holdCoffee: boolean;
}

export interface TwoHundredTwentyYearsSceneState {
  storyFrame: number;
  yearFloat: number;
  yearNumber: number;
  /** TimeOfDayWindow seasonal/time progress (0 morning -> 0.5 golden -> 1 evening) */
  windowProgress: number;
  /** Number of empty delivery boxes piled behind Spender (0..8) */
  spenderBoxCount: number;
  /** Inflation particle erosion intensity on Cash Saver (0..1) */
  saverInflationIntensity: number;
  /** Continuous deterministic gear angle (deg) accelerating with compounding */
  investorGearAngleDeg: number;
  /** Glass lid burst progress (0 closed -> 1 sprung open at f=1440!) */
  investorLidBurst: number;
  stations: Record<VaultPersonId, VaultStationState>;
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

/** Real compounding formula for $200/mo at ~10% APR -> $152,000 at Year 20 */
const computeInvestorDollars = (yearFloat: number): number => {
  const t = Math.max(0, Math.min(20, yearFloat));
  // Smooth calibrated curve matching exact milestones: Y1=$2.4K, Y3=$8.3K, Y5=$15.5K, Y10=$41K, Y15=$83K, Y17=$104K, Y20=$152K
  const r = 0.1;
  const n = t * 12;
  const rm = r / 12;
  const fv = 200 * ((Math.pow(1 + rm, n) - 1) / rm);
  return Math.round(fv);
};

/** Real purchasing power of $200/mo cash eroded by -3%/yr inflation -> $35,700 at Year 20 */
const computeSaverRealDollars = (yearFloat: number): number => {
  const t = Math.max(0, Math.min(20, yearFloat));
  const nominal = t * 2400;
  // Smooth real-value erosion matching ~$6.9K at Y3, ~$28.5K at Y15, $35,700 at Y20
  const realFactor = Math.pow(0.97, t * 0.485);
  return Math.round(nominal * realFactor);
};

export const computeTwoHundredScene = (
  rawFrame: number
): TwoHundredTwentyYearsSceneState => {
  const f =
    rawFrame >= TIMELINE.loopFadeInStart
      ? Math.max(0, rawFrame - TIMELINE.loopFadeInStart)
      : rawFrame;

  const yearFloat = computeYearFloat(f);
  const yearNumber = Math.max(1, Math.min(20, Math.round(yearFloat)));
  const nominalContributed = Math.round(
    interpolate(yearFloat, [1, 20], [200, 48000], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // Active SpeechBubble lip-sync cadence
  const activeBubble = getActiveSpeechBubble(f);
  const speakCadence = activeBubble
    ? computeSpeakingCadence({
        frame: f,
        startFrame: activeBubble.startFrame,
        endFrame: activeBubble.endFrame,
        seed: activeBubble.startFrame % 17,
        pace: activeBubble.person === "spender" ? "fast" : "calm",
      })
    : { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };

  const getSpeak = (id: VaultPersonId) =>
    activeBubble?.person === id ? speakCadence.speakingIntensity : 0;

  // =========================================================================
  // 1. WINDOW SEASONAL / YEAR LIGHT CYCLE (bright clean daylight on Year 1 & Year 20)
  // =========================================================================
  let windowProgress: number;
  if (f >= TIMELINE.act6Start) {
    windowProgress = 0.14;
  } else {
    windowProgress = 0.36 - 0.28 * Math.cos((yearFloat - 1) * 0.65);
  }

  // =========================================================================
  // 2. STATION FOCUS OPACITY (Active = 1.0, Non-Focus = 0.44, All = 1.0 in Act 1 & 6)
  // =========================================================================
  const computeStationOpacity = (id: VaultPersonId): number => {
    if (f < TIMELINE.act2Start || f >= TIMELINE.act6Start) return 1.0;
    const active: VaultPersonId =
      f < TIMELINE.act3AStart
        ? "investor"
        : f < TIMELINE.act3BStart
          ? "spender"
          : f < TIMELINE.act4Start
            ? "saver"
            : "investor";
    const transitions = [
      TIMELINE.act2Start,
      TIMELINE.act3AStart,
      TIMELINE.act3BStart,
      TIMELINE.act4Start,
    ];
    const nearest = transitions.reduce((acc, s) => (f >= s ? s : acc), 0);
    const prev: VaultPersonId | "all" =
      nearest === TIMELINE.act2Start
        ? "all"
        : nearest === TIMELINE.act3AStart
          ? "investor"
          : nearest === TIMELINE.act3BStart
            ? "spender"
            : "saver";
    const t = interpolate(f, [nearest, nearest + 28], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const fromOp = prev === "all" || prev === id ? 1.0 : 0.44;
    const toOp = active === id ? 1.0 : 0.44;
    return fromOp + (toOp - fromOp) * t;
  };

  // =========================================================================
  // 3. STATION 1 — SPENDER ($0 vault, growing empty delivery boxes + iced coffee)
  // =========================================================================
  const spenderBoxCount = Math.min(
    8,
    Math.floor(
      interpolate(f, [132, TIMELINE.act5End], [1, 8.2], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    )
  );
  const spSpeak = getSpeak("spender");
  const spComp = impactCompress(f, TIMELINE.spenderBoxDropFrame, 16);
  const spBillDrop =
    f >= TIMELINE.firstDepositFrame - 12 && f <= TIMELINE.firstDepositFrame + 28
      ? interpolate(
          f,
          [TIMELINE.firstDepositFrame - 12, TIMELINE.firstDepositFrame + 28],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

  let spPose: StickmanPose;
  let spExpr: StickmanExpression = "warm";
  let spIcon: StickmanHeadIcon = "none";
  let spHoldCoffee = true;
  let spPulse = Math.max(
    bouncePulse(f, TIMELINE.spenderBoxDropFrame, 12),
    bouncePulse(f, TIMELINE.spenderEmptyTapFrame, 12)
  );

  if (f < TIMELINE.spenderEmptyTapFrame) {
    spPose = applyCharacterLife(STICKMAN_POSES.holdCoffeeBox, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: spSpeak > 0.05 ? "talk_enthusiastic" : "none",
      speakingIntensity: spSpeak,
      energy: 1.0,
      weightShift: 0.55,
      lockFrontArm: true,
    });
    spExpr = f >= TIMELINE.act3AStart ? "smug" : "excited";
  } else {
    // Taps empty $0 glass vault -> awkward regret & sweat!
    const tapT = interpolate(
      f,
      [TIMELINE.spenderEmptyTapFrame, TIMELINE.spenderEmptyTapFrame + 26],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.holdCoffeeBox,
      STICKMAN_POSES.worryShrink,
      tapT
    );
    spPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 7,
      gesture: "fidget_impatient",
      energy: 0.72,
      weightShift: 0.45,
    });
    spExpr = f >= TIMELINE.act6Start ? "sad" : "confused";
    spIcon = f < TIMELINE.act4Start ? "sweat" : "sigh";
    spHoldCoffee = false;
  }

  // =========================================================================
  // 4. STATION 2 — CASH SAVER ($48,000 nominal eroded to $35,700 REAL by -3%/yr!)
  // =========================================================================
  const saverRealDollars =
    f < TIMELINE.firstDepositFrame
      ? 200
      : f >= TIMELINE.vaultBurstFrame
        ? 35700
        : computeSaverRealDollars(yearFloat);
  const svSpeak = getSpeak("saver");
  const svComp = impactCompress(f, TIMELINE.firstDepositFrame, 14);
  const svBillDrop =
    f >= TIMELINE.firstDepositFrame - 12 && f <= TIMELINE.firstDepositFrame + 28
      ? interpolate(
          f,
          [TIMELINE.firstDepositFrame - 12, TIMELINE.firstDepositFrame + 28],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;
  const saverInflationIntensity = interpolate(
    f,
    [TIMELINE.act3AEnd - 60, TIMELINE.saverInflationErodeFrame + 36],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  let svPose: StickmanPose;
  let svExpr: StickmanExpression = "calm";
  let svIcon: StickmanHeadIcon = "none";
  let svPulse = Math.max(
    bouncePulse(f, TIMELINE.firstDepositFrame, 10),
    bouncePulse(f, TIMELINE.saverInflationErodeFrame, 12)
  );

  if (f < TIMELINE.act3BStart) {
    const dropCycle = Math.max(0, Math.sin(f * 0.05));
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.watchProud,
      STICKMAN_POSES.dropBill,
      dropCycle * 0.55
    );
    svPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 19,
      energy: 0.85,
      weightShift: 0.45,
    });
    svExpr = "calm";
  } else {
    // Watching -3%/yr inflation shrink real purchasing power!
    const worryT = interpolate(
      f,
      [TIMELINE.act3BStart, TIMELINE.act3BStart + 36],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.dropBill,
      STICKMAN_POSES.worryShrink,
      worryT
    );
    svPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 19,
      gesture: svSpeak > 0.05 ? "talk_calm" : "listen_skeptical",
      speakingIntensity: svSpeak,
      energy: 0.78,
      weightShift: 0.45,
    });
    svExpr = f < TIMELINE.act4Start ? "confused" : "tired";
    svIcon =
      f >= TIMELINE.saverInflationErodeFrame && f < TIMELINE.act4Start
        ? "exclamation"
        : "none";
  }

  // =========================================================================
  // 5. STATION 3 — INVESTOR (Slow early gears -> $152,000 bursting glass lid!)
  // =========================================================================
  const investorDollars =
    f < TIMELINE.firstDepositFrame
      ? 200
      : f >= TIMELINE.vaultBurstFrame
        ? 152000
        : computeInvestorDollars(yearFloat);
  const invSpeak = getSpeak("investor");
  const invComp = Math.max(
    impactCompress(f, TIMELINE.investorEarlyDropFrame, 14),
    impactCompress(f, TIMELINE.investorGrowthSurgeFrame, 14)
  );
  const invBillDrop =
    (f >= TIMELINE.firstDepositFrame - 12 && f <= TIMELINE.firstDepositFrame + 28) ||
    (f >= TIMELINE.investorEarlyDropFrame - 12 &&
      f <= TIMELINE.investorEarlyDropFrame + 28)
      ? interpolate(
          f < 250
            ? f - (TIMELINE.firstDepositFrame - 12)
            : f - (TIMELINE.investorEarlyDropFrame - 12),
          [0, 40],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

  // Deterministic compounding gear angle (accelerates smoothly from Year 5 -> Year 20!)
  const investorGearAngleDeg =
    f * 0.8 +
    Math.pow(Math.max(0, (f - TIMELINE.act3BStart) / 60), 1.75) * 18;

  // Spring lid pop right at f=1440 (Year 20 $152,000 breakthrough!)
  const investorLidBurst =
    f >= TIMELINE.vaultBurstFrame
      ? spring({
          frame: f - TIMELINE.vaultBurstFrame,
          fps: EPISODE_FPS,
          config: { damping: 12, stiffness: 210, mass: 0.85 },
        })
      : 0;

  let invPose: StickmanPose;
  let invExpr: StickmanExpression = "focused";
  let invIcon: StickmanHeadIcon = "none";
  let invPulse = Math.max(
    bouncePulse(f, TIMELINE.investorEarlyDropFrame, 12),
    bouncePulse(f, TIMELINE.investorGrowthSurgeFrame, 12),
    bouncePulse(f, TIMELINE.vaultBurstFrame, 16)
  );

  if (f < TIMELINE.act2Start + 90) {
    // Early disciplined $200 drops
    const dropLift =
      invBillDrop > 0.05 && invBillDrop < 0.85
        ? Math.sin(invBillDrop * Math.PI)
        : 0.3;
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.watchProud,
      STICKMAN_POSES.dropBill,
      dropLift
    );
    invPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 31,
      gesture: invSpeak > 0.05 ? "talk_calm" : "none",
      speakingIntensity: invSpeak,
      energy: 0.88,
      weightShift: 0.45,
    });
    invExpr = "calm";
  } else {
    // Calm confident observation -> proud smile as compounding explodes!
    const proudT = interpolate(
      f,
      [TIMELINE.act4Start, TIMELINE.vaultBurstFrame],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const base = transitionPoseWithCraft(
      STICKMAN_POSES.watchProud,
      STICKMAN_POSES.victoryStand,
      proudT * 0.65
    );
    invPose = applyCharacterLife(base, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 31,
      gesture:
        invSpeak > 0.05
          ? "talk_calm"
          : f >= TIMELINE.vaultBurstFrame
            ? "calm_present"
            : "admire_nod",
      speakingIntensity: invSpeak,
      energy: 0.86,
      weightShift: 0.45,
    });
    invExpr =
      f >= TIMELINE.vaultBurstFrame
        ? "proud"
        : f >= TIMELINE.act4Start
          ? "warm"
          : "calm";
    invIcon =
      (f >= TIMELINE.investorGrowthSurgeFrame && f < TIMELINE.act5Start) ||
      (f >= TIMELINE.vaultBurstFrame && f < TIMELINE.compoundWinStampFrame)
        ? "spark"
        : "none";
  }

  // Apply conversational head nod + entry pop to active speaker
  const applySpeakBump = (s: VaultStationState): VaultStationState => {
    if (activeBubble?.person !== s.id) return s;
    return {
      ...s,
      actionPulse: Math.max(s.actionPulse, speakCadence.entryPulse),
      pose: {
        ...s.pose,
        headTilt: s.pose.headTilt + speakCadence.headNodDeg * 0.65,
      },
    };
  };

  const stations: Record<VaultPersonId, VaultStationState> = {
    spender: applySpeakBump({
      id: "spender",
      displayDollars: 0,
      nominalContributed,
      stackHeightPx: 0,
      nominalLineHeightPx: 0,
      metricSubLabel: `SPENT $${nominalContributed.toLocaleString("en-US")}`,
      stationOpacity: computeStationOpacity("spender"),
      compressionPx: spComp,
      billDropProgress: spBillDrop,
      pose: spPose,
      expression: spExpr,
      headIcon: spIcon,
      headLookTarget: -8,
      strainLevel: 0,
      actionPulse: spPulse,
      speakingIntensity: spSpeak,
      holdCoffee: spHoldCoffee,
    }),
    saver: applySpeakBump({
      id: "saver",
      displayDollars: saverRealDollars,
      nominalContributed,
      stackHeightPx: dollarsToStackHeight(saverRealDollars),
      nominalLineHeightPx: dollarsToStackHeight(nominalContributed),
      metricSubLabel: "REAL VALUE",
      stationOpacity: computeStationOpacity("saver"),
      compressionPx: svComp,
      billDropProgress: svBillDrop,
      pose: svPose,
      expression: svExpr,
      headIcon: svIcon,
      headLookTarget: -10,
      strainLevel: 0,
      actionPulse: svPulse,
      speakingIntensity: svSpeak,
      holdCoffee: false,
    }),
    investor: applySpeakBump({
      id: "investor",
      displayDollars: investorDollars,
      nominalContributed,
      stackHeightPx: dollarsToStackHeight(investorDollars) + investorLidBurst * 26,
      nominalLineHeightPx: 0,
      metricSubLabel: "COMPOUNDED",
      stationOpacity: computeStationOpacity("investor"),
      compressionPx: invComp,
      billDropProgress: invBillDrop,
      pose: invPose,
      expression: invExpr,
      headIcon: invIcon,
      headLookTarget: f >= TIMELINE.act4Start ? -14 : -10,
      strainLevel: 0,
      actionPulse: invPulse,
      speakingIntensity: invSpeak,
      holdCoffee: false,
    }),
  };

  return {
    storyFrame: f,
    yearFloat,
    yearNumber,
    windowProgress,
    spenderBoxCount,
    saverInflationIntensity,
    investorGearAngleDeg,
    investorLidBurst,
    stations,
  };
};
