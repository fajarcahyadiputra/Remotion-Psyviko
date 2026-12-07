import { z } from "zod";

export const LookingRichSchema = z.object({
  bpm: z.number().min(60).max(180).default(120),
  topLabel: z.string().default("STATUS"),
  bottomLabel: z.string().default("COMPOUND"),
  startAge: z.number().int().min(18).max(40).default(25),
  endAge: z.number().int().min(30).max(80).default(45),
  punchline: z.string().default("LOOKING RICH KEEPS YOU BROKE."),
  enableFilmGrain: z.boolean().default(true),
  musicSeed: z.number().int().min(0).max(9999).default(11),
  bgmStartSec: z.number().min(0).max(180).default(12),
  muteAudio: z.boolean().default(false),
});

export type LookingRichProps = z.infer<typeof LookingRichSchema>;
