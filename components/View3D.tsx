"use client";

import { Box, Layers, Info } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, CardHeader, Badge, EmptyState } from "./ui";
import { ColourSwatch } from "./ui";

/**
 * 3D View. No building model is simulated. A 3D model can only come from
 * reconstructed geometry or a measured model (Spec §8), which is not yet captured.
 * This view lists the surfaces and colours assigned to the selected building.
 */
export function View3D() {
  const { state } = useStore();
  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const surfaces = state.surfaces.filter((s) => s.buildingId === building?.id);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Geometry status" subtitle="Three outputs are kept separate (Spec §8)" />
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex gap-2 rounded-xl bg-blue-50 p-3 text-xs text-blue-900 dark:bg-blue-900/30 dark:text-blue-100">
            <Info size={16} className="mt-0.5 shrink-0" />
            No 3D model has been captured for this building, so none is displayed. AI visual concepts are not geometry.
          </div>
          <ul className="grid gap-2 text-sm sm:grid-cols-3">
            <li className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="font-medium text-slate-900 dark:text-white">AI visual concept</p>
              <p className="text-xs text-slate-500">Generated image. Not measured.</p>
              <Badge tone="purple">Image only</Badge>
            </li>
            <li className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="font-medium text-slate-900 dark:text-white">Reconstructed geometry</p>
              <p className="text-xs text-slate-500">From property capture.</p>
              <Badge tone="slate">Not captured</Badge>
            </li>
            <li className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <p className="font-medium text-slate-900 dark:text-white">Measured model</p>
              <p className="text-xs text-slate-500">Validated dimensions.</p>
              <Badge tone="slate">Not captured</Badge>
            </li>
          </ul>
        </div>
      </Card>

      <Card>
        <CardHeader title="Surfaces & colours" subtitle={building ? `Building ${building.number} — ${building.name}` : "No building selected"} />
        <div className="p-4 sm:p-5">
          {!building ? (
            <EmptyState icon={<Box size={22} />} title="No building selected" hint="Select a building in Projects." />
          ) : surfaces.length === 0 ? (
            <EmptyState icon={<Layers size={22} />} title="No surfaces defined" hint="Define surfaces and colours in the Surface Editor to list them here." />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {surfaces.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-2 py-2.5">
                  <span className="min-w-0 flex-1 text-sm font-medium text-slate-900 dark:text-white">{s.name}</span>
                  <ColourSwatch colour={s.colour} />
                  <span className="text-xs text-slate-500">{s.finish}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
