import { z } from "zod";

export const StopWaitingForMondaySchema = z.object({
  bpm: z.number().default(120),
  topLabel: z.string().default("MONDAY ONLY"),
  bottomLabel: z.string().default("SAME-DAY RESET"),
  totalWeeks: z.number().default(52),
  punchlineLine1: z.string().default("STOP WAITING FOR"),
  punchlineLine2: z.string().default("MONDAY TO RESTART."),
  enableFilmGrain: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
  musicSeed: z.number().default(9),
  bgmStartSec: z.number().default(12),
});

export type StopWaitingForMondayProps = z.infer<typeof StopWaitingForMondaySchema>;
