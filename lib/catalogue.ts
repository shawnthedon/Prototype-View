// Digital catalogue engine: blank templates, page rendering (canvas) and exports.
// Rendering is client-side. Designs are the generated visualisations only; no sample content is created.

import type {
  BorderStyle,
  Catalogue,
  CataloguePage,
  CatalogueTheme,
  Design,
  HeaderStyle,
  PageLayout,
  PageOrientation,
  TemplateId,
} from "./types";
import { loadImage } from "./imagePrep";
import { uid, nowIso } from "./types";

export interface CatalogueTemplate {
  id: TemplateId;
  name: string;
  description: string;
  theme: CatalogueTheme;
  headerStyle: HeaderStyle;
  borderStyle: BorderStyle;
  layout: PageLayout;
  orientation: PageOrientation;
}

export const CATALOGUE_TEMPLATES: CatalogueTemplate[] = [
  {
    id: "classic",
    name: "Classic",
    description: "Navy header band, double rule border, portrait single design per page.",
    theme: { primary: "#1f3b57", accent: "#c9a227", text: "#1e293b", background: "#ffffff", borderColour: "#1f3b57" },
    headerStyle: "band",
    borderStyle: "double",
    layout: "single",
    orientation: "portrait",
  },
  {
    id: "minimal",
    name: "Minimal",
    description: "Clean line header, thin border, two designs per portrait page.",
    theme: { primary: "#111827", accent: "#6b7280", text: "#111827", background: "#ffffff", borderColour: "#d1d5db" },
    headerStyle: "line",
    borderStyle: "thin",
    layout: "two-up",
    orientation: "portrait",
  },
  {
    id: "corporate",
    name: "Corporate",
    description: "Blue band header, thin border, two designs per landscape page.",
    theme: { primary: "#0f4c81", accent: "#f59e0b", text: "#0f172a", background: "#ffffff", borderColour: "#0f4c81" },
    headerStyle: "band",
    borderStyle: "thin",
    layout: "two-up",
    orientation: "landscape",
  },
  {
    id: "bold",
    name: "Bold",
    description: "Orange header band, heavy border, four designs per portrait page.",
    theme: { primary: "#ea580c", accent: "#111827", text: "#111827", background: "#fafaf9", borderColour: "#ea580c" },
    headerStyle: "band",
    borderStyle: "thick",
    layout: "grid-2x2",
    orientation: "portrait",
  },
  {
    id: "premium",
    name: "Premium",
    description: "Dark background with gold corner brackets, one design per landscape page.",
    theme: { primary: "#e5e7eb", accent: "#d4af37", text: "#f5f5f4", background: "#111827", borderColour: "#d4af37" },
    headerStyle: "minimal",
    borderStyle: "corner",
    layout: "single",
    orientation: "landscape",
  },
];

export function getTemplate(id: TemplateId): CatalogueTemplate {
  return CATALOGUE_TEMPLATES.find((t) => t.id === id) ?? CATALOGUE_TEMPLATES[0];
}

/** Create a blank catalogue from a template: no company data, no pages with content. */
export function createCatalogueFromTemplate(templateId: TemplateId, name: string): Catalogue {
  const t = getTemplate(templateId);
  const now = nowIso();
  const page: CataloguePage = { id: uid(), title: "", designIds: [] };
  return {
    id: uid(),
    name,
    templateId: t.id,
    company: { name: "", tagline: "", address: "", phone: "", email: "", website: "", registration: "" },
    logoDataUrl: null,
    headerText: "",
    footerText: "",
    showPageNumbers: true,
    headerStyle: t.headerStyle,
    borderStyle: t.borderStyle,
    layout: t.layout,
    orientation: t.orientation,
    theme: { ...t.theme },
    pages: [page],
    createdAt: now,
    updatedAt: now,
  };
}

export const LAYOUT_CELLS: Record<PageLayout, number> = { single: 1, "two-up": 2, "grid-2x2": 4 };

export function gridFor(layout: PageLayout, orientation: PageOrientation): { cols: number; rows: number } {
  if (layout === "single") return { cols: 1, rows: 1 };
  if (layout === "grid-2x2") return { cols: 2, rows: 2 };
  return orientation === "landscape" ? { cols: 2, rows: 1 } : { cols: 1, rows: 2 };
}

const PAGE_PORTRAIT = { w: 1240, h: 1754 }; // A4 at 150 dpi

export function pageSize(orientation: PageOrientation) {
  return orientation === "landscape"
    ? { w: PAGE_PORTRAIT.h, h: PAGE_PORTRAIT.w }
    : { ...PAGE_PORTRAIT };
}

// ---- Rendering -----------------------------------------------------------

function drawBorder(ctx: CanvasRenderingContext2D, w: number, h: number, style: BorderStyle, colour: string) {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  switch (style) {
    case "none":
      return;
    case "thin":
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, w - 48, h - 48);
      return;
    case "double":
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, w - 40, h - 40);
      ctx.lineWidth = 2;
      ctx.strokeRect(38, 38, w - 76, h - 76);
      return;
    case "rounded":
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(22, 22, w - 44, h - 44, 48);
      ctx.stroke();
      return;
    case "thick":
      ctx.lineWidth = 24;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      return;
    case "corner": {
      const L = 140;
      const m = 30;
      ctx.lineWidth = 8;
      const corners: Array<[number, number, number, number]> = [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1],
      ];
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * L);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * L, y);
        ctx.stroke();
      }
      return;
    }
  }
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
  return t + "…";
}

function drawLogoOrNothing(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement | null,
  x: number,
  y: number,
  box: number
) {
  if (!logo) return 0;
  const scale = Math.min(box / logo.width, box / logo.height);
  const dw = logo.width * scale;
  const dh = logo.height * scale;
  ctx.drawImage(logo, x, y + (box - dh) / 2, dw, dh);
  return dw;
}

export interface RenderAssets {
  logo: HTMLImageElement | null;
  images: Map<string, HTMLImageElement>;
}

/** Load every image a catalogue needs. Missing images are skipped (never replaced by placeholders). */
export async function loadCatalogueAssets(cat: Catalogue, designs: Design[]): Promise<RenderAssets> {
  const images = new Map<string, HTMLImageElement>();
  const logo = cat.logoDataUrl ? await loadImage(cat.logoDataUrl).catch(() => null) : null;
  const used = new Set(cat.pages.flatMap((p) => p.designIds));
  await Promise.all(
    designs
      .filter((d) => used.has(d.id) && d.imageDataUrl)
      .map(async (d) => {
        const img = await loadImage(d.imageDataUrl as string).catch(() => null);
        if (img) images.set(d.id, img);
      })
  );
  return { logo, images };
}

/** Render one catalogue page to a canvas at A4 150 dpi (portrait or landscape). */
export function renderCataloguePage(
  cat: Catalogue,
  pageIndex: number,
  designs: Map<string, Design>,
  assets: RenderAssets
): HTMLCanvasElement {
  const { w, h } = pageSize(cat.orientation);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  const t = cat.theme;
  const page = cat.pages[pageIndex];
  const totalPages = cat.pages.length;

  ctx.fillStyle = t.background;
  ctx.fillRect(0, 0, w, h);

  // Header
  const title = cat.headerText || cat.company.name || cat.name;
  let headerH = 0;
  if (cat.headerStyle === "band") {
    headerH = 230;
    ctx.fillStyle = t.primary;
    ctx.fillRect(0, 0, w, headerH);
    const logoW = drawLogoOrNothing(ctx, assets.logo, 60, 35, headerH - 70);
    const tx = 60 + (logoW ? logoW + 40 : 0);
    ctx.fillStyle = t.background === "#111827" ? "#111827" : "#ffffff";
    ctx.font = "700 56px system-ui, sans-serif";
    ctx.fillText(fitText(ctx, title, w - tx - 60), tx, 110);
    if (cat.company.tagline) {
      ctx.font = "400 30px system-ui, sans-serif";
      ctx.fillText(fitText(ctx, cat.company.tagline, w - tx - 60), tx, 165);
    }
  } else if (cat.headerStyle === "line") {
    headerH = 170;
    const logoW = drawLogoOrNothing(ctx, assets.logo, 60, 30, 110);
    const tx = 60 + (logoW ? logoW + 30 : 0);
    ctx.fillStyle = t.primary;
    ctx.font = "700 48px system-ui, sans-serif";
    ctx.fillText(fitText(ctx, title, w - tx - 60), tx, 90);
    if (cat.company.tagline) {
      ctx.fillStyle = t.accent;
      ctx.font = "400 26px system-ui, sans-serif";
      ctx.fillText(fitText(ctx, cat.company.tagline, w - tx - 60), tx, 130);
    }
    ctx.strokeStyle = t.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(60, headerH);
    ctx.lineTo(w - 60, headerH);
    ctx.stroke();
  } else {
    headerH = 150;
    ctx.fillStyle = t.primary;
    ctx.textAlign = "center";
    ctx.font = "600 44px system-ui, sans-serif";
    ctx.fillText(fitText(ctx, title, w - 160), w / 2, 90);
    if (cat.company.tagline) {
      ctx.fillStyle = t.accent;
      ctx.font = "400 26px system-ui, sans-serif";
      ctx.fillText(fitText(ctx, cat.company.tagline, w - 160), w / 2, 130);
    }
    ctx.textAlign = "left";
  }

  // Footer
  const footerH = 130;
  const footerTop = h - footerH;
  ctx.strokeStyle = t.borderColour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, footerTop + 10);
  ctx.lineTo(w - 60, footerTop + 10);
  ctx.stroke();
  ctx.fillStyle = t.text;
  ctx.textAlign = "center";
  ctx.font = "400 24px system-ui, sans-serif";
  const contact = [cat.company.phone, cat.company.email, cat.company.website].filter(Boolean).join("   ·   ");
  const footerLines = [cat.footerText, contact, cat.company.address].filter(Boolean);
  footerLines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(fitText(ctx, line, w - 240), w / 2, footerTop + 50 + i * 30);
  });
  ctx.textAlign = "left";
  if (cat.showPageNumbers) {
    ctx.textAlign = "right";
    ctx.fillText(`${pageIndex + 1} / ${totalPages}`, w - 60, footerTop + 50);
    ctx.textAlign = "left";
  }

  // Border (drawn over background, under content)
  drawBorder(ctx, w, h, cat.borderStyle, t.borderColour);

  // Content grid
  const contentTop = headerH + 50 + (page?.title ? 70 : 0);
  if (page?.title) {
    ctx.fillStyle = t.primary;
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.fillText(fitText(ctx, page.title, w - 160), 70, headerH + 85);
  }
  const contentBottom = footerTop - 40;
  const left = 70;
  const right = w - 70;
  const { cols, rows } = gridFor(cat.layout, cat.orientation);
  const gap = 36;
  const cellW = (right - left - gap * (cols - 1)) / cols;
  const cellH = (contentBottom - contentTop - gap * (rows - 1)) / rows;
  const captionH = 110;

  const ids = (page?.designIds ?? []).slice(0, cols * rows);
  ids.forEach((id, idx) => {
    const d = designs.get(id);
    if (!d) return;
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const x = left + c * (cellW + gap);
    const y = contentTop + r * (cellH + gap);
    // Image frame
    const imgH = cellH - captionH;
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(x, y, cellW, imgH);
    const img = assets.images.get(id);
    if (img) {
      const s = Math.min(cellW / img.width, imgH / img.height);
      const dw = img.width * s;
      const dh = img.height * s;
      ctx.drawImage(img, x + (cellW - dw) / 2, y + (imgH - dh) / 2, dw, dh);
    }
    // Caption
    const capY = y + imgH + 12;
    ctx.fillStyle = t.text;
    ctx.font = "600 28px system-ui, sans-serif";
    ctx.fillText(fitText(ctx, `${d.number}. ${d.name}`, cellW), x, capY + 30);
    // Palette swatches
    const sw = [d.palette.main, d.palette.secondary, d.palette.accent, d.palette.trim, d.palette.plinth];
    sw.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(x + i * 40, capY + 50, 32, 32);
      ctx.strokeStyle = "rgba(0,0,0,0.15)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + i * 40, capY + 50, 32, 32);
    });
  });

  if (ids.length === 0) {
    ctx.fillStyle = t.text;
    ctx.globalAlpha = 0.5;
    ctx.font = "400 30px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Empty page — add designs in the catalogue builder", w / 2, (contentTop + contentBottom) / 2);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
  }

  return canvas;
}

/** Render every page of a catalogue. */
export async function renderAllPages(cat: Catalogue, designs: Design[]): Promise<HTMLCanvasElement[]> {
  const assets = await loadCatalogueAssets(cat, designs);
  const map = new Map(designs.map((d) => [d.id, d]));
  return cat.pages.map((_, i) => renderCataloguePage(cat, i, map, assets));
}

// ---- Exports -------------------------------------------------------------

export type ExportFormat = "pdf" | "jpeg" | "png" | "html" | "json";

export const EXPORT_FORMATS: Array<{ id: ExportFormat; label: string; ext: string; mime: string; shareable: boolean }> = [
  { id: "pdf", label: "PDF document", ext: "pdf", mime: "application/pdf", shareable: true },
  { id: "jpeg", label: "JPEG images", ext: "jpg", mime: "image/jpeg", shareable: true },
  { id: "png", label: "PNG images", ext: "png", mime: "image/png", shareable: true },
  { id: "html", label: "HTML viewer", ext: "html", mime: "text/html", shareable: true },
  { id: "json", label: "Catalogue data (JSON)", ext: "json", mime: "application/json", shareable: true },
];

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode page image."))), type, quality)
  );
}

function safeName(name: string) {
  return name.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase() || "catalogue";
}

/** Build downloadable files for the chosen formats. Credentials and private data are never included. */
export async function buildExportFiles(
  cat: Catalogue,
  designs: Design[],
  formats: ExportFormat[],
  onProgress?: (msg: string) => void
): Promise<File[]> {
  const base = safeName(cat.name);
  const files: File[] = [];
  let pages: HTMLCanvasElement[] | null = null;
  const needPages = formats.some((f) => f !== "json");
  if (needPages) {
    onProgress?.("Rendering pages…");
    pages = await renderAllPages(cat, designs);
  }

  if (formats.includes("png") && pages) {
    for (let i = 0; i < pages.length; i++) {
      onProgress?.(`Encoding PNG ${i + 1}/${pages.length}…`);
      const b = await canvasToBlob(pages[i], "image/png");
      files.push(new File([b], `${base}-page-${i + 1}.png`, { type: "image/png" }));
    }
  }
  if (formats.includes("jpeg") && pages) {
    for (let i = 0; i < pages.length; i++) {
      onProgress?.(`Encoding JPEG ${i + 1}/${pages.length}…`);
      const b = await canvasToBlob(pages[i], "image/jpeg", 0.92);
      files.push(new File([b], `${base}-page-${i + 1}.jpg`, { type: "image/jpeg" }));
    }
  }
  if (formats.includes("pdf") && pages) {
    onProgress?.("Building PDF…");
    const { jsPDF } = await import("jspdf");
    const { w, h } = pageSize(cat.orientation);
    const pdf = new jsPDF({
      orientation: cat.orientation === "landscape" ? "landscape" : "portrait",
      unit: "pt",
      format: [w / 2, h / 2],
      compress: true,
    });
    pages.forEach((c, i) => {
      if (i > 0) pdf.addPage([w / 2, h / 2], cat.orientation === "landscape" ? "l" : "p");
      pdf.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, w / 2, h / 2);
    });
    const blob = pdf.output("blob");
    files.push(new File([blob], `${base}.pdf`, { type: "application/pdf" }));
  }
  if (formats.includes("html") && pages) {
    onProgress?.("Building HTML viewer…");
    const imgs = await Promise.all(pages.map(async (c) => c.toDataURL("image/jpeg", 0.9)));
    const html = [
      "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">",
      `<title>${escapeHtml(cat.name)}</title>`,
      "<style>body{margin:0;background:#0f172a;font-family:system-ui,sans-serif}main{display:flex;flex-direction:column;align-items:center;gap:16px;padding:16px}img{max-width:100%;height:auto;box-shadow:0 4px 16px rgba(0,0,0,.4);background:#fff}</style>",
      "</head><body><main>",
      ...imgs.map((src, i) => `<img alt=\"${escapeHtml(cat.name)} page ${i + 1}\" src=\"${src}\">`),
      "</main></body></html>",
    ].join("");
    files.push(new File([html], `${base}.html`, { type: "text/html" }));
  }
  if (formats.includes("json")) {
    onProgress?.("Building JSON…");
    const data = {
      exportedAt: nowIso(),
      catalogue: { ...cat, logoDataUrl: cat.logoDataUrl ? "[logo omitted]" : null },
      designs: designs
        .filter((d) => cat.pages.some((p) => p.designIds.includes(d.id)))
        .map((d) => ({
          id: d.id,
          number: d.number,
          name: d.name,
          styleCategory: d.styleCategory,
          palette: d.palette,
          coating: d.coating,
          finish: d.finish,
          provider: d.provider,
          model: d.model,
          createdAt: d.createdAt,
        })),
    };
    files.push(new File([JSON.stringify(data, null, 2)], `${base}.json`, { type: "application/json" }));
  }
  return files;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

export function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Android / system share sheet via Web Share API (Level 2 — files). Falls back to download. */
export async function shareFiles(files: File[], title: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (nav.share && nav.canShare && nav.canShare({ files })) {
    try {
      await nav.share({ files, title, text: title });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
      throw err;
    }
  }
  files.forEach(downloadFile);
  return "downloaded";
}
