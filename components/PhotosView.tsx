"use client";

import { useRef, useState } from "react";
import { Camera, Upload, RotateCw, Trash2, Check, Image as ImageIcon, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { uid, nowIso, VIEW_LABELS, type ViewType } from "@/lib/types";
import {
  readFileAsDataUrl,
  validateImageFile,
  prepareGenerationImage,
  rotateImageDataUrl,
  formatBytes,
  GEN_MAX_WIDTH,
  GEN_MAX_HEIGHT,
  GEN_MAX_PAYLOAD_BYTES,
} from "@/lib/imagePrep";
import { Card, CardHeader, Button, Badge, EmptyState, Field, inputCls, StatusDot } from "./ui";

export function PhotosView({ onGoStudio }: { onGoStudio: () => void }) {
  const { state, addPhoto, updatePhoto, deletePhoto, selectPhoto, logDiagnostic } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<ViewType>("front");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const photos = state.photos.filter((p) => p.buildingId === state.selectedBuildingId);
  const selected = state.photos.find((p) => p.id === state.selectedPhotoId);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || !building || !state.selectedProjectId) return;
    setBusy(true);
    setError(null);
    for (const file of Array.from(files)) {
      const err = validateImageFile(file);
      if (err) {
        setError(err);
        continue;
      }
      try {
        const originalDataUrl = await readFileAsDataUrl(file);
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.onload = () => resolve(i);
          i.onerror = () => reject(new Error("Could not decode image"));
          i.src = originalDataUrl;
        });
        const gen = await prepareGenerationImage(originalDataUrl);
        const id = uid();
        addPhoto({
          id,
          buildingId: building.id,
          projectId: state.selectedProjectId,
          view,
          label: label.trim() || `${VIEW_LABELS[view]} — ${file.name}`,
          originalDataUrl,
          originalName: file.name,
          originalSizeBytes: file.size,
          originalWidth: img.width,
          originalHeight: img.height,
          generationDataUrl: gen.dataUrl,
          generationWidth: gen.width,
          generationHeight: gen.height,
          generationPayloadBytes: gen.payloadBytes,
          rotation: 0,
          status: "ready",
          createdAt: nowIso(),
        });
        logDiagnostic({
          projectId: state.selectedProjectId,
          buildingId: building.id,
          jobId: id,
          requestId: `photo-${id}`,
          provider: "local",
          model: "image-prep",
          status: "Generation image prepared",
          sourceWidth: img.width,
          sourceHeight: img.height,
          generationWidth: gen.width,
          generationHeight: gen.height,
          payloadBytes: gen.payloadBytes,
          durationMs: null,
          httpStatus: null,
          errorCode: null,
          retryable: null,
          message: `Original preserved (${img.width}×${img.height}); generation copy ${gen.width}×${gen.height}, ${formatBytes(gen.payloadBytes)}`,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed");
      }
    }
    setBusy(false);
    setLabel("");
  };

  const rotateSelected = async () => {
    if (!selected) return;
    const next = ((selected.rotation + 90) % 360) as 0 | 90 | 180 | 270;
    const rotated = await rotateImageDataUrl(selected.originalDataUrl, next);
    const gen = await prepareGenerationImage(rotated);
    updatePhoto(selected.id, {
      originalDataUrl: rotated,
      rotation: next,
      generationDataUrl: gen.dataUrl,
      generationWidth: gen.width,
      generationHeight: gen.height,
      generationPayloadBytes: gen.payloadBytes,
    });
  };

  if (!building) {
    return (
      <Card>
        <EmptyState
          icon={<Camera size={22} />}
          title="No building selected"
          hint="Select a building in Projects → Buildings to add photographs. Each photo is permanently scoped to its building."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Upload panel */}
      <Card>
        <CardHeader
          title={`Photographs — Building ${building.number}: ${building.name}`}
          subtitle={`Originals preserved unchanged · generation copies capped at ${GEN_MAX_WIDTH}×${GEN_MAX_HEIGHT}, ≤${Math.round(GEN_MAX_PAYLOAD_BYTES / 1024)} KB (Spec §3C, §6)`}
        />
        <div className="space-y-3 px-4 py-4 sm:px-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="View type">
              <select className={inputCls} value={view} onChange={(e) => setView(e.target.value as ViewType)}>
                {Object.entries(VIEW_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Label (optional)">
              <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Front elevation — morning light" />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => fileRef.current?.click()} disabled={busy}>
              <Upload size={16} /> Upload from gallery
            </Button>
            <Button variant="secondary" onClick={() => cameraRef.current?.click()} disabled={busy}>
              <Camera size={16} /> Capture with camera
            </Button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
            {busy && <span className="self-center text-xs text-slate-500">Preparing generation copies…</span>}
          </div>
          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">{error}</p>}
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" />
            The original photograph is never overwritten. A separate compressed generation copy is created for AI processing and remains available for evidence, geometry work and reprocessing.
          </p>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Photo list */}
        <Card className="lg:col-span-3">
          <CardHeader title={`Captured views (${photos.length})`} subtitle="Tap a photo to review it before generation" />
          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-5">
            {photos.map((p) => {
              const active = p.id === state.selectedPhotoId;
              return (
                <button
                  key={p.id}
                  onClick={() => selectPhoto(p.id)}
                  className={`group overflow-hidden rounded-xl border-2 text-left transition-colors ${active ? "border-brand-500" : "border-transparent hover:border-slate-200 dark:hover:border-slate-700"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.originalDataUrl} alt={p.label} className="aspect-[4/3] w-full object-cover" />
                  <div className="bg-white p-2 dark:bg-slate-900">
                    <p className="truncate text-xs font-medium text-slate-800 dark:text-slate-100">{VIEW_LABELS[p.view]}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{p.label}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <StatusDot status={p.status} />
                      <span className="text-[10px] text-slate-400">
                        {p.originalWidth}×{p.originalHeight} → {p.generationWidth}×{p.generationHeight}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
            {photos.length === 0 && (
              <div className="col-span-full">
                <EmptyState icon={<ImageIcon size={22} />} title="No photographs yet" hint="Upload or capture front, rear, side, corner and detail views of this building." />
              </div>
            )}
          </div>
        </Card>

        {/* Review panel */}
        <Card className="lg:col-span-2">
          <CardHeader title="Source review" subtitle="Confirm the photo is suitable for generation" />
          {selected ? (
            <div className="space-y-3 p-4 sm:p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selected.originalDataUrl} alt={selected.label} className="w-full rounded-xl object-cover" />
              <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <p><span className="font-medium">File:</span> {selected.originalName}</p>
                <p><span className="font-medium">Original:</span> {selected.originalWidth}×{selected.originalHeight} · {formatBytes(selected.originalSizeBytes)} (preserved)</p>
                <p><span className="font-medium">Generation copy:</span> {selected.generationWidth}×{selected.generationHeight} · {formatBytes(selected.generationPayloadBytes)} · ≤300×300 ✓</p>
                <p><span className="font-medium">Status:</span> <Badge tone="green">{selected.status}</Badge></p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={rotateSelected}><RotateCw size={15} /> Rotate 90°</Button>
                <Button onClick={onGoStudio}><Check size={15} /> Confirm &amp; open Studio</Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    if (confirm("Delete this photograph and its designs?")) deletePhoto(selected.id);
                  }}
                >
                  <Trash2 size={15} /> Delete
                </Button>
              </div>
            </div>
          ) : (
            <EmptyState icon={<ImageIcon size={22} />} title="Nothing selected" hint="Select a photograph to review dimensions, payload and suitability." />
          )}
        </Card>
      </div>
    </div>
  );
}
