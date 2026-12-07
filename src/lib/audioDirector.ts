/**
 * Curiosity-Retention Audio Director (Hybrid BGM + Tone.js Retention Layer)
 *
 * Encodes the 5-phase psychological audio thinking logic that keeps short-form
 * viewers curious until the final frame:
 * 1. Open Loop (Zeigarnik Effect): Suspended / unresolved sus2-add9 ostinato
 * 2. Harmonic Creep: Tension curve drives low-pass filter sweep + muted sub-pulse
 * 3. Vacuum Drop (0.4-0.6s pre-climax): Sudden cut of tension layer + soft breath swell
 * 4. Dopamine Resolution: Warm Maj7/Maj9 pad + celesta shimmer bloom at turning point/payoff
 * 5. Melodic Call-and-Response + Loop Bridge: Dialogue accents tuned to rootKey + gentle loop tie
 */

export type MusicalRootKey = "C" | "D" | "E" | "F" | "G" | "A";
export type AudioMoodPreset =
  | "editorial_satire"
  | "warm_psychology"
  | "noir_grit";

export interface TensionPoint {
  frame: number;
  /** Normalized emotional tension 0.0 (calm) -> 1.0 (peak strain) */
  intensity: number;
}

export interface VacuumDropCue {
  /** Frame when tension bed cuts out into sudden quiet vacuum (~24-30f before impact) */
  silenceStartFrame: number;
  /** Frame when impact/reveal lands cleanly on beat */
  impactFrame: number;
  kind: "turn" | "stamp" | "punchline";
}

export interface MelodicDialogueAccent {
  frame: number;
  /** Maps to interval contour: ask (rising unresolved), awkward (muted flat), warm (major 3rd/5th), realize (bright octave bloom) */
  role: "ask" | "awkward" | "warm" | "realize";
}

export interface AudioStoryCurve {
  episodeId: string;
  bpm: number;
  fps: number;
  totalFrames: number;
  rootKey: MusicalRootKey;
  mood: AudioMoodPreset;
  /** Window where unresolved sus2/add9 curiosity ostinato pulses gently */
  openLoopRange: [number, number];
  /** Emotional tension curve driving filter sweep & sub-pulse density */
  tensionArc: TensionPoint[];
  /** Brief pre-climax silence drops + subtle reverse air swells */
  vacuumDrops: VacuumDropCue[];
  /** Frame(s) where unresolved tension blooms into warm Maj7/Maj9 resolution */
  resolveWindows: Array<{ startFrame: number; endFrame: number; strength: number }>;
  /** Optional subtle melodic call-and-response harmonic pings aligned to key bubbles */
  melodicDialogues: MelodicDialogueAccent[];
  /** Output path inside public/ (consumed by SoundEngine retentionLayer) */
  outputRelPath: string;
}

export const EPISODE_AUDIO_CURVES: Record<string, AudioStoryCurve> = {
  StopFakingLoud: {
    episodeId: "StopFakingLoud",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "D",
    mood: "editorial_satire",
    openLoopRange: [0, 1540],
    tensionArc: [
      { frame: 0, intensity: 0.18 },
      { frame: 120, intensity: 0.35 },
      { frame: 300, intensity: 0.16 },
      { frame: 600, intensity: 0.42 },
      { frame: 660, intensity: 0.62 },
      { frame: 820, intensity: 0.82 },
      { frame: 1000, intensity: 0.96 },
      { frame: 1110, intensity: 0.2 },
      { frame: 1380, intensity: 0.72 },
      { frame: 1465, intensity: 0.95 },
      { frame: 1540, intensity: 0.4 },
      { frame: 1650, intensity: 0.18 },
      { frame: 1920, intensity: 0.12 },
      { frame: 2097, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 636, impactFrame: 660, kind: "turn" },
      { silenceStartFrame: 1510, impactFrame: 1540, kind: "stamp" },
      { silenceStartFrame: 1890, impactFrame: 1920, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 390, endFrame: 590, strength: 0.55 },
      { startFrame: 1160, endFrame: 1375, strength: 0.85 },
      { startFrame: 1665, endFrame: 2070, strength: 1.0 },
    ],
    melodicDialogues: [
      { frame: 135, role: "ask" },
      { frame: 325, role: "warm" },
      { frame: 405, role: "realize" },
      { frame: 520, role: "warm" },
      { frame: 734, role: "ask" },
      { frame: 825, role: "awkward" },
      { frame: 1112, role: "warm" },
      { frame: 1170, role: "realize" },
      { frame: 1472, role: "awkward" },
    ],
    outputRelPath: "audio/generated/StopFakingLoud_retention_score.wav",
  },

  IntrovertsHateSmallTalk: {
    episodeId: "IntrovertsHateSmallTalk",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "C",
    mood: "warm_psychology",
    openLoopRange: [0, 1105],
    tensionArc: [
      { frame: 0, intensity: 0.15 },
      { frame: 210, intensity: 0.45 },
      { frame: 480, intensity: 0.78 },
      { frame: 840, intensity: 0.94 },
      { frame: 930, intensity: 0.6 },
      { frame: 1110, intensity: 0.25 },
      { frame: 1240, intensity: 0.1 },
      { frame: 1650, intensity: 0.08 },
      { frame: 2097, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 902, impactFrame: 930, kind: "stamp" },
      { silenceStartFrame: 1085, impactFrame: 1110, kind: "turn" },
      { silenceStartFrame: 1890, impactFrame: 1920, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1220, endFrame: 1890, strength: 0.95 },
      { startFrame: 1920, endFrame: 2070, strength: 0.85 },
    ],
    melodicDialogues: [
      { frame: 120, role: "ask" },
      { frame: 204, role: "awkward" },
      { frame: 380, role: "ask" },
      { frame: 466, role: "awkward" },
      { frame: 745, role: "awkward" },
      { frame: 1105, role: "warm" },
      { frame: 1210, role: "realize" },
      { frame: 1385, role: "warm" },
      { frame: 1492, role: "warm" },
      { frame: 1700, role: "realize" },
    ],
    outputRelPath: "audio/generated/IntrovertsHateSmallTalk_retention_score.wav",
  },

  QuietMindsHear: {
    episodeId: "QuietMindsHear",
    bpm: 120,
    fps: 60,
    totalFrames: 2040,
    rootKey: "E",
    mood: "editorial_satire",
    openLoopRange: [0, 1360],
    tensionArc: [
      { frame: 0, intensity: 0.22 },
      { frame: 120, intensity: 0.42 },
      { frame: 270, intensity: 0.25 },
      { frame: 570, intensity: 0.55 },
      { frame: 600, intensity: 0.72 },
      { frame: 760, intensity: 0.85 },
      { frame: 890, intensity: 0.96 },
      { frame: 1020, intensity: 0.28 },
      { frame: 1110, intensity: 0.18 },
      { frame: 1380, intensity: 0.12 },
      { frame: 1818, intensity: 0.08 },
      { frame: 1995, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 576, impactFrame: 600, kind: "turn" },
      { silenceStartFrame: 1352, impactFrame: 1380, kind: "turn" },
      { silenceStartFrame: 1446, impactFrame: 1470, kind: "stamp" },
      { silenceStartFrame: 1790, impactFrame: 1818, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1065, endFrame: 1345, strength: 0.6 },
      { startFrame: 1380, endFrame: 1970, strength: 1.0 },
    ],
    melodicDialogues: [
      { frame: 120, role: "ask" },
      { frame: 300, role: "ask" },
      { frame: 360, role: "ask" },
      { frame: 472, role: "warm" },
      { frame: 688, role: "awkward" },
      { frame: 760, role: "ask" },
      { frame: 1110, role: "realize" },
      { frame: 1568, role: "warm" },
    ],
    outputRelPath: "audio/generated/QuietMindsHear_retention_score.wav",
  },

  DeliveryTrapShort: {
    episodeId: "DeliveryTrapShort",
    bpm: 120,
    fps: 60,
    totalFrames: 2040,
    rootKey: "G",
    mood: "editorial_satire",
    openLoopRange: [0, 1500],
    tensionArc: [
      { frame: 0, intensity: 0.18 },
      { frame: 270, intensity: 0.24 },
      { frame: 570, intensity: 0.46 },
      { frame: 718, intensity: 0.65 },
      { frame: 878, intensity: 0.86 },
      { frame: 984, intensity: 0.96 },
      { frame: 1080, intensity: 0.28 },
      { frame: 1320, intensity: 0.62 },
      { frame: 1512, intensity: 0.78 },
      { frame: 1620, intensity: 0.16 },
      { frame: 1815, intensity: 0.1 },
      { frame: 2010, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 696, impactFrame: 718, kind: "turn" },
      { silenceStartFrame: 960, impactFrame: 984, kind: "turn" },
      { silenceStartFrame: 1488, impactFrame: 1512, kind: "stamp" },
      { silenceStartFrame: 1790, impactFrame: 1815, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1130, endFrame: 1310, strength: 0.65 },
      { startFrame: 1620, endFrame: 1980, strength: 0.95 },
    ],
    melodicDialogues: [
      { frame: 90, role: "awkward" },
      { frame: 204, role: "warm" },
      { frame: 315, role: "warm" },
      { frame: 590, role: "awkward" },
      { frame: 1130, role: "realize" },
      { frame: 1350, role: "ask" },
    ],
    outputRelPath: "audio/generated/DeliveryTrapShort_retention_score.wav",
  },

  CreditCardDebtShort: {
    episodeId: "CreditCardDebtShort",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "D",
    mood: "editorial_satire",
    openLoopRange: [0, 1560],
    tensionArc: [
      { frame: 0, intensity: 0.2 },
      { frame: 300, intensity: 0.28 },
      { frame: 600, intensity: 0.48 },
      { frame: 725, intensity: 0.68 },
      { frame: 885, intensity: 0.85 },
      { frame: 1055, intensity: 0.96 },
      { frame: 1140, intensity: 0.32 },
      { frame: 1320, intensity: 0.22 },
      { frame: 1410, intensity: 0.68 },
      { frame: 1578, intensity: 0.78 },
      { frame: 1710, intensity: 0.16 },
      { frame: 1920, intensity: 0.1 },
      { frame: 2124, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 702, impactFrame: 725, kind: "turn" },
      { silenceStartFrame: 1030, impactFrame: 1055, kind: "turn" },
      { silenceStartFrame: 1296, impactFrame: 1320, kind: "turn" },
      { silenceStartFrame: 1554, impactFrame: 1578, kind: "stamp" },
      { silenceStartFrame: 1894, impactFrame: 1920, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1295, endFrame: 1405, strength: 0.7 },
      { startFrame: 1710, endFrame: 2095, strength: 0.95 },
    ],
    melodicDialogues: [
      { frame: 95, role: "awkward" },
      { frame: 212, role: "warm" },
      { frame: 330, role: "warm" },
      { frame: 615, role: "awkward" },
      { frame: 1170, role: "realize" },
      { frame: 1413, role: "ask" },
    ],
    outputRelPath: "audio/generated/CreditCardDebtShort_retention_score.wav",
  },

  FourMinersBlueprint: {
    episodeId: "FourMinersBlueprint",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "A",
    mood: "editorial_satire",
    openLoopRange: [0, 1435],
    tensionArc: [
      { frame: 0, intensity: 0.2 },
      { frame: 288, intensity: 0.28 },
      { frame: 576, intensity: 0.48 },
      { frame: 720, intensity: 0.62 },
      { frame: 858, intensity: 0.84 },
      { frame: 972, intensity: 0.96 },
      { frame: 1056, intensity: 0.36 },
      { frame: 1392, intensity: 0.52 },
      { frame: 1440, intensity: 0.16 },
      { frame: 1656, intensity: 0.14 },
      { frame: 1920, intensity: 0.08 },
      { frame: 2100, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 698, impactFrame: 720, kind: "turn" },
      { silenceStartFrame: 948, impactFrame: 972, kind: "turn" },
      { silenceStartFrame: 1416, impactFrame: 1440, kind: "turn" },
      { silenceStartFrame: 1514, impactFrame: 1536, kind: "stamp" },
      { silenceStartFrame: 1894, impactFrame: 1920, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1140, endFrame: 1390, strength: 0.55 },
      { startFrame: 1440, endFrame: 2070, strength: 0.98 },
    ],
    melodicDialogues: [
      { frame: 420, role: "awkward" },
      { frame: 618, role: "ask" },
      { frame: 858, role: "awkward" },
      { frame: 1200, role: "realize" },
    ],
    outputRelPath: "audio/generated/FourMinersBlueprint_retention_score.wav",
  },

  ThirtyDaysReadingEditorial: {
    episodeId: "ThirtyDaysReadingEditorial",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "C",
    mood: "warm_psychology",
    openLoopRange: [0, 1435],
    tensionArc: [
      { frame: 0, intensity: 0.16 },
      { frame: 288, intensity: 0.24 },
      { frame: 576, intensity: 0.34 },
      { frame: 648, intensity: 0.52 },
      { frame: 816, intensity: 0.62 },
      { frame: 984, intensity: 0.78 },
      { frame: 1056, intensity: 0.32 },
      { frame: 1224, intensity: 0.26 },
      { frame: 1392, intensity: 0.68 },
      { frame: 1440, intensity: 0.22 },
      { frame: 1656, intensity: 0.14 },
      { frame: 1920, intensity: 0.08 },
      { frame: 2098, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 624, impactFrame: 648, kind: "turn" },
      { silenceStartFrame: 1200, impactFrame: 1224, kind: "turn" },
      { silenceStartFrame: 1416, impactFrame: 1440, kind: "turn" },
      { silenceStartFrame: 1512, impactFrame: 1536, kind: "stamp" },
      { silenceStartFrame: 1894, impactFrame: 1920, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1224, endFrame: 1386, strength: 0.68 },
      { startFrame: 1440, endFrame: 2070, strength: 0.96 },
    ],
    melodicDialogues: [
      { frame: 408, role: "warm" },
      { frame: 660, role: "awkward" },
      { frame: 876, role: "ask" },
      { frame: 1236, role: "realize" },
    ],
    outputRelPath: "audio/generated/ThirtyDaysReadingEditorial_retention_score.wav",
  },

  TwoHundredTwentyYearsEditorial: {
    episodeId: "TwoHundredTwentyYearsEditorial",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "D",
    mood: "editorial_satire",
    openLoopRange: [0, 1435],
    tensionArc: [
      { frame: 0, intensity: 0.16 },
      { frame: 288, intensity: 0.22 },
      { frame: 576, intensity: 0.36 },
      { frame: 756, intensity: 0.58 },
      { frame: 840, intensity: 0.72 },
      { frame: 1056, intensity: 0.44 },
      { frame: 1140, intensity: 0.52 },
      { frame: 1392, intensity: 0.68 },
      { frame: 1440, intensity: 0.16 },
      { frame: 1656, intensity: 0.12 },
      { frame: 1920, intensity: 0.08 },
      { frame: 2098, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 732, impactFrame: 756, kind: "turn" },
      { silenceStartFrame: 1116, impactFrame: 1140, kind: "turn" },
      { silenceStartFrame: 1416, impactFrame: 1440, kind: "turn" },
      { silenceStartFrame: 1512, impactFrame: 1536, kind: "stamp" },
      { silenceStartFrame: 1894, impactFrame: 1920, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1140, endFrame: 1386, strength: 0.62 },
      { startFrame: 1440, endFrame: 2070, strength: 0.98 },
    ],
    melodicDialogues: [
      { frame: 408, role: "warm" },
      { frame: 654, role: "awkward" },
      { frame: 894, role: "awkward" },
      { frame: 1218, role: "realize" },
    ],
    outputRelPath: "audio/generated/TwoHundredTwentyYearsEditorial_retention_score.wav",
  },

  WeightOfLifeShort: {
    episodeId: "WeightOfLifeShort",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "F",
    mood: "warm_psychology",
    openLoopRange: [0, 1440],
    tensionArc: [
      { frame: 0, intensity: 0.22 },
      { frame: 300, intensity: 0.56 },
      { frame: 360, intensity: 0.88 },
      { frame: 560, intensity: 0.96 },
      { frame: 655, intensity: 0.62 },
      { frame: 825, intensity: 0.74 },
      { frame: 995, intensity: 0.82 },
      { frame: 1165, intensity: 0.48 },
      { frame: 1295, intensity: 0.34 },
      { frame: 1455, intensity: 0.16 },
      { frame: 1620, intensity: 0.12 },
      { frame: 1950, intensity: 0.08 },
      { frame: 2118, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 632, impactFrame: 655, kind: "turn" },
      { silenceStartFrame: 1140, impactFrame: 1165, kind: "turn" },
      { silenceStartFrame: 1520, impactFrame: 1545, kind: "turn" },
      { silenceStartFrame: 1598, impactFrame: 1620, kind: "stamp" },
      { silenceStartFrame: 1924, impactFrame: 1950, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1165, endFrame: 1445, strength: 0.55 },
      { startFrame: 1455, endFrame: 2100, strength: 1.0 },
    ],
    melodicDialogues: [
      { frame: 460, role: "awkward" },
      { frame: 718, role: "warm" },
      { frame: 1352, role: "ask" },
      { frame: 1525, role: "realize" },
    ],
    outputRelPath: "audio/generated/WeightOfLifeShort_retention_score.wav",
  },

  MindsetRailRaceShort: {
    episodeId: "MindsetRailRaceShort",
    bpm: 120,
    fps: 60,
    totalFrames: 2160,
    rootKey: "A",
    mood: "editorial_satire",
    openLoopRange: [0, 1465],
    tensionArc: [
      { frame: 0, intensity: 0.2 },
      { frame: 300, intensity: 0.32 },
      { frame: 435, intensity: 0.56 },
      { frame: 580, intensity: 0.42 },
      { frame: 820, intensity: 0.62 },
      { frame: 1005, intensity: 0.96 },
      { frame: 1110, intensity: 0.34 },
      { frame: 1410, intensity: 0.52 },
      { frame: 1470, intensity: 0.16 },
      { frame: 1680, intensity: 0.12 },
      { frame: 1944, intensity: 0.08 },
      { frame: 2120, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 412, impactFrame: 435, kind: "turn" },
      { silenceStartFrame: 980, impactFrame: 1005, kind: "turn" },
      { silenceStartFrame: 1446, impactFrame: 1470, kind: "turn" },
      { silenceStartFrame: 1522, impactFrame: 1545, kind: "stamp" },
      { silenceStartFrame: 1920, impactFrame: 1944, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1170, endFrame: 1440, strength: 0.55 },
      { startFrame: 1470, endFrame: 2100, strength: 0.98 },
    ],
    melodicDialogues: [
      { frame: 330, role: "warm" },
      { frame: 630, role: "awkward" },
      { frame: 870, role: "ask" },
      { frame: 1200, role: "realize" },
    ],
    outputRelPath: "audio/generated/MindsetRailRaceShort_retention_score.wav",
  },

  WhoDoesntLetGo: {
    episodeId: "WhoDoesntLetGo",
    bpm: 120,
    fps: 60,
    totalFrames: 2100,
    rootKey: "D",
    mood: "noir_grit",
    openLoopRange: [0, 1430],
    tensionArc: [
      { frame: 0, intensity: 0.18 },
      { frame: 150, intensity: 0.32 },
      { frame: 306, intensity: 0.56 },
      { frame: 474, intensity: 0.68 },
      { frame: 672, intensity: 0.78 },
      { frame: 798, intensity: 0.84 },
      { frame: 960, intensity: 0.94 },
      { frame: 1036, intensity: 0.98 },
      { frame: 1120, intensity: 0.44 },
      { frame: 1356, intensity: 0.34 },
      { frame: 1442, intensity: 0.14 },
      { frame: 1632, intensity: 0.1 },
      { frame: 1902, intensity: 0.08 },
      { frame: 2068, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 450, impactFrame: 474, kind: "turn" },
      { silenceStartFrame: 1012, impactFrame: 1036, kind: "turn" },
      { silenceStartFrame: 1418, impactFrame: 1442, kind: "turn" },
      { silenceStartFrame: 1500, impactFrame: 1524, kind: "stamp" },
      { silenceStartFrame: 1878, impactFrame: 1902, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1180, endFrame: 1410, strength: 0.48 },
      { startFrame: 1442, endFrame: 2048, strength: 1.0 },
    ],
    melodicDialogues: [
      { frame: 90, role: "ask" },
      { frame: 360, role: "awkward" },
      { frame: 672, role: "awkward" },
      { frame: 930, role: "ask" },
      { frame: 1188, role: "realize" },
    ],
    outputRelPath: "audio/generated/WhoDoesntLetGo_retention_score.wav",
  },

  ThreeSixtyFiveRunShort: {
    episodeId: "ThreeSixtyFiveRunShort",
    bpm: 120,
    fps: 60,
    totalFrames: 2220,
    rootKey: "E",
    mood: "noir_grit",
    openLoopRange: [0, 1480],
    tensionArc: [
      { frame: 0, intensity: 0.22 },
      { frame: 180, intensity: 0.36 },
      { frame: 320, intensity: 0.48 },
      { frame: 505, intensity: 0.34 },
      { frame: 690, intensity: 0.78 },
      { frame: 870, intensity: 0.68 },
      { frame: 995, intensity: 0.92 },
      { frame: 1140, intensity: 0.86 },
      { frame: 1295, intensity: 0.96 },
      { frame: 1485, intensity: 0.45 },
      { frame: 1668, intensity: 0.28 },
      { frame: 1740, intensity: 0.16 },
      { frame: 2010, intensity: 0.1 },
      { frame: 2190, intensity: 0.0 },
    ],
    vacuumDrops: [
      { silenceStartFrame: 666, impactFrame: 690, kind: "turn" },
      { silenceStartFrame: 971, impactFrame: 995, kind: "turn" },
      { silenceStartFrame: 1461, impactFrame: 1485, kind: "turn" },
      { silenceStartFrame: 1644, impactFrame: 1668, kind: "stamp" },
      { silenceStartFrame: 1986, impactFrame: 2010, kind: "punchline" },
    ],
    resolveWindows: [
      { startFrame: 1485, endFrame: 2170, strength: 0.95 },
    ],
    melodicDialogues: [
      { frame: 92, role: "ask" },
      { frame: 388, role: "awkward" },
      { frame: 500, role: "warm" },
      { frame: 918, role: "awkward" },
      { frame: 1030, role: "ask" },
      { frame: 1502, role: "realize" },
    ],
    outputRelPath: "audio/generated/ThreeSixtyFiveRunShort_retention_score.wav",
  },
};

export const getAudioStoryCurve = (
  episodeId: string
): AudioStoryCurve | undefined => EPISODE_AUDIO_CURVES[episodeId];
