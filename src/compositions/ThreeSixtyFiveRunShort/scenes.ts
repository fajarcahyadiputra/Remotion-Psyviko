import { Easing, interpolate } from "remotion";
import {
  clampAnatomicalPose,
  computeStickmanJoints,
  interpolatePose,
  STICKMAN_POSES,
  type Point2D,
  type StickmanExpression,
  type StickmanHeadIcon,
  type StickmanPose,
} from "../../components/stickman/StickmanRig";
import {
  applyCharacterLife,
  computeSpeakingCadence,
  transitionPoseWithCraft,
} from "../../lib/characterMotion";
import { SPEECH_BUBBLES } from "./cues";
import {
  EPISODE_FPS,
  getDayPhase,
  getMiles,
  RUN_LAYOUT,
  TIMELINE,
  TRACK_ORDER,
  type DayPhaseInfo,
  type TrackId,
} from "./timeline";

export type WeatherMode = "clear" | "rain" | "blizzard";

export interface TrackSceneState {
  id: TrackId;
  miles: number;
  scrollPx: number;
  speed: number;
  trackOpacity: number;
  /** Warm streetlamp glow intensity (dims out on Track 1 after Motivation quits!) */
  lampGlow: number;
  statusTag: string | null;
  charX: number;
  charY: number;
  compressionPx: number;
  pose: StickmanPose;
  expression: StickmanExpression;
  headIcon: StickmanHeadIcon;
  strainLevel: number;
  actionPulse: number;
  speakingIntensity: number;
  headLookTarget: number;
  /** Show cap on head vs dropped on asphalt when Motivation quits */
  wearAccessory: boolean;
  /** Solved FK world joints for 0px prop contact */
  head: Point2D;
  hip: Point2D;
  frontHand: Point2D;
  backHand: Point2D;
  frontAnkle: Point2D;
  backAnkle: Point2D;
  frontFoot: Point2D;
  backFoot: Point2D;
  /** Track 1: Roadside park bench + dropped cap + glowing distraction phone */
  benchVisible: boolean;
  benchX: number;
  /** Track 2: Daily Goal Checkpoint Post X when Discipline hits daily quota */
  checkpointVisible: boolean;
  checkpointX: number;
  checkpointLabel: string;
  /** Track 3: Day 30 Concrete Obstacle X & Day 100 Storm Puddle X */
  obstacleVisible: boolean;
  obstacleX: number;
  puddleSplashProgress: number;
  /** Track 3: Ankle strain pulse & athletic tape wrap */
  ankleStrainPulse: number;
  ankleTapeProgress: number;
  holdingTapeRoll: boolean;
  /** Track 3: Boat state (rests on snowy ground -> grabbed -> hoisted overhead -> carried!) */
  boatVisible: boolean;
  boatOnGround: boolean;
  boatHoistProgress: number;
  boatX: number;
  boatY: number;
  boatTiltDeg: number;
}

export interface ThreeSixtyFiveRunScene {
  phase: DayPhaseInfo;
  weather: WeatherMode;
  rainIntensity: number;
  blizzardIntensity: number;
  dayFlipPulse: number;
  tracks: Record<TrackId, TrackSceneState>;
}

const easeOutCubic = Easing.out(Easing.cubic);
const easeInOutCubic = Easing.inOut(Easing.cubic);

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

const lerpPt = (a: Point2D, b: Point2D, t: number): Point2D => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/**
 * Deterministic biomechanical running stride pose driven by accumulated distance.
 * Preserves overhead grip when `armsOverhead = true` for carry-the-boats sprint!
 */
const computeDynamicRunPose = (
  scrollPx: number,
  speed: number,
  opts?: { armsOverhead?: boolean; limp?: number; phaseOffset?: number }
): StickmanPose => {
  const armsOverhead = opts?.armsOverhead ?? false;
  const limp = opts?.limp ?? 0;
  const strideLen = 104;
  const phase = (scrollPx / strideLen) * Math.PI + (opts?.phaseOffset ?? 0);
  const amp = Math.min(1.18, Math.max(0.22, speed));

  const frontSwing = Math.sin(phase);
  const backSwing = -Math.sin(phase);

  const frontThigh = frontSwing * 44 * amp + 8;
  const frontShin =
    -24 - Math.max(0, -frontSwing) * 54 * amp - Math.max(0, frontSwing) * 14;
  const backThigh = backSwing * 44 * amp + 8;
  const backShin =
    -24 - Math.max(0, -backSwing) * 54 * amp - Math.max(0, backSwing) * 14;

  const bounce = Math.abs(Math.cos(phase)) * 8.5 * amp;
  const lean = (armsOverhead ? 12 : 14 + speed * 5.5) + limp * Math.sin(phase) * 5;

  const backUpperArm = armsOverhead
    ? 148 + Math.sin(phase) * 2.5
    : -frontSwing * 46 * amp + 8;
  const backForearm = armsOverhead
    ? 22 - Math.sin(phase) * 2
    : 76 + Math.max(0, -frontSwing) * 16;
  const frontUpperArm = armsOverhead
    ? 158 - Math.sin(phase) * 2.5
    : -backSwing * 46 * amp + 10;
  const frontForearm = armsOverhead
    ? 16 + Math.sin(phase) * 2
    : 78 + Math.max(0, -backSwing) * 16;

  return clampAnatomicalPose({
    hipOffsetY: 8 + bounce,
    torsoLean: lean,
    headTilt: armsOverhead ? -7 : -5,
    backUpperArm,
    backForearm,
    frontUpperArm,
    frontForearm,
    backThigh,
    backShin,
    frontThigh,
    frontShin,
  });
};

const computeTrackSpeaking = (id: TrackId, f: number) => {
  for (const b of SPEECH_BUBBLES) {
    if (b.speaker === id && f >= b.startFrame && f <= b.endFrame) {
      return computeSpeakingCadence({
        frame: f,
        startFrame: b.startFrame,
        endFrame: b.endFrame,
        seed: id.length * 19,
        pace: id === "discipline" ? "calm" : id === "obsession" ? "fast" : "normal",
      });
    }
  }
  return { speakingIntensity: 0, entryPulse: 0, headNodDeg: 0 };
};

/** Integrates deterministic scrolling distance per track so city & road stop cleanly on deceleration. */
const computeTrackScrollAndSpeed = (
  id: TrackId,
  f: number
): { scrollPx: number; speed: number } => {
  if (id === "motivation") {
    const speed = interpolate(f, [0, 155, 265, 316], [1.22, 1.05, 0.3, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const scrollPx = interpolate(f, [0, 155, 265, 316], [0, 1020, 1440, 1510], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return { scrollPx, speed };
  }

  if (id === "discipline") {
    const day1Run = interpolate(f, [0, 465, 505], [0, 2340, 2440], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const day30Run = interpolate(f, [600, 770, 800], [0, 880, 940], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const day100Run = interpolate(f, [870, 1030, 1060], [0, 820, 880], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const day365Run = interpolate(f, [1140, 1240, 1270], [0, 500, 540], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    const isRunning =
      f < 495 ||
      (f >= 600 && f < 792) ||
      (f >= 870 && f < 1052) ||
      (f >= 1140 && f < 1262);
    const speed = isRunning ? 0.94 : 0;
    return {
      scrollPx: day1Run + day30Run + day100Run + day365Run,
      speed,
    };
  }

  // Obsession: high-speed relentless compounding across 365 days
  const seg1 = interpolate(f, [0, 686], [0, 4960], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const seg2 = interpolate(f, [744, 991], [0, 1840], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const seg3 = interpolate(f, [1036, 1210], [0, 1260], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const seg4 = interpolate(f, [1485, 2220], [0, 5320], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const isStopped =
    (f >= 686 && f < 744) ||
    (f >= 991 && f < 1036) ||
    (f >= 1210 && f < 1485);

  const speed = isStopped ? 0 : f >= 1485 ? 1.32 : 1.44;
  return { scrollPx: seg1 + seg2 + seg3 + seg4, speed };
};

export const computeThreeSixtyFiveRunScene = (
  rawFrame: number
): ThreeSixtyFiveRunScene => {
  const f = rawFrame >= TIMELINE.loopFadeInStart ? 0 : rawFrame;
  const phase = getDayPhase(f);

  const rainIntensity =
    f >= TIMELINE.day100RainFlipFrame && f < TIMELINE.day365BlizzardFlipFrame
      ? interpolate(
          f,
          [TIMELINE.day100RainFlipFrame, TIMELINE.day100RainFlipFrame + 24],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

  const blizzardIntensity =
    f >= TIMELINE.day365BlizzardFlipFrame
      ? interpolate(
          f,
          [TIMELINE.day365BlizzardFlipFrame, TIMELINE.day365BlizzardFlipFrame + 30],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 0;

  const weather: WeatherMode =
    blizzardIntensity > 0.1
      ? "blizzard"
      : rainIntensity > 0.1
        ? "rain"
        : "clear";

  const flipFrames = [
    TIMELINE.day30FlipFrame,
    TIMELINE.day100RainFlipFrame,
    TIMELINE.day365BlizzardFlipFrame,
  ];
  let dayFlipPulse = 0;
  for (const tf of flipFrames) {
    if (f >= tf && f <= tf + 12) {
      dayFlipPulse = Math.max(
        dayFlipPulse,
        interpolate(f, [tf, tf + 12], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      );
    }
  }

  const tracks = {} as Record<TrackId, TrackSceneState>;

  TRACK_ORDER.forEach((id, idx) => {
    const layout = RUN_LAYOUT.tracks[id];
    const miles = getMiles(id, f);
    const { scrollPx, speed } = computeTrackScrollAndSpeed(id, f);
    const speak = computeTrackSpeaking(id, f);

    // Track spotlight opacity per Act
    let trackOpacity = 1.0;
    if (f >= TIMELINE.act2Start && f < TIMELINE.act2Mid) {
      trackOpacity = id === "motivation" ? 1.0 : 0.44;
    } else if (f >= TIMELINE.act2Mid && f < TIMELINE.act3Start) {
      trackOpacity = id === "discipline" ? 1.0 : 0.44;
    } else if (f >= TIMELINE.act3Start && f < TIMELINE.act4Start) {
      const isMotiExcuse = f >= 912 && f <= 1016;
      if (isMotiExcuse) {
        trackOpacity = id === "motivation" ? 0.94 : id === "obsession" ? 0.78 : 0.44;
      } else {
        trackOpacity = id === "obsession" ? 1.0 : 0.44;
      }
    } else if (f >= TIMELINE.act4Start && f < TIMELINE.act6Start) {
      trackOpacity =
        id === "obsession" ? 1.0 : id === "motivation" ? 0.38 : 0.46;
    } else {
      trackOpacity = 1.0;
    }

    // Track 1 streetlamps dim cold once Motivation gives up!
    const lampGlow =
      id === "motivation"
        ? interpolate(
            f,
            [TIMELINE.motivationQuitFrame, TIMELINE.motivationQuitFrame + 48],
            [1, 0.2],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : 1.0;

    // Horizontal momentum separation (visual racing speed without even reading numbers!)
    let charX = layout.baseRunnerX;
    if (id === "motivation") {
      charX = interpolate(
        f,
        [0, 120, 235, 320],
        [490, 548, 510, 468],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOutCubic }
      );
    } else if (id === "discipline") {
      charX = speed > 0 ? 496 : 506;
    } else {
      // Obsession surges forward ahead of both tracks!
      if (f < TIMELINE.day30FlipFrame) {
        charX = interpolate(f, [0, 240], [510, 566], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easeOutCubic,
        });
      } else if (f < TIMELINE.act4Start) {
        charX = 538;
      } else if (f < TIMELINE.boatHoistLockFrame) {
        charX = 508;
      } else {
        charX = interpolate(
          f,
          [TIMELINE.boatHoistLockFrame, TIMELINE.boatHoistLockFrame + 60],
          [508, 536],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOutCubic }
        );
      }
    }

    // Status micro-pill
    let statusTag: string | null = null;
    if (id === "motivation" && f >= TIMELINE.motivationQuitFrame) {
      statusTag = "QUIT";
    } else if (id === "discipline" && speed === 0) {
      statusTag = "GOAL HIT";
    } else if (id === "obsession" && f >= TIMELINE.boatHoistLockFrame) {
      statusTag = "UNSTOPPABLE";
    } else if (id === "obsession" && f >= TIMELINE.day30FlipFrame) {
      statusTag = "NO LIMITS";
    }

    const startPhase = id === "motivation" ? 0.95 : id === "discipline" ? 1.55 : 2.1;
    let basePose: StickmanPose = computeDynamicRunPose(scrollPx, speed, {
      phaseOffset: startPhase,
    });
    let expression: StickmanExpression = "focused";
    let headIcon: StickmanHeadIcon = "none";
    let strainLevel = 0;
    let actionPulse = speak.entryPulse * 0.5;
    let headLookTarget = 0;
    let compressionPx = 0;
    let wearAccessory = true;
    let ankleStrainPulse = 0;
    let ankleTapeProgress = 0;
    let holdingTapeRoll = false;
    let boatVisible = false;
    let boatOnGround = false;
    let boatHoistProgress = 0;

    // Contextual Track 1 Bench
    const benchVisible = id === "motivation" && f >= TIMELINE.motivationQuitFrame - 34;
    const benchX = benchVisible
      ? interpolate(
          f,
          [TIMELINE.motivationQuitFrame - 34, TIMELINE.motivationQuitFrame],
          [690, charX - 8],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOutCubic }
        )
      : 900;

    // Contextual Track 2 Daily Goal Checkpoint Post
    const checkpointVisible =
      id === "discipline" &&
      ((f >= 460 && f < 600) ||
        (f >= 755 && f < 870) ||
        (f >= 1015 && f < 1140) ||
        f >= 1225);
    const checkpointLabel =
      f < 600
        ? "15 MI ✓"
        : f < 870
          ? "450 MI ✓"
          : f < 1140
            ? "1,500 MI ✓"
            : "4,450 MI ✓";
    const checkpointX =
      id === "discipline" && speed === 0
        ? 596
        : id === "discipline"
          ? interpolate(
              f < 600
                ? f - 460
                : f < 870
                  ? f - 755
                  : f < 1140
                    ? f - 1015
                    : f - 1225,
              [0, 42],
              [960, 596],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOutCubic }
            )
          : 960;

    // Contextual Track 3 Obstacles (Day 30 Cracked Concrete Block & Day 100 Puddle Splash)
    const obstacleVisible =
      id === "obsession" && f >= 635 && f <= 810;
    const obstacleX = obstacleVisible
      ? interpolate(
          f,
          [635, TIMELINE.obsessionDay30StumbleFrame, TIMELINE.obsessionDay30RecoverFrame, 810],
          [920, charX + 26, charX + 26, 220],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        )
      : 1050;

    const puddleSplashProgress =
      id === "obsession" &&
      f >= TIMELINE.obsessionDay100FallFrame &&
      f <= TIMELINE.obsessionDay100FallFrame + 32
        ? interpolate(
            f,
            [
              TIMELINE.obsessionDay100FallFrame,
              TIMELINE.obsessionDay100FallFrame + 32,
            ],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          )
        : 0;

    if (id === "motivation") {
      if (f < 210) {
        expression = "excited";
        headIcon = f >= 90 && f < 185 ? "spark" : "none";
      } else if (f < TIMELINE.motivationQuitFrame) {
        expression = "strained";
        headIcon = "sweat";
        strainLevel = 0.55;
        const sitT = interpolate(
          f,
          [TIMELINE.motivationQuitFrame - 24, TIMELINE.motivationQuitFrame],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        basePose = transitionPoseWithCraft(
          basePose,
          STICKMAN_POSES.sit_quit,
          sitT,
          { anticipation: 0.04, overshoot: 0.04 }
        );
      } else {
        // Seated defeated on blueprint park bench; cap dropped onto asphalt!
        wearAccessory = false;
        basePose = STICKMAN_POSES.sit_quit;
        expression = f >= 918 && f <= 1014 ? "annoyed" : "tired";
        headIcon = f >= 320 && f <= 520 ? "sweat" : "none";
        if (f >= 918 && f <= 1014) {
          headLookTarget = 18;
          basePose = {
            ...STICKMAN_POSES.sit_quit,
            frontUpperArm: 74,
            frontForearm: 16,
          };
        }
        compressionPx =
          f >= TIMELINE.motivationQuitFrame &&
          f <= TIMELINE.motivationQuitFrame + 16
            ? interpolate(
                f,
                [
                  TIMELINE.motivationQuitFrame,
                  TIMELINE.motivationQuitFrame + 5,
                  TIMELINE.motivationQuitFrame + 16,
                ],
                [0, 3, 0],
                { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
              )
            : 0;
      }
    } else if (id === "discipline") {
      if (speed > 0) {
        expression = "calm";
      } else {
        expression = f >= TIMELINE.act6Start ? "proud" : "relieved";
        basePose = STICKMAN_POSES.hands_on_knees_rest;
      }
    } else {
      // Track 3: OBSESSION
      if (f < TIMELINE.day30FlipFrame) {
        expression = f < 160 ? "focused" : "strained";
        headIcon = f >= 185 && f <= 265 ? "spark" : "none";
        strainLevel = 0.22;
      } else if (f < TIMELINE.day100RainFlipFrame) {
        // Day 30: Trips over Cracked Curb Obstacle -> Pushes up -> Charges forward
        ankleStrainPulse =
          f >= TIMELINE.obsessionDay30StumbleFrame - 10 &&
          f <= TIMELINE.obsessionDay30RecoverFrame + 38
            ? 0.55 + 0.45 * Math.sin(f * 0.4)
            : 0;
        if (
          f >= TIMELINE.obsessionDay30StumbleFrame - 10 &&
          f < TIMELINE.obsessionDay30StumbleFrame + 24
        ) {
          const t = interpolate(
            f,
            [
              TIMELINE.obsessionDay30StumbleFrame - 10,
              TIMELINE.obsessionDay30StumbleFrame,
            ],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );
          basePose = interpolatePose(basePose, STICKMAN_POSES.trip_stumble, t);
          expression = "pain";
          headIcon = "exclamation";
          strainLevel = 0.86;
        } else if (
          f >= TIMELINE.obsessionDay30StumbleFrame + 24 &&
          f < TIMELINE.obsessionDay30RecoverFrame
        ) {
          const t = interpolate(
            f,
            [
              TIMELINE.obsessionDay30StumbleFrame + 24,
              TIMELINE.obsessionDay30RecoverFrame,
            ],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );
          basePose = transitionPoseWithCraft(
            STICKMAN_POSES.collapse_pushup,
            computeDynamicRunPose(scrollPx, 1.15, { phaseOffset: startPhase }),
            t
          );
          expression = "strained";
          strainLevel = 0.76;
        } else {
          const limp = f >= TIMELINE.obsessionDay30RecoverFrame ? 0.45 : 0;
          basePose = computeDynamicRunPose(scrollPx, speed, {
            limp,
            phaseOffset: startPhase,
          });
          expression = "angry";
          strainLevel = 0.5;
        }
      } else if (f < TIMELINE.day365BlizzardFlipFrame) {
        // Day 100 Rainstorm: Hydroplane slip in storm puddle -> Fierce rise
        ankleStrainPulse =
          f >= TIMELINE.obsessionDay100FallFrame - 12 &&
          f <= TIMELINE.obsessionDay100RiseFrame + 40
            ? 0.6 + 0.4 * Math.sin(f * 0.45)
            : 0;
        if (
          f >= TIMELINE.obsessionDay100FallFrame - 8 &&
          f < TIMELINE.obsessionDay100FallFrame + 22
        ) {
          basePose = STICKMAN_POSES.collapse_pushup;
          expression = "pain";
          headIcon = "sweat";
          strainLevel = 0.92;
        } else if (
          f >= TIMELINE.obsessionDay100FallFrame + 22 &&
          f < TIMELINE.obsessionDay100RiseFrame
        ) {
          const t = interpolate(
            f,
            [
              TIMELINE.obsessionDay100FallFrame + 22,
              TIMELINE.obsessionDay100RiseFrame,
            ],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
          );
          basePose = transitionPoseWithCraft(
            STICKMAN_POSES.collapse_pushup,
            computeDynamicRunPose(scrollPx, 1.25, { phaseOffset: startPhase }),
            t
          );
          expression = "angry";
          strainLevel = 0.72;
        } else {
          basePose = computeDynamicRunPose(scrollPx, speed, {
            limp: 0.35,
            phaseOffset: startPhase,
          });
          expression = "angry";
          headIcon = f >= 1030 && f <= 1126 ? "spark" : "none";
          strainLevel = 0.5;
        }
      } else if (f < TIMELINE.boatGrabFrame) {
        // Act 4 (Day 365 Blizzard): Sit in snow -> Tape Ankles -> Stand -> Boat glides onto snowy ground!
        ankleTapeProgress = interpolate(
          f,
          [TIMELINE.obsessionSitTapeStart + 28, TIMELINE.obsessionTapeSnapFrame + 18],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );
        if (f >= TIMELINE.boatAppearFrame) {
          boatVisible = true;
          boatOnGround = true;
        }

        if (f < TIMELINE.obsessionSitTapeStart) {
          basePose = computeDynamicRunPose(scrollPx, speed, {
            limp: 0.6,
            phaseOffset: startPhase,
          });
          expression = "strained";
          strainLevel = 0.7;
        } else if (f < TIMELINE.obsessionStandAfterTape) {
          const sitIn = interpolate(
            f,
            [TIMELINE.obsessionSitTapeStart, TIMELINE.obsessionSitTapeStart + 20],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOutCubic }
          );
          const wrapWave = Math.sin(f * 0.34) * 10;
          const tapePose: StickmanPose = clampAnatomicalPose({
            ...STICKMAN_POSES.sit_tape_ankle,
            frontUpperArm: STICKMAN_POSES.sit_tape_ankle.frontUpperArm + wrapWave * 0.5,
            frontForearm: STICKMAN_POSES.sit_tape_ankle.frontForearm + wrapWave,
            backForearm: STICKMAN_POSES.sit_tape_ankle.backForearm - wrapWave * 0.6,
          });
          basePose = interpolatePose(basePose, tapePose, sitIn);
          holdingTapeRoll =
            f >= TIMELINE.obsessionSitTapeStart + 16 &&
            f < TIMELINE.obsessionStandAfterTape - 14;
          expression = f >= TIMELINE.obsessionTapeSnapFrame ? "focused" : "strained";
          headIcon =
            f >= TIMELINE.obsessionTapeSnapFrame &&
            f < TIMELINE.obsessionTapeSnapFrame + 48
              ? "spark"
              : "none";
          strainLevel = f >= TIMELINE.obsessionTapeSnapFrame ? 0.25 : 0.62;
          compressionPx =
            f >= TIMELINE.obsessionSitTapeStart + 16 &&
            f <= TIMELINE.obsessionSitTapeStart + 30
              ? interpolate(
                  f,
                  [
                    TIMELINE.obsessionSitTapeStart + 16,
                    TIMELINE.obsessionSitTapeStart + 21,
                    TIMELINE.obsessionSitTapeStart + 30,
                  ],
                  [0, 3, 0],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
                )
              : 0;
        } else {
          // Stand up and crouch slightly toward the boat resting on the snowy roadside!
          const standT = interpolate(
            f,
            [TIMELINE.obsessionStandAfterTape, TIMELINE.boatGrabFrame],
            [0, 1],
            { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOutCubic }
          );
          basePose = transitionPoseWithCraft(
            STICKMAN_POSES.sit_tape_ankle,
            STICKMAN_POSES.pick_stone,
            standT
          );
          expression = "focused";
          headIcon = "spark";
        }
      } else {
        // Act 5-7: Literal Ground Pickup -> Heavy Overhead Hoist -> Unstoppable Carry-The-Boats Sprint!
        ankleTapeProgress = 1;
        boatVisible = true;
        boatOnGround = false;
        boatHoistProgress = interpolate(
          f,
          [TIMELINE.boatGrabFrame, TIMELINE.boatHoistLockFrame],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOutCubic }
        );
        if (f < TIMELINE.boatHoistLockFrame) {
          basePose = transitionPoseWithCraft(
            STICKMAN_POSES.pick_stone,
            STICKMAN_POSES.carry_boat_run,
            boatHoistProgress,
            { anticipation: 0.12, overshoot: 0.05 }
          );
          expression = "strained";
          strainLevel = 0.55;
          if (Math.abs(f - TIMELINE.boatHoistLockFrame) <= 6) {
            actionPulse = 0.78;
          }
        } else {
          basePose = computeDynamicRunPose(scrollPx, speed, {
            armsOverhead: true,
            phaseOffset: startPhase,
          });
          expression = "angry";
          strainLevel = 0.22;
        }
      }
    }

    const isSeatedOrResting =
      (id === "motivation" && f >= TIMELINE.motivationQuitFrame) ||
      (id === "discipline" && speed === 0) ||
      (id === "obsession" &&
        f >= TIMELINE.obsessionSitTapeStart &&
        f < TIMELINE.obsessionStandAfterTape);

    const finalPose = applyCharacterLife(basePose, {
      frame: f,
      fps: EPISODE_FPS,
      seed: 13 + idx * 29,
      gesture:
        id === "motivation" && f >= TIMELINE.motivationQuitFrame
          ? "wheeze_exhausted"
          : id === "discipline" && speed === 0
            ? "calm_present"
            : "none",
      gestureIntensity: isSeatedOrResting ? 0.35 : 0.14,
      speakingIntensity: speak.speakingIntensity,
      seated: true,
      lockFrontArm: boatVisible || holdingTapeRoll,
      energy: id === "motivation" && speed === 0 ? 0.5 : 1.0,
      weightShift: 0,
    });

    const charY = layout.roadGroundY + compressionPx;

    const { world } = computeStickmanJoints({
      pose: finalPose,
      x: charX,
      y: charY,
      scale: RUN_LAYOUT.characterScale,
      facing: "right",
      anchorMode: "ground",
    });

    const frontAnkle = lerpPt(world.frontKnee, world.frontFoot, 0.8);
    const backAnkle = lerpPt(world.backKnee, world.backFoot, 0.8);
    const handsMidX = (world.frontHand.x + world.backHand.x) * 0.5;
    const handsTopY = Math.min(world.frontHand.y, world.backHand.y);

    // Boat glides in on snowy road (f=1405..1448), then lifts seamlessly from ground to overhead palms!
    let boatX = handsMidX;
    let boatY = handsTopY + 3;
    let boatTiltDeg = 0;

    if (boatOnGround) {
      const slideT = interpolate(
        f,
        [TIMELINE.boatAppearFrame, TIMELINE.boatGrabFrame],
        [0, 1],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeOutCubic }
      );
      boatX = interpolate(slideT, [0, 1], [860, charX + 46]);
      boatY = layout.roadGroundY - 2;
      boatTiltDeg = 0;
    } else if (boatVisible) {
      boatX = interpolate(boatHoistProgress, [0, 1], [charX + 46, handsMidX]);
      boatY = interpolate(
        boatHoistProgress,
        [0, 1],
        [layout.roadGroundY - 2, handsTopY + 3]
      );
      boatTiltDeg =
        f >= TIMELINE.boatHoistLockFrame
          ? Math.sin((scrollPx / 104) * Math.PI) * 2.4
          : interpolate(boatHoistProgress, [0, 0.5, 1], [0, -8, 0]);
    }

    tracks[id] = {
      id,
      miles,
      scrollPx,
      speed,
      trackOpacity,
      lampGlow,
      statusTag,
      charX,
      charY,
      compressionPx,
      pose: finalPose,
      expression,
      headIcon,
      strainLevel: clamp01(strainLevel),
      actionPulse: clamp01(actionPulse),
      speakingIntensity: speak.speakingIntensity,
      headLookTarget,
      wearAccessory,
      head: world.head,
      hip: world.hip,
      frontHand: world.frontHand,
      backHand: world.backHand,
      frontAnkle,
      backAnkle,
      frontFoot: world.frontFoot,
      backFoot: world.backFoot,
      benchVisible,
      benchX,
      checkpointVisible,
      checkpointX,
      checkpointLabel,
      obstacleVisible,
      obstacleX,
      puddleSplashProgress,
      ankleStrainPulse: clamp01(ankleStrainPulse),
      ankleTapeProgress: clamp01(ankleTapeProgress),
      holdingTapeRoll,
      boatVisible,
      boatOnGround,
      boatHoistProgress,
      boatX,
      boatY,
      boatTiltDeg,
    };
  });

  return {
    phase,
    weather,
    rainIntensity,
    blizzardIntensity,
    dayFlipPulse,
    tracks,
  };
};
