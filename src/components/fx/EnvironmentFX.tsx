import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { type SemanticAccent } from "../../lib/theme";
import { resolveThemeAccent, type TextureType } from "../../lib/themes";
import { seededRange } from "../../lib/timing";
import { useTheme } from "../ThemeProvider";

export type ParticleEffectType = "rain" | "snow" | "sparks" | "none";

export interface EnvironmentFXProps {
  /** Particle mode */
  mode?: ParticleEffectType;
  /** Number of procedural particles (keep 16-48 for crisp minimalism) */
  count?: number;
  /** Area dimensions (defaults to full 1080x1920) */
  width?: number;
  height?: number;
  /** Origin point for "sparks" mode */
  originX?: number;
  originY?: number;
  /** Accent color for sparks or tint */
  accent?: SemanticAccent | string;
  /** Master opacity 0..1 */
  opacity?: number;
  /** Dynamic vignette strength 0..1 */
  vignetteStrength?: number;
  /** Subtle deterministic Swiss-noir film grain opacity (0..0.15, default 0) */
  filmGrainOpacity?: number;
  /** Optional override for theme texture (defaults to theme.texture) */
  texture?: TextureType;
  /** Optional override for theme texture opacity (defaults to theme.textureOpacity) */
  textureOpacity?: number;
  /** Seed for deterministic particle & grain generation */
  seed?: number;
}

export const EnvironmentFX: React.FC<EnvironmentFXProps> = ({
  mode = "none",
  count = 28,
  width = 1080,
  height = 1920,
  originX = 540,
  originY = 960,
  accent = "amber",
  opacity = 1,
  vignetteStrength = 0,
  filmGrainOpacity = 0,
  texture,
  textureOpacity,
  seed = 100,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const theme = useTheme();
  const t = frame / fps;
  const accentHex = resolveThemeAccent(theme, accent);

  const activeTexture: TextureType = texture ?? theme.texture;
  const activeTextureOpacity = textureOpacity ?? theme.textureOpacity;
  const isLight = theme.mode === "light";

  const items = React.useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x0: seededRange(seed + i * 11, 0, width),
      y0: seededRange(seed + i * 17, 0, height),
      speed: seededRange(seed + i * 23, 0.7, 1.5),
      size: seededRange(seed + i * 31, 2.5, 6.5),
      phase: seededRange(seed + i * 41, 0, Math.PI * 2),
      angle: seededRange(seed + i * 53, -Math.PI * 0.88, -Math.PI * 0.12),
      lifeCycle: seededRange(seed + i * 67, 0.45, 1.15),
    }));
  }, [count, width, height, seed]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* Deterministic Theme Texture Layer (paper_grain | subtle_grid | halftone_dots | blueprint_grid) */}
      {activeTexture !== "none" && activeTextureOpacity > 0.002 && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            position: "absolute",
            inset: 0,
            opacity: activeTextureOpacity,
          }}
        >
          {activeTexture === "paper_grain" && (
            <>
              <defs>
                <filter id={`theme-paper-grain-${seed}`}>
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.72"
                    numOctaves={3}
                    seed={seed}
                    stitchTiles="stitch"
                  />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
              </defs>
              <rect
                width={width}
                height={height}
                filter={`url(#theme-paper-grain-${seed})`}
              />
            </>
          )}

          {activeTexture === "subtle_grid" && (
            <>
              <defs>
                <pattern
                  id={`theme-subtle-grid-${seed}`}
                  width={48}
                  height={48}
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 48 0 L 0 0 0 48"
                    fill="none"
                    stroke={theme.divider}
                    strokeWidth={1.4}
                  />
                </pattern>
              </defs>
              <rect
                width={width}
                height={height}
                fill={`url(#theme-subtle-grid-${seed})`}
              />
            </>
          )}

          {activeTexture === "halftone_dots" && (
            <>
              <defs>
                <pattern
                  id={`theme-halftone-${seed}`}
                  width={18}
                  height={18}
                  patternUnits="userSpaceOnUse"
                >
                  <circle
                    cx={9}
                    cy={9}
                    r={1.7}
                    fill={theme.characterStroke}
                  />
                </pattern>
              </defs>
              <rect
                width={width}
                height={height}
                fill={`url(#theme-halftone-${seed})`}
              />
            </>
          )}

          {activeTexture === "blueprint_grid" && (
            <>
              <defs>
                <pattern
                  id={`theme-bp-minor-${seed}`}
                  width={24}
                  height={24}
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke={theme.divider}
                    strokeWidth={0.9}
                    opacity={0.7}
                  />
                </pattern>
                <pattern
                  id={`theme-bp-major-${seed}`}
                  width={120}
                  height={120}
                  patternUnits="userSpaceOnUse"
                >
                  <rect
                    width={120}
                    height={120}
                    fill={`url(#theme-bp-minor-${seed})`}
                  />
                  <path
                    d="M 120 0 L 0 0 0 120"
                    fill="none"
                    stroke={theme.textMuted}
                    strokeWidth={1.6}
                  />
                </pattern>
              </defs>
              <rect
                width={width}
                height={height}
                fill={`url(#theme-bp-major-${seed})`}
              />
            </>
          )}
        </svg>
      )}

      {/* Procedural Particle Modes (rain | snow | sparks) */}
      {mode !== "none" && opacity > 0.01 && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ position: "absolute", inset: 0, opacity }}
        >
          {mode === "rain" &&
            items.map((p) => {
              const fallSpeed = 1280 * p.speed;
              const y = ((p.y0 + t * fallSpeed) % (height + 80)) - 40;
              const x = (p.x0 - t * 140 * p.speed + width * 10) % width;
              const len = 22 + p.size * 3.5;
              return (
                <line
                  key={p.id}
                  x1={x}
                  y1={y}
                  x2={x - len * 0.14}
                  y2={y + len}
                  stroke={accentHex}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  opacity={0.28}
                />
              );
            })}

          {mode === "snow" &&
            items.map((p) => {
              const fallSpeed = 130 * p.speed;
              const y = ((p.y0 + t * fallSpeed) % (height + 40)) - 20;
              const sway = Math.sin(t * 2.2 + p.phase) * 26;
              const x = (p.x0 + sway + width) % width;
              return (
                <circle
                  key={p.id}
                  cx={x}
                  cy={y}
                  r={p.size * 0.65}
                  fill={theme.textPrimary}
                  opacity={0.32}
                />
              );
            })}

          {mode === "sparks" &&
            items.map((p) => {
              const age = ((t + p.phase) % p.lifeCycle) / p.lifeCycle;
              const dist = age * (70 + p.speed * 75);
              const px = originX + Math.cos(p.angle) * dist;
              const py = originY + Math.sin(p.angle) * dist + age * age * 64;
              const sparkAlpha = Math.sin(age * Math.PI) * 0.9;
              const r = p.size * (1 - age * 0.55);
              return (
                <circle
                  key={p.id}
                  cx={px}
                  cy={py}
                  r={Math.max(1.2, r * 0.72)}
                  fill={accentHex}
                  opacity={sparkAlpha}
                />
              );
            })}
        </svg>
      )}

      {vignetteStrength > 0.01 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: isLight
              ? `radial-gradient(ellipse 78% 78% at 50% 50%, transparent 62%, ${theme.contactShadow} 100%)`
              : `radial-gradient(ellipse 75% 75% at 50% 50%, transparent 45%, rgba(0, 0, 0, ${Math.min(
                  0.92,
                  vignetteStrength
                )}) 100%)`,
          }}
        />
      )}

      {filmGrainOpacity > 0.002 && (
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{
            position: "absolute",
            inset: 0,
            opacity: Math.min(0.18, filmGrainOpacity),
            mixBlendMode: "overlay",
          }}
        >
          <defs>
            <filter id={`noir-grain-${seed}`}>
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.82"
                numOctaves={2}
                seed={seed + Math.floor(frame / 2)}
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
            </filter>
          </defs>
          <rect
            width={width}
            height={height}
            filter={`url(#noir-grain-${seed})`}
          />
        </svg>
      )}
    </div>
  );
};
