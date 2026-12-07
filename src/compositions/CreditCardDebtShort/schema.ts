import { z } from "zod";
import { ThemeIdSchema } from "../../lib/themes";

export const CreditCardDebtSchema = z.object({
  themeId: ThemeIdSchema.default("editorial_paper"),
  layoutMode: z
    .enum(["horizontal_split", "weighted_split"])
    .default("horizontal_split"),
  hookTitle: z.string().default("THE $5,000 DEBT TRAP"),
  punchlineLine1: z.string().default("MINIMUM PAYMENTS"),
  punchlineLine2: z.string().default("BUILD MAXIMUM CHAINS."),
  bgmSrc: z
    .string()
    .default("audio/music/Pufino - Lucifer (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).default(8),
  bgmVolume: z.number().min(0.2).max(0.6).default(0.46),
  retentionLayerVolume: z.number().min(0).max(0.55).default(0.32),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type CreditCardDebtProps = z.infer<typeof CreditCardDebtSchema>;
