import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const QuietMindsHearSchema = z.object({
  themeId: ThemeIdSchema.default("daylight_swiss"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  bpm: z.number().min(60).max(180).default(120),
  hookTitle: z.string().default("BIG PROBLEM. 2 REACTIONS."),
  punchlineLine1: z.string().default("QUIET MINDS HEAR"),
  punchlineLine2: z.string().default("WHAT LOUD MOUTHS MISS."),
  bgmSrc: z
    .string()
    .default("audio/music/X-COOL-Instrumental-SnapYT.App.m4a"),
  bgmStartSec: z.number().min(0).max(120).default(8),
  bgmVolume: z.number().min(0).max(0.85).default(0.42),
  retentionLayerVolume: z.number().min(0).max(0.7).default(0.34),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type QuietMindsHearProps = z.infer<typeof QuietMindsHearSchema>;
