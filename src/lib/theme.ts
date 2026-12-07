import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";

const anton = loadAnton("normal", {
  weights: ["400"],
  subsets: ["latin"],
});

const montserrat = loadMontserrat("normal", {
  weights: ["600", "700", "800", "900"],
  subsets: ["latin"],
});

export const FONTS = {
  display: anton.fontFamily,
  hud: montserrat.fontFamily,
} as const;

export const COLORS = {
  bgBlack: "#09090B",
  bgSlate: "#0F172A",
  surfaceSubtle: "#18181B",
  borderSubtle: "#27272A",
  textPrimary: "#FAFAFA",
  textMuted: "#A1A1AA",
  textDim: "#52525B",
  // Semantic psychological accents
  crimson: "#E11D48", // Obsession / Pain / Ego / Danger
  amber: "#F59E0B", // Empathy / Calm / Focus / Breakthrough
  coldBlue: "#3B82F6", // Cold / Overthinking / Freeze / Anger
} as const;

export type SemanticAccent = "crimson" | "amber" | "coldBlue" | "white";

export const resolveAccentHex = (accent?: SemanticAccent | string): string => {
  if (!accent || accent === "white") return COLORS.textPrimary;
  if (accent === "crimson") return COLORS.crimson;
  if (accent === "amber") return COLORS.amber;
  if (accent === "coldBlue") return COLORS.coldBlue;
  return accent;
};

/**
 * 9:16 (1080x1920) Short-Form Platform Safe-Zone Constants
 * Keeps critical HUD/text and stage props comfortably clear of TikTok/Reels/Shorts UI:
 * - Watermark sits subtly at upper safe margin (~y: 118px), well above bottom dead zone
 * - Top HUD starts at y >= 176px (or 200px for extra breathing room)
 * - Bottom 15% = 288px (y <= 1632)
 * - Left >= 80px, Right >= 150px (x in [80, 930])
 */
export const SAFE_ZONE = {
  width: 1080,
  height: 1920,
  watermarkY: 116,
  top: 178,
  bottom: 288,
  left: 80,
  right: 150,
} as const;
