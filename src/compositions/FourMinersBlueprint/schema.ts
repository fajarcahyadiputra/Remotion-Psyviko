import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const FourMinersBlueprintSchema = z.object({
  themeId: ThemeIdSchema.default("architect_blueprint"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  hookTitle: z.string().default("WHO WILL GET THERE FIRST?"),
  punchlineLine1: z.string().default("Intensity starts fast."),
  punchlineLine2: z.string().default("Consistency finishes."),
  bgmSrc: z
    .string()
    .default("audio/music/X-COOL-Instrumental-SnapYT.App.m4a"),
  bgmStartSec: z.number().min(0).default(8),
  bgmVolume: z.number().min(0).max(1).default(0.46),
  retentionLayerVolume: z.number().min(0).max(0.55).default(0.32),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type FourMinersBlueprintProps = z.infer<
  typeof FourMinersBlueprintSchema
>;
