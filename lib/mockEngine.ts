// Mock / Demo Visualisation Engine
// Client-side canvas transformation used when no live AI provider is configured.
// Applies palette-driven colour grading + style presets to the source photo so
// the full pipeline (prepare → generate → catalogue) works offline.
// Real providers (Cloudflare / Gemini) are called via lib/providers.ts.

import type { ColourPalette } from "./types";
import { loadImage } from "./imagePrep";

export interface StylePreset {
  brightness: number;
  contrast: number;
  saturate: number;
  hueRotate: number;
  overlayAlpha: number;
  overlayMode: GlobalCompositeOperation;
}

const STYLE_PRESETS: Record<string, StylePreset> = {
  "Modern minimalist": { brightness: 1.06, contrast: 1.05, saturate: 0.75, hueRotate: 0, overlayAlpha: 0.16, overlayMode: "soft-light" },
  "Contemporary luxury": { brightness: 1.02, contrast: 1.12, saturate: 1.05, hueRotate: -6, overlayAlpha: 0.22, overlayMode: "overlay" },
  "Premium commercial": { brightness: 1.0, contrast: 1.18, saturate: 1.1, hueRotate: 0, overlayAlpha: 0.2, overlayMode: "overlay" },
  "Corporate architectural": { brightness: 1.03, contrast: 1.08, saturate: 0.9, hueRotate: 4, overlayAlpha: 0.18, overlayMode: "soft-light" },
  "Classic architectural": { brightness: 1.05, contrast: 1.02, saturate: 0.95, hueRotate: 8, overlayAlpha: 0.18, overlayMode: "soft-light" },
  "Modern tropical": { brightness: 1.08, contrast: 1.06, saturate: 1.25, hueRotate: -4, overlayAlpha: 0.2, overlayMode: "soft-light" },
  "Warm neutral": { brightness: 1.06, contrast: 1.0, saturate: 0.85, hueRotate: 10, overlayAlpha: 0.24, overlayMode: "soft-light" },
  "Bold contemporary": { brightness: 1.02, contrast: 1.2, saturate: 1.35, hueRotate: -10, overlayAlpha: 0.26, overlayMode: "overlay" },
  "Premium residential": { brightness: 1.07, contrast: 1.06, saturate: 1.0, hueRotate: 2, overlayAlpha: 0.2, overlayMode: "soft-light" },
  "Industrial modern": { brightness: 0.98, contrast: 1.15, saturate: 0.8, hueRotate: 0, overlayAlpha: 0.24, overlayMode: "overlay" },
  "Decorative architectural": { brightness: 1.04, contrast: 1.1, saturate: 1.15, hueRotate: -8, overlayAlpha: 0.24, overlayMode: "overlay" },
  "Custom client design": { brightness: 1.04, contrast: 1.08, saturate: 1.05, hueRotate: 0, overlayAlpha: 0.2, overlayMode: "soft-light" },
};

export function getStylePreset(style: string): StylePreset {
  return STYLE_PRESETS[style] ?? STYLE_PRESETS["Custom client design"];
}

/** Deterministic pseudo-random from a seed string (stable per design). */
function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const v = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

function mix(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/**
 * Generate a visualisation from the source image using palette + style.
 * Works at generation-copy resolution (≤300×300) for speed, then upscales
 * the result to a presentation size (768px wide) for the catalogue.
 */
export async function generateWithMockEngine(opts: {
  sourceDataUrl: string;
  palette: ColourPalette;
  styleCategory: string;
  seed: string;
  customInstructions?: string;
}): Promise<string> {
  const { sourceDataUrl, palette, styleCategory, seed } = opts;
  const preset = getStylePreset(styleCategory);
  const rand = seededRandom(seed);

  const img = await loadImage(sourceDataUrl);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  // Base pass with style filters
  ctx.filter = `brightness(${preset.brightness}) contrast(${preset.contrast}) saturate(${preset.saturate}) hue-rotate(${preset.hueRotate}deg)`;
  ctx.drawImage(img, 0, 0);
  ctx.filter = "none";

  // Palette overlay: vertical gradient main→secondary + accent band
  const main = hexToRgb(palette.main);
  const secondary = hexToRgb(palette.secondary);
  const accent = hexToRgb(palette.accent);
  const trim = hexToRgb(palette.trim);
  const plinth = hexToRgb(palette.plinth);

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  const c1 = mix(main, secondary, 0.25 + rand() * 0.2);
  const c2 = mix(secondary, plinth, 0.35 + rand() * 0.25);
  grad.addColorStop(0, `rgba(${c1[0]},${c1[1]},${c1[2]},${preset.overlayAlpha})`);
  grad.addColorStop(0.65, `rgba(${c2[0]},${c2[1]},${c2[2]},${preset.overlayAlpha * 0.9})`);
  grad.addColorStop(1, `rgba(${plinth[0]},${plinth[1]},${plinth[2]},${preset.overlayAlpha * 1.15})`);
  ctx.globalCompositeOperation = preset.overlayMode;
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Accent band (decorative band / parapet line)
  ctx.globalCompositeOperation = "source-over";
  const bandY = canvas.height * (0.22 + rand() * 0.18);
  ctx.fillStyle = `rgba(${accent[0]},${accent[1]},${accent[2]},${0.28 + rand() * 0.2})`;
  ctx.fillRect(0, bandY, canvas.width, Math.max(2, canvas.height * 0.035));

  // Trim highlight near top (parapet / roof line)
  ctx.fillStyle = `rgba(${trim[0]},${trim[1]},${trim[2]},0.22)`;
  ctx.fillRect(0, 0, canvas.width, Math.max(2, canvas.height * 0.05));

  // Subtle vignette for presentation polish
  const vig = ctx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.35,
    canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Upscale to presentation width (max 768) preserving aspect ratio
  const targetW = Math.min(768, Math.max(canvas.width, 480));
  const targetH = Math.round((canvas.height / canvas.width) * targetW);
  const out = document.createElement("canvas");
  out.width = targetW;
  out.height = targetH;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Canvas unavailable");
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = "high";
  octx.drawImage(canvas, 0, 0, targetW, targetH);

  return out.toDataURL("image/jpeg", 0.88);
}

/** Build the preservation-first prompt used for real AI providers (Spec §2.3, §4). */
export function buildPreservationPrompt(opts: {
  styleCategory: string;
  palette: ColourPalette;
  coating: string;
  finish: string;
  customInstructions?: string;
}): string {
  const { styleCategory, palette, coating, finish, customInstructions } = opts;
  return [
    "Redesign ONLY the paint and coating finishes of this building photograph.",
    "Preserve exactly: building shape, number of floors, windows, doors, roof structure, balconies, columns, major architectural features and surrounding site context. Do not invent a different property.",
    `Design direction: ${styleCategory}.`,
    `Colour palette — main walls ${palette.main}, secondary ${palette.secondary}, architectural accents ${palette.accent}, trim ${palette.trim}, plinth ${palette.plinth}.`,
    `Coating: ${coating}. Finish: ${finish}.`,
    customInstructions ? `Client instruction: ${customInstructions}` : "",
    "Photorealistic architectural visualisation, daylight, same camera angle and framing as the source.",
  ]
    .filter(Boolean)
    .join(" ");
}
