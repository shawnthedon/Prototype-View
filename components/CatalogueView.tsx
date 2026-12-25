"use client";

import { useState } from "react";
import { LayoutGrid, Star, Trash2, Check, Maximize2, X, Palette, Send, Sliders } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, CardHeader, Button, Badge, EmptyState, StatusDot } from "./ui";
import { CatalogueBuilder } from "./CatalogueBuilder";
import type { Design } from "@/lib/types";

type Tab = "designs" | "customise";

export function CatalogueView({ onGoStudio, onGoPublish }: { onGoStudio: () => void; onGoPublish: () => void }) {
  const [tab, setTab] = useState<Tab>("designs");
  return (
    <div className="space-y-4">
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
        {([
          { id: "designs", label: "Designs", icon: <LayoutGrid size={16} /> },
          { id: "customise", label: "Customise", icon: <Sliders size={16} /> },
        ] as const).map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg text-sm font-medium ${
              tab === t.id ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300"
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === "designs" ? <DesignGallery onGoStudio={onGoStudio} onGoPublish={onGoPublish} /> : <CatalogueBuilder />}
    </div>
  );
}

function DesignGallery({ onGoStudio, onGoPublish }: { onGoStudio: () => void; onGoPublish: () => void }) {
  const { state, updateDesign, deleteDesign } = useStore();
  const [filter, setFilter] = useState<"all" | "favourites" | "selected">("all");
  const [zoom, setZoom] = useState<Design | null>(null);

  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const designs = state.designs
    .filter((d) => d.buildingId === building?.id)
    .filter((d) => (filter === "favourites" ? d.isFavourite : filter === "selected" ? d.isSelected : true))
    .sort((a, b) => a.number - b.number);

  const select = (d: Design) => {
    // One preferred design per building
    state.designs
      .filter((x) => x.buildingId === d.buildingId && x.isSelected && x.id !== d.id)
      .forEach((x) => updateDesign(x.id, { isSelected: false }));
    updateDesign(d.id, { isSelected: !d.isSelected });
  };

  return (
    <Card>
      <CardHeader
        title={building ? `Building ${building.number} — ${building.name}` : "Generated designs"}
        subtitle={`${designs.length} shown`}
        action={
          <div className="flex w-full flex-wrap gap-1.5 sm:w-auto">
            {(["all", "favourites", "selected"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-medium capitalize ${
                  filter === f ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        }
      />
      <div className="p-3 sm:p-5">
        {!building ? (
          <EmptyState icon={<LayoutGrid size={22} />} title="No building selected" hint="Select a building in Projects to see its designs." />
        ) : designs.length === 0 ? (
          <EmptyState
            icon={<Palette size={22} />}
            title={filter === "all" ? "No designs yet" : "No designs in this filter"}
            hint="Generate visualisations in the Design Studio. They appear here for review and catalogue placement."
            action={filter === "all" ? <Button onClick={onGoStudio}>Open Design Studio</Button> : undefined}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {designs.map((d) => (
              <div key={d.id} className={`overflow-hidden rounded-xl border bg-white dark:bg-slate-900 ${d.isSelected ? "border-brand-600 ring-2 ring-brand-500/30" : "border-slate-200 dark:border-slate-700"}`}>
                <button className="relative flex aspect-square w-full items-center justify-center bg-slate-100 dark:bg-slate-800" onClick={() => d.imageDataUrl && setZoom(d)} aria-label={`View ${d.name}`}>
                  {d.imageDataUrl ? (
                    <img src={d.imageDataUrl} alt={d.name} loading="lazy" className="h-full w-full object-contain" />
                  ) : (
                    <span className="px-3 text-center text-xs text-red-600 dark:text-red-400">{d.error ?? (d.status === "generating" ? "Generating…" : "No image")}</span>
                  )}
                  {d.imageDataUrl && <Maximize2 size={16} className="absolute bottom-2 right-2 rounded bg-black/50 p-0.5 text-white" />}
                </button>
                <div className="space-y-2 p-2.5">
                  <div>
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{d.number}. {d.name}</p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <StatusDot status={d.status} />
                      <span className="text-[11px] capitalize text-slate-500">{d.status}</span>
                      {d.isSelected && <Badge tone="green">Preferred</Badge>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <IconBtn label={d.isFavourite ? "Remove favourite" : "Favourite"} onClick={() => updateDesign(d.id, { isFavourite: !d.isFavourite })} active={d.isFavourite}>
                      <Star size={16} fill={d.isFavourite ? "currentColor" : "none"} />
                    </IconBtn>
                    <IconBtn label={d.isSelected ? "Unselect" : "Select as preferred"} onClick={() => select(d)} active={d.isSelected} disabled={d.status !== "completed"}>
                      <Check size={16} />
                    </IconBtn>
                    <IconBtn label="Delete design" onClick={() => { if (confirm(`Delete ${d.name}?`)) deleteDesign(d.id); }} danger>
                      <Trash2 size={16} />
                    </IconBtn>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {designs.some((d) => d.isSelected) && (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onGoPublish}><Send size={16} /> Publish catalogue</Button>
          </div>
        )}
      </div>

      {zoom?.imageDataUrl && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-black/90" role="dialog" aria-modal="true" aria-label={zoom.name}>
          <div className="flex items-center justify-between gap-3 p-3 text-white">
            <p className="min-w-0 truncate text-sm font-medium">{zoom.name}</p>
            <button onClick={() => setZoom(null)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-white/10" aria-label="Close">
              <X size={22} />
            </button>
          </div>
          <div className="flex-1 overflow-auto p-3">
            <img src={zoom.imageDataUrl} alt={zoom.name} className="mx-auto h-auto w-full max-w-3xl" />
          </div>
        </div>
      )}
    </Card>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  active,
  danger,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`flex h-10 flex-1 items-center justify-center rounded-lg disabled:opacity-30 ${
        danger
          ? "text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
          : active
          ? "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
          : "text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
      }`}
    >
      {children}
    </button>
  );
}
