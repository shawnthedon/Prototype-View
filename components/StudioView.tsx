"use client";

import { useMemo, useState } from "react";
import { Palette, Play, Minus, Plus, ImageOff, Loader2, LayoutGrid, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, CardHeader, Button, Badge, Field, EmptyState, StatusDot, inputCls } from "./ui";
import { ColourPicker } from "./ColourPicker";
import { STYLE_CATEGORIES, COATINGS, FINISHES, VIEW_LABELS, uid, nowIso, type ColourPalette, type Design } from "@/lib/types";
import { buildProviderChain, generateWithProvider, ProviderFailure } from "@/lib/providers";
import { buildPreservationPrompt } from "@/lib/prompt";

export const MIN_IMAGES = 1;
export const MAX_IMAGES = 8;

const DEFAULT_PALETTE: ColourPalette = {
  main: "#F5F1E8",
  secondary: "#D9CBB3",
  accent: "#2F3E46",
  trim: "#FFFFFF",
  plinth: "#4A4A4A",
};

const PALETTE_ROLES: Array<{ key: keyof ColourPalette; label: string }> = [
  { key: "main", label: "Main walls" },
  { key: "secondary", label: "Secondary walls" },
  { key: "accent", label: "Architectural accents" },
  { key: "trim", label: "Trim, columns & surrounds" },
  { key: "plinth", label: "Plinth & lower elevation" },
];

// Config-level failures: retrying the batch would repeat the same error (Spec §5).
const BATCH_STOPPING = new Set(["INVALID_CREDENTIALS", "MISSING_CREDENTIALS", "MISSING_ACCOUNT_ID", "BAD_REQUEST", "ADAPTER_NOT_IMPLEMENTED"]);

export function StudioView({ onGoCatalogue }: { onGoCatalogue: () => void }) {
  const { state, updateDesign, addDesign, logDiagnostic, selectPhoto } = useStore();
  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const photos = state.photos.filter((p) => p.buildingId === state.selectedBuildingId);
  const photo = photos.find((p) => p.id === state.selectedPhotoId) ?? photos[0];

  const [style, setStyle] = useState<string>(STYLE_CATEGORIES[0]);
  const [palette, setPalette] = useState<ColourPalette>(DEFAULT_PALETTE);
  const [coating, setCoating] = useState<string>(COATINGS[0]);
  const [finish, setFinish] = useState<string>(FINISHES[0]);
  const [instructions, setInstructions] = useState("");
  const [count, setCount] = useState(4);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; current: string } | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const chain = useMemo(() => buildProviderChain(state.providers), [state.providers]);
  const existing = state.designs.filter((d) => d.buildingId === building?.id);
  const recent = useMemo(
    () => existing.filter((d) => d.photoId === photo?.id).sort((a, b) => b.number - a.number).slice(0, 8),
    [existing, photo?.id]
  );

  const setCountClamped = (n: number) => setCount(Math.min(MAX_IMAGES, Math.max(MIN_IMAGES, Math.round(n) || MIN_IMAGES)));

  const generate = async () => {
    if (!building || !photo) return;
    if (!photo.generationDataUrl) {
      setRunError("This photograph has no generation copy yet. Prepare it in Photographs first.");
      return;
    }
    if (chain.length === 0) {
      setRunError("No visualisation provider is enabled. Add and enable one in Settings → Visualisation API Manager.");
      return;
    }
    setRunning(true);
    setRunError(null);
    const total = count;
    const baseNumber = existing.length + 1;
    let done = 0;
    let stop: string | null = null;

    for (let i = 0; i < total && !stop; i++) {
      const designId = uid();
      const number = baseNumber + i;
      const name = `Design ${number} — ${style}`;
      setProgress({ done, total, current: name });
      const jobId = `job-${designId}`;
      const design: Design = {
        id: designId,
        buildingId: building.id,
        projectId: building.projectId,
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
        prompt: buildPreservationPrompt({ styleCategory: style, palette, coating, finish, customInstructions: instructions }),
        error: null,
        isFavourite: false,
        isSelected: false,
        createdAt: nowIso(),
        completedAt: null,
      };
      addDesign(design);

      let succeeded = false;
      let lastFailure: ProviderFailure | null = null;
      for (let pIdx = 0; pIdx < chain.length && !succeeded; pIdx++) {
        const provider = chain[pIdx];
        if (pIdx > 0) {
          logDiagnostic({
            projectId: building.projectId, buildingId: building.id, jobId, requestId: "-",
            provider: provider.name, model: provider.model, status: "fallback-started",
            sourceWidth: photo.originalWidth, sourceHeight: photo.originalHeight,
            generationWidth: photo.generationWidth, generationHeight: photo.generationHeight,
            payloadBytes: photo.generationPayloadBytes, durationMs: null, httpStatus: null,
            errorCode: null, retryable: null, message: `Falling back to ${provider.name}`,
          });
        }
        try {
          const res = await generateWithProvider(provider, {
            sourceDataUrl: photo.generationDataUrl,
            styleCategory: style,
            palette,
            coating,
            finish,
            customInstructions: instructions,
            seed: designId,
          });
          updateDesign(designId, {
            status: "completed",
            imageDataUrl: res.imageDataUrl,
            provider: res.provider,
            model: res.model,
            completedAt: nowIso(),
          });
          logDiagnostic({
            projectId: building.projectId, buildingId: building.id, jobId, requestId: res.requestId,
            provider: res.provider, model: res.model, status: "completed",
            sourceWidth: photo.originalWidth, sourceHeight: photo.originalHeight,
            generationWidth: photo.generationWidth, generationHeight: photo.generationHeight,
            payloadBytes: photo.generationPayloadBytes, durationMs: res.durationMs, httpStatus: res.httpStatus,
            errorCode: null, retryable: null, message: "Design saved",
          });
          succeeded = true;
        } catch (err) {
          const f = err instanceof ProviderFailure ? err : new ProviderFailure({ message: "Unexpected error.", httpStatus: null, errorCode: "UNKNOWN", retryable: false });
          lastFailure = f;
          logDiagnostic({
            projectId: building.projectId, buildingId: building.id, jobId, requestId: "-",
            provider: provider.name, model: provider.model, status: "failed",
            sourceWidth: photo.originalWidth, sourceHeight: photo.originalHeight,
            generationWidth: photo.generationWidth, generationHeight: photo.generationHeight,
            payloadBytes: photo.generationPayloadBytes, durationMs: null, httpStatus: f.httpStatus,
            errorCode: f.errorCode, retryable: f.retryable, message: f.message,
          });
          if (!f.retryable) break; // Non-retryable: report, do not try other providers
        }
      }

      if (!succeeded && lastFailure) {
        updateDesign(designId, { status: "failed", error: lastFailure.message, completedAt: nowIso() });
        if (BATCH_STOPPING.has(lastFailure.errorCode)) stop = lastFailure.message;
      }
      done++;
      setProgress({ done, total, current: name });
    }

    setRunning(false);
    setProgress(null);
    if (stop) setRunError(`Batch stopped: ${stop}`);
  };

  if (!building) {
    return (
      <Card>
        <EmptyState icon={<Palette size={22} />} title="No building selected" hint="Select or create a project and building first." />
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Source & brief */}
      <div className="space-y-4">
        <Card>
          <CardHeader title="Source photograph" subtitle={`Building ${building.number} — ${building.name}`} />
          <div className="p-4 sm:p-5">
            {photos.length === 0 ? (
              <EmptyState icon={<ImageOff size={22} />} title="No photographs" hint="Upload a building photograph first." />
            ) : (
              <>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {photos.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => selectPhoto(p.id)}
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 ${
                        p.id === photo?.id ? "border-brand-600" : "border-transparent"
                      }`}
                      aria-label={`Use ${VIEW_LABELS[p.view]}`}
                    >
                      <img src={p.originalDataUrl} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
                {photo && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <StatusDot status={photo.status} />
                    {VIEW_LABELS[photo.view]} · {photo.generationDataUrl ? "generation copy ready" : "generation copy missing"}
                  </div>
                )}
              </>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Design brief" subtitle="Applies to every image in this batch" />
          <div className="space-y-4 p-4 sm:p-5">
            <Field label="Design direction">
              <select className={inputCls} value={style} onChange={(e) => setStyle(e.target.value)}>
                {STYLE_CATEGORIES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">Colour palette</p>
              <div className="space-y-2">
                {PALETTE_ROLES.map((r) => (
                  <ColourPicker
                    key={r.key}
                    label={r.label}
                    value={palette[r.key]}
                    onChange={(hex) => setPalette({ ...palette, [r.key]: hex })}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Coating">
                <select className={inputCls} value={coating} onChange={(e) => setCoating(e.target.value)}>
                  {COATINGS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Finish">
                <select className={inputCls} value={finish} onChange={(e) => setFinish(e.target.value)}>
                  {FINISHES.map((f) => <option key={f}>{f}</option>)}
                </select>
              </Field>
            </div>

            <Field label="Custom instructions (optional)">
              <textarea
                className={`${inputCls} min-h-[84px]`}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Keep the roof unchanged. Use charcoal on the columns."
              />
            </Field>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">
                Number of images to generate ({MIN_IMAGES}–{MAX_IMAGES})
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCountClamped(count - 1)}
                  disabled={count <= MIN_IMAGES || running}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 disabled:opacity-40 dark:bg-slate-800"
                  aria-label="Fewer images"
                >
                  <Minus size={18} />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={MIN_IMAGES}
                  max={MAX_IMAGES}
                  value={count}
                  onChange={(e) => setCountClamped(Number(e.target.value))}
                  className={`${inputCls} h-11 w-20 text-center text-base font-semibold`}
                  aria-label="Number of images"
                />
                <button
                  type="button"
                  onClick={() => setCountClamped(count + 1)}
                  disabled={count >= MAX_IMAGES || running}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 disabled:opacity-40 dark:bg-slate-800"
                  aria-label="More images"
                >
                  <Plus size={18} />
                </button>
                <input
                  type="range"
                  min={MIN_IMAGES}
                  max={MAX_IMAGES}
                  step={1}
                  value={count}
                  onChange={(e) => setCountClamped(Number(e.target.value))}
                  className="ml-1 h-2 flex-1 accent-brand-600"
                  aria-label="Images slider"
                />
              </div>
            </div>

            {chain.length === 0 && (
              <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                No provider is enabled. Configure one in Settings → Visualisation API Manager.
              </div>
            )}
            {runError && (
              <div className="flex gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-800 dark:bg-red-900/30 dark:text-red-200">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                {runError}
              </div>
            )}

            <Button onClick={generate} disabled={running || !photo} className="w-full">
              {running ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
              {running ? "Generating…" : `Generate ${count} image${count === 1 ? "" : "s"}`}
            </Button>
            {progress && (
              <div aria-live="polite">
                <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="truncate pr-2">{progress.current}</span>
                  <span>{progress.done}/{progress.total}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className="h-full bg-brand-600 transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Results */}
      <div className="space-y-4">
        <Card>
          <CardHeader
            title="Latest results"
            subtitle={photo ? `From ${VIEW_LABELS[photo.view]}` : "Select a photograph"}
            action={
              <Button variant="secondary" onClick={onGoCatalogue} className="!min-h-[40px]">
                <LayoutGrid size={16} /> Catalogue
              </Button>
            }
          />
          <div className="p-4 sm:p-5">
            {recent.length === 0 ? (
              <EmptyState
                icon={<Palette size={22} />}
                title="No generated images yet"
                hint="Choose a palette and number of images, then generate. Results appear here and in the catalogue."
              />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {recent.map((d) => (
                  <div key={d.id} className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="flex aspect-square items-center justify-center bg-slate-100 dark:bg-slate-800">
                      {d.imageDataUrl ? (
                        <img src={d.imageDataUrl} alt={d.name} className="h-full w-full object-contain" />
                      ) : d.status === "failed" ? (
                        <AlertTriangle className="text-red-500" />
                      ) : (
                        <Loader2 className="animate-spin text-slate-400" />
                      )}
                    </div>
                    <div className="space-y-1 p-2">
                      <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{d.name}</p>
                      <div className="flex items-center gap-1.5">
                        <StatusDot status={d.status} />
                        <span className="text-[11px] capitalize text-slate-500 dark:text-slate-400">{d.status}</span>
                        <Badge tone="slate">{d.provider}</Badge>
                      </div>
                      {d.error && <p className="line-clamp-3 text-[11px] text-red-600 dark:text-red-400">{d.error}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
