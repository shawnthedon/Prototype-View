"use client";

import { useMemo, useState } from "react";
import {
  LayoutGrid, Heart, Check, Trash2, RefreshCw, GitCompareArrows,
  ZoomIn, Copy, X, Loader2, AlertCircle,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { uid, nowIso, type Design } from "@/lib/types";
import { buildProviderChain, generateWithProvider, ProviderFailure } from "@/lib/providers";
import { Card, CardHeader, Button, Badge, EmptyState, Modal, ColourSwatch } from "./ui";

export function CatalogueView({ onGoStudio }: { onGoStudio: () => void }) {
  const { state, updateDesign, deleteDesign, addDesign, logDiagnostic } = useStore();
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [zoomId, setZoomId] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "favourites" | "selected">("all");

  const designs = useMemo(
    () =>
      state.designs
        .filter((d) => d.buildingId === state.selectedBuildingId)
        .sort((a, b) => a.number - b.number),
    [state.designs, state.selectedBuildingId]
  );

  const visible = designs.filter((d) =>
    filter === "all" ? true : filter === "favourites" ? d.isFavourite : d.isSelected
  );

  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const zoomDesign = designs.find((d) => d.id === zoomId);
  const compareDesigns = compareIds
    .map((id) => designs.find((d) => d.id === id))
    .filter((d): d is Design => Boolean(d));

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 2 ? [prev[1], id] : [...prev, id]
    );
  };

  const selectPreferred = (id: string) => {
    designs.forEach((d) => updateDesign(d.id, { isSelected: d.id === id }));
    logDiagnostic({
      projectId: state.selectedProjectId,
      buildingId: state.selectedBuildingId,
      jobId: id,
      requestId: `select-${id}`,
      provider: "local",
      model: "catalogue",
      status: "Design saved",
      sourceWidth: null, sourceHeight: null, generationWidth: null, generationHeight: null,
      payloadBytes: null, durationMs: null, httpStatus: null, errorCode: null, retryable: null,
      message: `Preferred design selected (ready for quotation)`,
    });
  };

  const regenerate = async (design: Design) => {
    const photo = state.photos.find((p) => p.id === design.photoId);
    if (!photo?.generationDataUrl) return;
    const chain = buildProviderChain(state.providers);
    if (chain.length === 0) return;
    setRegenerating(design.id);
    updateDesign(design.id, { status: "generating", error: null });
    let lastError: ProviderFailure | null = null;
    let ok = false;
    for (const provider of chain) {
      try {
        const result = await generateWithProvider(provider, {
          sourceDataUrl: photo.generationDataUrl,
          styleCategory: design.styleCategory,
          palette: design.palette,
          coating: design.coating,
          finish: design.finish,
          customInstructions: design.customInstructions,
          seed: `${photo.id}-${design.id}-${Date.now()}`,
        });
        updateDesign(design.id, {
          status: "completed",
          imageDataUrl: result.imageDataUrl,
          provider: result.provider,
          model: result.model,
          completedAt: nowIso(),
          error: null,
        });
        logDiagnostic({
          projectId: state.selectedProjectId, buildingId: design.buildingId, jobId: design.id,
          requestId: result.requestId, provider: result.provider, model: result.model,
          status: "Generation completed", sourceWidth: photo.originalWidth, sourceHeight: photo.originalHeight,
          generationWidth: photo.generationWidth, generationHeight: photo.generationHeight,
          payloadBytes: photo.generationPayloadBytes, durationMs: result.durationMs,
          httpStatus: result.httpStatus, errorCode: null, retryable: null,
          message: `Design ${design.number} regenerated`,
        });
        ok = true;
        break;
      } catch (err) {
        lastError = err instanceof ProviderFailure ? err : new ProviderFailure({ message: err instanceof Error ? err.message : "Unknown", httpStatus: null, errorCode: "UNKNOWN", retryable: false });
        if (!lastError.retryable) break;
      }
    }
    if (!ok) updateDesign(design.id, { status: "failed", error: lastError?.message ?? "Regeneration failed" });
    setRegenerating(null);
  };

  const createVariation = (design: Design) => {
    const maxNumber = designs.reduce((m, d) => Math.max(m, d.number), 0);
    const variation: Design = {
      ...design,
      id: uid(),
      number: maxNumber + 1,
      name: `${design.name} (variation)`,
      status: "queued",
      imageDataUrl: null,
      error: null,
      isFavourite: false,
      isSelected: false,
      createdAt: nowIso(),
      completedAt: null,
    };
    addDesign(variation);
    // auto-regenerate the variation
    setTimeout(() => regenerate(variation), 50);
  };

  if (!building) {
    return (
      <Card>
        <EmptyState icon={<LayoutGrid size={22} />} title="No building selected" hint="Select a building to view its design catalogue." />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={`Design catalogue — Building ${building.number}`}
          subtitle={`${designs.length} design${designs.length === 1 ? "" : "s"} · target 12 per building · successful designs are never lost when another fails`}
          action={
            <div className="flex gap-1.5">
              {(["all", "favourites", "selected"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${filter === f ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}
                >
                  {f}
                </button>
              ))}
            </div>
          }
        />
        {visible.length === 0 ? (
          <EmptyState
            icon={<LayoutGrid size={22} />}
            title={designs.length === 0 ? "No designs yet" : "No designs in this filter"}
            hint={designs.length === 0 ? "Generate alternatives in the Design Studio. Each design is saved individually with its palette, coating, provider and prompt." : "Try a different filter."}
            action={designs.length === 0 ? <Button onClick={onGoStudio}>Open Design Studio</Button> : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
            {visible.map((d) => (
              <div
                key={d.id}
                className={`overflow-hidden rounded-2xl border-2 bg-white dark:bg-slate-900 ${d.isSelected ? "border-green-500" : "border-slate-200 dark:border-slate-800"}`}
              >
                <div className="relative">
                  {d.imageDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.imageDataUrl} alt={d.name} className="aspect-[4/3] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-slate-100 text-slate-400 dark:bg-slate-800">
                      {d.status === "generating" || regenerating === d.id ? (
                        <Loader2 size={28} className="animate-spin" />
                      ) : d.status === "failed" ? (
                        <AlertCircle size={28} className="text-red-400" />
                      ) : (
                        <LayoutGrid size={28} />
                      )}
                      <span className="text-xs capitalize">{d.status}</span>
                    </div>
                  )}
                  <div className="absolute left-2 top-2 flex gap-1">
                    <Badge tone="slate">#{d.number}</Badge>
                    {d.isSelected && <Badge tone="green"><Check size={11} /> Preferred</Badge>}
                  </div>
                  <button
                    onClick={() => updateDesign(d.id, { isFavourite: !d.isFavourite })}
                    className={`absolute right-2 top-2 rounded-full p-2 ${d.isFavourite ? "bg-red-500 text-white" : "bg-white/90 text-slate-500"}`}
                    aria-label="Favourite"
                  >
                    <Heart size={15} fill={d.isFavourite ? "currentColor" : "none"} />
                  </button>
                </div>
                <div className="space-y-2 p-3">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{d.name}</p>
                  <div className="flex flex-wrap gap-1">
                    <Badge tone="blue">{d.styleCategory}</Badge>
                    <Badge tone="slate">{d.finish}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    <ColourSwatch colour={d.palette.main} label="Main" />
                    <ColourSwatch colour={d.palette.accent} label="Accent" />
                    <ColourSwatch colour={d.palette.plinth} label="Plinth" />
                  </div>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {d.provider} · {d.model}
                  </p>
                  {d.error && (
                    <p className="rounded-lg bg-red-50 px-2 py-1.5 text-[11px] text-red-700 dark:bg-red-950/30 dark:text-red-300">{d.error}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Button variant="secondary" onClick={() => selectPreferred(d.id)} disabled={!d.imageDataUrl} className="min-h-[36px] px-3 text-xs">
                      <Check size={14} /> Select
                    </Button>
                    <Button variant="secondary" onClick={() => toggleCompare(d.id)} className="min-h-[36px] px-3 text-xs">
                      <GitCompareArrows size={14} /> Compare
                    </Button>
                    <Button variant="secondary" onClick={() => setZoomId(d.id)} disabled={!d.imageDataUrl} className="min-h-[36px] px-3 text-xs">
                      <ZoomIn size={14} /> Zoom
                    </Button>
                    <Button variant="secondary" onClick={() => regenerate(d)} disabled={regenerating === d.id} className="min-h-[36px] px-3 text-xs">
                      <RefreshCw size={14} /> Regenerate
                    </Button>
                    <Button variant="secondary" onClick={() => createVariation(d)} className="min-h-[36px] px-3 text-xs">
                      <Copy size={14} /> Variation
                    </Button>
                    <Button
                      variant="danger"
                      onClick={() => { if (confirm(`Delete design #${d.number}?`)) deleteDesign(d.id); }}
                      className="min-h-[36px] px-3 text-xs"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Compare tray */}
      {compareDesigns.length > 0 && (
        <Card>
          <CardHeader
            title="Side-by-side comparison"
            subtitle="Select up to 2 designs with Compare"
            action={<Button variant="secondary" onClick={() => setCompareIds([])}><X size={14} /> Clear</Button>}
          />
          <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
            {compareDesigns.map((d) => (
              <div key={d.id}>
                {d.imageDataUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={d.imageDataUrl} alt={d.name} className="w-full rounded-xl object-cover" />
                )}
                <p className="mt-2 text-sm font-medium text-slate-900 dark:text-white">#{d.number} — {d.name}</p>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                  <ColourSwatch colour={d.palette.main} label="Main" />
                  <ColourSwatch colour={d.palette.secondary} label="Secondary" />
                  <ColourSwatch colour={d.palette.accent} label="Accent" />
                  <ColourSwatch colour={d.palette.trim} label="Trim" />
                  <ColourSwatch colour={d.palette.plinth} label="Plinth" />
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{d.coating} · {d.finish}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={Boolean(zoomDesign)} onClose={() => setZoomId(null)} title={zoomDesign ? `#${zoomDesign.number} — ${zoomDesign.name}` : ""}>
        {zoomDesign?.imageDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={zoomDesign.imageDataUrl} alt={zoomDesign.name} className="w-full rounded-xl" />
        )}
        {zoomDesign && (
          <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            <p><span className="font-medium">Style:</span> {zoomDesign.styleCategory} · <span className="font-medium">Coating:</span> {zoomDesign.coating} · <span className="font-medium">Finish:</span> {zoomDesign.finish}</p>
            <p><span className="font-medium">Provider:</span> {zoomDesign.provider} ({zoomDesign.model})</p>
            <p><span className="font-medium">Prompt:</span> {zoomDesign.prompt || "Preservation-first prompt (see Studio)"}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
