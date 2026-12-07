import { z } from "zod";

export const CarLoanTrapSchema = z.object({
  bpm: z.number().default(120),
  monthlyPayment: z.number().default(850),
  finalSavings: z.number().default(78200),
  finalDebtReset: z.number().default(-52000),
  punchlineTop: z.string().default("A nice car won't hide"),
  punchlineBottom: z.string().default("an empty bank account."),
  enableAudio: z.boolean().default(true),
  musicSeed: z.number().int().min(0).max(9999).default(5),
  bgmStartSec: z.number().min(0).max(180).default(14),
});

export type CarLoanTrapProps = z.infer<typeof CarLoanTrapSchema>;
