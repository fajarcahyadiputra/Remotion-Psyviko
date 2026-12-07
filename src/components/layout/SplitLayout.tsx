import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  COLORS,
  FONTS,
  SAFE_ZONE,
  type SemanticAccent,
} from "../../lib/theme";
import {
  resolveThemeAccent,
  type LayoutMode,
  type ThemeTone,
} from "../../lib/themes";
import { easing, springPresets } from "../../lib/timing";
import { BrandWatermark } from "../hud/BrandWatermark";
import { useTheme } from "../ThemeProvider";

export interface PanelHeaderProps {
  /** Concise 1-4 word high-contrast pill label (rendered >= 36px for mobile readability) */
  label: string;
  /** @deprecated Cluttered microscopic sublabels are omitted by default on mobile; only use if >= 28px */
  sublabel?: string;
  accent?: SemanticAccent | ThemeTone | string;
  align?: "left" | "center";
  delayFrames?: number;
}

/**
 * Theme-Aware Mobile-First Top HUD Pill:
 * Single clean, high-contrast status pill (>= 36px) with zero microscopic clutter.
 */
export const ArchetypeBadge: React.FC<PanelHeaderProps> = ({
  label,
  accent = "white",
  align = "left",
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const isLight = theme.mode === "light";

  const accentHex = resolveThemeAccent(theme, accent);
  const progress =
    delayFrames <= 0
      ? 1
      : spring({
          frame: frame - delayFrames,
          fps,
          config: springPresets.snappy,
        });

  const translateY = interpolate(progress, [0, 1], [14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = interpolate(progress, [0, 0.7], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: align === "center" ? "center" : "flex-start",
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 14,
          padding: "10px 22px",
          borderRadius: 8,
          backgroundColor: theme.id === "swiss_noir" ? "rgba(9, 9, 11, 0.86)" : theme.hudBg,
          border:
            theme.id === "swiss_noir"
              ? `2px solid ${accentHex}77`
              : `2px solid ${theme.hudBorder}`,
          boxShadow: isLight
            ? `0 4px 12px ${theme.contactShadow}`
            : `0 0 26px ${accentHex}28`,
        }}
      >
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: "9999px",
            backgroundColor: accentHex,
            boxShadow: isLight ? undefined : `0 0 12px ${accentHex}`,
          }}
        />
        <span
          style={{
            fontFamily: FONTS.display,
            fontSize: 40,
            letterSpacing: "0.08em",
            lineHeight: 1,
            color: isLight ? theme.textPrimary : accentHex,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
};

export interface PanelConfig {
  label: string;
  sublabel?: string;
  accent?: SemanticAccent | ThemeTone | string;
  bgColor?: string;
  spotlightOpacity?: number;
  /** Optional focus dimming opacity for this panel (default 1) */
  contentOpacity?: number;
  /** Optional right-side single high-contrast metric node aligned with ArchetypeBadge */
  rightHud?: React.ReactNode;
  content: React.ReactNode;
}

export interface TwoWaySplitProps {
  top: PanelConfig;
  bottom?: PanelConfig;
  /** Multi-layout engine mode (default "horizontal_split" for 100% legacy parity) */
  layoutMode?: LayoutMode;
  /** For "weighted_split": which panel expands to focusRatio ("none" | "top" | "bottom") */
  focusPanel?: "none" | "top" | "bottom";
  /** For "weighted_split": expanded ratio for focused panel (clamped 0.50..0.64, default 0.58) */
  focusRatio?: number;
  /** Ratio of top panel height inside safe stage (0.35..0.65, default 0.5) */
  splitRatio?: number;
  /** Override top safe offset in px (default SAFE_ZONE.top = 178) */
  topSafeOffset?: number;
  /** Override right safe margin for header HUD (default SAFE_ZONE.right = 150) */
  hudRightOffset?: number;
  /** Master opacity multiplier for all panel HUD labels, metrics & centerHud */
  hudOpacity?: number;
  /** Frame when divider line sweeps across screen (use -1 for full immediate Frame 0 hook) */
  dividerRevealFrame?: number;
  /** Optional center HUD element positioned cleanly on the split seam */
  centerHud?: React.ReactNode;
  /** Dim both panels (e.g. during climax punchline) */
  dimOpacity?: number;
  /** Upper safe-zone brand watermark (default "P S Y V I K O"; pass false to hide) */
  watermark?: string | false;
  /** Optional slot for layoutMode="single_stage" (falls back to top.content if omitted) */
  children?: React.ReactNode;
}

export const TwoWaySplit: React.FC<TwoWaySplitProps> = ({
  top,
  bottom,
  layoutMode = "horizontal_split",
  focusPanel = "none",
  focusRatio = 0.58,
  splitRatio = 0.5,
  topSafeOffset = SAFE_ZONE.top,
  hudRightOffset = SAFE_ZONE.right,
  hudOpacity = 1,
  dividerRevealFrame = -1,
  centerHud,
  dimOpacity = 0,
  watermark = "P S Y V I K O",
  children,
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const isLight = theme.mode === "light";

  const clampedFocusRatio = Math.max(0.5, Math.min(0.64, focusRatio));
  const resolvedSplitRatio =
    layoutMode === "weighted_split"
      ? focusPanel === "top"
        ? clampedFocusRatio
        : focusPanel === "bottom"
          ? 1 - clampedFocusRatio
          : 0.5
      : splitRatio;

  const usableTop = topSafeOffset;
  const usableBottom = SAFE_ZONE.height - SAFE_ZONE.bottom;
  const usableHeight = usableBottom - usableTop;
  const splitY = Math.round(usableTop + usableHeight * resolvedSplitRatio);

  const dividerProgress =
    dividerRevealFrame < 0
      ? 1
      : interpolate(frame, [dividerRevealFrame, dividerRevealFrame + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutExpo,
        });

  const topAccent = resolveThemeAccent(theme, top.accent);
  const bottomPanel = bottom ?? top;
  const bottomAccent = resolveThemeAccent(theme, bottomPanel.accent);

  const defaultTopBg = theme.canvasBg;
  const defaultBottomBg =
    theme.id === "swiss_noir" ? COLORS.bgSlate : theme.panelBg;

  // MODE 4: SINGLE STAGE (Full uninterrupted stage without split divider)
  if (layoutMode === "single_stage") {
    return (
      <AbsoluteFill style={{ backgroundColor: top.bgColor ?? defaultTopBg, overflow: "hidden" }}>
        {watermark !== false && <BrandWatermark text={watermark} />}
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: top.contentOpacity ?? 1,
          }}
        >
          {children ?? top.content}
        </div>
        {top.label && (
          <div
            style={{
              position: "absolute",
              top: topSafeOffset,
              left: SAFE_ZONE.left,
              right: hudRightOffset,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              zIndex: 10,
              opacity: (top.contentOpacity ?? 1) * hudOpacity,
            }}
          >
            <ArchetypeBadge
              label={top.label}
              accent={top.accent}
              delayFrames={dividerRevealFrame < 0 ? 0 : dividerRevealFrame + 4}
            />
            {top.rightHud}
          </div>
        )}
        {dimOpacity > 0.001 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: theme.punchlineScrim,
              opacity: Math.min(1, dimOpacity),
              zIndex: 40,
              pointerEvents: "none",
            }}
          />
        )}
      </AbsoluteFill>
    );
  }

  // MODE 3: VERTICAL SPLIT (Left / Right columns bounded cleanly inside safe zone)
  if (layoutMode === "vertical_split") {
    const splitX = 490; // balanced inside mobile safe zone [80..900] -> left [0..490], right [490..1080]
    return (
      <AbsoluteFill style={{ backgroundColor: theme.canvasBg, overflow: "hidden" }}>
        {watermark !== false && <BrandWatermark text={watermark} />}

        {/* LEFT COLUMN */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: splitX,
            height: "100%",
            backgroundColor: top.bgColor ?? defaultTopBg,
            overflow: "hidden",
          }}
        >
          <div style={{ position: "absolute", inset: 0, opacity: top.contentOpacity ?? 1 }}>
            {top.content}
          </div>
          <div
            style={{
              position: "absolute",
              top: topSafeOffset,
              left: SAFE_ZONE.left,
              right: 20,
              zIndex: 10,
              opacity: (top.contentOpacity ?? 1) * hudOpacity,
            }}
          >
            <ArchetypeBadge label={top.label} accent={top.accent} />
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: splitX,
            width: SAFE_ZONE.width - splitX,
            height: "100%",
            backgroundColor: bottomPanel.bgColor ?? defaultBottomBg,
            overflow: "hidden",
          }}
        >
          <div style={{ position: "absolute", inset: 0, opacity: bottomPanel.contentOpacity ?? 1 }}>
            {bottomPanel.content}
          </div>
          <div
            style={{
              position: "absolute",
              top: topSafeOffset,
              left: 20,
              right: hudRightOffset,
              zIndex: 10,
              opacity: (bottomPanel.contentOpacity ?? 1) * hudOpacity,
            }}
          >
            <ArchetypeBadge label={bottomPanel.label} accent={bottomPanel.accent} />
          </div>
        </div>

        {/* VERTICAL DIVIDER */}
        <div
          style={{
            position: "absolute",
            left: splitX - 1.5,
            top: `${(1 - dividerProgress) * 50}%`,
            width: 3,
            height: `${dividerProgress * 100}%`,
            backgroundColor: theme.divider,
            zIndex: 20,
          }}
        />

        {centerHud && (
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: splitX,
              transform: "translate(-50%, -50%)",
              zIndex: 30,
              opacity: hudOpacity,
              pointerEvents: "none",
            }}
          >
            {centerHud}
          </div>
        )}
      </AbsoluteFill>
    );
  }

  // MODES 1 & 2: HORIZONTAL SPLIT (50/50) & WEIGHTED SPLIT (Dynamic Focus Ratio)
  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg, overflow: "hidden" }}>
      {watermark !== false && <BrandWatermark text={watermark} />}

      {/* TOP PANEL */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: splitY,
          backgroundColor: top.bgColor ?? defaultTopBg,
          overflow: "hidden",
        }}
      >
        {!isLight && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(ellipse 74% 68% at 48% 60%, ${topAccent}${Math.round(
                (top.spotlightOpacity ?? 0.14) * 255
              )
                .toString(16)
                .padStart(2, "0")} 0%, transparent 72%)`,
              pointerEvents: "none",
            }}
          />
        )}

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: top.contentOpacity ?? 1,
          }}
        >
          {top.content}
        </div>

        <div
          style={{
            position: "absolute",
            top: topSafeOffset,
            left: SAFE_ZONE.left,
            right: hudRightOffset,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 10,
            opacity: (top.contentOpacity ?? 1) * hudOpacity,
          }}
        >
          <ArchetypeBadge
            label={top.label}
            accent={top.accent}
            delayFrames={dividerRevealFrame < 0 ? 0 : dividerRevealFrame + 4}
          />
          {top.rightHud}
        </div>
      </div>

      {/* BOTTOM PANEL */}
      <div
        style={{
          position: "absolute",
          top: splitY,
          left: 0,
          width: "100%",
          height: SAFE_ZONE.height - splitY,
          backgroundColor: bottomPanel.bgColor ?? defaultBottomBg,
          overflow: "hidden",
        }}
      >
        {!isLight && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(ellipse 74% 68% at 48% 45%, ${bottomAccent}${Math.round(
                (bottomPanel.spotlightOpacity ?? 0.13) * 255
              )
                .toString(16)
                .padStart(2, "0")} 0%, transparent 72%)`,
              pointerEvents: "none",
            }}
          />
        )}

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: bottomPanel.contentOpacity ?? 1,
          }}
        >
          {bottomPanel.content}
        </div>

        <div
          style={{
            position: "absolute",
            top: 44,
            left: SAFE_ZONE.left,
            right: hudRightOffset,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            zIndex: 10,
            opacity: (bottomPanel.contentOpacity ?? 1) * hudOpacity,
          }}
        >
          <ArchetypeBadge
            label={bottomPanel.label}
            accent={bottomPanel.accent}
            delayFrames={dividerRevealFrame < 0 ? 0 : dividerRevealFrame + 8}
          />
          {bottomPanel.rightHud}
        </div>
      </div>

      {/* SPLIT DIVIDER LINE */}
      <div
        style={{
          position: "absolute",
          top: splitY - 2,
          left: 0,
          width: "100%",
          height: theme.id === "swiss_noir" ? 4 : 3,
          display: "flex",
          justifyContent: "center",
          zIndex: 20,
        }}
      >
        <div
          style={{
            width: `${dividerProgress * 100}%`,
            height: "100%",
            background:
              theme.id === "swiss_noir"
                ? `linear-gradient(90deg, transparent 0%, ${COLORS.textPrimary} 14%, ${COLORS.textPrimary} 86%, transparent 100%)`
                : theme.divider,
            boxShadow:
              theme.id === "swiss_noir"
                ? "0 0 18px rgba(250, 250, 250, 0.35)"
                : undefined,
          }}
        />
      </div>

      {/* CENTER SEAM HUD */}
      {centerHud && (
        <div
          style={{
            position: "absolute",
            top: splitY,
            left: SAFE_ZONE.left,
            right: hudRightOffset,
            transform: "translateY(-50%)",
            display: "flex",
            justifyContent: "center",
            zIndex: 30,
            opacity: hudOpacity,
            pointerEvents: "none",
          }}
        >
          {centerHud}
        </div>
      )}

      {/* Subtle Vignette (dark themes only — never muddy black vignette on light paper!) */}
      {!isLight && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 85% 85% at 50% 48%, transparent 55%, rgba(0, 0, 0, 0.65) 100%)",
            pointerEvents: "none",
            zIndex: 35,
          }}
        />
      )}

      {dimOpacity > 0.001 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor:
              theme.id === "swiss_noir"
                ? `rgba(9, 9, 11, ${Math.min(1, dimOpacity)})`
                : theme.punchlineScrim,
            opacity: theme.id === "swiss_noir" ? 1 : Math.min(1, dimOpacity),
            zIndex: 40,
            pointerEvents: "none",
          }}
        />
      )}
    </AbsoluteFill>
  );
};

/** Ergonomic alias supporting multi-layout SplitLayout import */
export const SplitLayout = TwoWaySplit;

export interface ThreeWaySplitProps {
  panels: [PanelConfig, PanelConfig, PanelConfig];
  orientation?: "rows" | "columns";
  dividerRevealFrame?: number;
  topHud?: React.ReactNode;
  watermark?: string | false;
}

export const ThreeWaySplit: React.FC<ThreeWaySplitProps> = ({
  panels,
  orientation = "rows",
  dividerRevealFrame = -1,
  topHud,
  watermark = "P S Y V I K O",
}) => {
  const frame = useCurrentFrame();
  const theme = useTheme();
  const isLight = theme.mode === "light";

  const dividerProgress =
    dividerRevealFrame < 0
      ? 1
      : interpolate(frame, [dividerRevealFrame, dividerRevealFrame + 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: easing.easeOutExpo,
        });

  const usableTop = SAFE_ZONE.top + (topHud ? 92 : 0);
  const usableHeight = SAFE_ZONE.height - SAFE_ZONE.bottom - usableTop;
  const rowHeight = usableHeight / 3;
  const altBg = theme.id === "swiss_noir" ? COLORS.bgSlate : theme.panelBg;

  return (
    <AbsoluteFill style={{ backgroundColor: theme.canvasBg, overflow: "hidden" }}>
      {watermark !== false && <BrandWatermark text={watermark} />}

      {topHud && (
        <div
          style={{
            position: "absolute",
            top: SAFE_ZONE.top,
            left: SAFE_ZONE.left,
            right: SAFE_ZONE.right,
            zIndex: 30,
            display: "flex",
            justifyContent: "center",
          }}
        >
          {topHud}
        </div>
      )}

      {orientation === "rows" ? (
        panels.map((panel, idx) => {
          const topY = usableTop + idx * rowHeight;
          const accentHex = resolveThemeAccent(theme, panel.accent);
          return (
            <React.Fragment key={panel.label + idx}>
              <div
                style={{
                  position: "absolute",
                  top: topY,
                  left: 0,
                  width: "100%",
                  height: rowHeight,
                  backgroundColor: panel.bgColor ?? (idx === 1 ? altBg : theme.canvasBg),
                  overflow: "hidden",
                }}
              >
                {!isLight && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `radial-gradient(ellipse 70% 70% at 50% 55%, ${accentHex}20 0%, transparent 72%)`,
                      pointerEvents: "none",
                    }}
                  />
                )}
                <div style={{ position: "absolute", inset: 0 }}>{panel.content}</div>
                <div
                  style={{
                    position: "absolute",
                    top: 22,
                    left: SAFE_ZONE.left,
                    right: SAFE_ZONE.right,
                    zIndex: 10,
                  }}
                >
                  <ArchetypeBadge
                    label={panel.label}
                    accent={panel.accent}
                    delayFrames={dividerRevealFrame < 0 ? 0 : dividerRevealFrame + idx * 6}
                  />
                </div>
              </div>
              {idx > 0 && (
                <div
                  style={{
                    position: "absolute",
                    top: topY - 1.5,
                    left: `${(1 - dividerProgress) * 50}%`,
                    width: `${dividerProgress * 100}%`,
                    height: 3,
                    backgroundColor: theme.divider,
                    boxShadow: isLight ? undefined : "0 0 12px rgba(250,250,250,0.2)",
                    zIndex: 20,
                  }}
                />
              )}
            </React.Fragment>
          );
        })
      ) : (
        <div
          style={{
            position: "absolute",
            top: usableTop,
            left: SAFE_ZONE.left,
            right: SAFE_ZONE.right,
            height: usableHeight,
            display: "flex",
            flexDirection: "row",
          }}
        >
          {panels.map((panel, idx) => {
            const accentHex = resolveThemeAccent(theme, panel.accent);
            return (
              <div
                key={panel.label + idx}
                style={{
                  position: "relative",
                  flex: 1,
                  height: "100%",
                  backgroundColor: panel.bgColor ?? (idx === 1 ? altBg : theme.canvasBg),
                  borderLeft: idx > 0 ? `2px solid ${theme.divider}` : undefined,
                  overflow: "hidden",
                }}
              >
                {!isLight && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: `radial-gradient(ellipse 80% 50% at 50% 55%, ${accentHex}1F 0%, transparent 72%)`,
                      pointerEvents: "none",
                    }}
                  />
                )}
                <div style={{ position: "absolute", inset: 0 }}>{panel.content}</div>
                <div
                  style={{
                    position: "absolute",
                    top: 24,
                    left: 12,
                    right: 12,
                    zIndex: 10,
                  }}
                >
                  <ArchetypeBadge
                    label={panel.label}
                    accent={panel.accent}
                    align="center"
                    delayFrames={dividerRevealFrame < 0 ? 0 : dividerRevealFrame + idx * 6}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};

export interface SingleStageProps {
  /** Single clean top status pill (2-4 words, rendered >= 40px) */
  title?: string;
  accent?: SemanticAccent | ThemeTone | string;
  bgColor?: string;
  spotlightOpacity?: number;
  watermark?: string | false;
  children: React.ReactNode;
}

export const SingleStage: React.FC<SingleStageProps> = ({
  title,
  accent = "white",
  bgColor,
  spotlightOpacity = 0.16,
  watermark = "P S Y V I K O",
  children,
}) => {
  const theme = useTheme();
  const isLight = theme.mode === "light";
  const accentHex = resolveThemeAccent(theme, accent);

  return (
    <AbsoluteFill style={{ backgroundColor: bgColor ?? theme.canvasBg, overflow: "hidden" }}>
      {watermark !== false && <BrandWatermark text={watermark} />}

      {!isLight && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: `radial-gradient(ellipse 68% 48% at 50% 50%, ${accentHex}${Math.round(
              spotlightOpacity * 255
            )
              .toString(16)
              .padStart(2, "0")} 0%, transparent 72%)`,
            pointerEvents: "none",
          }}
        />
      )}

      {title && (
        <div
          style={{
            position: "absolute",
            top: SAFE_ZONE.top,
            left: SAFE_ZONE.left,
            right: SAFE_ZONE.right,
            display: "flex",
            justifyContent: "center",
            zIndex: 20,
          }}
        >
          <ArchetypeBadge label={title} accent={accent} align="center" />
        </div>
      )}

      <div
        style={{
          position: "absolute",
          top: SAFE_ZONE.top,
          bottom: SAFE_ZONE.bottom,
          left: SAFE_ZONE.left,
          right: SAFE_ZONE.right,
        }}
      >
        {children}
      </div>

      {!isLight && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(ellipse 85% 85% at 50% 48%, transparent 52%, rgba(0, 0, 0, 0.72) 100%)",
            pointerEvents: "none",
            zIndex: 30,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
