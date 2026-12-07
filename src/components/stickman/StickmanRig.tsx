import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, type SemanticAccent } from "../../lib/theme";
import { resolveThemeAccent, type RenderStyle } from "../../lib/themes";
import { lerp } from "../../lib/timing";
import { useTheme } from "../ThemeProvider";

/**
 * Parametric joint-angle pose definition (all angles in degrees).
 * Reference convention (facing RIGHT):
 * - 0 deg points straight DOWN (+Y) for limbs, straight UP (-Y) for torso/head.
 * - Positive angles rotate forward (reaching right/forward for limbs,
 *   leaning forward right for torso).
 *
 * ANATOMICAL CLAMPING GUARANTEES:
 * - Human elbows ONLY flex forward (forearm angle clamped strictly to [0, 142] deg).
 *   Elbows NEVER hyperextend backward (< 0 deg) or fold behind the torso/neck.
 * - Human shoulders are clamped to natural range [-20, 170] deg; resting/idle arms
 *   always hang naturally along the torso or slightly forward (never triangular "wing" bends).
 */
export interface StickmanPose {
  /** Vertical hip offset relative to standing neutral (+ moves down/crouch) */
  hipOffsetY: number;
  /** Forward lean of torso in degrees (+ leans forward toward facing direction) */
  torsoLean: number;
  /** Head tilt relative to torso in degrees (+ looks down, - looks up) */
  headTilt: number;
  /** Back upper arm angle from straight down (+ reaches forward) */
  backUpperArm: number;
  /** Back forearm flexion relative to upper arm (strictly >= 0, bends forward/upward) */
  backForearm: number;
  /** Front upper arm angle from straight down (+ reaches forward) */
  frontUpperArm: number;
  /** Front forearm flexion relative to upper arm (strictly >= 0, bends forward/upward) */
  frontForearm: number;
  /** Back thigh angle from straight down (+ swings forward, - swings backward) */
  backThigh: number;
  /** Back shin flexion relative to thigh (strictly <= 0, knees bend backward) */
  backShin: number;
  /** Front thigh angle from straight down (+ swings forward) */
  frontThigh: number;
  /** Front shin flexion relative to thigh (strictly <= 0, knees bend backward) */
  frontShin: number;
}

export type StickmanPoseName =
  | "idle"
  | "pushing"
  | "thinking"
  | "exhausted"
  | "pullupUp"
  | "pullupDown"
  | "breathing"
  | "splurgeGrab"
  | "chainHunch"
  | "plantSeed"
  | "climbStair"
  | "standTriumph"
  | "typing"
  | "pointing"
  | "holding"
  | "boarding_car"
  | "driving_smug"
  | "driving_focused"
  | "driving_strained"
  | "spectator_admire"
  | "spectator_ignore"
  | "barbell_overlift"
  | "injury_collapse"
  | "planning_obsess"
  | "planner_giveup"
  | "barbell_steady_lift"
  | "exhausted_breathe"
  | "barbell_triumph_hold"
  | "cower_retreat"
  | "megaphone_shout"
  | "collapse_empty"
  | "pick_stone"
  | "stack_stone"
  | "kneel_exhausted"
  | "stand_summit"
  | "crowd_mock"
  | "crowd_silent_gaze"
  | "walkStride"
  | "slipStumble"
  | "waveDismiss"
  | "sitSlump"
  | "pointCalendar"
  | "breathReset"
  | "kneesTired"
  | "stepRecover"
  | "dumbbellCurl"
  | "grabTemptation"
  | "kneelRegret"
  | "waveDismissClean"
  | "couchLounge"
  | "pushAway"
  | "pointUpMonday"
  | "triumphHold"
  | "buttonPress"
  | "bagStrut"
  | "coinDrop"
  | "boulderPinStrain"
  | "kioskSwat"
  | "workBenchHustle"
  | "proudCarryWalk"
  | "lieScrollPhone"
  | "phoneFlipDown"
  | "peacefulSleep"
  | "joltWakeStumble"
  | "exhaustedKneeCollapse"
  | "refreshedMorningStride"
  | "tiredPhoneTap"
  | "boxCatchEat"
  | "skilletCookFlip"
  | "emptyPocketsSlump"
  | "confidentMoneyWalk"
  | "partyChatBounce"
  | "politeSmallTalkStrain"
  | "drainedSlumpWalk"
  | "doorShutClick"
  | "calmFloorSit"
  | "cozyChairSit"
  | "standAwkward"
  | "stepBackStiff"
  | "sitSlumpBench"
  | "sitLeanIn"
  | "talkAnimated"
  | "listenWarm"
  | "chatCasual"
  | "enterRoom"
  | "putOnMask"
  | "waveLoud"
  | "setDownMask"
  | "hunchHeavy"
  | "sitCalmChat"
  | "collapseDoor"
  | "relaxChair"
  | "loudTableSlam"
  | "loudPointMock"
  | "loudWheezeSlump"
  | "introvertSitObserve"
  | "introvertBreathConnect"
  | "introvertPlaceSolution"
  | "introvertCalmStand"
  | "colleagueSeatedTurn"
  | "slumpCouch"
  | "phoneTap"
  | "panFlip"
  | "eatBowl"
  | "shockEmpty"
  | "casualNudge"
  | "braceImpact"
  | "pinnedSit"
  | "powerThrow"
  | "victoryStand"
  | "digSwing"
  | "installBeam"
  | "admireGem"
  | "kneelExhausted"
  | "sitReadCalm"
  | "sitReadIntense"
  | "slumpDesk"
  | "turnPage"
  | "closeBookNeat"
  | "dropBill"
  | "holdCoffeeBox"
  | "worryShrink"
  | "watchProud"
  | "pushStrain"
  | "slipSkid"
  | "sprintIn"
  | "teamPushSync"
  | "embraceMerge"
  | "victoryFist"
  | "pushSprint"
  | "pushSteady"
  | "pushOverheat"
  | "collapseRail"
  | "writeWhiteboard"
  | "sitRailSlump"
  | "finishCheer"
  | "climbing_reach"
  | "climbing_pull"
  | "climbing_slip"
  | "climbing_falling"
  | "summit_stand"
  | "flag_touch"
  | "run_cycle"
  | "sit_quit"
  | "hands_on_knees_rest"
  | "trip_stumble"
  | "collapse_pushup"
  | "sit_tape_ankle"
  | "carry_boat_run";

export type StickmanExpression =
  | "none"
  | "neutral"
  | "smug"
  | "focused"
  | "strained"
  | "pain"
  | "tired"
  | "sad"
  | "calm"
  // High-clarity expressive moods (reusable across all episodes)
  | "excited"
  | "skeptical"
  | "confused"
  | "awe"
  | "shocked"
  | "proud"
  | "warm"
  // Existing expressions kept for 100% backward compatibility
  | "angry"
  | "deadpan"
  | "annoyed"
  | "panicked"
  | "relieved"
  | "thinking";

export type StickmanHeadIcon =
  | "none"
  | "bandage"
  | "sweat"
  | "zzz"
  | "spark"
  | "question"
  | "exclamation"
  | "sigh"
  | "anger_vein"
  | "heart";

export interface Point2D {
  x: number;
  y: number;
}

export interface StickmanJoints {
  hip: Point2D;
  shoulder: Point2D;
  shoulderAnchor: Point2D;
  head: Point2D;
  backElbow: Point2D;
  backHand: Point2D;
  frontElbow: Point2D;
  frontHand: Point2D;
  backKnee: Point2D;
  backFoot: Point2D;
  frontKnee: Point2D;
  frontFoot: Point2D;
  groundAdjustY: number;
}

export const STICKMAN_POSES: Record<StickmanPoseName, StickmanPose> = {
  // Natural relaxed standing: arms hang cleanly along torso / slightly forward (zero backward wing!)
  idle: {
    hipOffsetY: 0,
    torsoLean: 2,
    headTilt: 0,
    backUpperArm: 4,
    backForearm: 8,
    frontUpperArm: 10,
    frontForearm: 10,
    backThigh: -9,
    backShin: -4,
    frontThigh: 10,
    frontShin: -4,
  },
  pushing: {
    hipOffsetY: 22,
    torsoLean: 36,
    headTilt: 12,
    backUpperArm: 74,
    backForearm: 18,
    frontUpperArm: 84,
    frontForearm: 12,
    backThigh: -34,
    backShin: -18,
    frontThigh: 30,
    frontShin: -40,
  },
  // Back arm rests cleanly at side/forward, front hand near chin
  thinking: {
    hipOffsetY: 4,
    torsoLean: 6,
    headTilt: 10,
    backUpperArm: 2,
    backForearm: 12,
    frontUpperArm: 34,
    frontForearm: 108,
    backThigh: -11,
    backShin: -5,
    frontThigh: 11,
    frontShin: -6,
  },
  // Arms hang heavily straight down/forward — never hyperextended backward
  exhausted: {
    hipOffsetY: 36,
    torsoLean: 44,
    headTilt: 34,
    backUpperArm: 10,
    backForearm: 6,
    frontUpperArm: 18,
    frontForearm: 10,
    backThigh: -18,
    backShin: -36,
    frontThigh: 24,
    frontShin: -44,
  },
  pullupUp: {
    hipOffsetY: -62,
    torsoLean: -4,
    headTilt: -8,
    backUpperArm: 124,
    backForearm: 96,
    frontUpperArm: 132,
    frontForearm: 90,
    backThigh: 14,
    backShin: -36,
    frontThigh: 18,
    frontShin: -40,
  },
  pullupDown: {
    hipOffsetY: -12,
    torsoLean: 2,
    headTilt: -14,
    backUpperArm: 164,
    backForearm: 10,
    frontUpperArm: 170,
    frontForearm: 8,
    backThigh: -4,
    backShin: -12,
    frontThigh: 6,
    frontShin: -16,
  },
  breathing: {
    hipOffsetY: 2,
    torsoLean: -3,
    headTilt: -5,
    backUpperArm: 4,
    backForearm: 14,
    frontUpperArm: 14,
    frontForearm: 18,
    backThigh: -12,
    backShin: -4,
    frontThigh: 12,
    frontShin: -4,
  },
  splurgeGrab: {
    hipOffsetY: 10,
    torsoLean: 22,
    headTilt: -4,
    backUpperArm: 62,
    backForearm: 32,
    frontUpperArm: 80,
    frontForearm: 24,
    backThigh: -20,
    backShin: -12,
    frontThigh: 24,
    frontShin: -22,
  },
  // Heavy gravity-burdened defeat: both knees bent under load, shoulders & head slumped,
  // back leg dragged back by ankle chain, arms hanging heavily downward
  chainHunch: {
    hipOffsetY: 36,
    torsoLean: 48,
    headTilt: 34,
    backUpperArm: 2,
    backForearm: 6,
    frontUpperArm: 8,
    frontForearm: 8,
    backThigh: -26,
    backShin: -34,
    frontThigh: 38,
    frontShin: -64,
  },
  // Low calm crouch / kneeling toward groundY: front knee bent ~90 deg, back knee lowered near floor,
  // torso leaning gently forward, hands reaching straight to the seed on the floor
  plantSeed: {
    hipOffsetY: 50,
    torsoLean: 32,
    headTilt: 24,
    backUpperArm: 22,
    backForearm: 28,
    frontUpperArm: 30,
    frontForearm: 24,
    backThigh: 12,
    backShin: -96,
    frontThigh: 62,
    frontShin: -88,
  },
  // Climbing steps: natural forward counter-swing without backward wing glitch
  climbStair: {
    hipOffsetY: 14,
    torsoLean: 16,
    headTilt: -4,
    backUpperArm: -6,
    backForearm: 32,
    frontUpperArm: 38,
    frontForearm: 48,
    backThigh: -18,
    backShin: -18,
    frontThigh: 44,
    frontShin: -58,
  },
  // Grounded calm triumph: upright chest, head lifted slightly, both feet planted firmly
  standTriumph: {
    hipOffsetY: 0,
    torsoLean: -5,
    headTilt: -10,
    backUpperArm: 5,
    backForearm: 10,
    frontUpperArm: 14,
    frontForearm: 14,
    backThigh: -12,
    backShin: -3,
    frontThigh: 12,
    frontShin: -3,
  },
  // Desk typing pose: elbows cleanly forward at torso sides, forearms horizontal onto keyboard
  typing: {
    hipOffsetY: 18,
    torsoLean: 12,
    headTilt: 14,
    backUpperArm: 18,
    backForearm: 66,
    frontUpperArm: 24,
    frontForearm: 62,
    backThigh: 68,
    backShin: -72,
    frontThigh: 72,
    frontShin: -74,
  },
  // Pointing forward cleanly: back arm rests naturally at side, front arm extends forward
  pointing: {
    hipOffsetY: 0,
    torsoLean: 6,
    headTilt: 0,
    backUpperArm: 4,
    backForearm: 10,
    frontUpperArm: 78,
    frontForearm: 8,
    backThigh: -10,
    backShin: -4,
    frontThigh: 12,
    frontShin: -6,
  },
  // Holding prop in front (bags, clicker, strap): clean forward carry
  holding: {
    hipOffsetY: 2,
    torsoLean: 4,
    headTilt: 2,
    backUpperArm: 10,
    backForearm: 24,
    frontUpperArm: 36,
    frontForearm: 54,
    backThigh: -10,
    backShin: -4,
    frontThigh: 12,
    frontShin: -6,
  },
  // Stepping into vehicle cabin: +14deg forward lean, lead knee bent 65deg, trail leg pushing off
  boarding_car: {
    hipOffsetY: 16,
    torsoLean: 14,
    headTilt: -5,
    backUpperArm: 36,
    backForearm: 48,
    frontUpperArm: 68,
    frontForearm: 35,
    backThigh: -15,
    backShin: -10,
    frontThigh: 65,
    frontShin: -72,
  },
  // Reclined smug SUV driver: -16deg lean-back, chin up, one arm lazily on wheel
  driving_smug: {
    hipOffsetY: 0,
    torsoLean: -16,
    headTilt: -12,
    backUpperArm: 68,
    backForearm: 20,
    frontUpperArm: 18,
    frontForearm: 95,
    backThigh: 75,
    backShin: -75,
    frontThigh: 75,
    frontShin: -75,
  },
  // Upright calm Sedan driver: +4deg upright, both arms steady at 10-and-2
  driving_focused: {
    hipOffsetY: 0,
    torsoLean: 4,
    headTilt: 0,
    backUpperArm: 42,
    backForearm: 55,
    frontUpperArm: 48,
    frontForearm: 55,
    backThigh: 85,
    backShin: -85,
    frontThigh: 85,
    frontShin: -85,
  },
  // Tense hunched SUV driver gripping vibrating wheel: +22deg lean, tight elbows
  driving_strained: {
    hipOffsetY: 0,
    torsoLean: 22,
    headTilt: 15,
    backUpperArm: 36,
    backForearm: 105,
    frontUpperArm: 42,
    frontForearm: 110,
    backThigh: 90,
    backShin: -90,
    frontThigh: 90,
    frontShin: -90,
  },
  // Sidewalk spectator admiring Top SUV: leaning slightly back, arm raised pointing
  spectator_admire: {
    hipOffsetY: 0,
    torsoLean: -6,
    headTilt: -12,
    backUpperArm: 4,
    backForearm: 10,
    frontUpperArm: 74,
    frontForearm: 42,
    backThigh: -11,
    backShin: -6,
    frontThigh: 11,
    frontShin: -6,
  },
  // Sidewalk spectator ignoring Bottom Sedan: head pitched down +28deg staring at phone
  spectator_ignore: {
    hipOffsetY: 2,
    torsoLean: 8,
    headTilt: 28,
    backUpperArm: 14,
    backForearm: 88,
    frontUpperArm: 18,
    frontForearm: 94,
    backThigh: -7,
    backShin: -3,
    frontThigh: 7,
    frontShin: -3,
  },
  // Col 1 Ego Lift: -14deg hyper-extended arch, wide stance, overhead strained press
  barbell_overlift: {
    hipOffsetY: 10,
    torsoLean: -14,
    headTilt: -15,
    backUpperArm: 158,
    backForearm: 16,
    frontUpperArm: 164,
    frontForearm: 12,
    backThigh: -22,
    backShin: -22,
    frontThigh: 24,
    frontShin: -22,
  },
  // Col 1 Back Injury Collapse: +58deg folded forward on knees, clutching lower back & bracing floor
  injury_collapse: {
    hipOffsetY: 56,
    torsoLean: 56,
    headTilt: 34,
    backUpperArm: 12,
    backForearm: 88,
    frontUpperArm: 22,
    frontForearm: 24,
    backThigh: -24,
    backShin: -102,
    frontThigh: 42,
    frontShin: -108,
  },
  // Col 2 Obsessive Planner: leaning toward whiteboard scribbling with near arm, holding clipboard
  planning_obsess: {
    hipOffsetY: 2,
    torsoLean: 10,
    headTilt: 5,
    backUpperArm: 28,
    backForearm: 72,
    frontUpperArm: 74,
    frontForearm: 38,
    backThigh: -9,
    backShin: -5,
    frontThigh: 9,
    frontShin: -5,
  },
  // Col 2 Give-up Slump: sitting bent-knee on floor, head dropped +42deg, arms limp
  planner_giveup: {
    hipOffsetY: 62,
    torsoLean: 32,
    headTilt: 40,
    backUpperArm: 18,
    backForearm: 38,
    frontUpperArm: 24,
    frontForearm: 44,
    backThigh: 58,
    backShin: -105,
    frontThigh: 66,
    frontShin: -105,
  },
  // Col 3 Steady Athletic Lift: +6deg neutral athletic brace, symmetric clean-and-press
  barbell_steady_lift: {
    hipOffsetY: 14,
    torsoLean: 6,
    headTilt: 0,
    backUpperArm: 128,
    backForearm: 26,
    frontUpperArm: 134,
    frontForearm: 22,
    backThigh: -14,
    backShin: -20,
    frontThigh: 16,
    frontShin: -22,
  },
  // Col 3 Winter Fatigue: +26deg hunched breathing, palms resting on soft bent knees
  exhausted_breathe: {
    hipOffsetY: 26,
    torsoLean: 26,
    headTilt: 24,
    backUpperArm: 18,
    backForearm: 20,
    frontUpperArm: 24,
    frontForearm: 24,
    backThigh: -14,
    backShin: -30,
    frontThigh: 18,
    frontShin: -32,
  },
  // Col 3 DEC 31 Triumph Hold: 0deg rock-solid vertical spine, clean overhead 176deg lockout
  barbell_triumph_hold: {
    hipOffsetY: 0,
    torsoLean: 0,
    headTilt: -4,
    backUpperArm: 170,
    backForearm: 6,
    frontUpperArm: 174,
    frontForearm: 4,
    backThigh: -17,
    backShin: -4,
    frontThigh: 17,
    frontShin: -4,
  },
  // BuildFromStones: Panel 1 Quitter cowering & retreating defensively toward crowd
  cower_retreat: {
    hipOffsetY: 18,
    torsoLean: 24,
    headTilt: 22,
    backUpperArm: 52,
    backForearm: 112,
    frontUpperArm: 60,
    frontForearm: 115,
    backThigh: -22,
    backShin: -34,
    frontThigh: 24,
    frontShin: -36,
  },
  // BuildFromStones: Panel 2 Ego shouting through megaphone with aggressive stance
  megaphone_shout: {
    hipOffsetY: 6,
    torsoLean: -12,
    headTilt: -10,
    backUpperArm: 34,
    backForearm: 105,
    frontUpperArm: 78,
    frontForearm: 70,
    backThigh: -22,
    backShin: -10,
    frontThigh: 26,
    frontShin: -20,
  },
  // BuildFromStones: Panel 2 Ego flat prone collapse on groundY = 1110
  collapse_empty: {
    hipOffsetY: 76,
    torsoLean: 82,
    headTilt: 28,
    backUpperArm: 36,
    backForearm: 68,
    frontUpperArm: 88,
    frontForearm: 15,
    backThigh: -74,
    backShin: -12,
    frontThigh: -62,
    frontShin: -14,
  },
  // BuildFromStones: Panel 3 Builder deep hinged bend grasping fallen stone
  pick_stone: {
    hipOffsetY: 32,
    torsoLean: 46,
    headTilt: 34,
    backUpperArm: 26,
    backForearm: 22,
    frontUpperArm: 34,
    frontForearm: 25,
    backThigh: -18,
    backShin: -54,
    frontThigh: 32,
    frontShin: -56,
  },
  // BuildFromStones: Panel 3 Builder steady upright press placing amber stone flush
  stack_stone: {
    hipOffsetY: 4,
    torsoLean: 8,
    headTilt: 0,
    backUpperArm: 78,
    backForearm: 38,
    frontUpperArm: 88,
    frontForearm: 32,
    backThigh: -12,
    backShin: -10,
    frontThigh: 14,
    frontShin: -10,
  },
  // BuildFromStones: Panel 3 Near-Quit Crisis kneeling exhausted on groundY = 1545
  kneel_exhausted: {
    hipOffsetY: 50,
    torsoLean: 34,
    headTilt: 40,
    backUpperArm: 22,
    backForearm: 18,
    frontUpperArm: 30,
    frontForearm: 15,
    backThigh: -20,
    backShin: -96,
    frontThigh: 58,
    frontShin: -90,
  },
  // BuildFromStones: Panel 3 Calm vertical poise atop glowing 40m tower summit
  stand_summit: {
    hipOffsetY: 0,
    torsoLean: 0,
    headTilt: 0,
    backUpperArm: 8,
    backForearm: 12,
    frontUpperArm: 10,
    frontForearm: 12,
    backThigh: -11,
    backShin: -4,
    frontThigh: 11,
    frontShin: -4,
  },
  // BuildFromStones: Crowd leaning back laughing & pointing sharply right
  crowd_mock: {
    hipOffsetY: 0,
    torsoLean: -8,
    headTilt: -12,
    backUpperArm: 10,
    backForearm: 18,
    frontUpperArm: 84,
    frontForearm: 10,
    backThigh: -9,
    backShin: -4,
    frontThigh: 10,
    frontShin: -4,
  },
  // BuildFromStones: Crowd frozen stiff gazing straight upward at 40m summit
  crowd_silent_gaze: {
    hipOffsetY: 0,
    torsoLean: -14,
    headTilt: -38,
    backUpperArm: 6,
    backForearm: 8,
    frontUpperArm: 8,
    frontForearm: 8,
    backThigh: -7,
    backShin: -3,
    frontThigh: 7,
    frontShin: -3,
  },
  // StopWaitingForMonday: Rhythmic confident forward stride
  walkStride: {
    hipOffsetY: 3,
    torsoLean: 6,
    headTilt: 0,
    backUpperArm: -12,
    backForearm: 18,
    frontUpperArm: 26,
    frontForearm: 24,
    backThigh: -18,
    backShin: -14,
    frontThigh: 22,
    frontShin: -10,
  },
  // StopWaitingForMonday: Low stumble with knee bent & hand reaching to brace ground
  slipStumble: {
    hipOffsetY: 34,
    torsoLean: 24,
    headTilt: 18,
    backUpperArm: 34,
    backForearm: 28,
    frontUpperArm: 52,
    frontForearm: 24,
    backThigh: -26,
    backShin: -46,
    frontThigh: 38,
    frontShin: -58,
  },
  // StopWaitingForMonday: Casual dismissive lean-back waving away the week
  waveDismiss: {
    hipOffsetY: 0,
    torsoLean: -10,
    headTilt: -8,
    backUpperArm: 6,
    backForearm: 14,
    frontUpperArm: 78,
    frontForearm: 48,
    backThigh: -10,
    backShin: -4,
    frontThigh: 12,
    frontShin: -4,
  },
  // StopWaitingForMonday: Passive slumped sit on groundY, arms limp, head bowed
  sitSlump: {
    hipOffsetY: 64,
    torsoLean: 26,
    headTilt: 36,
    backUpperArm: 14,
    backForearm: 32,
    frontUpperArm: 20,
    frontForearm: 36,
    backThigh: 58,
    backShin: -102,
    frontThigh: 68,
    frontShin: -102,
  },
  // StopWaitingForMonday: Standing at START line pointing cleanly toward MON calendar
  pointCalendar: {
    hipOffsetY: 0,
    torsoLean: 4,
    headTilt: -10,
    backUpperArm: 8,
    backForearm: 14,
    frontUpperArm: 108,
    frontForearm: 16,
    backThigh: -9,
    backShin: -4,
    frontThigh: 10,
    frontShin: -4,
  },
  // StopWaitingForMonday: Standing calm symmetric inhale/exhale reset
  breathReset: {
    hipOffsetY: 0,
    torsoLean: -2,
    headTilt: -4,
    backUpperArm: 8,
    backForearm: 12,
    frontUpperArm: 12,
    frontForearm: 14,
    backThigh: -10,
    backShin: -4,
    frontThigh: 10,
    frontShin: -4,
  },
  // StopWaitingForMonday: Bent forward resting palms on knees catching breath
  kneesTired: {
    hipOffsetY: 28,
    torsoLean: 32,
    headTilt: 26,
    backUpperArm: 22,
    backForearm: 22,
    frontUpperArm: 28,
    frontForearm: 24,
    backThigh: -14,
    backShin: -34,
    frontThigh: 20,
    frontShin: -36,
  },
  // StopWaitingForMonday: Clean athletic recovery step forward out of a slip
  stepRecover: {
    hipOffsetY: 12,
    torsoLean: 14,
    headTilt: 4,
    backUpperArm: -10,
    backForearm: 24,
    frontUpperArm: 36,
    frontForearm: 32,
    backThigh: -22,
    backShin: -18,
    frontThigh: 30,
    frontShin: -24,
  },
  // Concrete Habit Pose: Standing upright curling dumbbell cleanly in front of chest/shoulders
  dumbbellCurl: {
    hipOffsetY: 2,
    torsoLean: 4,
    headTilt: 2,
    backUpperArm: 14,
    backForearm: 92,
    frontUpperArm: 20,
    frontForearm: 98,
    backThigh: -11,
    backShin: -6,
    frontThigh: 12,
    frontShin: -6,
  },
  // Concrete Temptation Pose: Bending forward reaching down toward junk food prop
  grabTemptation: {
    hipOffsetY: 24,
    torsoLean: 42,
    headTilt: 24,
    backUpperArm: 18,
    backForearm: 24,
    frontUpperArm: 56,
    frontForearm: 22,
    backThigh: -18,
    backShin: -34,
    frontThigh: 26,
    frontShin: -38,
  },
  // Concrete Regret Pose: One knee & toe grounded strictly on groundY, looking down at dropped dumbbell
  kneelRegret: {
    hipOffsetY: 50,
    torsoLean: 34,
    headTilt: 38,
    backUpperArm: 22,
    backForearm: 36,
    frontUpperArm: 34,
    frontForearm: 24,
    backThigh: -18,
    backShin: -96,
    frontThigh: 58,
    frontShin: -90,
  },
  // Clean Natural Dismissive Wave: Back hand resting near hip, front elbow bent casually waving aside (ZERO zombie arms!)
  waveDismissClean: {
    hipOffsetY: 0,
    torsoLean: -8,
    headTilt: -6,
    backUpperArm: -8,
    backForearm: 44,
    frontUpperArm: 38,
    frontForearm: 88,
    backThigh: -10,
    backShin: -4,
    frontThigh: 12,
    frontShin: -4,
  },
  // Concrete Couch Lounge: Pelvis seated on sofa cushion (seatY = groundY - 38), reclined -22deg holding phone
  couchLounge: {
    hipOffsetY: 0,
    torsoLean: -22,
    headTilt: 18,
    backUpperArm: 36,
    backForearm: 84,
    frontUpperArm: 42,
    frontForearm: 88,
    backThigh: 72,
    backShin: -72,
    frontThigh: 80,
    frontShin: -78,
  },
  // Concrete Temptation Rejection: Planted athletic stance sweeping front arm firmly aside to push burger off-screen
  pushAway: {
    hipOffsetY: 6,
    torsoLean: 12,
    headTilt: 4,
    backUpperArm: -10,
    backForearm: 32,
    frontUpperArm: 86,
    frontForearm: 16,
    backThigh: -18,
    backShin: -8,
    frontThigh: 22,
    frontShin: -14,
  },
  // Pointing Diagonally UP toward MON calendar cell (use with facing="left" so raised arm points UP-LEFT at M!)
  pointUpMonday: {
    hipOffsetY: 0,
    torsoLean: -6,
    headTilt: -22,
    backUpperArm: 6,
    backForearm: 14,
    frontUpperArm: 138,
    frontForearm: 12,
    backThigh: -9,
    backShin: -4,
    frontThigh: 10,
    frontShin: -4,
  },
  // Concrete Victory Pose: Standing tall raising dumbbell cleanly overhead/shoulder in warm amber halo
  triumphHold: {
    hipOffsetY: 0,
    torsoLean: -2,
    headTilt: -6,
    backUpperArm: 12,
    backForearm: 20,
    frontUpperArm: 158,
    frontForearm: 14,
    backThigh: -12,
    backShin: -4,
    frontThigh: 12,
    frontShin: -4,
  },
  // FourEasyPayments: Pressing glowing [4x] kiosk pad cleanly at chest height
  buttonPress: {
    hipOffsetY: 4,
    torsoLean: 12,
    headTilt: 6,
    backUpperArm: -6,
    backForearm: 28,
    frontUpperArm: 54,
    frontForearm: 14,
    backThigh: -12,
    backShin: -5,
    frontThigh: 14,
    frontShin: -8,
  },
  // FourEasyPayments: Smug upright walk cycle carrying stacked shopping bag handles
  bagStrut: {
    hipOffsetY: 1,
    torsoLean: -6,
    headTilt: -6,
    backUpperArm: 18,
    backForearm: 74,
    frontUpperArm: 26,
    frontForearm: 76,
    backThigh: -14,
    backShin: -10,
    frontThigh: 16,
    frontShin: -8,
  },
  // FourEasyPayments: Releasing amber coin cleanly into SavingsJar mouth
  coinDrop: {
    hipOffsetY: 4,
    torsoLean: 14,
    headTilt: 14,
    backUpperArm: 6,
    backForearm: 16,
    frontUpperArm: 50,
    frontForearm: 24,
    backThigh: -10,
    backShin: -6,
    frontThigh: 14,
    frontShin: -8,
  },
  // FourEasyPayments: Knee-bent grounded brace facing into & pushing up fused avalanche boulder
  boulderPinStrain: {
    hipOffsetY: 28,
    torsoLean: 38,
    headTilt: -10,
    backUpperArm: 102,
    backForearm: 24,
    frontUpperArm: 112,
    frontForearm: 20,
    backThigh: -26,
    backShin: -34,
    frontThigh: 32,
    frontShin: -44,
  },
  // FourEasyPayments: Firm side-step palm shove sweeping [4x] kiosk cleanly off-frame
  kioskSwat: {
    hipOffsetY: 6,
    torsoLean: 12,
    headTilt: 4,
    backUpperArm: -10,
    backForearm: 34,
    frontUpperArm: 74,
    frontForearm: 14,
    backThigh: -18,
    backShin: -8,
    frontThigh: 22,
    frontShin: -14,
  },
  // FourEasyPayments: Grounded standing posture hustling task blocks on WorkBench
  workBenchHustle: {
    hipOffsetY: 4,
    torsoLean: 14,
    headTilt: 14,
    backUpperArm: 28,
    backForearm: 68,
    frontUpperArm: 40,
    frontForearm: 60,
    backThigh: -10,
    backShin: -6,
    frontThigh: 12,
    frontShin: -8,
  },
  // FourEasyPayments: Relaxed upright stride cradling intact amber-rimmed SneakerBox
  proudCarryWalk: {
    hipOffsetY: 2,
    torsoLean: -3,
    headTilt: -4,
    backUpperArm: 24,
    backForearm: 76,
    frontUpperArm: 32,
    frontForearm: 78,
    backThigh: -14,
    backShin: -10,
    frontThigh: 18,
    frontShin: -8,
  },
  // TwoAmDoomscrollTrap: Supine lying on MinimalBed (use anchorMode="pelvis", facing="right") scrolling GlowingPhone
  lieScrollPhone: {
    hipOffsetY: 0,
    torsoLean: -76,
    headTilt: 28,
    backUpperArm: 72,
    backForearm: 70,
    frontUpperArm: 82,
    frontForearm: 64,
    backThigh: 86,
    backShin: -10,
    frontThigh: 82,
    frontShin: -16,
  },
  // TwoAmDoomscrollTrap: Seated upright on bed edge (anchorMode="pelvis") placing GlowingPhone face-down
  phoneFlipDown: {
    hipOffsetY: 0,
    torsoLean: 12,
    headTilt: 16,
    backUpperArm: 6,
    backForearm: 18,
    frontUpperArm: 46,
    frontForearm: 24,
    backThigh: 64,
    backShin: -64,
    frontThigh: 72,
    frontShin: -72,
  },
  // TwoAmDoomscrollTrap: Relaxed supine horizontal sleep on MinimalBed (anchorMode="pelvis", facing="right")
  peacefulSleep: {
    hipOffsetY: 0,
    torsoLean: -82,
    headTilt: 6,
    backUpperArm: 84,
    backForearm: 16,
    frontUpperArm: 90,
    frontForearm: 22,
    backThigh: 88,
    backShin: -6,
    frontThigh: 84,
    frontShin: -10,
  },
  // TwoAmDoomscrollTrap: Slumped heavy morning stumble clutching temple after 2 AM scroll
  joltWakeStumble: {
    hipOffsetY: 16,
    torsoLean: 28,
    headTilt: 20,
    backUpperArm: 14,
    backForearm: 16,
    frontUpperArm: 52,
    frontForearm: 112,
    backThigh: -18,
    backShin: -22,
    frontThigh: 24,
    frontShin: -26,
  },
  // TwoAmDoomscrollTrap: Grounded collapse onto hands & knees strictly on groundY_A
  exhaustedKneeCollapse: {
    hipOffsetY: 54,
    torsoLean: 56,
    headTilt: 30,
    backUpperArm: 24,
    backForearm: 14,
    frontUpperArm: 36,
    frontForearm: 14,
    backThigh: 16,
    backShin: -102,
    frontThigh: 56,
    frontShin: -96,
  },
  // TwoAmDoomscrollTrap: Tall upright energetic morning stride at 100% energy
  refreshedMorningStride: {
    hipOffsetY: 0,
    torsoLean: -2,
    headTilt: -4,
    backUpperArm: -12,
    backForearm: 18,
    frontUpperArm: 28,
    frontForearm: 24,
    backThigh: -20,
    backShin: -12,
    frontThigh: 24,
    frontShin: -8,
  },
  // DoorDashHabitTrap: Slouched tired stance tapping glowing OrderPhone
  tiredPhoneTap: {
    hipOffsetY: 4,
    torsoLean: 10,
    headTilt: 16,
    backUpperArm: 28,
    backForearm: 84,
    frontUpperArm: 36,
    frontForearm: 78,
    backThigh: -10,
    backShin: -6,
    frontThigh: 12,
    frontShin: -8,
  },
  // DoorDashHabitTrap: Catching incoming -$30 DeliveryBox cleanly at chest height
  boxCatchEat: {
    hipOffsetY: 4,
    torsoLean: 6,
    headTilt: 4,
    backUpperArm: 34,
    backForearm: 70,
    frontUpperArm: 42,
    frontForearm: 68,
    backThigh: -12,
    backShin: -6,
    frontThigh: 14,
    frontShin: -8,
  },
  // DoorDashHabitTrap: Grounded upright stance flipping steaming -$6 SkilletMeal
  skilletCookFlip: {
    hipOffsetY: 2,
    torsoLean: 8,
    headTilt: 10,
    backUpperArm: 8,
    backForearm: 22,
    frontUpperArm: 46,
    frontForearm: 54,
    backThigh: -11,
    backShin: -5,
    frontThigh: 13,
    frontShin: -6,
  },
  // DoorDashHabitTrap: Defeated low slump on groundY_A with hands turned outward showing empty pockets
  emptyPocketsSlump: {
    hipOffsetY: 52,
    torsoLean: 24,
    headTilt: 30,
    backUpperArm: 14,
    backForearm: 44,
    frontUpperArm: 22,
    frontForearm: 48,
    backThigh: 52,
    backShin: -96,
    frontThigh: 62,
    frontShin: -96,
  },
  // DoorDashHabitTrap: Tall confident stride holding warm home-cooked meal plate
  confidentMoneyWalk: {
    hipOffsetY: 1,
    torsoLean: -2,
    headTilt: -4,
    backUpperArm: 22,
    backForearm: 74,
    frontUpperArm: 30,
    frontForearm: 76,
    backThigh: -16,
    backShin: -10,
    frontThigh: 20,
    frontShin: -8,
  },
  // SocialBatteryContrast: Energetic upright party chatting stance with expressive alternating gestures
  partyChatBounce: {
    hipOffsetY: 2,
    torsoLean: -2,
    headTilt: -4,
    backUpperArm: 24,
    backForearm: 78,
    frontUpperArm: 46,
    frontForearm: 66,
    backThigh: -12,
    backShin: -6,
    frontThigh: 14,
    frontShin: -6,
  },
  // SocialBatteryContrast: Stiff polite stance facing loud party crowd with elbows tucked in
  politeSmallTalkStrain: {
    hipOffsetY: 2,
    torsoLean: 6,
    headTilt: 6,
    backUpperArm: 10,
    backForearm: 58,
    frontUpperArm: 18,
    frontForearm: 66,
    backThigh: -9,
    backShin: -5,
    frontThigh: 10,
    frontShin: -5,
  },
  // SocialBatteryContrast: Heavy rounded-shoulder exhausted slump with hand touching forehead/temple
  drainedSlumpWalk: {
    hipOffsetY: 16,
    torsoLean: 24,
    headTilt: 18,
    backUpperArm: 8,
    backForearm: 16,
    frontUpperArm: 48,
    frontForearm: 112,
    backThigh: -14,
    backShin: -18,
    frontThigh: 18,
    frontShin: -20,
  },
  // SocialBatteryContrast: Grounded reach to pull RoomDoor shut or click WarmLamp switch
  doorShutClick: {
    hipOffsetY: 4,
    torsoLean: 10,
    headTilt: 4,
    backUpperArm: 6,
    backForearm: 18,
    frontUpperArm: 68,
    frontForearm: 22,
    backThigh: -11,
    backShin: -6,
    frontThigh: 14,
    frontShin: -8,
  },
  // SocialBatteryContrast: Relaxed grounded floor sit (hips low flush on groundY_B, legs resting comfortably forward)
  calmFloorSit: {
    hipOffsetY: 64,
    torsoLean: -5,
    headTilt: 4,
    backUpperArm: 20,
    backForearm: 58,
    frontUpperArm: 28,
    frontForearm: 54,
    backThigh: 88,
    backShin: -10,
    frontThigh: 84,
    frontShin: -6,
  },
  // SocialBatteryContrast: Reclined plush armchair sit (use anchorMode="pelvis" at seatY = groundY_B - 64)
  cozyChairSit: {
    hipOffsetY: 0,
    torsoLean: -11,
    headTilt: 6,
    backUpperArm: 26,
    backForearm: 78,
    frontUpperArm: 36,
    frontForearm: 74,
    backThigh: 76,
    backShin: -76,
    frontThigh: 84,
    frontShin: -82,
  },
  // IntrovertsHateSmallTalk: Stiff awkward standing hugging LoungeCup close to chest
  standAwkward: {
    hipOffsetY: 1,
    torsoLean: 4,
    headTilt: 5,
    backUpperArm: 16,
    backForearm: 78,
    frontUpperArm: 22,
    frontForearm: 84,
    backThigh: -7,
    backShin: -4,
    frontThigh: 8,
    frontShin: -4,
  },
  // IntrovertsHateSmallTalk: Subtle stiff step back away from intrusive small talk
  stepBackStiff: {
    hipOffsetY: 3,
    torsoLean: -9,
    headTilt: 6,
    backUpperArm: 14,
    backForearm: 84,
    frontUpperArm: 20,
    frontForearm: 90,
    backThigh: -18,
    backShin: -10,
    frontThigh: 12,
    frontShin: -6,
  },
  // IntrovertsHateSmallTalk: Slumped bench sit (anchorMode="pelvis" at seatY = 1300, feet flush on groundY = 1440 at scale ~1.48)
  sitSlumpBench: {
    hipOffsetY: 0,
    torsoLean: 16,
    headTilt: 18,
    backUpperArm: 14,
    backForearm: 68,
    frontUpperArm: 20,
    frontForearm: 74,
    backThigh: 52,
    backShin: -52,
    frontThigh: 50,
    frontShin: -50,
  },
  // IntrovertsHateSmallTalk: Upright eager lean-in on LoungeBench after a deep question lands
  sitLeanIn: {
    hipOffsetY: 0,
    torsoLean: 10,
    headTilt: -5,
    backUpperArm: 24,
    backForearm: 72,
    frontUpperArm: 36,
    frontForearm: 64,
    backThigh: 52,
    backShin: -52,
    frontThigh: 50,
    frontShin: -50,
  },
  // IntrovertsHateSmallTalk: Animated expressive storytelling seated on LoungeBench
  talkAnimated: {
    hipOffsetY: 0,
    torsoLean: 6,
    headTilt: -4,
    backUpperArm: 34,
    backForearm: 86,
    frontUpperArm: 56,
    frontForearm: 68,
    backThigh: 52,
    backShin: -52,
    frontThigh: 50,
    frontShin: -50,
  },
  // IntrovertsHateSmallTalk: Calm warm attentive listening seated on LoungeBench
  listenWarm: {
    hipOffsetY: 0,
    torsoLean: 5,
    headTilt: 5,
    backUpperArm: 14,
    backForearm: 62,
    frontUpperArm: 22,
    frontForearm: 68,
    backThigh: 52,
    backShin: -52,
    frontThigh: 50,
    frontShin: -50,
  },
  // IntrovertsHateSmallTalk: Relaxed social small-talk standing gesture
  chatCasual: {
    hipOffsetY: 1,
    torsoLean: -2,
    headTilt: -3,
    backUpperArm: 10,
    backForearm: 38,
    frontUpperArm: 46,
    frontForearm: 72,
    backThigh: -11,
    backShin: -5,
    frontThigh: 13,
    frontShin: -6,
  },
  // StopFakingLoud: Stepping calmly through entry doorway toward EntryTable
  enterRoom: {
    hipOffsetY: 2,
    torsoLean: 5,
    headTilt: 2,
    backUpperArm: -8,
    backForearm: 16,
    frontUpperArm: 22,
    frontForearm: 24,
    backThigh: -16,
    backShin: -10,
    frontThigh: 18,
    frontShin: -8,
  },
  // StopFakingLoud: Lifting GiantSmileMask up onto face with both hands
  putOnMask: {
    hipOffsetY: 1,
    torsoLean: -3,
    headTilt: -4,
    backUpperArm: 58,
    backForearm: 102,
    frontUpperArm: 68,
    frontForearm: 96,
    backThigh: -10,
    backShin: -4,
    frontThigh: 11,
    frontShin: -5,
  },
  // StopFakingLoud: Over-the-top loud extrovert wave with wide high arm
  waveLoud: {
    hipOffsetY: 0,
    torsoLean: -8,
    headTilt: -6,
    backUpperArm: 28,
    backForearm: 58,
    frontUpperArm: 138,
    frontForearm: 28,
    backThigh: -14,
    backShin: -5,
    frontThigh: 16,
    frontShin: -6,
  },
  // StopFakingLoud: Setting GiantSmileMask firmly down onto EntryTable surfaceY
  setDownMask: {
    hipOffsetY: 8,
    torsoLean: 16,
    headTilt: 14,
    backUpperArm: 36,
    backForearm: 36,
    frontUpperArm: 48,
    frontForearm: 32,
    backThigh: -12,
    backShin: -8,
    frontThigh: 16,
    frontShin: -14,
  },
  // StopFakingLoud: Heavily hunched & trembling under 120 LB cracked stone mask
  hunchHeavy: {
    hipOffsetY: 26,
    torsoLean: 38,
    headTilt: 24,
    backUpperArm: 42,
    backForearm: 92,
    frontUpperArm: 52,
    frontForearm: 88,
    backThigh: -18,
    backShin: -32,
    frontThigh: 24,
    frontShin: -38,
  },
  // StopFakingLoud: Calm grounded chair sit (anchorMode="pelvis" at seatY = groundY - 103 at scale 1.16)
  sitCalmChat: {
    hipOffsetY: 0,
    torsoLean: 4,
    headTilt: 2,
    backUpperArm: 20,
    backForearm: 62,
    frontUpperArm: 36,
    frontForearm: 58,
    backThigh: 58,
    backShin: -58,
    frontThigh: 56,
    frontShin: -56,
  },
  // StopFakingLoud: Exhausted floor collapse leaning back against locked bedroom door (anchorMode="ground")
  collapseDoor: {
    hipOffsetY: 64,
    torsoLean: -16,
    headTilt: 30,
    backUpperArm: 14,
    backForearm: 26,
    frontUpperArm: 22,
    frontForearm: 34,
    backThigh: 64,
    backShin: -86,
    frontThigh: 72,
    frontShin: -88,
  },
  // StopFakingLoud: Relaxed upright peaceful chair rest at 10 PM holding warm mug (anchorMode="pelvis")
  relaxChair: {
    hipOffsetY: 0,
    torsoLean: -7,
    headTilt: -2,
    backUpperArm: 18,
    backForearm: 68,
    frontUpperArm: 30,
    frontForearm: 74,
    backThigh: 58,
    backShin: -58,
    frontThigh: 56,
    frontShin: -56,
  },
  // QuietMindsHear: Leaning forward slamming both palms onto conference table surfaceY
  loudTableSlam: {
    hipOffsetY: 8,
    torsoLean: 24,
    headTilt: -6,
    backUpperArm: 46,
    backForearm: 24,
    frontUpperArm: 54,
    frontForearm: 18,
    backThigh: -18,
    backShin: -8,
    frontThigh: 18,
    frontShin: -14,
  },
  // QuietMindsHear: Smug standing pose pointing mockingly straight across the table
  loudPointMock: {
    hipOffsetY: 0,
    torsoLean: -6,
    headTilt: -4,
    backUpperArm: 8,
    backForearm: 48,
    frontUpperArm: 86,
    frontForearm: 6,
    backThigh: -12,
    backShin: -4,
    frontThigh: 14,
    frontShin: -6,
  },
  // QuietMindsHear: Exhausted wheezing slump in left office chair (anchorMode="pelvis", feet flush on groundY at scale 1.52)
  loudWheezeSlump: {
    hipOffsetY: 0,
    torsoLean: -22,
    headTilt: -18,
    backUpperArm: 10,
    backForearm: 24,
    frontUpperArm: 18,
    frontForearm: 32,
    backThigh: 48,
    backShin: -48,
    frontThigh: 46,
    frontShin: -46,
  },
  // QuietMindsHear: Calm seated observation in right chair, chin lightly resting on hand (anchorMode="pelvis")
  introvertSitObserve: {
    hipOffsetY: 0,
    torsoLean: 6,
    headTilt: 4,
    backUpperArm: 14,
    backForearm: 58,
    frontUpperArm: 38,
    frontForearm: 106,
    backThigh: 48,
    backShin: -48,
    frontThigh: 46,
    frontShin: -46,
  },
  // QuietMindsHear: Deep calm breath seated while lifting PrecisionSolutionProp cleanly
  introvertBreathConnect: {
    hipOffsetY: 0,
    torsoLean: -2,
    headTilt: -4,
    backUpperArm: 14,
    backForearm: 52,
    frontUpperArm: 58,
    frontForearm: 56,
    backThigh: 48,
    backShin: -48,
    frontThigh: 46,
    frontShin: -46,
  },
  // QuietMindsHear: Calm forward lean placing PrecisionSolutionProp onto center table surfaceY
  introvertPlaceSolution: {
    hipOffsetY: 10,
    torsoLean: 24,
    headTilt: 10,
    backUpperArm: 12,
    backForearm: 24,
    frontUpperArm: 68,
    frontForearm: 22,
    backThigh: -14,
    backShin: -8,
    frontThigh: 20,
    frontShin: -18,
  },
  // QuietMindsHear: Composed upright standing confidence beside the solved boardroom table
  introvertCalmStand: {
    hipOffsetY: 0,
    torsoLean: -2,
    headTilt: -2,
    backUpperArm: 6,
    backForearm: 12,
    frontUpperArm: 12,
    frontForearm: 14,
    backThigh: -10,
    backShin: -4,
    frontThigh: 11,
    frontShin: -4,
  },
  // QuietMindsHear: Seated background colleague behind conference table (use hideLegs=true)
  colleagueSeatedTurn: {
    hipOffsetY: 0,
    torsoLean: 4,
    headTilt: 2,
    backUpperArm: 18,
    backForearm: 58,
    frontUpperArm: 22,
    frontForearm: 62,
    backThigh: 72,
    backShin: -72,
    frontThigh: 72,
    frontShin: -72,
  },
  // DeliveryTrapShort: Slumped deep on living room couch (seatY = groundY - 72 at scale 1.10)
  slumpCouch: {
    hipOffsetY: 0,
    torsoLean: -20,
    headTilt: 20,
    backUpperArm: 12,
    backForearm: 32,
    frontUpperArm: 22,
    frontForearm: 28,
    backThigh: 74,
    backShin: -102,
    frontThigh: 78,
    frontShin: -96,
  },
  // DeliveryTrapShort: Seated couch phone tap (back hand holds glowing phone, front finger taps screen)
  phoneTap: {
    hipOffsetY: 0,
    torsoLean: -8,
    headTilt: 16,
    backUpperArm: 26,
    backForearm: 74,
    frontUpperArm: 34,
    frontForearm: 64,
    backThigh: 74,
    backShin: -102,
    frontThigh: 78,
    frontShin: -96,
  },
  // DeliveryTrapShort: Grounded kitchen stove stance gripping skillet handle for pan toss
  panFlip: {
    hipOffsetY: 3,
    torsoLean: 10,
    headTilt: 6,
    backUpperArm: 8,
    backForearm: 24,
    frontUpperArm: 52,
    frontForearm: 34,
    backThigh: -12,
    backShin: -6,
    frontThigh: 14,
    frontShin: -10,
  },
  // DeliveryTrapShort: Standing content holding warm dinner bowl & enjoying home-cooked bite
  eatBowl: {
    hipOffsetY: 1,
    torsoLean: 3,
    headTilt: 4,
    backUpperArm: 24,
    backForearm: 76,
    frontUpperArm: 34,
    frontForearm: 96,
    backThigh: -10,
    backShin: -4,
    frontThigh: 11,
    frontShin: -5,
  },
  // DeliveryTrapShort: Standing stunned turning empty pockets outward staring at $0 balance
  shockEmpty: {
    hipOffsetY: 2,
    torsoLean: -8,
    headTilt: -4,
    backUpperArm: -14,
    backForearm: 38,
    frontUpperArm: 42,
    frontForearm: 44,
    backThigh: -13,
    backShin: -6,
    frontThigh: 15,
    frontShin: -6,
  },
  // CreditCardDebtShort: Casual relaxed one-hand flick of tiny $50 minimum coin
  casualNudge: {
    hipOffsetY: 1,
    torsoLean: -4,
    headTilt: -2,
    backUpperArm: 4,
    backForearm: 16,
    frontUpperArm: 48,
    frontForearm: 38,
    backThigh: -10,
    backShin: -4,
    frontThigh: 12,
    frontShin: -5,
  },
  // CreditCardDebtShort: Startled/strained brace with both hands pushing back against sliding monolith
  braceImpact: {
    hipOffsetY: 16,
    torsoLean: 22,
    headTilt: -6,
    backUpperArm: 74,
    backForearm: 24,
    frontUpperArm: 86,
    frontForearm: 18,
    backThigh: -26,
    backShin: -18,
    frontThigh: 24,
    frontShin: -28,
  },
  // CreditCardDebtShort: Pinned backward against study chair cushion (seatY = groundY - 67 at scale 1.10)
  pinnedSit: {
    hipOffsetY: 0,
    torsoLean: -16,
    headTilt: 14,
    backUpperArm: 54,
    backForearm: 42,
    frontUpperArm: 72,
    frontForearm: 32,
    backThigh: 78,
    backShin: -106,
    frontThigh: 80,
    frontShin: -108,
  },
  // CreditCardDebtShort: Resolute athletic strike launching heavy $500 coin disc forward
  powerThrow: {
    hipOffsetY: 8,
    torsoLean: 18,
    headTilt: -4,
    backUpperArm: -16,
    backForearm: 34,
    frontUpperArm: 94,
    frontForearm: 14,
    backThigh: -22,
    backShin: -12,
    frontThigh: 24,
    frontShin: -18,
  },
  // CreditCardDebtShort: Relieved confident victory stance over wide-open $0 debt floor
  victoryStand: {
    hipOffsetY: 0,
    torsoLean: -5,
    headTilt: -6,
    backUpperArm: -10,
    backForearm: 44,
    frontUpperArm: 14,
    frontForearm: 48,
    backThigh: -11,
    backShin: -3,
    frontThigh: 12,
    frontShin: -3,
  },
  // FourMinersBlueprint: Grounded athletic pickaxe/shovel digging stance
  digSwing: {
    hipOffsetY: 12,
    torsoLean: 22,
    headTilt: 4,
    backUpperArm: 44,
    backForearm: 46,
    frontUpperArm: 68,
    frontForearm: 32,
    backThigh: -20,
    backShin: -14,
    frontThigh: 24,
    frontShin: -22,
  },
  // FourMinersBlueprint: Grounded upright stance hoisting timber support beam to ceilingY
  installBeam: {
    hipOffsetY: 2,
    torsoLean: 4,
    headTilt: -14,
    backUpperArm: 132,
    backForearm: 24,
    frontUpperArm: 146,
    frontForearm: 18,
    backThigh: -12,
    backShin: -6,
    frontThigh: 14,
    frontShin: -8,
  },
  // FourMinersBlueprint: Relaxed seated crate pose (pelvis-to-foot = 45px at scale 0.64) admiring 1 gem
  admireGem: {
    hipOffsetY: 0,
    torsoLean: -10,
    headTilt: 4,
    backUpperArm: 8,
    backForearm: 32,
    frontUpperArm: 48,
    frontForearm: 68,
    backThigh: 72,
    backShin: -96,
    frontThigh: 74,
    frontShin: -94,
  },
  // FourMinersBlueprint: Kneeling exhausted/shocked on groundY in front of collapsed tunnel rubble
  kneelExhausted: {
    hipOffsetY: 48,
    torsoLean: 34,
    headTilt: 28,
    backUpperArm: 18,
    backForearm: 26,
    frontUpperArm: 28,
    frontForearm: 22,
    backThigh: -18,
    backShin: -98,
    frontThigh: 56,
    frontShin: -92,
  },
  // ThirtyDaysReadingEditorial: Grounded seated calm reading at desk (pelvis on seatY, shoulders cleanly above surfaceY)
  sitReadCalm: {
    hipOffsetY: 0,
    torsoLean: 8,
    headTilt: 18,
    backUpperArm: 22,
    backForearm: 48,
    frontUpperArm: 32,
    frontForearm: 54,
    backThigh: 20,
    backShin: -22,
    frontThigh: 26,
    frontShin: -28,
  },
  // ThirtyDaysReadingEditorial: Focused forward-leaning intense page-devouring reading
  sitReadIntense: {
    hipOffsetY: 0,
    torsoLean: 14,
    headTilt: 22,
    backUpperArm: 28,
    backForearm: 58,
    frontUpperArm: 38,
    frontForearm: 62,
    backThigh: 18,
    backShin: -20,
    frontThigh: 28,
    frontShin: -30,
  },
  // ThirtyDaysReadingEditorial: Defeated slump over closed desk book (head & folded arms rest neatly on surfaceY)
  slumpDesk: {
    hipOffsetY: 0,
    torsoLean: 34,
    headTilt: 28,
    backUpperArm: 26,
    backForearm: 46,
    frontUpperArm: 34,
    frontForearm: 52,
    backThigh: 22,
    backShin: -24,
    frontThigh: 28,
    frontShin: -30,
  },
  // ThirtyDaysReadingEditorial: Dynamic mid-turn hand lift flipping open book page
  turnPage: {
    hipOffsetY: 0,
    torsoLean: 12,
    headTilt: 18,
    backUpperArm: 22,
    backForearm: 52,
    frontUpperArm: 48,
    frontForearm: 68,
    backThigh: 20,
    backShin: -22,
    frontThigh: 26,
    frontShin: -28,
  },
  // ThirtyDaysReadingEditorial: Calm upright satisfied posture closing finished book cleanly
  closeBookNeat: {
    hipOffsetY: 0,
    torsoLean: 3,
    headTilt: 8,
    backUpperArm: 16,
    backForearm: 44,
    frontUpperArm: 26,
    frontForearm: 52,
    backThigh: 20,
    backShin: -22,
    frontThigh: 26,
    frontShin: -28,
  },
  // TwoHundredTwentyYearsEditorial: Grounded standing reach dropping $200 bill into glass vault slot
  dropBill: {
    hipOffsetY: 2,
    torsoLean: 10,
    headTilt: -6,
    backUpperArm: 12,
    backForearm: 24,
    frontUpperArm: 96,
    frontForearm: 32,
    backThigh: -10,
    backShin: -5,
    frontThigh: 12,
    frontShin: -6,
  },
  // TwoHundredTwentyYearsEditorial: Casual carefree standing sipping iced coffee while unboxing
  holdCoffeeBox: {
    hipOffsetY: 0,
    torsoLean: -4,
    headTilt: -4,
    backUpperArm: 16,
    backForearm: 42,
    frontUpperArm: 34,
    frontForearm: 78,
    backThigh: -11,
    backShin: -4,
    frontThigh: 12,
    frontShin: -4,
  },
  // TwoHundredTwentyYearsEditorial: Leaning forward worried watching inflation shrink cash stack
  worryShrink: {
    hipOffsetY: 4,
    torsoLean: 14,
    headTilt: 12,
    backUpperArm: 16,
    backForearm: 56,
    frontUpperArm: 48,
    frontForearm: 66,
    backThigh: -12,
    backShin: -6,
    frontThigh: 14,
    frontShin: -8,
  },
  // TwoHundredTwentyYearsEditorial: Calm proud upright stance watching compounding engine work
  watchProud: {
    hipOffsetY: 0,
    torsoLean: -4,
    headTilt: -8,
    backUpperArm: 8,
    backForearm: 48,
    frontUpperArm: 16,
    frontForearm: 54,
    backThigh: -10,
    backShin: -4,
    frontThigh: 12,
    frontShin: -4,
  },
  // WeightOfLifeShort: Anatomically grounded uphill boulder pushing (front knee dynamically solved to hill, arms angled uphill into boulder rim!)
  pushStrain: {
    hipOffsetY: 16,
    torsoLean: 32,
    headTilt: 4,
    backUpperArm: 86,
    backForearm: 18,
    frontUpperArm: 94,
    frontForearm: 16,
    backThigh: -22,
    backShin: -8,
    frontThigh: 54,
    frontShin: -72,
  },
  // WeightOfLifeShort: Skidding backward down slope bracing uphill with both feet on slope
  slipSkid: {
    hipOffsetY: 22,
    torsoLean: 24,
    headTilt: 12,
    backUpperArm: 88,
    backForearm: 22,
    frontUpperArm: 96,
    frontForearm: 16,
    backThigh: -18,
    backShin: -18,
    frontThigh: 48,
    frontShin: -64,
  },
  // WeightOfLifeShort: Energetic uphill ally sprint catching up from cottage
  sprintIn: {
    hipOffsetY: 12,
    torsoLean: 24,
    headTilt: -4,
    backUpperArm: -20,
    backForearm: 64,
    frontUpperArm: 52,
    frontForearm: 70,
    backThigh: -26,
    backShin: -34,
    frontThigh: 58,
    frontShin: -64,
  },
  // WeightOfLifeShort: Synchronized uphill team push (front knee solved to hill, hands pressing partner's upper back!)
  teamPushSync: {
    hipOffsetY: 14,
    torsoLean: 28,
    headTilt: 2,
    backUpperArm: 78,
    backForearm: 16,
    frontUpperArm: 86,
    frontForearm: 14,
    backThigh: -20,
    backShin: -8,
    frontThigh: 52,
    frontShin: -68,
  },
  // WeightOfLifeShort: Warm open-arm summit embrace before merging into golden light
  embraceMerge: {
    hipOffsetY: 2,
    torsoLean: 14,
    headTilt: 8,
    backUpperArm: 58,
    backForearm: 54,
    frontUpperArm: 68,
    frontForearm: 58,
    backThigh: -10,
    backShin: -6,
    frontThigh: 12,
    frontShin: -8,
  },
  // WeightOfLifeShort: Triumphant summit silhouette raising one fist into the sunrise sky
  victoryFist: {
    hipOffsetY: 0,
    torsoLean: -6,
    headTilt: -14,
    backUpperArm: -6,
    backForearm: 26,
    frontUpperArm: 158,
    frontForearm: 12,
    backThigh: -12,
    backShin: -4,
    frontThigh: 14,
    frontShin: -4,
  },
  // MindsetRailRaceShort: Energetic explosive sprint pushing minecart handle (palms exact at handle height!)
  pushSprint: {
    hipOffsetY: 18,
    torsoLean: 30,
    headTilt: -2,
    backUpperArm: 48,
    backForearm: 26,
    frontUpperArm: 56,
    frontForearm: 22,
    backThigh: -28,
    backShin: -18,
    frontThigh: 30,
    frontShin: -34,
  },
  // MindsetRailRaceShort: Calm ergonomic upright push on minecart handle (palms exact at handle height!)
  pushSteady: {
    hipOffsetY: 12,
    torsoLean: 20,
    headTilt: 2,
    backUpperArm: 42,
    backForearm: 30,
    frontUpperArm: 50,
    frontForearm: 26,
    backThigh: -18,
    backShin: -10,
    frontThigh: 20,
    frontShin: -22,
  },
  // MindsetRailRaceShort: Extreme low-hunch manic push straining toward burnout (palms exact at handle height!)
  pushOverheat: {
    hipOffsetY: 26,
    torsoLean: 42,
    headTilt: 6,
    backUpperArm: 52,
    backForearm: 24,
    frontUpperArm: 60,
    frontForearm: 20,
    backThigh: -32,
    backShin: -16,
    frontThigh: 34,
    frontShin: -42,
  },
  // MindsetRailRaceShort: Grounded exhausted kneel/collapse on rail track after axle jam (both knees/feet low!)
  collapseRail: {
    hipOffsetY: 58,
    torsoLean: 46,
    headTilt: 26,
    backUpperArm: 32,
    backForearm: 18,
    frontUpperArm: 42,
    frontForearm: 14,
    backThigh: -4,
    backShin: -84,
    frontThigh: 58,
    frontShin: -96,
  },
  // MindsetRailRaceShort: Standing upright sketching equations on whiteboard with raised marker hand (Overthinking)
  writeWhiteboard: {
    hipOffsetY: 0,
    torsoLean: 6,
    headTilt: -4,
    backUpperArm: 14,
    backForearm: 78,
    frontUpperArm: 74,
    frontForearm: 44,
    backThigh: -10,
    backShin: -4,
    frontThigh: 12,
    frontShin: -6,
  },
  // MindsetRailRaceShort: Grounded seated slump directly on steel rail (legs stretched flat along rail, anchorMode="pelvis"!)
  sitRailSlump: {
    hipOffsetY: 0,
    torsoLean: -14,
    headTilt: 18,
    backUpperArm: -24,
    backForearm: 16,
    frontUpperArm: 34,
    frontForearm: 24,
    backThigh: 84,
    backShin: -6,
    frontThigh: 90,
    frontShin: -4,
  },
  // MindsetRailRaceShort: Calm proud upright celebration beside 100m finish cart (Discipline)
  finishCheer: {
    hipOffsetY: 0,
    torsoLean: -4,
    headTilt: -10,
    backUpperArm: 8,
    backForearm: 28,
    frontUpperArm: 152,
    frontForearm: 14,
    backThigh: -11,
    backShin: -4,
    frontThigh: 13,
    frontShin: -4,
  },
  // WhoDoesntLetGo: 4-Climber Cliff Metaphor biomechanical climbing & summit poses
  climbing_reach: {
    hipOffsetY: 0,
    torsoLean: 12,
    headTilt: -18,
    backUpperArm: 78,
    backForearm: 74,
    frontUpperArm: 128,
    frontForearm: 24,
    backThigh: 46,
    backShin: -28,
    frontThigh: 78,
    frontShin: -66,
  },
  climbing_pull: {
    hipOffsetY: 0,
    torsoLean: 14,
    headTilt: -14,
    backUpperArm: 124,
    backForearm: 28,
    frontUpperArm: 68,
    frontForearm: 88,
    backThigh: 76,
    backShin: -64,
    frontThigh: 44,
    frontShin: -26,
  },
  climbing_slip: {
    hipOffsetY: 6,
    torsoLean: -4,
    headTilt: 14,
    backUpperArm: 112,
    backForearm: 32,
    frontUpperArm: 132,
    frontForearm: 16,
    backThigh: -14,
    backShin: -42,
    frontThigh: 34,
    frontShin: -18,
  },
  climbing_falling: {
    hipOffsetY: 10,
    torsoLean: -28,
    headTilt: -12,
    backUpperArm: 126,
    backForearm: 44,
    frontUpperArm: 148,
    frontForearm: 26,
    backThigh: 12,
    backShin: -54,
    frontThigh: 48,
    frontShin: -64,
  },
  summit_stand: {
    hipOffsetY: 0,
    torsoLean: 1,
    headTilt: -4,
    backUpperArm: 6,
    backForearm: 12,
    frontUpperArm: 12,
    frontForearm: 16,
    backThigh: -11,
    backShin: -4,
    frontThigh: 12,
    frontShin: -4,
  },
  flag_touch: {
    hipOffsetY: 0,
    torsoLean: 5,
    headTilt: -6,
    backUpperArm: 6,
    backForearm: 14,
    frontUpperArm: 86,
    frontForearm: 18,
    backThigh: -11,
    backShin: -4,
    frontThigh: 13,
    frontShin: -4,
  },
  // ThreeSixtyFiveRunShort: 365-Day Endurance Running, Grit & Overhead Boat Carry Poses
  run_cycle: {
    hipOffsetY: 10,
    torsoLean: 18,
    headTilt: -6,
    backUpperArm: -24,
    backForearm: 76,
    frontUpperArm: 46,
    frontForearm: 84,
    backThigh: -32,
    backShin: -54,
    frontThigh: 44,
    frontShin: -38,
  },
  sit_quit: {
    hipOffsetY: 54,
    torsoLean: 14,
    headTilt: 24,
    backUpperArm: 28,
    backForearm: 44,
    frontUpperArm: 36,
    frontForearm: 50,
    backThigh: 72,
    backShin: -84,
    frontThigh: 82,
    frontShin: -88,
  },
  hands_on_knees_rest: {
    hipOffsetY: 22,
    torsoLean: 46,
    headTilt: 16,
    backUpperArm: 14,
    backForearm: 16,
    frontUpperArm: 22,
    frontForearm: 14,
    backThigh: -18,
    backShin: -18,
    frontThigh: 24,
    frontShin: -26,
  },
  trip_stumble: {
    hipOffsetY: 32,
    torsoLean: 52,
    headTilt: -8,
    backUpperArm: 68,
    backForearm: 24,
    frontUpperArm: 86,
    frontForearm: 16,
    backThigh: -44,
    backShin: -48,
    frontThigh: 38,
    frontShin: -58,
  },
  collapse_pushup: {
    hipOffsetY: 56,
    torsoLean: 68,
    headTilt: -26,
    backUpperArm: 36,
    backForearm: 12,
    frontUpperArm: 42,
    frontForearm: 10,
    backThigh: -46,
    backShin: -22,
    frontThigh: 22,
    frontShin: -82,
  },
  sit_tape_ankle: {
    hipOffsetY: 58,
    torsoLean: 38,
    headTilt: 26,
    backUpperArm: 52,
    backForearm: 38,
    frontUpperArm: 58,
    frontForearm: 32,
    backThigh: 58,
    backShin: -78,
    frontThigh: 82,
    frontShin: -64,
  },
  carry_boat_run: {
    hipOffsetY: 12,
    torsoLean: 12,
    headTilt: -8,
    backUpperArm: 148,
    backForearm: 22,
    frontUpperArm: 158,
    frontForearm: 16,
    backThigh: -30,
    backShin: -46,
    frontThigh: 42,
    frontShin: -34,
  },
};

const clamp = (v: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, v));

/**
 * Enforces strict human anatomical limits on every joint so elbows never bend
 * backward (< 0 deg) or behind the torso/neck into triangular wing glitches.
 */
export const clampAnatomicalPose = (pose: StickmanPose): StickmanPose => {
  const torsoLean = clamp(pose.torsoLean, -84, 86);
  const headTilt = clamp(pose.headTilt, -40, 46);

  // Shoulders stay within natural anatomical swing range (allows natural walk arm counter-swing)
  const backUpperArm = clamp(pose.backUpperArm, -32, 172);
  const frontUpperArm = clamp(pose.frontUpperArm, -32, 174);

  // Elbows ONLY flex forward (>= 0 deg), never hyperextend backward!
  // Also prevent high-flexion behind torso when upperArm < 0
  const maxBackFlex = backUpperArm < 0 ? 48 : 138;
  const maxFrontFlex = frontUpperArm < 0 ? 48 : 138;
  const backForearm = clamp(pose.backForearm, 0, maxBackFlex);
  const frontForearm = clamp(pose.frontForearm, 0, maxFrontFlex);

  // Knees ONLY bend backward (<= 0 deg)
  const backThigh = clamp(pose.backThigh, -58, 95);
  const frontThigh = clamp(pose.frontThigh, -58, 95);
  const backShin = clamp(pose.backShin, -125, 0);
  const frontShin = clamp(pose.frontShin, -125, 0);

  return {
    hipOffsetY: clamp(pose.hipOffsetY, -90, 72),
    torsoLean,
    headTilt,
    backUpperArm,
    backForearm,
    frontUpperArm,
    frontForearm,
    backThigh,
    backShin,
    frontThigh,
    frontShin,
  };
};

export const interpolatePose = (
  a: StickmanPose,
  b: StickmanPose,
  t: number
): StickmanPose => {
  const clamped = clamp(t, 0, 1);
  return {
    hipOffsetY: lerp(a.hipOffsetY, b.hipOffsetY, clamped),
    torsoLean: lerp(a.torsoLean, b.torsoLean, clamped),
    headTilt: lerp(a.headTilt, b.headTilt, clamped),
    backUpperArm: lerp(a.backUpperArm, b.backUpperArm, clamped),
    backForearm: lerp(a.backForearm, b.backForearm, clamped),
    frontUpperArm: lerp(a.frontUpperArm, b.frontUpperArm, clamped),
    frontForearm: lerp(a.frontForearm, b.frontForearm, clamped),
    backThigh: lerp(a.backThigh, b.backThigh, clamped),
    backShin: lerp(a.backShin, b.backShin, clamped),
    frontThigh: lerp(a.frontThigh, b.frontThigh, clamped),
    frontShin: lerp(a.frontShin, b.frontShin, clamped),
  };
};

/**
 * True biomechanical 4-phase human walk cycle (Contact -> Down -> Passing -> Up).
 * Drive `phase` directly from horizontal distance traveled:
 *   `phase = (Math.abs(x - xStart) / stepLengthPx) * Math.PI` (recommended stepLengthPx = 76..84)
 * so every heel-strike plants cleanly with ZERO foot-sliding and symmetric leg crossover.
 */
export const computeWalkCyclePose = (
  phase: number,
  options: {
    style?: "tired" | "normal" | "confident" | "carry";
    amp?: number;
  } = {}
): StickmanPose => {
  const { style = "normal", amp = 1 } = options;
  const a = clamp(amp, 0, 1.25);

  const strideDeg =
    (style === "tired" ? 25 : style === "confident" ? 30 : style === "carry" ? 27 : 26) * a;
  const armSwingDeg =
    (style === "tired" ? 24 : style === "confident" ? 28 : 25) * a;

  const evalLeg = (theta: number) => {
    const thigh = Math.sin(theta) * strideDeg + 2 * a;
    // Swing phase (cos > 0): knee bends deeply (~-54 deg) as foot lifts & passes hip, extends right before contact
    const swingLift = Math.max(0, Math.cos(theta - 0.35));
    const swingKnee = -54 * a * Math.pow(swingLift, 1.3);
    // Stance phase weight-absorption right after heel-strike contact
    const stanceAbsorb =
      Math.max(0, Math.sin(theta - 0.55)) * Math.max(0, -Math.cos(theta)) * -12 * a;
    const shin = clamp(-4 + swingKnee + stanceAbsorb, -68, -3);
    return { thigh, shin };
  };

  const front = evalLeg(phase);
  const back = evalLeg(phase + Math.PI);

  // Subtle double-frequency bounce & torso follow-through (StickmanRig's groundAdjustY
  // naturally lifts the hip on passing stance; this adds soft weight absorption on Down)
  const doubleSin = Math.sin(2 * phase);
  const downAbsorb = Math.max(0, -Math.cos(2 * phase - 0.35)) * 3.5 * a;

  const baseLean =
    style === "tired" ? 11 : style === "confident" ? 3 : style === "carry" ? -1 : 7;
  const baseHead =
    style === "tired" ? 12 : style === "confident" ? -3 : style === "carry" ? -4 : 2;

  const torsoLean = baseLean + doubleSin * (style === "tired" ? 2.4 : 1.7) * a;
  const headTilt = baseHead - Math.sin(2 * phase - 0.45) * 1.8 * a;

  // Arms: either steady chest-level carry or contralateral counter-swing (opposite to legs!)
  let backUpperArm: number;
  let backForearm: number;
  let frontUpperArm: number;
  let frontForearm: number;

  if (style === "carry") {
    const carryBob = doubleSin * 2.2 * a;
    backUpperArm = 22 + carryBob;
    backForearm = 74 - carryBob * 0.6;
    frontUpperArm = 30 + carryBob;
    frontForearm = 76 - carryBob * 0.6;
  } else {
    const armPhase = phase - 0.18; // natural shoulder follow-through lag
    const frontSwing = -Math.sin(armPhase); // opposite front thigh!
    const backSwing = Math.sin(armPhase); // opposite back thigh!
    const forwardBias = style === "tired" ? 6 : 3;
    frontUpperArm = frontSwing * armSwingDeg + forwardBias;
    frontForearm = 14 + Math.max(0, frontSwing) * 26 * a + (style === "tired" ? -4 : 0);
    backUpperArm = backSwing * armSwingDeg + forwardBias;
    backForearm = 14 + Math.max(0, backSwing) * 26 * a + (style === "tired" ? -4 : 0);
  }

  return clampAnatomicalPose({
    hipOffsetY: downAbsorb + (style === "tired" ? 3 : 0),
    torsoLean,
    headTilt,
    backUpperArm,
    backForearm,
    frontUpperArm,
    frontForearm,
    backThigh: back.thigh,
    backShin: back.shin,
    frontThigh: front.thigh,
    frontShin: front.shin,
  });
};

const DEG_TO_RAD = Math.PI / 180;

// Proportions in local unit space (total neutral height ~226 units, ground at y = 0)
export const STICKMAN_BONES = {
  thigh: 58,
  shin: 56,
  torso: 72,
  neck: 14,
  headRadius: 22,
  upperArm: 45,
  forearm: 43,
} as const;

const resolvePose = (pose: StickmanPoseName | StickmanPose): StickmanPose => {
  return typeof pose === "string" ? STICKMAN_POSES[pose] : pose;
};

const limbEnd = (
  originX: number,
  originY: number,
  length: number,
  angleDeg: number
): Point2D => {
  const rad = angleDeg * DEG_TO_RAD;
  return {
    x: originX + Math.sin(rad) * length,
    y: originY + Math.cos(rad) * length,
  };
};

/**
 * Pure deterministic FK joint solver.
 * Use this externally when attaching props (bags, clickers, straps, task folders)
 * strictly to exact world-space `frontHand` or `backHand` (x, y) coordinates.
 */
export const computeStickmanJoints = (params: {
  pose: StickmanPoseName | StickmanPose;
  blendToPose?: StickmanPoseName | StickmanPose;
  blendFactor?: number;
  poseOffset?: Partial<StickmanPose>;
  x?: number;
  y?: number;
  scale?: number;
  facing?: "right" | "left";
  /** "ground" anchors lowest foot to y (default); "pelvis" anchors hip directly to y (for seated driving poses) */
  anchorMode?: "ground" | "pelvis";
}): { local: StickmanJoints; world: StickmanJoints } => {
  const {
    pose,
    blendToPose,
    blendFactor = 0,
    poseOffset,
    x = 0,
    y = 0,
    scale = 1,
    facing = "right",
    anchorMode = "ground",
  } = params;

  const base = resolvePose(pose);
  const blended = blendToPose
    ? interpolatePose(base, resolvePose(blendToPose), blendFactor)
    : base;

  const rawPose: StickmanPose = poseOffset
    ? {
        hipOffsetY: blended.hipOffsetY + (poseOffset.hipOffsetY ?? 0),
        torsoLean: blended.torsoLean + (poseOffset.torsoLean ?? 0),
        headTilt: blended.headTilt + (poseOffset.headTilt ?? 0),
        backUpperArm: blended.backUpperArm + (poseOffset.backUpperArm ?? 0),
        backForearm: blended.backForearm + (poseOffset.backForearm ?? 0),
        frontUpperArm: blended.frontUpperArm + (poseOffset.frontUpperArm ?? 0),
        frontForearm: blended.frontForearm + (poseOffset.frontForearm ?? 0),
        backThigh: blended.backThigh + (poseOffset.backThigh ?? 0),
        backShin: blended.backShin + (poseOffset.backShin ?? 0),
        frontThigh: blended.frontThigh + (poseOffset.frontThigh ?? 0),
        frontShin: blended.frontShin + (poseOffset.frontShin ?? 0),
      }
    : blended;

  // Enforce strict human anatomical clamping
  const p = clampAnatomicalPose(rawPose);

  const neutralHipY = -(STICKMAN_BONES.thigh + STICKMAN_BONES.shin - 4);
  const hip = { x: 0, y: neutralHipY + p.hipOffsetY };

  const backKnee = limbEnd(hip.x, hip.y, STICKMAN_BONES.thigh, p.backThigh);
  const backFoot = limbEnd(
    backKnee.x,
    backKnee.y,
    STICKMAN_BONES.shin,
    p.backThigh + p.backShin
  );

  const frontKnee = limbEnd(hip.x, hip.y, STICKMAN_BONES.thigh, p.frontThigh);
  const frontFoot = limbEnd(
    frontKnee.x,
    frontKnee.y,
    STICKMAN_BONES.shin,
    p.frontThigh + p.frontShin
  );

  const lowestFootY = Math.max(backFoot.y, frontFoot.y);
  const groundAdjustY =
    anchorMode === "pelvis" ? -hip.y : p.hipOffsetY < -20 ? 0 : -lowestFootY;

  const torsoRad = p.torsoLean * DEG_TO_RAD;
  const shoulder = {
    x: hip.x + Math.sin(torsoRad) * STICKMAN_BONES.torso,
    y: hip.y - Math.cos(torsoRad) * STICKMAN_BONES.torso,
  };

  const headRad = (p.torsoLean + p.headTilt) * DEG_TO_RAD;
  const headDist = STICKMAN_BONES.neck + STICKMAN_BONES.headRadius;
  const head = {
    x: shoulder.x + Math.sin(headRad) * headDist,
    y: shoulder.y - Math.cos(headRad) * headDist,
  };

  // Shoulder anchor sits cleanly below the neck junction so arms never clip behind the head
  const shoulderAnchor = {
    x: lerp(hip.x, shoulder.x, 0.9),
    y: lerp(hip.y, shoulder.y, 0.9),
  };

  const backElbow = limbEnd(
    shoulderAnchor.x,
    shoulderAnchor.y,
    STICKMAN_BONES.upperArm,
    p.backUpperArm
  );
  const backHand = limbEnd(
    backElbow.x,
    backElbow.y,
    STICKMAN_BONES.forearm,
    p.backUpperArm + p.backForearm
  );

  const frontElbow = limbEnd(
    shoulderAnchor.x,
    shoulderAnchor.y,
    STICKMAN_BONES.upperArm,
    p.frontUpperArm
  );
  const frontHand = limbEnd(
    frontElbow.x,
    frontElbow.y,
    STICKMAN_BONES.forearm,
    p.frontUpperArm + p.frontForearm
  );

  const local: StickmanJoints = {
    hip,
    shoulder,
    shoulderAnchor,
    head,
    backElbow,
    backHand,
    frontElbow,
    frontHand,
    backKnee,
    backFoot,
    frontKnee,
    frontFoot,
    groundAdjustY,
  };

  const dir = facing === "left" ? -1 : 1;
  const toWorld = (pt: Point2D): Point2D => ({
    x: x + pt.x * scale * dir,
    y: y + (pt.y + groundAdjustY) * scale,
  });

  const world: StickmanJoints = {
    hip: toWorld(hip),
    shoulder: toWorld(shoulder),
    shoulderAnchor: toWorld(shoulderAnchor),
    head: toWorld(head),
    backElbow: toWorld(backElbow),
    backHand: toWorld(backHand),
    frontElbow: toWorld(frontElbow),
    frontHand: toWorld(frontHand),
    backKnee: toWorld(backKnee),
    backFoot: toWorld(backFoot),
    frontKnee: toWorld(frontKnee),
    frontFoot: toWorld(frontFoot),
    groundAdjustY: groundAdjustY * scale,
  };

  return { local, world };
};

export interface StickmanRigProps {
  /** Base named pose or custom parametric pose object */
  pose: StickmanPoseName | StickmanPose;
  /** Optional target pose to blend toward */
  blendToPose?: StickmanPoseName | StickmanPose;
  /** Blend factor 0..1 between pose and blendToPose */
  blendFactor?: number;
  /** Optional partial angle offsets layered on top (e.g. walk/push cycle, breathing swell) */
  poseOffset?: Partial<StickmanPose>;
  /** Position of character ground contact center in parent SVG coordinates */
  x?: number;
  y?: number;
  /** Uniform scale multiplier (1.0 -> ~226px tall stickman; recommended 1.25-1.35 for mobile) */
  scale?: number;
  /** Horizontal facing direction */
  facing?: "right" | "left";
  /** Primary stroke & glowing head color (default Crisp White #FAFAFA) */
  strokeColor?: string;
  /** Base stroke width before scaling */
  strokeWidth?: number;
  /** Semantic accent color for aura/glow and subtle highlights */
  accent?: SemanticAccent | string;
  /** Glow / aura intensity 0..1 */
  auraIntensity?: number;
  /** Minimalist dark facial expression inside the glowing head circle (default "none") */
  expression?: StickmanExpression;
  /** Optional clean micro status icon at top/side of head (default "none") */
  headIcon?: StickmanHeadIcon;
  /**
   * Built-in Living Idle (default true):
   * Adds subtle continuous breathing/posture sway (Math.sin(frame)) and periodic
   * natural blinking so characters never look frozen during silent beats or pauses.
   */
  livingIdle?: boolean;
  /** Optional phase offset in frames so two characters on screen don't blink in unison */
  idleSeed?: number;
  /** "ground" anchors lowest foot to y (default); "pelvis" locks hip directly to seatY for seated poses */
  anchorMode?: "ground" | "pelvis";
  /** Hide legs below hip (useful for seated drivers inside vehicle cabins) */
  hideLegs?: boolean;
  /** Subtle athletic posture/shoulder growth multiplier (default 1.0; e.g. 1.0 -> 1.14 across 365 days) */
  shoulderScale?: number;
  /**
   * Interactive micro-physics: physical strain level (0..1, default 0).
   * > 0.3 adds deterministic micro-tremor on arms/torso + subtle load lean.
   * > 0.7 renders 1-3 minimalist deterministic sweat drops / tension lines near head & shoulders.
   */
  strainLevel?: number;
  /**
   * Interactive micro-physics: tactile recoil / squash-and-stretch impulse (0..1, default 0).
   * Applies subtle ±4% squash/stretch + knee absorption during steps, pushes, lifts, or impacts.
   */
  actionPulse?: number;
  /**
   * Interactive eye-line continuity: extra head look angle in degrees (-25..+25, default 0).
   * Lets character glance toward moving props, rival panels, or camera to guide viewer attention.
   */
  headLookTarget?: number;
  /**
   * Visual rendering style:
   * - "flat": classic minimalist crisp stroke stickman (legacy default on swiss_noir)
   * - "cinematic": bold 2.5D shaded tubular limbs with dark outer outline, rounded shoes & shadow
   * - "ink_editorial": clean matte editorial ink strokes with paper-filled outline head (no neon)
   * - "bold_print": 1.22x thicker print stroke with subtle 2px risograph offset shadow
   * - "technical_chalk": architectural drafting linework with subtle joint marker dots
   */
  renderStyle?: "flat" | RenderStyle;
  /** Optional color override alias (defaults to theme.characterStroke) */
  color?: string;
  /** Optional distinguishing accessory for instant character differentiation (especially in single_stage) */
  accessory?: "none" | "glasses" | "cap" | "scarf";
  /** Optional color for accessory / subtle distinction */
  accentColor?: string;
  /** Optional prop anchored strictly to exact local front hand (x, y) coordinates */
  renderFrontHandProp?: (hand: Point2D) => React.ReactNode;
  /** Optional prop anchored strictly to exact local back hand (x, y) coordinates */
  renderBackHandProp?: (hand: Point2D) => React.ReactNode;
  /**
   * Animated lip-sync mouth openness (0..1, default 0).
   * Drive via `computeSpeakingCadence()` from `src/lib/characterMotion.ts` whenever a SpeechBubble is active!
   */
  speakingIntensity?: number;
  /** Render torso with subtle organic spine curvature responding to torsoLean (default true) */
  enableSpineCurve?: boolean;
  /** Optional terrain slope angle in degrees (rotates character cleanly around ground contact point) */
  slopeDeg?: number;
  /** Optional golden light dissolve progress (0..1, default 0) for summit ally merge transitions */
  glowDissolveProgress?: number;
  /** Hide built-in flat horizontal contact shadow (use when rendering custom slope-aligned shadows) */
  hideContactShadow?: boolean;
  /** Optional SVG filter id suffix to prevent duplicate IDs across panels */
  filterId?: string;
}

/**
 * Renders crisp minimalist eyes, expressive eyebrows, subtle cheek mood blush,
 * and dynamic talking lip-sync mouth inside the stickman head circle.
 */
const StickmanFace: React.FC<{
  head: Point2D;
  expression: StickmanExpression;
  isBlinking?: boolean;
  headLookTarget?: number;
  speakingIntensity?: number;
  faceColor?: string;
  headFillColor?: string;
  blushColor?: string;
}> = ({
  head,
  expression,
  isBlinking = false,
  headLookTarget = 0,
  speakingIntensity = 0,
  faceColor = COLORS.bgBlack,
  headFillColor = "#FFFFFF",
  blushColor = "#F43F5E",
}) => {
  if (expression === "none") return null;

  const normalized =
    expression === "thinking"
      ? "skeptical"
      : expression === "calm"
        ? "relieved"
        : expression;

  const ink = faceColor;
  const speak = clamp(speakingIntensity, 0, 1);
  const isTalking = speak > 0.1;

  // Subtle eye-line gaze shift driven by headLookTarget (-25..+25 deg)
  const lookNorm = clamp(headLookTarget, -25, 25) / 25;
  const gazeX = lookNorm * 3.2;
  const gazeY = lookNorm * 1.4;
  // Slightly forward-biased eyes inside head circle (headRadius = 22) for clear 3/4 profile readability
  const leftEyeX = head.x - 1.2 + gazeX;
  const rightEyeX = head.x + 10.2 + gazeX;
  const eyeY = head.y - 1.5 + gazeY;
  const mouthCx = (leftEyeX + rightEyeX) / 2;
  const mouthY = eyeY + 8.6;

  // Dynamic talking mouth (matches emotional valence while animating smoothly with syllables!)
  const renderTalkingMouth = (
    mood: "happy" | "tense" | "calm" | "shocked" = "calm"
  ) => {
    if (!isTalking) return null;
    const openH = 1.6 + speak * (mood === "happy" ? 4.4 : mood === "tense" ? 3.8 : 3.2);
    const openW =
      mood === "happy"
        ? 4.4 + speak * 2.0
        : mood === "tense"
          ? 4.0 + speak * 1.6
          : 3.0 + speak * 1.6;
    if (mood === "happy") {
      // Enthusiastic D-shaped open talking grin
      return (
        <path
          d={`M ${(mouthCx - openW).toFixed(1)} ${(mouthY - 1.0).toFixed(1)} L ${(mouthCx + openW).toFixed(1)} ${(mouthY - 1.0).toFixed(1)} Q ${mouthCx.toFixed(1)} ${(mouthY + openH * 1.65).toFixed(1)} ${(mouthCx - openW).toFixed(1)} ${(mouthY - 1.0).toFixed(1)} Z`}
          fill={ink}
          stroke={ink}
          strokeWidth={1.6}
        />
      );
    }
    return (
      <ellipse
        cx={mouthCx}
        cy={mouthY + 0.2}
        rx={openW}
        ry={openH}
        fill={mood === "shocked" ? "none" : ink}
        stroke={ink}
        strokeWidth={2.0}
      />
    );
  };

  // Subtle warm cheek blush dots for emotional clarity on warm/excited/awe/proud moods
  const showBlush =
    normalized === "excited" ||
    normalized === "awe" ||
    normalized === "warm" ||
    normalized === "proud";

  // Natural brief blink (closed lids) on open-eyed expressions — preserves eyebrows & talking mouth!
  const closedEyeMood =
    normalized === "relieved" || normalized === "tired" || normalized === "pain";
  if (isBlinking && !closedEyeMood) {
    return (
      <g stroke={ink} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <line x1={leftEyeX - 3.3} y1={eyeY + 0.5} x2={leftEyeX + 3.3} y2={eyeY + 0.5} strokeWidth={2.4} />
        <line x1={rightEyeX - 3.3} y1={eyeY + 0.5} x2={rightEyeX + 3.3} y2={eyeY + 0.5} strokeWidth={2.4} />
        {(normalized === "angry" || normalized === "strained") && (
          <>
            <line x1={leftEyeX - 4} y1={eyeY - 7.5} x2={leftEyeX + 3.5} y2={eyeY - 3.8} strokeWidth={2.7} />
            <line x1={rightEyeX - 3.5} y1={eyeY - 3.8} x2={rightEyeX + 4} y2={eyeY - 7.5} strokeWidth={2.7} />
          </>
        )}
        {isTalking ? (
          renderTalkingMouth(
            normalized === "excited" || normalized === "awe" || normalized === "warm"
              ? "happy"
              : normalized === "angry" || normalized === "strained"
                ? "tense"
                : "calm"
          )
        ) : (
          <line x1={mouthCx - 2.6} y1={mouthY} x2={mouthCx + 2.6} y2={mouthY} strokeWidth={2.1} />
        )}
      </g>
    );
  }

  return (
    <g stroke={ink} fill={ink} strokeLinecap="round" strokeLinejoin="round">
      {showBlush && (
        <g fill={blushColor} stroke="none" opacity={0.28}>
          <ellipse cx={leftEyeX - 3.2} cy={eyeY + 5.2} rx={3.0} ry={1.7} />
          <ellipse cx={rightEyeX + 3.2} cy={eyeY + 5.2} rx={3.0} ry={1.7} />
        </g>
      )}

      {normalized === "neutral" && (
        <>
          <circle cx={leftEyeX} cy={eyeY} r={2.4} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY} r={2.4} stroke="none" />
          <line x1={leftEyeX - 3.3} y1={eyeY - 6.4} x2={leftEyeX + 2.8} y2={eyeY - 6.4} strokeWidth={2.1} />
          <line x1={rightEyeX - 2.8} y1={eyeY - 6.4} x2={rightEyeX + 3.3} y2={eyeY - 6.4} strokeWidth={2.1} />
          {isTalking ? (
            renderTalkingMouth("calm")
          ) : (
            <line x1={mouthCx - 2.8} y1={mouthY} x2={mouthCx + 2.8} y2={mouthY} strokeWidth={2.0} />
          )}
        </>
      )}

      {normalized === "excited" && (
        <>
          {/* Bright lively eyes with crisp sparkle dots + high raised brows */}
          <circle cx={leftEyeX} cy={eyeY - 0.3} r={2.8} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY - 0.3} r={2.8} stroke="none" />
          <circle cx={leftEyeX + 0.8} cy={eyeY - 1.2} r={0.95} fill={headFillColor} stroke="none" />
          <circle cx={rightEyeX + 0.8} cy={eyeY - 1.2} r={0.95} fill={headFillColor} stroke="none" />
          <path
            d={`M ${leftEyeX - 3.8} ${eyeY - 6.4} Q ${leftEyeX} ${eyeY - 9.4} ${leftEyeX + 3.4} ${eyeY - 6.8}`}
            fill="none"
            strokeWidth={2.3}
          />
          <path
            d={`M ${rightEyeX - 3.4} ${eyeY - 6.8} Q ${rightEyeX} ${eyeY - 9.4} ${rightEyeX + 3.8} ${eyeY - 6.4}`}
            fill="none"
            strokeWidth={2.3}
          />
          {isTalking ? (
            renderTalkingMouth("happy")
          ) : (
            <path
              d={`M ${leftEyeX + 0.4} ${mouthY - 1.2} L ${rightEyeX - 0.4} ${mouthY - 1.2} Q ${mouthCx} ${mouthY + 4.8} ${leftEyeX + 0.4} ${mouthY - 1.2} Z`}
              fill={ink}
              strokeWidth={1.8}
            />
          )}
        </>
      )}

      {normalized === "awe" && (
        <>
          {/* Wide delighted sparkling eyes + lifted amazed brows + radiant smile */}
          <circle cx={leftEyeX} cy={eyeY - 0.4} r={3.1} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY - 0.4} r={3.1} stroke="none" />
          <circle cx={leftEyeX + 0.9} cy={eyeY - 1.5} r={1.15} fill={headFillColor} stroke="none" />
          <circle cx={rightEyeX + 0.9} cy={eyeY - 1.5} r={1.15} fill={headFillColor} stroke="none" />
          <circle cx={leftEyeX - 1.0} cy={eyeY + 0.8} r={0.55} fill={headFillColor} stroke="none" />
          <circle cx={rightEyeX - 1.0} cy={eyeY + 0.8} r={0.55} fill={headFillColor} stroke="none" />
          <path
            d={`M ${leftEyeX - 3.6} ${eyeY - 6.8} Q ${leftEyeX} ${eyeY - 9.6} ${leftEyeX + 3.2} ${eyeY - 7.0}`}
            fill="none"
            strokeWidth={2.1}
          />
          <path
            d={`M ${rightEyeX - 3.2} ${eyeY - 7.0} Q ${rightEyeX} ${eyeY - 9.6} ${rightEyeX + 3.6} ${eyeY - 6.8}`}
            fill="none"
            strokeWidth={2.1}
          />
          {isTalking ? (
            renderTalkingMouth("happy")
          ) : (
            <path
              d={`M ${leftEyeX + 0.6} ${mouthY - 0.6} Q ${mouthCx} ${mouthY + 4.2} ${rightEyeX - 0.6} ${mouthY - 0.6}`}
              fill="none"
              strokeWidth={2.4}
            />
          )}
        </>
      )}

      {normalized === "warm" && (
        <>
          {/* Open attentive warm eyes + soft relaxed brows + gentle welcoming smile */}
          <circle cx={leftEyeX} cy={eyeY} r={2.4} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY} r={2.4} stroke="none" />
          <circle cx={leftEyeX + 0.7} cy={eyeY - 0.8} r={0.7} fill={headFillColor} stroke="none" />
          <circle cx={rightEyeX + 0.7} cy={eyeY - 0.8} r={0.7} fill={headFillColor} stroke="none" />
          <path
            d={`M ${leftEyeX - 3.4} ${eyeY - 6.2} Q ${leftEyeX} ${eyeY - 7.8} ${leftEyeX + 3.0} ${eyeY - 6.2}`}
            fill="none"
            strokeWidth={2.0}
          />
          <path
            d={`M ${rightEyeX - 3.0} ${eyeY - 6.2} Q ${rightEyeX} ${eyeY - 7.8} ${rightEyeX + 3.4} ${eyeY - 6.2}`}
            fill="none"
            strokeWidth={2.0}
          />
          {isTalking ? (
            renderTalkingMouth("happy")
          ) : (
            <path
              d={`M ${leftEyeX + 1.0} ${mouthY - 0.8} Q ${mouthCx} ${mouthY + 2.8} ${rightEyeX - 1.0} ${mouthY - 0.8}`}
              fill="none"
              strokeWidth={2.3}
            />
          )}
        </>
      )}

      {normalized === "proud" && (
        <>
          {/* Composed confident open eyes with subtle joyful lower cheek crinkle + assured smile */}
          <circle cx={leftEyeX} cy={eyeY - 0.2} r={2.5} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY - 0.2} r={2.5} stroke="none" />
          <circle cx={leftEyeX + 0.7} cy={eyeY - 1.0} r={0.8} fill={headFillColor} stroke="none" />
          <circle cx={rightEyeX + 0.7} cy={eyeY - 1.0} r={0.8} fill={headFillColor} stroke="none" />
          <path
            d={`M ${leftEyeX - 3.5} ${eyeY - 6.4} Q ${leftEyeX} ${eyeY - 8.2} ${leftEyeX + 3.2} ${eyeY - 6.4}`}
            fill="none"
            strokeWidth={2.2}
          />
          <path
            d={`M ${rightEyeX - 3.2} ${eyeY - 6.4} Q ${rightEyeX} ${eyeY - 8.2} ${rightEyeX + 3.5} ${eyeY - 6.4}`}
            fill="none"
            strokeWidth={2.2}
          />
          {isTalking ? (
            renderTalkingMouth("happy")
          ) : (
            <path
              d={`M ${leftEyeX + 0.6} ${mouthY - 0.5} Q ${mouthCx + 0.6} ${mouthY + 3.4} ${rightEyeX - 0.2} ${mouthY - 1.6}`}
              fill="none"
              strokeWidth={2.4}
            />
          )}
        </>
      )}

      {normalized === "skeptical" && (
        <>
          {/* One eyebrow flat low, other eyebrow arched high + sidelong gaze + wry flat mouth */}
          <circle cx={leftEyeX + 0.8} cy={eyeY + 0.4} r={2.2} stroke="none" />
          <circle cx={rightEyeX + 0.8} cy={eyeY + 0.4} r={2.2} stroke="none" />
          <line x1={leftEyeX - 3.6} y1={eyeY - 4.6} x2={leftEyeX + 3.2} y2={eyeY - 4.4} strokeWidth={2.4} />
          <path
            d={`M ${rightEyeX - 3.4} ${eyeY - 5.4} Q ${rightEyeX + 0.2} ${eyeY - 9.4} ${rightEyeX + 3.8} ${eyeY - 6.6}`}
            fill="none"
            strokeWidth={2.4}
          />
          {isTalking ? (
            renderTalkingMouth("calm")
          ) : (
            <path
              d={`M ${leftEyeX + 1.2} ${mouthY + 0.5} Q ${mouthCx} ${mouthY - 0.6} ${rightEyeX - 0.8} ${mouthY - 1.2}`}
              fill="none"
              strokeWidth={2.2}
            />
          )}
        </>
      )}

      {normalized === "confused" && (
        <>
          {/* Asymmetrical worried brows + slightly off-balance pupils + squiggly unsure mouth */}
          <circle cx={leftEyeX} cy={eyeY + 0.3} r={2.6} fill="none" strokeWidth={1.9} />
          <circle cx={rightEyeX} cy={eyeY - 0.2} r={2.2} fill="none" strokeWidth={1.9} />
          <circle cx={leftEyeX - 0.4} cy={eyeY + 0.5} r={1.1} stroke="none" />
          <circle cx={rightEyeX + 0.4} cy={eyeY - 0.4} r={1.0} stroke="none" />
          <line x1={leftEyeX - 3.8} y1={eyeY - 5.2} x2={leftEyeX + 2.8} y2={eyeY - 7.8} strokeWidth={2.2} />
          <line x1={rightEyeX - 2.8} y1={eyeY - 6.6} x2={rightEyeX + 3.8} y2={eyeY - 4.4} strokeWidth={2.2} />
          {isTalking ? (
            renderTalkingMouth("calm")
          ) : (
            <path
              d={`M ${leftEyeX + 0.6} ${mouthY + 0.5} Q ${leftEyeX + 3.4} ${mouthY - 1.8} ${mouthCx} ${mouthY + 0.4} T ${rightEyeX - 0.6} ${mouthY + 0.4}`}
              fill="none"
              strokeWidth={2.2}
            />
          )}
        </>
      )}

      {normalized === "shocked" && (
        <>
          {/* Wide ringed eyes with pinpoint pupils + jolted high brows + stunned O mouth */}
          <circle cx={leftEyeX} cy={eyeY} r={3.6} fill={headFillColor} strokeWidth={2.2} />
          <circle cx={rightEyeX} cy={eyeY} r={3.6} fill={headFillColor} strokeWidth={2.2} />
          <circle cx={leftEyeX + 0.2} cy={eyeY} r={1.25} stroke="none" />
          <circle cx={rightEyeX + 0.2} cy={eyeY} r={1.25} stroke="none" />
          <path
            d={`M ${leftEyeX - 3.6} ${eyeY - 7.4} Q ${leftEyeX} ${eyeY - 10.2} ${leftEyeX + 3.0} ${eyeY - 7.6}`}
            fill="none"
            strokeWidth={2.2}
          />
          <path
            d={`M ${rightEyeX - 3.0} ${eyeY - 7.6} Q ${rightEyeX} ${eyeY - 10.2} ${rightEyeX + 3.6} ${eyeY - 7.4}`}
            fill="none"
            strokeWidth={2.2}
          />
          <ellipse
            cx={mouthCx}
            cy={mouthY + 0.8}
            rx={isTalking ? 3.2 + speak * 1.4 : 3.0}
            ry={isTalking ? 3.4 + speak * 2.0 : 3.8}
            fill="none"
            strokeWidth={2.3}
          />
        </>
      )}

      {normalized === "strained" && (
        <>
          {/* Tense furrowed brows + tight focused eyes + gritted wavy mouth */}
          <circle cx={leftEyeX} cy={eyeY + 0.4} r={2.3} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY + 0.4} r={2.3} stroke="none" />
          <line x1={leftEyeX - 4.0} y1={eyeY - 7.0} x2={leftEyeX + 3.5} y2={eyeY - 3.6} strokeWidth={2.7} />
          <line x1={rightEyeX - 3.5} y1={eyeY - 3.6} x2={rightEyeX + 4.0} y2={eyeY - 7.0} strokeWidth={2.7} />
          {isTalking ? (
            renderTalkingMouth("tense")
          ) : (
            <path
              d={`M ${leftEyeX + 0.4} ${mouthY + 0.6} L ${leftEyeX + 2.8} ${mouthY - 0.8} L ${mouthCx} ${mouthY + 0.8} L ${rightEyeX - 2.8} ${mouthY - 0.8} L ${rightEyeX - 0.4} ${mouthY + 0.6}`}
              fill="none"
              strokeWidth={2.2}
            />
          )}
        </>
      )}

      {normalized === "angry" && (
        <>
          <circle cx={leftEyeX} cy={eyeY + 0.5} r={2.4} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY + 0.5} r={2.4} stroke="none" />
          {/* Sharp downward-angled brows */}
          <line x1={leftEyeX - 4} y1={eyeY - 7.5} x2={leftEyeX + 3.5} y2={eyeY - 3.8} strokeWidth={2.8} />
          <line x1={rightEyeX - 3.5} y1={eyeY - 3.8} x2={rightEyeX + 4} y2={eyeY - 7.5} strokeWidth={2.8} />
          {isTalking ? (
            renderTalkingMouth("tense")
          ) : (
            <line x1={leftEyeX + 1} y1={mouthY} x2={rightEyeX - 1} y2={mouthY} strokeWidth={2.4} />
          )}
        </>
      )}

      {normalized === "deadpan" && (
        <>
          {/* Flat half-lidded eyes */}
          <line x1={leftEyeX - 3.5} y1={eyeY} x2={leftEyeX + 3} y2={eyeY} strokeWidth={2.8} />
          <line x1={rightEyeX - 3} y1={eyeY} x2={rightEyeX + 3.5} y2={eyeY} strokeWidth={2.8} />
          {isTalking ? (
            renderTalkingMouth("calm")
          ) : (
            <line x1={leftEyeX + 1} y1={mouthY - 0.4} x2={rightEyeX - 1} y2={mouthY - 0.4} strokeWidth={2.2} />
          )}
        </>
      )}

      {normalized === "annoyed" && (
        <>
          {/* Half-closed heavy eyelids */}
          <line x1={leftEyeX - 3.8} y1={eyeY - 2.5} x2={leftEyeX + 3.2} y2={eyeY - 1.2} strokeWidth={2.6} />
          <line x1={rightEyeX - 3.2} y1={eyeY - 1.2} x2={rightEyeX + 3.8} y2={eyeY - 2.5} strokeWidth={2.6} />
          <circle cx={leftEyeX} cy={eyeY + 1.2} r={2.1} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY + 1.2} r={2.1} stroke="none" />
          {isTalking ? (
            renderTalkingMouth("tense")
          ) : (
            <path
              d={`M ${leftEyeX + 1} ${mouthY + 0.6} Q ${mouthCx} ${mouthY - 1.9} ${rightEyeX - 1} ${mouthY + 0.6}`}
              fill="none"
              strokeWidth={2.3}
            />
          )}
        </>
      )}

      {normalized === "panicked" && (
        <>
          {/* Wide open alert eyes */}
          <circle cx={leftEyeX} cy={eyeY} r={3.2} fill="none" strokeWidth={2.2} />
          <circle cx={rightEyeX} cy={eyeY} r={3.2} fill="none" strokeWidth={2.2} />
          <circle cx={leftEyeX + 0.4} cy={eyeY} r={1.3} stroke="none" />
          <circle cx={rightEyeX + 0.4} cy={eyeY} r={1.3} stroke="none" />
          {/* High worried angled brows */}
          <line x1={leftEyeX - 3.8} y1={eyeY - 6.5} x2={leftEyeX + 2.5} y2={eyeY - 9.2} strokeWidth={2.3} />
          <line x1={rightEyeX - 2.5} y1={eyeY - 9.2} x2={rightEyeX + 3.8} y2={eyeY - 6.5} strokeWidth={2.3} />
          {/* Small O gasp */}
          <circle cx={mouthCx} cy={mouthY + 0.6} r={isTalking ? 2.4 + speak * 1.4 : 2.6} fill="none" strokeWidth={2.2} />
        </>
      )}

      {normalized === "relieved" && (
        <>
          {/* Soft closed happy/peaceful eye arcs */}
          <path
            d={`M ${leftEyeX - 3.5} ${eyeY + 1} Q ${leftEyeX} ${eyeY - 3.5} ${leftEyeX + 3.5} ${eyeY + 1}`}
            fill="none"
            strokeWidth={2.5}
          />
          <path
            d={`M ${rightEyeX - 3.5} ${eyeY + 1} Q ${rightEyeX} ${eyeY - 3.5} ${rightEyeX + 3.5} ${eyeY + 1}`}
            fill="none"
            strokeWidth={2.5}
          />
          {isTalking ? (
            renderTalkingMouth("happy")
          ) : (
            <path
              d={`M ${leftEyeX + 1.5} ${mouthY - 1.2} Q ${mouthCx} ${mouthY + 2.0} ${rightEyeX - 1.5} ${mouthY - 1.2}`}
              fill="none"
              strokeWidth={2.3}
            />
          )}
        </>
      )}

      {normalized === "smug" && (
        <>
          {/* Confident half-lidded eyes + cocked brow + smirk */}
          <line x1={leftEyeX - 3.5} y1={eyeY - 1.2} x2={leftEyeX + 3.2} y2={eyeY - 1.2} strokeWidth={2.5} />
          <line x1={rightEyeX - 3.2} y1={eyeY - 1.2} x2={rightEyeX + 3.5} y2={eyeY - 1.2} strokeWidth={2.5} />
          <circle cx={leftEyeX + 0.5} cy={eyeY + 1} r={1.8} stroke="none" />
          <circle cx={rightEyeX + 0.5} cy={eyeY + 1} r={1.8} stroke="none" />
          <line x1={rightEyeX - 3} y1={eyeY - 7.2} x2={rightEyeX + 4} y2={eyeY - 5.2} strokeWidth={2.3} />
          {isTalking ? (
            renderTalkingMouth("happy")
          ) : (
            <path
              d={`M ${leftEyeX + 1} ${mouthY} Q ${rightEyeX - 1} ${mouthY + 0.8} ${rightEyeX + 1.5} ${mouthY - 2.2}`}
              fill="none"
              strokeWidth={2.3}
            />
          )}
        </>
      )}

      {normalized === "focused" && (
        <>
          {/* Crisp determined eyes & slight inward brows + composed steady mouth */}
          <circle cx={leftEyeX} cy={eyeY} r={2.3} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY} r={2.3} stroke="none" />
          <line x1={leftEyeX - 3.5} y1={eyeY - 6.8} x2={leftEyeX + 3.2} y2={eyeY - 5.0} strokeWidth={2.5} />
          <line x1={rightEyeX - 3.2} y1={eyeY - 5.0} x2={rightEyeX + 3.5} y2={eyeY - 6.8} strokeWidth={2.5} />
          {isTalking ? (
            renderTalkingMouth("calm")
          ) : (
            <line x1={mouthCx - 3.0} y1={mouthY} x2={mouthCx + 3.0} y2={mouthY} strokeWidth={2.1} />
          )}
        </>
      )}

      {normalized === "pain" && (
        <>
          {/* Tightly squeezed wincing >< eyes + grimace frown */}
          <polyline
            points={`${leftEyeX - 3.2},${eyeY - 2.6} ${leftEyeX + 2.4},${eyeY} ${leftEyeX - 3.2},${eyeY + 2.6}`}
            fill="none"
            strokeWidth={2.4}
          />
          <polyline
            points={`${rightEyeX + 3.2},${eyeY - 2.6} ${rightEyeX - 2.4},${eyeY} ${rightEyeX + 3.2},${eyeY + 2.6}`}
            fill="none"
            strokeWidth={2.4}
          />
          {isTalking ? (
            renderTalkingMouth("tense")
          ) : (
            <path
              d={`M ${leftEyeX + 0.5} ${mouthY + 0.8} Q ${mouthCx} ${mouthY - 2.4} ${rightEyeX - 0.5} ${mouthY + 0.8}`}
              fill="none"
              strokeWidth={2.4}
            />
          )}
        </>
      )}

      {normalized === "tired" && (
        <>
          {/* Droopy closed/heavy eyes + soft weary mouth */}
          <path
            d={`M ${leftEyeX - 3.4} ${eyeY - 0.5} Q ${leftEyeX} ${eyeY + 2.6} ${leftEyeX + 3.4} ${eyeY - 0.5}`}
            fill="none"
            strokeWidth={2.4}
          />
          <path
            d={`M ${rightEyeX - 3.4} ${eyeY - 0.5} Q ${rightEyeX} ${eyeY + 2.6} ${rightEyeX + 3.4} ${eyeY - 0.5}`}
            fill="none"
            strokeWidth={2.4}
          />
          {isTalking ? (
            renderTalkingMouth("calm")
          ) : (
            <path
              d={`M ${leftEyeX + 1.4} ${mouthY + 0.4} Q ${mouthCx} ${mouthY - 0.8} ${rightEyeX - 1.4} ${mouthY + 0.4}`}
              fill="none"
              strokeWidth={2.1}
            />
          )}
        </>
      )}

      {normalized === "sad" && (
        <>
          {/* Soft eyes + upturned inner worried brows + gentle downturn mouth */}
          <circle cx={leftEyeX} cy={eyeY + 0.6} r={2.2} stroke="none" />
          <circle cx={rightEyeX} cy={eyeY + 0.6} r={2.2} stroke="none" />
          <line x1={leftEyeX - 3.8} y1={eyeY - 4.8} x2={leftEyeX + 2.8} y2={eyeY - 7.6} strokeWidth={2.2} />
          <line x1={rightEyeX - 2.8} y1={eyeY - 7.6} x2={rightEyeX + 3.8} y2={eyeY - 4.8} strokeWidth={2.2} />
          {isTalking ? (
            renderTalkingMouth("calm")
          ) : (
            <path
              d={`M ${leftEyeX + 1} ${mouthY + 0.8} Q ${mouthCx} ${mouthY - 1.6} ${rightEyeX - 1} ${mouthY + 0.8}`}
              fill="none"
              strokeWidth={2.2}
            />
          )}
        </>
      )}
    </g>
  );
};

/**
 * Renders 1 clean minimalist, theme-aware micro status/mood icon near the stickman head.
 */
const StickmanHeadIconOverlay: React.FC<{
  head: Point2D;
  icon: StickmanHeadIcon;
  frame: number;
}> = ({ head, icon, frame }) => {
  const theme = useTheme();
  if (icon === "none") return null;

  if (icon === "bandage") {
    return (
      <g transform={`translate(${head.x + 7}, ${head.y - 13}) rotate(22)`}>
        <rect
          x={-11}
          y={-4.5}
          width={22}
          height={9}
          rx={3}
          fill="#E4E4E7"
          stroke={theme.characterStroke}
          strokeWidth={1.8}
        />
        <line x1={-4} y1={-4} x2={-4} y2={4} stroke={theme.characterStroke} strokeWidth={1.2} opacity={0.5} />
        <line x1={4} y1={-4} x2={4} y2={4} stroke={theme.characterStroke} strokeWidth={1.2} opacity={0.5} />
        <circle cx={-7} cy={0} r={0.9} fill={theme.characterStroke} />
        <circle cx={7} cy={0} r={0.9} fill={theme.characterStroke} />
      </g>
    );
  }

  if (icon === "sweat") {
    const bob = Math.sin(frame * 0.18) * 2.4;
    const sx = head.x - 19;
    const sy = head.y - 12 + bob;
    return (
      <path
        d={`M ${sx} ${sy - 7} C ${sx + 4.5} ${sy - 1} ${sx + 5.5} ${sy + 5} ${sx} ${sy + 7} C ${sx - 5.5} ${sy + 5} ${sx - 4.5} ${sy - 1} ${sx} ${sy - 7} Z`}
        fill={theme.accentInfo}
        stroke={theme.characterStroke}
        strokeWidth={1.4}
      />
    );
  }

  if (icon === "zzz") {
    return (
      <g fill={theme.textPrimary} fontWeight={800} fontFamily="sans-serif">
        {[0, 1, 2].map((i) => {
          const p = (frame * 0.025 + i * 0.33) % 1;
          const zx = head.x + 16 + p * 18 + i * 3;
          const zy = head.y - 18 - p * 26;
          const op = Math.sin(p * Math.PI) * 0.85;
          return (
            <text key={i} x={zx} y={zy} fontSize={10 + i * 2.5} opacity={op}>
              Z
            </text>
          );
        })}
      </g>
    );
  }

  if (icon === "spark") {
    const pulse = 0.82 + 0.2 * Math.sin(frame * 0.24);
    const sx = head.x + 21;
    const sy = head.y - 22;
    return (
      <g transform={`translate(${sx}, ${sy}) scale(${pulse.toFixed(3)})`}>
        <path
          d="M 0 -9 L 2.2 -2.2 L 9 0 L 2.2 2.2 L 0 9 L -2.2 2.2 L -9 0 L -2.2 -2.2 Z"
          fill={theme.accentWarm}
        />
      </g>
    );
  }

  if (icon === "question") {
    const bob = Math.sin(frame * 0.14) * 2.2;
    const qx = head.x + 20;
    const qy = head.y - 22 + bob;
    return (
      <g
        transform={`translate(${qx.toFixed(1)}, ${qy.toFixed(1)})`}
        stroke={theme.accentDanger}
        fill="none"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M -3.5 -5.5 C -3.5 -10.5 4.5 -10.5 4.5 -5.5 C 4.5 -1.5 0 -1.5 0 2" />
        <circle cx={0} cy={6.2} r={1.4} fill={theme.accentDanger} stroke="none" />
      </g>
    );
  }

  if (icon === "exclamation") {
    const pulse = 0.92 + 0.14 * Math.sin(frame * 0.34);
    const ex = head.x + 21;
    const ey = head.y - 22;
    return (
      <g
        transform={`translate(${ex.toFixed(1)}, ${ey.toFixed(1)}) scale(${pulse.toFixed(3)})`}
        stroke={theme.accentDanger}
        strokeWidth={3.0}
        strokeLinecap="round"
      >
        <line x1={0} y1={-9} x2={0} y2={2} />
        <circle cx={0} cy={6.8} r={1.6} fill={theme.accentDanger} stroke="none" />
      </g>
    );
  }

  if (icon === "sigh") {
    const p = (frame * 0.032) % 1;
    const sx = head.x + 22 + p * 12;
    const sy = head.y + 4 + p * 8;
    const op = Math.sin(p * Math.PI) * 0.72;
    return (
      <g
        transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)})`}
        stroke={theme.textMuted}
        fill="none"
        strokeWidth={2.0}
        strokeLinecap="round"
        opacity={op}
      >
        <path d="M -4 -3 Q 0 -6 4 -2" />
        <path d="M -2 2 Q 3 0 6 4" />
      </g>
    );
  }

  if (icon === "anger_vein") {
    const pulse = 0.9 + 0.14 * Math.sin(frame * 0.35);
    return (
      <g
        transform={`translate(${(head.x - 16).toFixed(1)}, ${(head.y - 16).toFixed(1)}) scale(${pulse.toFixed(3)})`}
        stroke={theme.accentDanger}
        fill="none"
        strokeWidth={2.0}
        strokeLinecap="round"
      >
        <path d="M -5 -2 Q -2 -2 -2 -5" />
        <path d="M 5 -2 Q 2 -2 2 -5" />
        <path d="M -5 2 Q -2 2 -2 5" />
        <path d="M 5 2 Q 2 2 2 5" />
      </g>
    );
  }

  if (icon === "heart") {
    const bob = Math.sin(frame * 0.16) * 2.4;
    const hx = head.x + 21;
    const hy = head.y - 22 + bob;
    return (
      <path
        transform={`translate(${hx.toFixed(1)}, ${hy.toFixed(1)})`}
        d="M 0 5 C -6 1 -8 -4 -4 -6.5 C -1.8 -7.8 0 -5.6 0 -4 C 0 -5.6 1.8 -7.8 4 -6.5 C 8 -4 6 1 0 5 Z"
        fill={theme.accentWarm}
      />
    );
  }

  return null;
};

export const StickmanRig: React.FC<StickmanRigProps> = ({
  pose,
  blendToPose,
  blendFactor = 0,
  poseOffset,
  x = 0,
  y = 0,
  scale = 1,
  facing = "right",
  strokeColor,
  color,
  strokeWidth = 11,
  accent,
  auraIntensity = 0,
  expression = "none",
  headIcon = "none",
  livingIdle = true,
  idleSeed = 0,
  anchorMode = "ground",
  hideLegs = false,
  shoulderScale = 1.0,
  strainLevel = 0,
  actionPulse = 0,
  headLookTarget = 0,
  renderStyle,
  accessory = "none",
  accentColor,
  renderFrontHandProp,
  renderBackHandProp,
  speakingIntensity = 0,
  enableSpineCurve = true,
  slopeDeg = 0,
  glowDissolveProgress = 0,
  hideContactShadow = false,
  filterId = "stickman-aura",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();

  // Preserve exact legacy behavior on swiss_noir when renderStyle is omitted ("flat"),
  // while automatically adopting theme.defaultRenderStyle on all other themes!
  const effectiveRenderStyle: "flat" | RenderStyle =
    renderStyle ?? (theme.id === "swiss_noir" ? "flat" : theme.defaultRenderStyle);
  const resolvedStroke = strokeColor ?? color ?? theme.characterStroke;
  const resolvedAccessoryColor = accentColor ?? (accent ? resolveThemeAccent(theme, accent) : theme.accentWarm);
  const isEditorialOrPrint =
    effectiveRenderStyle === "ink_editorial" ||
    effectiveRenderStyle === "bold_print" ||
    effectiveRenderStyle === "technical_chalk";
  const effectiveStrokeWidth =
    effectiveRenderStyle === "bold_print"
      ? strokeWidth * 1.22
      : effectiveRenderStyle === "technical_chalk"
        ? strokeWidth * 0.88
        : effectiveRenderStyle === "cinematic"
          ? strokeWidth + 1.5
          : strokeWidth;
  const faceInk = isEditorialOrPrint ? resolvedStroke : COLORS.bgBlack;
  const headFillColor = isEditorialOrPrint ? theme.canvasBg : resolvedStroke;

  // Clamp interactive micro-physics props (0 when omitted -> 100% identical legacy output)
  const safeStrain = clamp(strainLevel, 0, 1);
  const safePulse = clamp(actionPulse, 0, 1);
  const safeLook = clamp(headLookTarget, -25, 25);
  const safeSpeak = clamp(speakingIntensity, 0, 1);

  // Built-in Living Idle: subtle continuous breathing/posture sway + forearm follow-through + periodic natural blink
  const tSec = (frame + idleSeed * 17) / Math.max(1, fps);
  const breathSway = livingIdle ? Math.sin(tSec * 2.4) : 0;
  const breathLag = livingIdle ? Math.sin(tSec * 2.4 - 0.55) : 0;
  const postureSway = livingIdle ? Math.sin(tSec * 1.35) : 0;
  const blinkCycleFrames = Math.round(fps * 3.8);
  const blinkPhase = (frame + Math.abs(idleSeed) * 29) % Math.max(12, blinkCycleFrames);
  const isBlinking = livingIdle && blinkPhase >= blinkCycleFrames - Math.max(3, Math.round(fps * 0.1));

  // Micro-physics: strain tremor & load lean (active when strainLevel > 0.3)
  const hasStrainMotion = safeStrain > 0.3;
  const strainExcess = hasStrainMotion ? (safeStrain - 0.3) / 0.7 : 0;
  const tremorMain = hasStrainMotion ? Math.sin(frame * 1.9 + idleSeed * 7) * safeStrain * 2.5 : 0;
  const tremorForearm = hasStrainMotion ? Math.cos(frame * 2.3 + idleSeed * 11) * safeStrain * 1.8 : 0;
  const strainLean = strainExcess * 6.5;
  const strainHeadDip = strainExcess * 5.0;

  // Micro-physics: tactile actionPulse recoil / knee absorption (max ±4% squash/stretch)
  const pulseScaleX = 1 + safePulse * 0.04;
  const pulseScaleY = 1 - safePulse * 0.04;

  // Keep prop-holding hands rock steady when a hand prop is attached
  const idleFrontArm = livingIdle && !renderFrontHandProp ? breathSway * 0.9 : 0;
  const idleFrontForearm = livingIdle && !renderFrontHandProp ? breathLag * 1.15 : 0;
  const idleBackArm = livingIdle && !renderBackHandProp ? breathSway * 0.75 : 0;
  const idleBackForearm = livingIdle && !renderBackHandProp ? breathLag * 1.0 : 0;

  const hasExtraOffsets = livingIdle || hasStrainMotion || safePulse > 0 || safeLook !== 0;
  const mergedPoseOffset: Partial<StickmanPose> | undefined = hasExtraOffsets
    ? {
        ...poseOffset,
        hipOffsetY: (poseOffset?.hipOffsetY ?? 0) + (livingIdle ? breathSway * 1.4 : 0) + safePulse * 4.2,
        torsoLean:
          (poseOffset?.torsoLean ?? 0) +
          (livingIdle ? postureSway * 1.1 : 0) +
          tremorMain * 0.65 +
          strainLean,
        headTilt:
          (poseOffset?.headTilt ?? 0) +
          (livingIdle ? breathSway * 0.9 : 0) +
          strainHeadDip +
          safeLook,
        backUpperArm: (poseOffset?.backUpperArm ?? 0) + tremorMain + idleBackArm,
        frontUpperArm: (poseOffset?.frontUpperArm ?? 0) - tremorMain * 0.9 + idleFrontArm,
        backForearm: (poseOffset?.backForearm ?? 0) + tremorForearm + idleBackForearm,
        frontForearm: (poseOffset?.frontForearm ?? 0) - tremorForearm + idleFrontForearm,
        backShin: (poseOffset?.backShin ?? 0) - safePulse * 4.5,
        frontShin: (poseOffset?.frontShin ?? 0) - safePulse * 4.5,
      }
    : poseOffset;

  const { local } = computeStickmanJoints({
    pose,
    blendToPose,
    blendFactor,
    poseOffset: mergedPoseOffset,
    x,
    y,
    scale,
    facing,
    anchorMode,
  });

  const {
    hip,
    shoulder,
    shoulderAnchor,
    head,
    backElbow,
    backHand,
    frontElbow,
    frontHand,
    backKnee,
    backFoot,
    frontKnee,
    frontFoot,
    groundAdjustY,
  } = local;

  // Organic subtle spine curvature responding to torsoLean (straight when upright, natural curve when hunched/reclined)
  const spineMidX = (hip.x + shoulder.x) * 0.5;
  const spineMidY = (hip.y + shoulder.y) * 0.5;
  const spineCurveOffsetX = enableSpineCurve
    ? clamp(-(shoulder.x - hip.x) * 0.16, -8, 8)
    : 0;
  const torsoPathD = `M ${hip.x.toFixed(1)} ${hip.y.toFixed(1)} Q ${(spineMidX + spineCurveOffsetX).toFixed(1)} ${spineMidY.toFixed(1)} ${shoulder.x.toFixed(1)} ${shoulder.y.toFixed(1)}`;
  const glassesGazeShiftX = (safeLook / 25) * 1.4;
  const glassesGazeShiftY = (safeLook / 25) * 0.6;

  const accentHex = accent ? resolveThemeAccent(theme, accent) : undefined;
  const hasAura = Boolean(accentHex && auraIntensity > 0.01 && !isEditorialOrPrint);
  const dirScaleX = facing === "left" ? -1 : 1;
  const backStrokeOpacity = effectiveRenderStyle === "bold_print" ? 0.78 : 0.7;
  const safeDissolve = clamp(glowDissolveProgress, 0, 1);
  const dissolveOpacity = Math.max(0, 1 - safeDissolve);
  const dissolveScale = 1 - safeDissolve * 0.16;

  if (dissolveOpacity <= 0.005) {
    return null;
  }

  return (
    <g
      opacity={dissolveOpacity}
      transform={`translate(${x}, ${y}) rotate(${slopeDeg.toFixed(2)}) scale(${(
        scale *
        dirScaleX *
        pulseScaleX *
        dissolveScale
      ).toFixed(4)}, ${(scale * pulseScaleY * dissolveScale).toFixed(4)})`}
    >
      <defs>
        {/* Crisp subtle glow around the minimalist head orb (dark/cinematic styles only) */}
        {!isEditorialOrPrint && (
          <filter
            id={`${filterId}-head`}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feGaussianBlur stdDeviation={3.5} result="headBlur" />
            <feMerge>
              <feMergeNode in="headBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
        {hasAura && (
          <filter
            id={filterId}
            x="-60%"
            y="-60%"
            width="220%"
            height="220%"
          >
            <feGaussianBlur
              stdDeviation={10 * auraIntensity}
              result="blur"
            />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>

      <g transform={`translate(0, ${groundAdjustY})`}>
        {/* Ground Contact Shadow Oval */}
        {(effectiveRenderStyle === "cinematic" || isEditorialOrPrint) &&
          !hideLegs &&
          !hideContactShadow && (
          <ellipse
            cx={(frontFoot.x + backFoot.x) * 0.5}
            cy={Math.max(frontFoot.y, backFoot.y) + 3}
            rx={34}
            ry={6.5}
            fill={
              effectiveRenderStyle === "cinematic" && theme.id === "swiss_noir"
                ? "rgba(0, 0, 0, 0.58)"
                : theme.contactShadow
            }
          />
        )}

        {/* Subtle radial aura behind torso/head when accent is active */}
        {hasAura && accentHex && (
          <ellipse
            cx={shoulder.x}
            cy={(shoulder.y + hip.y) * 0.5}
            rx={62 + auraIntensity * 22}
            ry={98 + auraIntensity * 24}
            fill={accentHex}
            opacity={0.14 * auraIntensity}
            filter={`url(#${filterId})`}
          />
        )}

        {/* Optional colored aura outline pass */}
        {hasAura && accentHex && (
          <g
            stroke={accentHex}
            strokeWidth={strokeWidth + 5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={0.42 * auraIntensity}
            filter={`url(#${filterId})`}
          >
            <polyline
              points={`${hip.x},${hip.y} ${frontKnee.x},${frontKnee.y} ${frontFoot.x},${frontFoot.y}`}
            />
            <path d={torsoPathD} />
            <polyline
              points={`${shoulderAnchor.x},${shoulderAnchor.y} ${frontElbow.x},${frontElbow.y} ${frontHand.x},${frontHand.y}`}
            />
            <circle cx={head.x} cy={head.y} r={STICKMAN_BONES.headRadius} />
          </g>
        )}

        {/* Bold Print (Risograph) 2.5px Offset Print Shadow Pass */}
        {effectiveRenderStyle === "bold_print" && (
          <g
            transform="translate(2.5, 2.5)"
            stroke={theme.contactShadow}
            strokeWidth={effectiveStrokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            {!hideLegs && (
              <>
                <polyline
                  points={`${hip.x},${hip.y} ${backKnee.x},${backKnee.y} ${backFoot.x},${backFoot.y}`}
                />
                <polyline
                  points={`${hip.x},${hip.y} ${frontKnee.x},${frontKnee.y} ${frontFoot.x},${frontFoot.y}`}
                />
              </>
            )}
            <path d={torsoPathD} />
            <polyline
              points={`${shoulderAnchor.x},${shoulderAnchor.y} ${backElbow.x},${backElbow.y} ${backHand.x},${backHand.y}`}
            />
            <polyline
              points={`${shoulderAnchor.x},${shoulderAnchor.y} ${frontElbow.x},${frontElbow.y} ${frontHand.x},${frontHand.y}`}
            />
            <circle cx={head.x} cy={head.y} r={STICKMAN_BONES.headRadius} strokeWidth={5.2} />
          </g>
        )}

        {/* Cinematic 2.5D Dark Outer Contour Pass for Tubular Volume */}
        {effectiveRenderStyle === "cinematic" && (
          <g
            stroke="#18181B"
            strokeWidth={strokeWidth + 6.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            {!hideLegs && (
              <polyline
                points={`${hip.x},${hip.y} ${backKnee.x},${backKnee.y} ${backFoot.x},${backFoot.y}`}
              />
            )}
            <polyline
              points={`${shoulderAnchor.x},${shoulderAnchor.y} ${backElbow.x},${backElbow.y} ${backHand.x},${backHand.y}`}
            />
            <path
              d={torsoPathD}
              strokeWidth={strokeWidth * (0.88 + 0.15 * shoulderScale) + 6.5}
            />
            {!hideLegs && (
              <polyline
                points={`${hip.x},${hip.y} ${frontKnee.x},${frontKnee.y} ${frontFoot.x},${frontFoot.y}`}
              />
            )}
            <polyline
              points={`${shoulderAnchor.x},${shoulderAnchor.y} ${frontElbow.x},${frontElbow.y} ${frontHand.x},${frontHand.y}`}
            />
            <circle cx={head.x} cy={head.y} r={STICKMAN_BONES.headRadius + 2.5} fill="#18181B" />
          </g>
        )}

        {/* Main crisp stickman figure (strictly zero stray lines behind head) */}
        <g
          stroke={resolvedStroke}
          strokeWidth={effectiveStrokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          {/* Back leg */}
          {!hideLegs && (
            <polyline
              opacity={backStrokeOpacity}
              points={`${hip.x},${hip.y} ${backKnee.x},${backKnee.y} ${backFoot.x},${backFoot.y}`}
            />
          )}
          {/* Back arm */}
          <polyline
            opacity={backStrokeOpacity}
            points={`${shoulderAnchor.x},${shoulderAnchor.y} ${backElbow.x},${backElbow.y} ${backHand.x},${backHand.y}`}
          />
          {/* Optional prop locked strictly to back hand (x, y) */}
          {renderBackHandProp && renderBackHandProp(backHand)}

          {/* Organic curved torso spine */}
          <path
            d={torsoPathD}
            strokeWidth={effectiveStrokeWidth * (0.85 + 0.15 * shoulderScale)}
          />
          {shoulderScale > 1.02 && (
            <line
              x1={shoulderAnchor.x - 12 * (shoulderScale - 1) * 5}
              y1={shoulderAnchor.y}
              x2={shoulderAnchor.x + 12 * (shoulderScale - 1) * 5}
              y2={shoulderAnchor.y}
              strokeWidth={effectiveStrokeWidth * 0.92}
            />
          )}
          {/* Front leg */}
          {!hideLegs && (
            <polyline
              points={`${hip.x},${hip.y} ${frontKnee.x},${frontKnee.y} ${frontFoot.x},${frontFoot.y}`}
            />
          )}
          {/* Front arm */}
          <polyline
            points={`${shoulderAnchor.x},${shoulderAnchor.y} ${frontElbow.x},${frontElbow.y} ${frontHand.x},${frontHand.y}`}
          />
          {/* Optional prop locked strictly to front hand (x, y) */}
          {renderFrontHandProp && renderFrontHandProp(frontHand)}

          {/* Head Circle: solid glowing orb in cinematic/flat; crisp editorial outline head in ink_editorial/bold_print/technical_chalk */}
          <circle
            cx={head.x}
            cy={head.y}
            r={STICKMAN_BONES.headRadius}
            fill={isEditorialOrPrint ? theme.canvasBg : resolvedStroke}
            stroke={resolvedStroke}
            strokeWidth={
              effectiveRenderStyle === "bold_print"
                ? 5.4
                : isEditorialOrPrint
                  ? 4.4
                  : 2
            }
            filter={!isEditorialOrPrint ? `url(#${filterId}-head)` : undefined}
          />

          {/* Technical Chalk (Blueprint) Architectural Drafting Joint Markers */}
          {effectiveRenderStyle === "technical_chalk" && (
            <g fill={theme.canvasBg} stroke={theme.accentInfo} strokeWidth={1.8}>
              <circle cx={shoulderAnchor.x} cy={shoulderAnchor.y} r={3.5} />
              <circle cx={hip.x} cy={hip.y} r={3.8} />
              <circle cx={frontElbow.x} cy={frontElbow.y} r={2.8} />
              {!hideLegs && <circle cx={frontKnee.x} cy={frontKnee.y} r={3.0} />}
            </g>
          )}

          {/* Cinematic Rounded Shoes anchored cleanly on feet */}
          {effectiveRenderStyle === "cinematic" && !hideLegs && (
            <>
              <ellipse
                cx={backFoot.x + 5}
                cy={backFoot.y - 1}
                rx={11}
                ry={5.5}
                fill={resolvedStroke}
                stroke="#18181B"
                strokeWidth={2.2}
                opacity={backStrokeOpacity}
              />
              <ellipse
                cx={frontFoot.x + 6}
                cy={frontFoot.y - 1}
                rx={11.5}
                ry={5.8}
                fill={resolvedStroke}
                stroke="#18181B"
                strokeWidth={2.2}
              />
            </>
          )}
        </g>

        {/* Optional Character Accessory (glasses | cap | scarf) for 0.3s character differentiation */}
        {accessory === "scarf" && (
          <g strokeLinecap="round" strokeLinejoin="round">
            <path
              d={`M ${(shoulder.x - 10).toFixed(1)} ${(shoulder.y - 4).toFixed(1)} Q ${shoulder.x.toFixed(1)} ${(shoulder.y + 4).toFixed(1)} ${(shoulder.x + 11).toFixed(1)} ${(shoulder.y - 2).toFixed(1)}`}
              fill="none"
              stroke={resolvedAccessoryColor}
              strokeWidth={7.5}
            />
            <path
              d={`M ${(shoulder.x - 6).toFixed(1)} ${(shoulder.y + 1).toFixed(1)} Q ${(shoulder.x - 16).toFixed(1)} ${(shoulder.y + 16).toFixed(1)} ${(shoulder.x - 24).toFixed(1)} ${(shoulder.y + 24).toFixed(1)}`}
              fill="none"
              stroke={resolvedAccessoryColor}
              strokeWidth={6}
            />
          </g>
        )}
        {accessory === "cap" && (
          <g>
            <path
              d={`M ${(head.x - 18).toFixed(1)} ${(head.y - 11).toFixed(1)} A 19 16 0 0 1 ${(head.x + 18).toFixed(1)} ${(head.y - 11).toFixed(1)} Z`}
              fill={resolvedAccessoryColor}
            />
            <line
              x1={head.x - 6}
              y1={head.y - 11}
              x2={head.x + 28}
              y2={head.y - 11}
              stroke={resolvedAccessoryColor}
              strokeWidth={5}
              strokeLinecap="round"
            />
          </g>
        )}
        {accessory === "glasses" && (
          <g
            transform={`translate(${glassesGazeShiftX.toFixed(1)}, ${glassesGazeShiftY.toFixed(1)})`}
            fill="none"
            stroke={resolvedAccessoryColor}
            strokeWidth={2.6}
            strokeLinecap="round"
          >
            <circle cx={head.x - 1} cy={head.y - 1} r={6.2} />
            <circle cx={head.x + 11.5} cy={head.y - 1} r={6.2} />
            <line x1={head.x + 5} y1={head.y - 1} x2={head.x + 5.5} y2={head.y - 1} />
            <line x1={head.x - 7.5} y1={head.y - 2} x2={head.x - 17} y2={head.y - 4} />
          </g>
        )}

        {/* Crisp Minimalist Facial Expressions + Dynamic Speaking Lip-Sync inside head */}
        <StickmanFace
          head={head}
          expression={expression}
          isBlinking={isBlinking}
          headLookTarget={safeLook}
          speakingIntensity={safeSpeak}
          faceColor={faceInk}
          headFillColor={headFillColor}
          blushColor={theme.accentDanger}
        />

        {/* Optional clean micro status icon at top/side of head */}
        <StickmanHeadIconOverlay head={head} icon={headIcon} frame={frame} />

        {/* Deterministic Minimalist Strain Sweat / Tension Lines (strainLevel > 0.7) */}
        {safeStrain > 0.7 && (
          <g
            stroke={accentHex ?? COLORS.crimson}
            strokeLinecap="round"
            fill="none"
          >
            {[0, 1, 2].map((idx) => {
              const highIntensity = (safeStrain - 0.7) / 0.3;
              if (idx === 2 && highIntensity < 0.45) return null;
              const period = 24 + idx * 7;
              const phase = ((frame + Math.abs(idleSeed) * 13 + idx * 9) % period) / period;
              const side = idx % 2 === 0 ? -1 : 1;
              const baseX = head.x + side * (26 + idx * 4);
              const baseY = head.y - 10 + idx * 10;
              const dx = side * phase * 16;
              const dy = -Math.sin(phase * Math.PI) * 9 + phase * phase * 22;
              const op = Math.sin(phase * Math.PI) * (0.55 + 0.35 * highIntensity);
              return (
                <line
                  key={idx}
                  x1={baseX + dx}
                  y1={baseY + dy}
                  x2={baseX + dx + side * 5.5}
                  y2={baseY + dy - 4.5 + phase * 6}
                  strokeWidth={2.4}
                  opacity={op}
                />
              );
            })}
          </g>
        )}
      </g>
    </g>
  );
};

/** Clean ergonomic alias for Psyviko Shorts compositions */
export const Stickman = StickmanRig;

