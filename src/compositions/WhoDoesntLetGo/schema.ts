import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const WhoDoesntLetGoSchema = z.object({
  // Locked to architect_blueprint per permanent AGENTS.md channel style rule
  themeId: ThemeIdSchema.default("architect_blueprint"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  hookTitle: z.string().default("GUESS WHO REACHES TOP"),
  punchlineLine1: z.string().default("FEELINGS START THE CLIMB"),
  punchlineLine2: z.string().default("DISCIPLINE FINISHES IT."),
  randomBgm: z.boolean().default(true),
  musicSeed: z.number().int().min(1).max(999).default(29),
  bgmSrc: z
    .string()
    .default("audio/music/Aylex - Off Road (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).max(180).default(8),
  bgmVolume: z.number().min(0.25).max(0.6).default(0.46),
  retentionLayerVolume: z.number().min(0).max(0.6).default(0.34),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type WhoDoesntLetGoProps = z.infer<typeof WhoDoesntLetGoSchema>;
