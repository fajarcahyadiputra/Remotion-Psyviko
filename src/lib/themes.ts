import { z } from "zod";
import type { SemanticAccent } from "./theme";

export const ThemeIdSchema = z.enum([
  "editorial_paper",
  "daylight_swiss",
  "sage_botanical",
  "retro_risograph",
  "architect_blueprint",
  "swiss_noir",
]);

export type ThemeId = z.infer<typeof ThemeIdSchema>;

export const LayoutModeSchema = z.enum([
  "horizontal_split",
  "weighted_split",
  "vertical_split",
  "single_stage",
]);

export type LayoutMode = z.infer<typeof LayoutModeSchema>;

export const RenderStyleSchema = z.enum([
  "cinematic",
  "ink_editorial",
  "bold_print",
  "technical_chalk",
]);

export type RenderStyle = z.infer<typeof RenderStyleSchema>;

export type TextureType =
  | "paper_grain"
  | "subtle_grid"
  | "halftone_dots"
  | "blueprint_grid"
  | "none";

export type ThemeTone = "danger" | "success" | "info" | "warm" | "neutral";

export interface ThemeTokens {
  id: ThemeId;
  name: string;
  mode: "light" | "dark";
  defaultRenderStyle: RenderStyle;
  texture: TextureType;
  textureOpacity: number;
  canvasBg: string;
  panelBg: string;
  divider: string;
  characterStroke: string;
  characterFill: string;
  textPrimary: string;
  textMuted: string;
  envStroke: string;
  envFill: string;
  contactShadow: string;
  accentDanger: string;
  accentSuccess: string;
  accentInfo: string;
  accentWarm: string;
  bubbleBg: string;
  bubbleText: string;
  bubbleBorder: string;
  hudBg: string;
  hudBorder: string;
  punchlineScrim: string;
  punchlineText: string;
}

export const THEMES: Record<ThemeId, ThemeTokens> = {
  editorial_paper: {
    id: "editorial_paper",
    name: "Warm Editorial Paper",
    mode: "light",
    defaultRenderStyle: "ink_editorial",
    texture: "paper_grain",
    textureOpacity: 0.06,
    canvasBg: "#F6F3EC",
    panelBg: "#EFECE3",
    divider: "#D6D1C4",
    characterStroke: "#18181B",
    characterFill: "#18181B",
    textPrimary: "#18181B",
    textMuted: "#57534E",
    envStroke: "rgba(24, 24, 27, 0.28)",
    envFill: "#E7E2D5",
    contactShadow: "rgba(24, 24, 27, 0.14)",
    accentDanger: "#DC2626",
    accentSuccess: "#059669",
    accentInfo: "#2563EB",
    accentWarm: "#D97706",
    bubbleBg: "#FFFFFF",
    bubbleText: "#18181B",
    bubbleBorder: "#18181B",
    hudBg: "rgba(255, 255, 255, 0.88)",
    hudBorder: "rgba(24, 24, 27, 0.16)",
    punchlineScrim: "rgba(246, 243, 236, 0.78)",
    punchlineText: "#18181B",
  },

  daylight_swiss: {
    id: "daylight_swiss",
    name: "Clean Swiss Daylight",
    mode: "light",
    defaultRenderStyle: "ink_editorial",
    texture: "subtle_grid",
    textureOpacity: 0.08,
    canvasBg: "#F8FAFC",
    panelBg: "#F1F5F9",
    divider: "#CBD5E1",
    characterStroke: "#0F172A",
    characterFill: "#0F172A",
    textPrimary: "#0F172A",
    textMuted: "#475569",
    envStroke: "rgba(15, 23, 42, 0.24)",
    envFill: "#E2E8F0",
    contactShadow: "rgba(15, 23, 42, 0.12)",
    accentDanger: "#F43F5E",
    accentSuccess: "#0284C7",
    accentInfo: "#2563EB",
    accentWarm: "#D97706",
    bubbleBg: "#0F172A",
    bubbleText: "#F8FAFC",
    bubbleBorder: "#0F172A",
    hudBg: "rgba(255, 255, 255, 0.92)",
    hudBorder: "#CBD5E1",
    punchlineScrim: "rgba(248, 250, 252, 0.80)",
    punchlineText: "#0F172A",
  },

  sage_botanical: {
    id: "sage_botanical",
    name: "Warm Sand & Sage",
    mode: "light",
    defaultRenderStyle: "ink_editorial",
    texture: "paper_grain",
    textureOpacity: 0.05,
    canvasBg: "#F4F1EA",
    panelBg: "#E8EFE9",
    divider: "#C8D3CA",
    characterStroke: "#1F2922",
    characterFill: "#1F2922",
    textPrimary: "#1F2922",
    textMuted: "#526056",
    envStroke: "rgba(31, 41, 34, 0.26)",
    envFill: "#DDE6DF",
    contactShadow: "rgba(31, 41, 34, 0.13)",
    accentDanger: "#EA580C",
    accentSuccess: "#0D9488",
    accentInfo: "#3B82F6",
    accentWarm: "#CA8A04",
    bubbleBg: "#FFFDF9",
    bubbleText: "#1F2922",
    bubbleBorder: "#1F2922",
    hudBg: "rgba(255, 253, 249, 0.88)",
    hudBorder: "rgba(31, 41, 34, 0.16)",
    punchlineScrim: "rgba(244, 241, 234, 0.78)",
    punchlineText: "#1F2922",
  },

  retro_risograph: {
    id: "retro_risograph",
    name: "Retro Print Risograph",
    mode: "light",
    defaultRenderStyle: "bold_print",
    texture: "halftone_dots",
    textureOpacity: 0.08,
    canvasBg: "#EFE9DC",
    panelBg: "#E7DFCE",
    divider: "#1D3557",
    characterStroke: "#1D3557",
    characterFill: "#1D3557",
    textPrimary: "#1D3557",
    textMuted: "#455A75",
    envStroke: "rgba(29, 53, 87, 0.30)",
    envFill: "#DFD5C0",
    contactShadow: "rgba(29, 53, 87, 0.16)",
    accentDanger: "#E63946",
    accentSuccess: "#2A9D8F",
    accentInfo: "#457B9D",
    accentWarm: "#D99B26",
    bubbleBg: "#FFFDF7",
    bubbleText: "#1D3557",
    bubbleBorder: "#1D3557",
    hudBg: "rgba(255, 253, 247, 0.92)",
    hudBorder: "#1D3557",
    punchlineScrim: "rgba(239, 233, 220, 0.80)",
    punchlineText: "#1D3557",
  },

  architect_blueprint: {
    id: "architect_blueprint",
    name: "Technical Blueprint",
    mode: "dark",
    defaultRenderStyle: "technical_chalk",
    texture: "blueprint_grid",
    textureOpacity: 0.14,
    canvasBg: "#0B2545",
    panelBg: "#0E2F56",
    divider: "rgba(148, 197, 255, 0.28)",
    characterStroke: "#F8FAFC",
    characterFill: "#F8FAFC",
    textPrimary: "#F8FAFC",
    textMuted: "#93C5FD",
    envStroke: "rgba(147, 197, 253, 0.30)",
    envFill: "rgba(15, 42, 77, 0.75)",
    contactShadow: "rgba(4, 15, 31, 0.45)",
    accentDanger: "#F43F5E",
    accentSuccess: "#38BDF8",
    accentInfo: "#38BDF8",
    accentWarm: "#FB923C",
    bubbleBg: "#F8FAFC",
    bubbleText: "#0B2545",
    bubbleBorder: "#38BDF8",
    hudBg: "rgba(11, 37, 69, 0.86)",
    hudBorder: "rgba(147, 197, 253, 0.32)",
    punchlineScrim: "rgba(11, 37, 69, 0.78)",
    punchlineText: "#F8FAFC",
  },

  swiss_noir: {
    id: "swiss_noir",
    name: "Swiss Minimalist Noir",
    mode: "dark",
    defaultRenderStyle: "cinematic",
    texture: "none",
    textureOpacity: 0,
    canvasBg: "#09090B",
    panelBg: "#0B1120",
    divider: "#27272A",
    characterStroke: "#FAFAFA",
    characterFill: "#FAFAFA",
    textPrimary: "#FAFAFA",
    textMuted: "#A1A1AA",
    envStroke: "rgba(250, 250, 250, 0.25)",
    envFill: "#121218",
    contactShadow: "rgba(0, 0, 0, 0.45)",
    accentDanger: "#E11D48",
    accentSuccess: "#F59E0B",
    accentInfo: "#3B82F6",
    accentWarm: "#F59E0B",
    bubbleBg: "#FAFAFA",
    bubbleText: "#09090B",
    bubbleBorder: "#FAFAFA",
    hudBg: "rgba(9, 9, 11, 0.80)",
    hudBorder: "#27272A",
    punchlineScrim: "rgba(9, 9, 11, 0.65)",
    punchlineText: "#FAFAFA",
  },
};

export const THEME_IDS: ThemeId[] = [
  "editorial_paper",
  "daylight_swiss",
  "sage_botanical",
  "retro_risograph",
  "architect_blueprint",
  "swiss_noir",
];

export const getTheme = (themeId?: ThemeId): ThemeTokens => {
  if (!themeId || !(themeId in THEMES)) {
    return THEMES.swiss_noir;
  }
  return THEMES[themeId];
};

/**
 * Resolves both legacy SemanticAccent ("crimson" | "amber" | "coldBlue" | "white")
 * and theme-aware ThemeTone ("danger" | "success" | "info" | "warm" | "neutral")
 * against the active ThemeTokens. Preserves custom hex overrides verbatim.
 */
export const resolveThemeAccent = (
  theme: ThemeTokens,
  accent?: SemanticAccent | ThemeTone | string
): string => {
  if (!accent || accent === "white" || accent === "neutral") {
    return theme.textPrimary;
  }
  if (accent === "crimson" || accent === "danger") return theme.accentDanger;
  if (accent === "success") return theme.accentSuccess;
  if (accent === "amber" || accent === "warm") return theme.accentWarm;
  if (accent === "coldBlue" || accent === "info") return theme.accentInfo;
  return accent;
};
