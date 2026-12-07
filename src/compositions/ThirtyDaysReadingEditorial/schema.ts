import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const ThirtyDaysReadingEditorialSchema = z.object({
  // Locked to architect_blueprint per permanent AGENTS.md channel style rule
  themeId: ThemeIdSchema.default("architect_blueprint"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  hookTitle: z.string().default("30 DAYS OF READING"),
  punchlineLine1: z.string().default("Speed stacks books."),
  punchlineLine2: z.string().default("Discipline keeps wisdom."),
  randomBgm: z.boolean().default(true),
  musicSeed: z.number().int().min(1).max(999).default(31),
  bgmSrc: z
    .string()
    .default("audio/music/Walen - Roses (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).default(8),
  bgmVolume: z.number().min(0).max(1).default(0.46),
  retentionLayerVolume: z.number().min(0).max(0.55).default(0.32),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type ThirtyDaysReadingEditorialProps = z.infer<
  typeof ThirtyDaysReadingEditorialSchema
>;
