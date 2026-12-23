"use client";

import { useMemo, useState } from "react";
import { Sparkles, Play, Camera, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { uid, nowIso, STYLE_CATEGORIES, COATINGS, FINISHES, type ColourPalette, type Design } from "@/lib/types";
import { buildProviderChain, generateWithProvider, ProviderFailure } from "@/lib/providers";
import { VIEW_LABELS } from "@/lib/types";
import { formatBytes } from "@/lib/imagePrep";
import { Card, CardHeader, Button, Badge, EmptyState, Field, inputCls } from "./ui";

export const PALETTE_PRESETS: Array<{ name: string; palette: ColourPalette }> = [
  { name: "Alabaster & Charcoal", palette: { main: "#F2EDE4", secondary: "#D9D2C4", accent: "#2B2B2B", trim: "#FFFFFF", plinth: "#5A5A5A" } },
  { name: "Sahara Sand & Terracotta", palette: { main: "#E8DCC8", secondary: "#C9A87C", accent: "#A0522D", trim: "#F5F0E6", plinth: "#6B4A3A" } },
  { name: "Ocean Teal & White", palette: { main: "#E6F2F2", secondary: "#7FB3B0", accent: "#0F4C5C", trim: "#FFFFFF", plinth: "#3A6B6B" } },
  { name: "Forest & Cream", palette: { main: "#F0EBDD", secondary: "#8A9A7B", accent: "#2D4A2B", trim: "#FAF7EE", plinth: "#4A5A44" } },
  { name: "Royal Navy & Gold", palette: { main: "#E8EAF0", secondary: "#3A4A7A", accent: "#C9A227", trim: "#FFFFFF", plinth: "#1F2A4A" } },
  { name: "Sunset Clay & Sand", palette: { main: "#F3E2D3", secondary: "#D98E6A", accent: "#8C4A2F", trim: "#FFF6EC", plinth: "#5A3A2E" } },
  { name: "Slate & Stone", palette: { main: "#E4E4E0", secondary: "#9A9A92", accent: "#3C3C38", trim: "#F5F5F2", plinth: "#555550" } },
  { name: "Emerald & Brass", palette: { main: "#EAF0E6", secondary: "#5A8A6A", accent: "#1F4A3A", trim: "#FFFFFF", plinth: "#2E4A3A" } },
  { name: "Blush & Taupe", palette: { main: "#F5E8E0", secondary: "#C9A99A", accent: "#7A5A4A", trim: "#FFF8F2", plinth: "#6B5548" } },
  { name: "Midnight & Silver", palette: { main: "#E2E6EC", secondary: "#6A7A9A", accent: "#1A2233", trim: "#FFFFFF", plinth: "#3A4455" } },
  { name: "Ochre & Earth", palette: { main: "#F0E6D2", secondary: "#C9A86A", accent: "#7A5A2A", trim: "#FAF3E0", plinth: "#5A4A2E" } },
  { name: "Lavender Mist", palette: { main: "#EDE8F2", secondary: "#B8A8C9", accent: "#4A3A6A", trim: "#FFFFFF", plinth: "#5A4A7A" } },
];

const DESIGN_NAMES = [
  "Concept A", "Concept B", "Concept C", "Concept D", "Concept E", "Concept F",
  "Concept G", "Concept H", "Concept I", "Concept J", "Concept K", "Concept L",
];

export function StudioView({ onGoCatalogue }: { onGoCatalogue: () => void }) {
  const { state, addDesign, updateDesign, logDiagnostic, selectPhoto } = useStore();
  const [style, setStyle] = useState<string>("Modern minimalist");
  const [paletteName, setPaletteName] = useState<string>(PALETTE_PRESETS[0].name);
  const [palette, setPalette] = useState<ColourPalette>(PALETTE_PRESETS[0].palette);
  const [coating, setCoating] = useState<string>(COATINGS[0]);
  const [finish, setFinish] = useState<string>(FINISHES[1]);
  const [instructions, setInstructions] = useState("");
  const [count, setCount] = useState<number>(12);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; current: string } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const photos = state.photos.filter((p) => p.buildingId === state.selectedBuildingId);
  const photo = state.photos.find((p) => p.id === state.selectedPhotoId) ?? photos[0];
  const chain = useMemo(() => buildProviderChain(state.providers), [state.providers]);
  const existingCount = state.designs.filter((d) => d.buildingId === state.selectedBuildingId).length;

  const applyPreset = (name: string) => {
    setPaletteName(name);
    const found = PALETTE_PRESETS.find((p) => p.name === name);
    if (found) setPalette(found.palette);
  };

  const runGeneration = async () => {
    if (!building || !photo || !photo.generationDataUrl || !state.selectedProjectId) return;
    if (chain.length === 0) {
      setRunError("No provider is enabled. Enable one in Settings → Visualisation API Manager.");
      return;
    }
    setRunning(true);
    setRunError(null);
    const total = count;
    setProgress({ done: 0, total, current: "Starting…" });

    const baseNumber = existingCount + 1;
    let done = 0;

    for (let i = 0; i < total; i++) {
      const designId = uid();
      const number = baseNumber + i;
      const name = `${DESIGN_NAMES[(number - 1) % 12]} — ${style}`;
      const seed = `${photo.id}-${designId}`;
      setProgress({ done, total, current: name });

      const design: Design = {
        id: designId,
        buildingId: building.id,
        projectId: state.selectedProjectId,
        photoId: photo.id,
        number,
        name,
        styleCategory: style,
        customInstructions: instructions,
        palette,
        coating,
        finish,
        provider: chain[0].name,
        model: chain[0].model,
        status: "generating",
        imageDataUrl: null,
        prompt: "",
        error: null,
        isFavourite: false,
        isSelected: false,
        createdAt: nowIso(),
        completedAt: null,
      };
      addDesign(design);

      let lastError: ProviderFailure | null = null;
      let succeeded = false;

      for (const provider of chain) {
        try {
          const result = await generateWithProvider(provider, {
            sourceDataUrl: photo.generationDataUrl,
            styleCategory: style,
            palette,
            coating,
            finish,
            customInstructions: instructions,
            seed,
          });
          updateDesign(designId, {
            status: "completed",
            imageDataUrl: result.imageDataUrl,
            provider: result.provider,
            model: result.model,
            completedAt: nowIso(),
            error: null,
          });
          logDiagnostic({
            projectId: state.selectedProjectId,
            buildingId: building.id,
            jobId: designId,
            requestId: result.requestId,
            provider: result.provider,
            model: result.model,
            status: "Generation completed",
            sourceWidth: photo.originalWidth,
            sourceHeight: photo.originalHeight,
            generationWidth: photo.generationWidth,
            generationHeight: photo.generationHeight,
            payloadBytes: photo.generationPayloadBytes,
            durationMs: result.durationMs,
            httpStatus: result.httpStatus,
            errorCode: null,
            retryable: null,
            message: `Design ${number} completed via ${result.provider}`,
          });
          succeeded = true;
          break;
        } catch (err) {
          const failure = err instanceof ProviderFailure
            ? err
            : new ProviderFailure({ message: err instanceof Error ? err.message : "Unknown error", httpStatus: null, errorCode: "UNKNOWN", retryable: false });
          lastError = failure;
          logDiagnostic({
            projectId: state.selectedProjectId,
            buildingId: building.id,
            jobId: designId,
            requestId: `attempt-${provider.id}`,
            provider: provider.name,
            model: provider.model,
            status: failure.retryable ? "Fallback started" : "Generation failed",
            sourceWidth: photo.originalWidth,
            sourceHeight: photo.originalHeight,
            generationWidth: photo.generationWidth,
            generationHeight: photo.generationHeight,
            payloadBytes: photo.generationPayloadBytes,
            durationMs: null,
            httpStatus: failure.httpStatus,
            errorCode: failure.errorCode,
            retryable: failure.retryable,
            message: failure.message,
          });
          if (!failure.retryable) break; // non-retryable: report clearly, don't hammer fallbacks (Spec §5)
        }
      }

      if (!succeeded) {
        updateDesign(designId, {
          status: "failed",
          error: lastError?.message ?? "Generation failed",
        });
      }

      done += 1;
      setProgress({ done, total, current: name });
    }

    setProgress(null);
    setRunning(false);
  };

  if (!building) {
    return (
      <Card>
        <EmptyState icon={<Sparkles size={22} />} title="No building selected" hint="Select a building, then add photographs before generating designs." />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Controls */}
        <Card className="lg:col-span-2">
          <CardHeader title="Design brief" subtitle={`Building ${building.number} — ${building.name}`} />
          <div className="space-y-3 p-4 sm:p-5">
            <Field label="Source photograph">
              <select
                className={inputCls}
                value={photo?.id ?? ""}
                onChange={(e) => {
                  if (e.target.value) selectPhoto(e.target.value);
                }}
                disabled={photos.length <= 1}
              >
                {photos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {VIEW_LABELS[p.view]} — {p.label}
                  </option>
                ))}
              </select>
              {photo && (
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Generation copy {photo.generationWidth}×{photo.generationHeight} · {formatBytes(photo.generationPayloadBytes)} (original {photo.originalWidth}×{photo.originalHeight} preserved)
                </p>
              )}
            </Field>

            <Field label="Design style (12 categories)">
              <select className={inputCls} value={style} onChange={(e) => setStyle(e.target.value)}>
                {STYLE_CATEGORIES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>

            <Field label="Colour palette">
              <select className={inputCls} value={paletteName} onChange={(e) => applyPreset(e.target.value)}>
                {PALETTE_PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>{p.name}</option>
                ))}
                <option value="custom">Custom palette…</option>
              </select>
            </Field>
            <div className="grid grid-cols-5 gap-2">
              {(Object.keys(palette) as Array<keyof ColourPalette>).map((key) => (
                <label key={key} className="text-center">
                  <span className="mb-1 block text-[10px] capitalize text-slate-500 dark:text-slate-400">{key}</span>
                  <input
                    type="color"
                    value={palette[key]}
                    onChange={(e) => { setPalette({ ...palette, [key]: e.target.value }); setPaletteName("custom"); }}
                    className="h-10 w-full cursor-pointer rounded-lg border border-slate-200 dark:border-slate-700"
                  />
                </label>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Coating">
                <select className={inputCls} value={coating} onChange={(e) => setCoating(e.target.value)}>
                  {COATINGS.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Finish">
                <select className={inputCls} value={finish} onChange={(e) => setFinish(e.target.value)}>
                  {FINISHES.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </Field>
            </div>

            <Field label="Custom instructions (optional)">
              <textarea
                className={inputCls}
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Change the main wall to cream, use charcoal grey on the columns, keep the roof unchanged…"
              />
            </Field>

            <Field label="Alternatives to generate">
              <div className="grid grid-cols-3 gap-2">
                {[1, 4, 12].map((n) => (
                  <button
                    key={n}
                    onClick={() => setCount(n)}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium ${count === n ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200"}`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Commercial target: 12 designs per building. Generation runs sequentially to respect provider limits.
              </p>
            </Field>

            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
              <p className="font-medium text-slate-800 dark:text-slate-100">Provider chain</p>
              {chain.length === 0 ? (
                <p className="mt-1 text-amber-700 dark:text-amber-300">No provider enabled — enable one in Settings.</p>
              ) : (
                <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                  {chain.map((p) => (
                    <li key={p.id}>{p.name} <span className="text-slate-400">({p.model})</span></li>
                  ))}
                </ol>
              )}
            </div>

            <Button onClick={runGeneration} disabled={running || !photo || photos.length === 0} className="w-full">
              <Play size={16} /> {running ? "Generating…" : `Generate ${count} alternative${count === 1 ? "" : "s"}`}
            </Button>

            {progress && (
              <div className="rounded-xl bg-brand-50 p-3 dark:bg-brand-950/30">
                <div className="mb-1.5 flex justify-between text-xs text-slate-700 dark:text-slate-200">
                  <span>{progress.current}</span>
                  <span>{progress.done}/{progress.total}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full bg-brand-600 transition-all"
                    style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }}
                  />
                </div>
              </div>
            )}
            {runError && (
              <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {runError}
              </p>
            )}
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Architecture is preserved: shape, floors, windows, doors, roof, balconies and columns stay unchanged — only finishes are redesigned.
            </p>
          </div>
        </Card>

        {/* Preview */}
        <Card className="lg:col-span-3">
          <CardHeader
            title="Source preview"
            subtitle={photo ? `${VIEW_LABELS[photo.view]} · ${photo.label}` : "No photo"}
            action={
              <Button variant="secondary" onClick={onGoCatalogue} disabled={existingCount === 0}>
                View catalogue ({existingCount})
              </Button>
            }
          />
          <div className="p-4 sm:p-5">
            {photo ? (
              <div className="space-y-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.originalDataUrl} alt={photo.label} className="max-h-[420px] w-full rounded-xl object-cover" />
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge tone="blue"><Camera size={12} /> Original preserved</Badge>
                  <Badge tone="slate">Generation copy ≤300×300</Badge>
                  <Badge tone="slate">{formatBytes(photo.generationPayloadBytes)} payload</Badge>
                </div>
                <div className="flex items-start gap-2 rounded-xl bg-green-50 px-3 py-2 text-xs text-green-800 dark:bg-green-950/30 dark:text-green-300">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                  Ready for generation. Successful designs are saved individually — a failed design never wipes the catalogue.
                </div>
              </div>
            ) : (
              <EmptyState icon={<Camera size={22} />} title="No source photograph" hint="Add photographs in the Photographs section first." />
            )}
            {photos.length === 0 && (
              <p className="mt-3 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
                <XCircle size={14} className="mt-0.5 shrink-0" /> Upload at least one photo of this building to enable generation.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
