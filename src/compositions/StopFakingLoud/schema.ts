import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const StopFakingLoudSchema = z.object({
  themeId: ThemeIdSchema.default("retro_risograph"),
  layoutMode: LayoutModeSchema.default("weighted_split"),
  bpm: z.number().min(60).max(180).default(120),
  hookTitle: z.string().default("TWO INTROVERTS. ONE CROWD."),
  punchlineLine1: z.string().default("STOP FAKING LOUD"),
  punchlineLine2: z.string().default("JUST TO FIT IN."),
  bgmSrc: z
    .string()
    .default("audio/music/Aylex - Off Road (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).max(120).default(8),
  bgmVolume: z.number().min(0).max(0.85).default(0.42),
  retentionLayerVolume: z.number().min(0).max(0.7).default(0.36),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type StopFakingLoudProps = z.infer<typeof StopFakingLoudSchema>;
