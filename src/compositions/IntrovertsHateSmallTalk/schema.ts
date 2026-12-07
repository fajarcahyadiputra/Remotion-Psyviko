import { z } from "zod";
import { LayoutModeSchema, ThemeIdSchema } from "../../lib/themes";

export const IntrovertsHateSmallTalkSchema = z.object({
  themeId: ThemeIdSchema.default("sage_botanical"),
  layoutMode: LayoutModeSchema.default("single_stage"),
  bpm: z.number().min(60).max(180).default(120),
  hookTitle: z.string().default("THE INTROVERT BATTERY"),
  punchlineLine1: z.string().default("INTROVERTS DON'T HATE TALKING."),
  punchlineLine2: z.string().default("THEY HATE SMALL TALK."),
  bgmSrc: z
    .string()
    .default("audio/music/Walen - Roses (freetouse.com).mp3"),
  bgmStartSec: z.number().min(0).max(120).default(8),
  bgmVolume: z.number().min(0).max(0.85).default(0.56),
  enableAudio: z.boolean().default(true),
});

export type IntrovertsHateSmallTalkProps = z.infer<
  typeof IntrovertsHateSmallTalkSchema
>;
