import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const ThreeSixtyFiveRunSchema = z.object({
  // Locked to architect_blueprint per permanent AGENTS.md channel style rule
  themeId: ThemeIdSchema.default("architect_blueprint"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  punchlineLine1: z.string().default("MOTIVATION FADES FAST."),
  punchlineLine2: z.string().default("OBSESSION NEVER STOPS."),
  randomBgm: z.boolean().default(true),
  musicSeed: z.number().int().min(1).max(999).default(17),
  bgmSrc: z
    .string()
    .default("audio/music/X-COOL_Instrumental_-_Ultra_Slowed.mp3"),
  bgmStartSec: z.number().min(0).max(180).default(8),
  bgmVolume: z.number().min(0.3).max(0.6).default(0.46),
  retentionLayerVolume: z.number().min(0.1).max(0.6).default(0.34),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type ThreeSixtyFiveRunProps = z.infer<typeof ThreeSixtyFiveRunSchema>;
