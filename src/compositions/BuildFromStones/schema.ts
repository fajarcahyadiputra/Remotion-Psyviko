import { z } from "zod";

export const BuildFromStonesSchema = z.object({
  bpm: z.number().default(120),
  finalTowerMeters: z.number().default(40),
  premiseHeader: z.string().default("3 START. 1 FINISHES."),
  punchlineLine1: z.string().default("Use the stones they throw"),
  punchlineLine2: z.string().default("to build your floor."),
  enableAudio: z.boolean().default(true),
  musicSeed: z.number().default(7),
  bgmStartSec: z.number().default(10),
});

export type BuildFromStonesProps = z.infer<typeof BuildFromStonesSchema>;
