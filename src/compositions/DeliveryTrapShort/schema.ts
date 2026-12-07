import { z } from "zod";
import { ThemeIdSchema } from "../../lib/themes";

export const DeliveryTrapSchema = z.object({
  themeId: ThemeIdSchema.default("retro_risograph"),
  layoutMode: z
    .enum(["weighted_split", "horizontal_split"])
    .default("weighted_split"),
  hookTitle: z.string().default("THE $30 DINNER TRAP"),
  punchlineLine1: z.string().default("CONVENIENCE TODAY"),
  punchlineLine2: z.string().default("COSTS FREEDOM TOMORROW."),
  bgmSrc: z
    .string()
    .default("audio/music/Aylex - Off Road (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).default(8),
  bgmVolume: z.number().min(0.2).max(0.6).default(0.46),
  retentionLayerVolume: z.number().min(0).max(0.55).default(0.32),
  enableRetentionLayer: z.boolean().default(true),
  enableAudio: z.boolean().default(true),
});

export type DeliveryTrapProps = z.infer<typeof DeliveryTrapSchema>;
