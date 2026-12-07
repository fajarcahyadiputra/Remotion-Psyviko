import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const TwoHundredTwentyYearsEditorialSchema = z.object({
  // Locked to architect_blueprint per permanent AGENTS.md channel style rule
  themeId: ThemeIdSchema.default("architect_blueprint"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  hookTitle: z.string().default("SAME $200/MO FOR 20 YEARS"),
  punchlineLine1: z.string().default("Saving protects money."),
  punchlineLine2: z.string().default("Investing multiplies it."),
  randomBgm: z.boolean().default(true),
  musicSeed: z.number().int().min(1).max(999).default(43),
  bgmSrc: z
    .string()
    .default("audio/music/Aylex - Off Road (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).default(8),
  bgmVolume: z.number().min(0).max(1).default(0.46),
  retentionLayerVolume: z.number().min(0).max(0.55).default(0.32),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type TwoHundredTwentyYearsEditorialProps = z.infer<
  typeof TwoHundredTwentyYearsEditorialSchema
>;
