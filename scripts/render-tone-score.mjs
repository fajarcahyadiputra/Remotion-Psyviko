#!/usr/bin/env node
/**
 * Tone.js Offline Curiosity-Retention Score Renderer (Zero Live-Audio Bugs)
 *
 * Uses the real `tone` package (node_modules/tone/build/Tone.js) inside Remotion's
 * bundled headless Chromium OfflineAudioContext to synthesize a frame-accurate,
 * deterministic 44.1kHz 16-bit Stereo WAV retention stem in `public/audio/generated/`.
 *
 * Usage:
 *   npm run gen:score -- StopFakingLoud
 *   npm run gen:score -- IntrovertsHateSmallTalk
 *   npm run gen:score -- all
 */

import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { openBrowser } from "@remotion/renderer";

const ROOT = process.cwd();
const TONE_BUNDLE_PATH = path.join(ROOT, "node_modules", "tone", "build", "Tone.js");
const OUT_DIR = path.join(ROOT, "public", "audio", "generated");

// Mirror of EPISODE_AUDIO_CURVES (kept in sync with src/lib/audioDirector.ts)
// Also supports passing a custom JSON file via `--curve=path/to/curve.json`.
const BUILTIN_CURVES = {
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

function buildRendererHtml(curve) {
  const curveJson = JSON.stringify(curve);
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><title>Tone.js Offline Retention Renderer</title></head>
<body>
<script src="/tone.js"></script>
<script>
const CURVE = ${curveJson};

const KEY_PALETTES = {
  C: {
    sub: "C2",
    ostinato: ["C4", "D4", "G4", "A4", "D5"],
    tensionDrone: "G2",
    resolveChords: [["F3", "A3", "C4", "E4"], ["C3", "G3", "B3", "D4", "E4"]],
    shimmer: ["G5", "B5", "D6", "E6"],
    dialog: { ask: ["D5", "G5"], awkward: ["D4", "C4"], warm: ["C5", "E5"], realize: ["E5", "G5", "C6"] },
  },
  D: {
    sub: "D2",
    ostinato: ["D4", "E4", "A4", "B4", "E5"],
    tensionDrone: "A2",
    resolveChords: [["G3", "B3", "D4", "F#4"], ["D3", "A3", "C#4", "E4", "F#4"]],
    shimmer: ["A5", "C#6", "E6", "F#6"],
    dialog: { ask: ["E5", "A5"], awkward: ["E4", "D4"], warm: ["D5", "F#5"], realize: ["F#5", "A5", "D6"] },
  },
  E: {
    sub: "E2",
    ostinato: ["E4", "F#4", "B4", "C#5", "F#5"],
    tensionDrone: "B2",
    resolveChords: [["A3", "C#4", "E4", "G#4"], ["E3", "B3", "D#4", "F#4", "G#4"]],
    shimmer: ["B5", "D#6", "F#6", "G#6"],
    dialog: { ask: ["F#5", "B5"], awkward: ["F#4", "E4"], warm: ["E5", "G#5"], realize: ["G#5", "B5", "E6"] },
  },
  F: {
    sub: "F2",
    ostinato: ["F4", "G4", "C5", "D5", "G5"],
    tensionDrone: "C3",
    resolveChords: [["Bb3", "D4", "F4", "A4"], ["F3", "C4", "E4", "G4", "A4"]],
    shimmer: ["C6", "E6", "G6", "A6"],
    dialog: { ask: ["G5", "C6"], awkward: ["G4", "F4"], warm: ["F5", "A5"], realize: ["A5", "C6", "F6"] },
  },
  G: {
    sub: "G2",
    ostinato: ["G4", "A4", "D5", "E5", "A5"],
    tensionDrone: "D3",
    resolveChords: [["C3", "E3", "G3", "B3"], ["G3", "D4", "F#4", "A4", "B4"]],
    shimmer: ["D6", "F#6", "A6", "B6"],
    dialog: { ask: ["A5", "D6"], awkward: ["A4", "G4"], warm: ["G5", "B5"], realize: ["B5", "D6", "G6"] },
  },
  A: {
    sub: "A2",
    ostinato: ["A4", "B4", "E5", "F#5", "B5"],
    tensionDrone: "E3",
    resolveChords: [["D3", "F#3", "A3", "C#4"], ["A3", "E4", "G#4", "B4", "C#5"]],
    shimmer: ["E6", "G#6", "B6", "C#7"],
    dialog: { ask: ["B5", "E6"], awkward: ["B4", "A4"], warm: ["A5", "C#6"], realize: ["C#6", "E6", "A6"] },
  },
};

function sampleTension(arc, frame) {
  if (!arc || arc.length === 0) return 0.25;
  if (frame <= arc[0].frame) return arc[0].intensity;
  for (let i = 1; i < arc.length; i++) {
    if (frame <= arc[i].frame) {
      const a = arc[i - 1];
      const b = arc[i];
      const t = (frame - a.frame) / Math.max(1, b.frame - a.frame);
      return a.intensity + (b.intensity - a.intensity) * t;
    }
  }
  return arc[arc.length - 1].intensity;
}

function isInVacuum(drops, frame) {
  return drops.some((d) => frame >= d.silenceStartFrame && frame < d.impactFrame);
}

function encodeStereoWav(audioBuffer) {
  const numChannels = Math.min(2, audioBuffer.numberOfChannels);
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;
  const left = audioBuffer.getChannelData(0);
  const right = numChannels > 1 ? audioBuffer.getChannelData(1) : left;

  // Peak normalize softly to -1.5 dBFS (0.84) to guarantee headroom when layered with BGM
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  const gain = peak > 0.001 ? Math.min(1.4, 0.84 / peak) : 1;

  const dataSize = length * 2 * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (off, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const fadeSamples = Math.floor(sampleRate * 0.05);
  for (let i = 0; i < length; i++) {
    let env = 1;
    if (i < fadeSamples) env = i / fadeSamples;
    else if (i > length - fadeSamples) env = (length - i) / fadeSamples;
    const sL = Math.max(-1, Math.min(1, left[i] * gain * env));
    const sR = Math.max(-1, Math.min(1, right[i] * gain * env));
    view.setInt16(offset, Math.round(sL * 32767), true);
    view.setInt16(offset + 2, Math.round(sR * 32767), true);
    offset += 4;
  }
  return buf;
}

(async () => {
  try {
    const fps = CURVE.fps || 60;
    const durationSec = CURVE.totalFrames / fps;
    const beatSec = 60 / (CURVE.bpm || 120);
    const palette = KEY_PALETTES[CURVE.rootKey] || KEY_PALETTES.D;

    const buffer = await Tone.Offline(({ transport }) => {
      transport.bpm.value = CURVE.bpm || 120;

      // Master mastering bus: warm EQ -> soft compressor -> -2dB limiter
      const limiter = new Tone.Limiter(-2).toDestination();
      const masterGain = new Tone.Gain(0.92).connect(limiter);
      const warmReverb = new Tone.Reverb({ decay: 2.8, wet: 0.34, preDelay: 0.02 }).connect(masterGain);
      const pingPong = new Tone.PingPongDelay({ delayTime: "8n.", feedback: 0.24, wet: 0.22 }).connect(warmReverb);

      // 1. OPEN-LOOP CURIOSITY OSTINATO (Unresolved sus2/add9 marimba-felt pluck)
      const ostinatoFilter = new Tone.Filter({ type: "lowpass", frequency: 520, Q: 1.1 }).connect(pingPong);
      const ostinatoSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.008, decay: 0.22, sustain: 0.04, release: 0.42 },
        volume: -12,
      }).connect(ostinatoFilter);

      // Schedule filter creep following tensionArc
      for (const pt of CURVE.tensionArc) {
        const t = pt.frame / fps;
        const cutoff = 380 + pt.intensity * 1350;
        ostinatoFilter.frequency.linearRampToValueAtTime(cutoff, Math.max(0.01, t));
      }

      // Deterministic Zeigarnik motif pattern (never resolves to root on downbeat)
      const stepSec = beatSec * 0.5; // 8th-note curiosity pulse
      const [loopStartF, loopEndF] = CURVE.openLoopRange;
      const motifIndices = [1, 2, 4, 2, 1, 3, 2, 4];
      let stepIdx = 0;
      for (let t = loopStartF / fps; t < loopEndF / fps; t += stepSec) {
        const frame = Math.round(t * fps);
        if (isInVacuum(CURVE.vacuumDrops, frame)) {
          stepIdx++;
          continue;
        }
        const tension = sampleTension(CURVE.tensionArc, frame);
        // Play sparse quarter-feel when calm, denser 8th-note creep as tension rises
        if (tension < 0.35 && stepIdx % 2 === 1) {
          stepIdx++;
          continue;
        }
        const note = palette.ostinato[motifIndices[stepIdx % motifIndices.length]];
        const vel = 0.28 + tension * 0.36;
        ostinatoSynth.triggerAttackRelease(note, "16n", t, vel);
        stepIdx++;
      }

      // 2. TENSION SUB-PULSE (Deep muffled heartbeat kick reacting to tensionArc)
      const subFilter = new Tone.Filter({ type: "lowpass", frequency: 140 }).connect(masterGain);
      const subPulse = new Tone.MembraneSynth({
        pitchDecay: 0.06,
        octaves: 3,
        envelope: { attack: 0.005, decay: 0.28, sustain: 0.02, release: 0.2 },
        volume: -10,
      }).connect(subFilter);

      for (let t = 0; t < durationSec - 1.5; t += beatSec) {
        const frame = Math.round(t * fps);
        if (isInVacuum(CURVE.vacuumDrops, frame)) continue;
        const tension = sampleTension(CURVE.tensionArc, frame);
        if (tension >= 0.42) {
          const vel = 0.22 + (tension - 0.42) * 0.85;
          subPulse.triggerAttackRelease(palette.sub, "8n", t, Math.min(0.75, vel));
          // Double heartbeat ghost-beat when peak strain >= 0.78
          if (tension >= 0.78 && !isInVacuum(CURVE.vacuumDrops, frame + 10)) {
            subPulse.triggerAttackRelease(palette.sub, "16n", t + beatSec * 0.32, vel * 0.52);
          }
        }
      }

      // 3. VACUUM PRE-DROP BREATH SWELL + SUB IMPACT
      const swellFilter = new Tone.Filter({ type: "bandpass", frequency: 420, Q: 1.8 }).connect(warmReverb);
      const swellNoise = new Tone.NoiseSynth({
        noise: { type: "pink" },
        envelope: { attack: 0.32, decay: 0.08, sustain: 0.0, release: 0.12 },
        volume: -16,
      }).connect(swellFilter);
      const impactSub = new Tone.MembraneSynth({
        pitchDecay: 0.08,
        octaves: 4,
        envelope: { attack: 0.004, decay: 0.36, sustain: 0.02, release: 0.25 },
        volume: -8,
      }).connect(subFilter);

      for (const drop of CURVE.vacuumDrops) {
        const startT = Math.max(0.02, drop.silenceStartFrame / fps);
        const impactT = drop.impactFrame / fps;
        const dur = Math.max(0.15, impactT - startT);
        swellFilter.frequency.setValueAtTime(300, startT);
        swellFilter.frequency.exponentialRampToValueAtTime(1600, impactT);
        swellNoise.triggerAttackRelease(dur * 0.92, startT, 0.55);

        // Clean warm sub-anchor landing right on impactFrame
        const impactVel = drop.kind === "punchline" ? 0.82 : drop.kind === "stamp" ? 0.72 : 0.52;
        impactSub.triggerAttackRelease(palette.sub, "4n", impactT, impactVel);
      }

      // 4. DOPAMINE HARMONIC RESOLUTION BLOOM (Lush warm Maj7/Maj9 pad + celesta shimmer)
      const padFilter = new Tone.Filter({ type: "lowpass", frequency: 1550 }).connect(warmReverb);
      const resolvePad = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "sine" },
        envelope: { attack: 0.55, decay: 0.6, sustain: 0.65, release: 1.4 },
        volume: -13,
      }).connect(padFilter);

      const shimmerSynth = new Tone.FMSynth({
        harmonicity: 2,
        modulationIndex: 1.4,
        oscillator: { type: "sine" },
        envelope: { attack: 0.015, decay: 0.45, sustain: 0.05, release: 0.9 },
        volume: -17,
      }).connect(pingPong);

      for (const win of CURVE.resolveWindows) {
        const t0 = win.startFrame / fps;
        const t1 = win.endFrame / fps;
        const dur = Math.max(0.8, t1 - t0);
        const chord1 = palette.resolveChords[0];
        const chord2 = palette.resolveChords[1];
        const mid = t0 + dur * 0.46;

        resolvePad.triggerAttackRelease(chord1, dur * 0.44, t0, 0.45 * win.strength);
        if (dur > 1.8) {
          resolvePad.triggerAttackRelease(chord2, dur * 0.48, mid, 0.55 * win.strength);
        }
        // Subtle uplifting celesta bloom on entry
        palette.shimmer.slice(0, 3).forEach((note, idx) => {
          shimmerSynth.triggerAttackRelease(note, "8n", t0 + idx * 0.14, 0.35 * win.strength);
        });
      }

      // 5. MELODIC CALL-AND-RESPONSE MICRO-ACCENTS (Harmonic glue for dialogue cues)
      const dialogChime = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: "triangle" },
        envelope: { attack: 0.006, decay: 0.16, sustain: 0.02, release: 0.25 },
        volume: -16,
      }).connect(warmReverb);

      for (const d of CURVE.melodicDialogues) {
        const t = d.frame / fps;
        const notes = palette.dialog[d.role] || palette.dialog.warm;
        notes.forEach((n, idx) => {
          dialogChime.triggerAttackRelease(n, "32n", t + idx * 0.048, d.role === "awkward" ? 0.24 : 0.34);
        });
      }

      // Soft loop-bridge fade into clean canvas rest (f2076..f2097)
      const fadeStart = Math.max(0, (CURVE.totalFrames - 84) / fps);
      const fadeEnd = Math.max(fadeStart + 0.1, (CURVE.totalFrames - 60) / fps);
      masterGain.gain.setValueAtTime(0.92, fadeStart);
      masterGain.gain.linearRampToValueAtTime(0.0001, fadeEnd);

      transport.start(0);
    }, durationSec, 2, 44100);

    const wavBuffer = encodeStereoWav(buffer);
    const res = await fetch("/upload-wav", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: wavBuffer,
    });
    if (!res.ok) throw new Error("Upload failed: " + res.status);
    document.title = "DONE";
  } catch (err) {
    await fetch("/error", { method: "POST", body: String(err && err.stack || err) });
    document.title = "ERROR";
  }
})();
</script>
</body>
</html>`;
}

async function renderCurveWithTone(curve) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const toneSource = fs.readFileSync(TONE_BUNDLE_PATH);
  const html = buildRendererHtml(curve);
  const outPath = path.join(ROOT, "public", curve.outputRelPath);

  let resolveDone;
  let rejectDone;
  const donePromise = new Promise((res, rej) => {
    resolveDone = res;
    rejectDone = rej;
  });

  const server = http.createServer((req, res) => {
    if (req.url === "/tone.js") {
      res.writeHead(200, { "Content-Type": "application/javascript" });
      res.end(toneSource);
      return;
    }
    if (req.url === "/upload-wav" && req.method === "POST") {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        const wav = Buffer.concat(chunks);
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.writeFileSync(outPath, wav);
        res.writeHead(200);
        res.end("ok");
        resolveDone(wav.length);
      });
      return;
    }
    if (req.url === "/error" && req.method === "POST") {
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        const msg = Buffer.concat(chunks).toString("utf8");
        res.writeHead(200);
        res.end("logged");
        rejectDone(new Error(msg));
      });
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  });

  await new Promise((res) => server.listen(0, "127.0.0.1", res));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;

  const browser = await openBrowser("chrome", { logLevel: "error" });
  try {
    const page = await browser.newPage({
      context: null,
      logLevel: "error",
      indent: false,
      pageIndex: 0,
      onBrowserLog: () => {},
      onLog: () => {},
    });
    await page.goto({
      url,
      timeout: 30000,
    });
    const bytes = await Promise.race([
      donePromise,
      new Promise((_, rej) =>
        setTimeout(() => rej(new Error("Tone.Offline timed out after 45s")), 45000)
      ),
    ]);
    console.log(
      `[render-tone-score] Generated ${curve.outputRelPath} (${(bytes / 1024).toFixed(1)} KB, ${(curve.totalFrames / curve.fps).toFixed(1)}s stereo 44.1kHz)`
    );
  } finally {
    await browser.close({ silent: true });
    server.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const target = args[0] || "StopFakingLoud";
  const curveFileArg = args.find((a) => a.startsWith("--curve="));

  if (curveFileArg) {
    const jsonPath = path.resolve(curveFileArg.slice("--curve=".length));
    const customCurve = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    await renderCurveWithTone(customCurve);
    return;
  }

  if (target === "all") {
    for (const curve of Object.values(BUILTIN_CURVES)) {
      await renderCurveWithTone(curve);
    }
    return;
  }

  const curve = BUILTIN_CURVES[target];
  if (!curve) {
    console.error(
      `[render-tone-score] Unknown episode "${target}". Available: ${Object.keys(BUILTIN_CURVES).join(", ")}, or pass --curve=file.json`
    );
    process.exit(1);
  }
  await renderCurveWithTone(curve);
}

main().catch((err) => {
  console.error("[render-tone-score] FAILED:", err);
  process.exit(1);
});
