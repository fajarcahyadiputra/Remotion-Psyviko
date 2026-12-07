import { z } from "zod";

export const JanuaryGymCrowdSchema = z.object({
  bpm: z.number().default(120),
  premiseHeader: z.string().default("365 DAYS. 3 MINDSETS."),
  col1Label: z.string().default("THE HYPE"),
  col2Label: z.string().default("THE PLANNER"),
  col3Label: z.string().default("THE SHOW-UP"),
  punchlineTop: z.string().default("The gym doesn't care"),
  punchlineBottom: z.string().default("about January."),
  enableFilmGrain: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
  musicSeed: z.number().int().min(0).max(9999).default(3),
  bgmStartSec: z.number().min(0).max(180).default(12),
});

export type JanuaryGymCrowdProps = z.infer<typeof JanuaryGymCrowdSchema>;
