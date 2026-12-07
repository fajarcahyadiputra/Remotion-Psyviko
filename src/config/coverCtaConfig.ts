import { z } from "zod";
import type { SemanticAccent } from "../lib/theme";

export type CoverCtaLanguage = "auto" | "en" | "id";
export type ResolvedLanguage = "en" | "id";

export const CoverConfigSchema = z.object({
  /** Set false to disable the intro cover completely (0 extra frames) */
  enabled: z.boolean(),
  /** Cover display duration in seconds (e.g. 1.2s = 72 frames @ 60fps) */
  durationSec: z.number().min(0).max(8),
  /** Optional small label above title (leave "" for automatic language default) */
  kicker: z.string(),
  /** Optional main cover headline (leave "" to auto-use the video's hookTitle) */
  title: z.string(),
  /** Optional subtitle below headline (leave "" for automatic language default) */
  subtitle: z.string(),
  /** Optional small pill badge (e.g. "EP. 01", leave "" to hide) */
  badgeText: z.string(),
  /** Accent color theme */
  accent: z.enum(["amber", "crimson", "coldBlue", "white"]),
});

export const CtaConfigSchema = z.object({
  /** Set false to disable the ending CTA completely (returns to clean seamless loop) */
  enabled: z.boolean(),
  /** Ending CTA display duration in seconds (e.g. 2.5s = 150 frames @ 60fps) */
  durationSec: z.number().min(0).max(10),
  /** Optional bold CTA headline (leave "" for automatic language default) */
  headline: z.string(),
  /** Optional supporting line (leave "" for automatic language default) */
  subtext: z.string(),
  /** Optional pill button text (leave "" for automatic language default) */
  buttonText: z.string(),
  /** Channel handle shown at bottom of CTA (leave "" to hide) */
  handle: z.string(),
  /** Accent color theme */
  accent: z.enum(["amber", "crimson", "coldBlue", "white"]),
});

export const CoverCtaConfigSchema = z.object({
  /** "auto" detects English vs Indonesian from the video's title/punchline automatically */
  language: z.enum(["auto", "en", "id"]),
  cover: CoverConfigSchema,
  cta: CtaConfigSchema,
});

export type CoverConfig = z.infer<typeof CoverConfigSchema>;
export type CtaConfig = z.infer<typeof CtaConfigSchema>;
export type CoverCtaConfig = z.infer<typeof CoverCtaConfigSchema>;

// ============================================================================
// EDITABLE USER CONFIG — UBAH KATA-KATA, DURASI, DAN ON/OFF COVER & CTA DI SINI
// ============================================================================
export const DEFAULT_COVER_CTA_CONFIG: CoverCtaConfig = {
  // "auto" = otomatis ikut bahasa video ("en" atau "id"). Bisa dipaksa "en" / "id".
  language: "auto",

  cover: {
    enabled: true, // ubah ke false untuk menonaktifkan Cover
    durationSec: 0.1, // durasi Cover dalam detik (mendukung durasi singkat misal 0.1s / 0.3s)
    kicker: "", // kosong = otomatis ("VISUAL STORY" / "CERITA VISUAL")
    title: "", // kosong = otomatis pakai hookTitle video
    subtitle: "", // kosong = otomatis ("WATCH TILL THE END" / "TONTON SAMPAI AKHIR")
    badgeText: "", // opsional misal "PART 01", kosong = disembunyikan
    accent: "amber",
  },

  cta: {
    enabled: false, // ubah ke false untuk menonaktifkan CTA akhir (kembali ke loop mulus)
    durationSec: 2.5, // durasi CTA akhir dalam detik (2.5s = 150 frame @ 60fps)
    headline: "", // kosong = otomatis ("WHICH ONE ARE YOU?" / "KAMU TIM YANG MANA?")
    subtext: "", // kosong = otomatis ikut bahasa video
    buttonText: "", // kosong = otomatis ("FOLLOW  •  SAVE  •  SHARE" / "IKUTI  •  SIMPAN  •  BAGIKAN")
    handle: "@PSYVIKO",
    accent: "amber",
  },
};

/**
 * Optional per-composition overrides.
 * Leave any field undefined to inherit from DEFAULT_COVER_CTA_CONFIG.
 */
export const COMPOSITION_COVER_CTA_OVERRIDES: Record<
  string,
  {
    language?: CoverCtaLanguage;
    cover?: Partial<CoverConfig>;
    cta?: Partial<CtaConfig>;
  }
> = {
  SocialBatteryContrast: {
    cover: {
      subtitle: "EXTROVERT VS. INTROVERT",
      accent: "amber",
    },
    cta: {
      accent: "amber",
    },
  },
  DoorDashHabitTrap: {
    cover: {
      subtitle: "$30 DELIVERY VS. $6 HOME COOK",
      accent: "crimson",
    },
    cta: {
      accent: "crimson",
    },
  },
};

// ============================================================================
// AUTOMATIC LANGUAGE DETECTION & RESOLVER
// ============================================================================
const INDONESIAN_MARKERS = new Set([
  "yang",
  "tidak",
  "bukan",
  "untuk",
  "dengan",
  "kamu",
  "kita",
  "bisa",
  "lebih",
  "jadi",
  "karena",
  "dari",
  "saat",
  "hari",
  "orang",
  "jangan",
  "mulai",
  "hidup",
  "uang",
  "kerja",
  "tidur",
  "waktu",
  "sendiri",
  "ramai",
  "sama",
  "beda",
  "tapi",
  "kalau",
  "sudah",
  "belum",
  "akan",
  "dalam",
  "adalah",
  "seperti",
  "setiap",
  "hanya",
  "pernah",
  "masih",
]);

export function detectAutoLanguage(sampleTexts: string[]): ResolvedLanguage {
  const joined = sampleTexts.join(" ").toLowerCase();
  const tokens = joined.split(/[^a-z]+/).filter(Boolean);
  let idHits = 0;
  for (const token of tokens) {
    if (INDONESIAN_MARKERS.has(token)) {
      idHits += 1;
    }
  }
  return idHits >= 2 ? "id" : "en";
}

const LOCALIZED_DEFAULTS: Record<
  ResolvedLanguage,
  {
    coverKicker: string;
    coverSubtitle: string;
    ctaHeadline: string;
    ctaSubtext: string;
    ctaButtonText: string;
  }
> = {
  en: {
    coverKicker: "VISUAL STORY",
    coverSubtitle: "WATCH TILL THE END",
    ctaHeadline: "WHICH ONE ARE YOU?",
    ctaSubtext: "Drop it in the comments & follow for more.",
    ctaButtonText: "FOLLOW  •  SAVE  •  SHARE",
  },
  id: {
    coverKicker: "CERITA VISUAL",
    coverSubtitle: "TONTON SAMPAI AKHIR",
    ctaHeadline: "KAMU TIM YANG MANA?",
    ctaSubtext: "Tulis di komentar & ikuti untuk video lainnya.",
    ctaButtonText: "IKUTI  •  SIMPAN  •  BAGIKAN",
  },
};

export interface ResolvedCoverCta {
  language: ResolvedLanguage;
  cover: {
    enabled: boolean;
    durationSec: number;
    durationFrames: number;
    kicker: string;
    title: string;
    subtitle: string;
    badgeText: string;
    accent: SemanticAccent;
  };
  cta: {
    enabled: boolean;
    durationSec: number;
    durationFrames: number;
    headline: string;
    subtext: string;
    buttonText: string;
    handle: string;
    accent: SemanticAccent;
  };
}

/** Build the default Zod prop object for a composition (merges global + per-comp overrides). */
export function getDefaultCoverCtaProps(compositionId?: string): CoverCtaConfig {
  const ov = compositionId ? COMPOSITION_COVER_CTA_OVERRIDES[compositionId] : undefined;
  return {
    language: ov?.language ?? DEFAULT_COVER_CTA_CONFIG.language,
    cover: {
      ...DEFAULT_COVER_CTA_CONFIG.cover,
      ...(ov?.cover ?? {}),
    },
    cta: {
      ...DEFAULT_COVER_CTA_CONFIG.cta,
      ...(ov?.cta ?? {}),
    },
  };
}

/** Resolve final texts, active flags, language, and exact frame durations for rendering. */
export function resolveCoverCta(params: {
  config?: Partial<CoverCtaConfig>;
  compositionId?: string;
  sampleTexts: string[];
  fallbackCoverTitle: string;
  fps?: number;
}): ResolvedCoverCta {
  const { config, compositionId, sampleTexts, fallbackCoverTitle, fps = 60 } = params;
  const base = getDefaultCoverCtaProps(compositionId);

  const merged: CoverCtaConfig = {
    language: config?.language ?? base.language,
    cover: { ...base.cover, ...(config?.cover ?? {}) },
    cta: { ...base.cta, ...(config?.cta ?? {}) },
  };

  const lang: ResolvedLanguage =
    merged.language === "auto" ? detectAutoLanguage(sampleTexts) : merged.language;
  const loc = LOCALIZED_DEFAULTS[lang];

  const coverEnabled = Boolean(merged.cover.enabled && merged.cover.durationSec > 0);
  const ctaEnabled = Boolean(merged.cta.enabled && merged.cta.durationSec > 0);

  return {
    language: lang,
    cover: {
      enabled: coverEnabled,
      durationSec: coverEnabled ? merged.cover.durationSec : 0,
      durationFrames: coverEnabled ? Math.max(1, Math.round(merged.cover.durationSec * fps)) : 0,
      kicker: merged.cover.kicker.trim() || loc.coverKicker,
      title: merged.cover.title.trim() || fallbackCoverTitle,
      subtitle: merged.cover.subtitle.trim() || loc.coverSubtitle,
      badgeText: merged.cover.badgeText.trim(),
      accent: merged.cover.accent,
    },
    cta: {
      enabled: ctaEnabled,
      durationSec: ctaEnabled ? merged.cta.durationSec : 0,
      durationFrames: ctaEnabled ? Math.max(24, Math.round(merged.cta.durationSec * fps)) : 0,
      headline: merged.cta.headline.trim() || loc.ctaHeadline,
      subtext: merged.cta.subtext.trim() || loc.ctaSubtext,
      buttonText: merged.cta.buttonText.trim() || loc.ctaButtonText,
      handle: merged.cta.handle.trim(),
      accent: merged.cta.accent,
    },
  };
}
