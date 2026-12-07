#!/usr/bin/env node
/**
 * Visual QA Frame Verifier (Cross-platform pure Node.js)
 * Renders 5 key checkpoint frames (start, 25%, 50%, 75%, climax/punchline)
 * from any Remotion composition into tmp/verify/ for visual inspection.
 *
 * Usage:
 *   node scripts/verify-frames.mjs <CompositionId>
 *   node scripts/verify-frames.mjs OverthinkerVsDoerDemo --frames=12,225,450,675,810
 *   node scripts/verify-frames.mjs OverthinkerVsDoerDemo --out=tmp/verify/demo
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const compositionId = args.find((a) => !a.startsWith("--"));

if (!compositionId) {
  console.error(
    "Usage: node scripts/verify-frames.mjs <CompositionId> [--frames=f1,f2,f3,f4,f5] [--out=tmp/verify]"
  );
  process.exit(1);
}

const framesArg = args.find((a) => a.startsWith("--frames="));
const outArg = args.find((a) => a.startsWith("--out="));
const outDir = path.resolve(
  process.cwd(),
  outArg ? outArg.slice("--out=".length) : "tmp/verify"
);

const isWin = process.platform === "win32";
const npxBin = isWin ? "npx.cmd" : "npx";

function runNpx(npxArgs) {
  const res = spawnSync(npxBin, npxArgs, {
    cwd: process.cwd(),
    encoding: "utf8",
    shell: isWin,
  });
  return res;
}

function getCompositionDuration(id) {
  console.log(`[verify-frames] Querying metadata for composition "${id}"...`);
  const res = runNpx(["remotion", "compositions", "--quiet"]);
  const combined = `${res.stdout || ""}\n${res.stderr || ""}`;

  // Remotion compositions output typically prints lines like:
  // OverthinkerVsDoerDemo   60   1080x1920   900 (15.00 sec)
  for (const line of combined.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith(id)) continue;
    const match = trimmed.match(
      new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+\\d+\\s+\\d+x\\d+\\s+(\\d+)`)
    );
    if (match) {
      return Number(match[1]);
    }
  }

  // Fallback: inspect src/Root.tsx for durationInFrames near the composition id
  const rootPath = path.resolve(process.cwd(), "src/Root.tsx");
  if (fs.existsSync(rootPath)) {
    const src = fs.readFileSync(rootPath, "utf8");
    const blockMatch = src.match(
      new RegExp(`id=["']${id}["'][\\s\\S]{0,400}?durationInFrames=\\{?(\\d+)\\}?`)
    );
    if (blockMatch) {
      return Number(blockMatch[1]);
    }
  }

  console.warn(
    `[verify-frames] Could not auto-detect durationInFrames for "${id}", defaulting to 900 frames.`
  );
  return 900;
}

function computeCheckpoints(durationInFrames) {
  const last = Math.max(0, durationInFrames - 1);
  const clamp = (f) => Math.max(0, Math.min(last, Math.round(f)));

  const raw = [
    { label: "01_start", frame: clamp(Math.min(18, durationInFrames * 0.02)) },
    { label: "02_25pct", frame: clamp(durationInFrames * 0.25) },
    { label: "03_50pct", frame: clamp(durationInFrames * 0.5) },
    { label: "04_75pct", frame: clamp(durationInFrames * 0.75) },
    { label: "05_climax", frame: clamp(durationInFrames * 0.88) },
  ];

  // Deduplicate frames if composition is extremely short
  const seen = new Set();
  return raw.filter((item) => {
    if (seen.has(item.frame)) return false;
    seen.add(item.frame);
    return true;
  });
}

let checkpoints;
if (framesArg) {
  const parsed = framesArg
    .slice("--frames=".length)
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 0);

  if (parsed.length === 0) {
    console.error("[verify-frames] Invalid --frames value.");
    process.exit(1);
  }
  checkpoints = parsed.map((frame, i) => ({
    label: `${String(i + 1).padStart(2, "0")}_frame`,
    frame,
  }));
} else {
  const duration = getCompositionDuration(compositionId);
  checkpoints = computeCheckpoints(duration);
  console.log(
    `[verify-frames] Detected duration=${duration} frames. Checkpoints: ${checkpoints
      .map((c) => `${c.label}@f${c.frame}`)
      .join(", ")}`
  );
}

// Clean & prepare output directory
fs.mkdirSync(outDir, { recursive: true });
for (const existing of fs.readdirSync(outDir)) {
  if (existing.endsWith(".png") || existing.endsWith(".jpeg") || existing.endsWith(".jpg")) {
    fs.unlinkSync(path.join(outDir, existing));
  }
}

const rawDir = path.join(outDir, "_raw");
fs.rmSync(rawDir, { recursive: true, force: true });
fs.mkdirSync(rawDir, { recursive: true });

const rawRelDir = path.relative(process.cwd(), rawDir).replace(/\\/g, "/");
const frameList = checkpoints.map((c) => c.frame).join(",");
console.log(
  `[verify-frames] Rendering ${checkpoints.length} frames (${frameList}) for "${compositionId}"...`
);

const renderRes = runNpx([
  "remotion",
  "render",
  compositionId,
  rawRelDir,
  "--sequence",
  "--muted",
  `--frames=${frameList}`,
  "--image-format=png",
  "--is-production=false",
]);

if (renderRes.stdout) process.stdout.write(renderRes.stdout);
if (renderRes.stderr) process.stderr.write(renderRes.stderr);

if (renderRes.status !== 0) {
  console.error(`[verify-frames] Render failed with exit code ${renderRes.status}`);
  process.exit(renderRes.status ?? 1);
}

const rawFiles = fs
  .readdirSync(rawDir)
  .filter((f) => f.endsWith(".png"))
  .sort();

const savedFiles = [];
for (const cp of checkpoints) {
  // Remotion names files like element-018.png or element-18.png
  const match = rawFiles.find((file) => {
    const m = file.match(/(\d+)\.png$/);
    return m && Number(m[1]) === cp.frame;
  });

  if (match) {
    const destName = `${cp.label}_f${String(cp.frame).padStart(4, "0")}.png`;
    const destPath = path.join(outDir, destName);
    fs.renameSync(path.join(rawDir, match), destPath);
    savedFiles.push(destPath);
  }
}

fs.rmSync(rawDir, { recursive: true, force: true });

console.log("\n[verify-frames] Verification stills generated:");
for (const file of savedFiles) {
  console.log(`  - ${file}`);
}

if (savedFiles.length !== checkpoints.length) {
  console.warn(
    `[verify-frames] Warning: expected ${checkpoints.length} stills, found ${savedFiles.length}.`
  );
}
