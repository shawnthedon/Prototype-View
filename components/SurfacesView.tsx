"use client";

import { useState } from "react";
import { Layers, Plus, Pencil, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { uid, nowIso, SURFACE_PRESETS, COATINGS, FINISHES, type Surface } from "@/lib/types";
import { Card, CardHeader, Button, Badge, Modal, Field, inputCls, EmptyState } from "./ui";

const EMPTY: Omit<Surface, "id" | "buildingId" | "projectId" | "createdAt"> = {
  name: "Main façade",
  area: 100,
  substrate: "Sandcrete block",
  coating: COATINGS[0],
  colour: "#D8CFC0",
  finish: "Satin",
  coats: 2,
  primerRequired: true,
  coverageRate: 12,
  confidence: "medium",
  provenance: "Estimated from photo proportions",
};

export function SurfacesView() {
  const { state, addSurface, updateSurface, deleteSurface } = useStore();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY);

  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const surfaces = state.surfaces.filter((s) => s.buildingId === state.selectedBuildingId);
  const totalArea = surfaces.reduce((a, s) => a + (s.area ?? 0), 0);

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY);
    setModal(true);
  };
  const openEdit = (s: Surface) => {
    setEditing(s.id);
    setForm({ ...s });
    setModal(true);
  };
  const save = () => {
    if (!building || !state.selectedProjectId) return;
    if (editing) updateSurface(editing, form);
    else addSurface({ ...form, id: uid(), buildingId: building.id, projectId: state.selectedProjectId, createdAt: nowIso() });
    setModal(false);
  };

  if (!building) {
    return (
      <Card>
        <EmptyState icon={<Layers size={22} />} title="No building selected" hint="Select a building to define its architectural surfaces." />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={`Surface editor — Building ${building.number}`}
          subtitle={`SELECT SURFACE → COATING → COLOUR → FINISH → APPLY · total paintable area ${totalArea.toFixed(0)} m²`}
          action={<Button onClick={openNew}><Plus size={16} /> Add surface</Button>}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-2.5 font-medium sm:px-5">Surface</th>
                <th className="px-3 py-2.5 font-medium">Area (m²)</th>
                <th className="px-3 py-2.5 font-medium">Coating</th>
                <th className="px-3 py-2.5 font-medium">Colour</th>
                <th className="px-3 py-2.5 font-medium">Finish</th>
                <th className="px-3 py-2.5 font-medium">Coats</th>
                <th className="px-3 py-2.5 font-medium">Confidence</th>
                <th className="px-3 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {surfaces.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="px-4 py-3 sm:px-5">
                    <p className="font-medium text-slate-900 dark:text-white">{s.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{s.substrate} · {s.provenance}</p>
                  </td>
                  <td className="px-3 py-3">{s.area ?? "—"}</td>
                  <td className="max-w-[180px] truncate px-3 py-3 text-xs">{s.coating}</td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-5 w-5 rounded-md border border-black/10" style={{ backgroundColor: s.colour }} />
                      <span className="text-xs">{s.colour}</span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs">{s.finish}</td>
                  <td className="px-3 py-3">{s.coats}</td>
                  <td className="px-3 py-3">
                    <Badge tone={s.confidence === "high" ? "green" : s.confidence === "medium" ? "amber" : "red"}>
                      {s.confidence}
                    </Badge>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(s)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Edit surface">
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => { if (confirm(`Delete surface "${s.name}"?`)) deleteSurface(s.id); }}
                        className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                        aria-label="Delete surface"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {surfaces.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <EmptyState icon={<Layers size={22} />} title="No surfaces defined" hint="Break the building into façade, columns, surrounds, parapets and plinths — each gets its own coating, colour and finish." />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="px-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
        Surface areas feed the quotation engine (Spec §9). Confidence and provenance are recorded explicitly — estimates are never presented as verified measurements.
      </p>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? "Edit surface" : "Add surface"}>
        <div className="space-y-3">
          <Field label="Surface">
            <select className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}>
              {SURFACE_PRESETS.map((s) => <option key={s} value={s}>{s}</option>)}
              {!SURFACE_PRESETS.includes(form.name) && <option value={form.name}>{form.name}</option>}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Area (m²)">
              <input type="number" min={0} className={inputCls} value={form.area ?? ""} onChange={(e) => setForm({ ...form, area: Number(e.target.value) || null })} />
            </Field>
            <Field label="Substrate">
              <input className={inputCls} value={form.substrate} onChange={(e) => setForm({ ...form, substrate: e.target.value })} />
            </Field>
          </div>
          <Field label="Coating">
            <select className={inputCls} value={form.coating} onChange={(e) => setForm({ ...form, coating: e.target.value })}>
              {COATINGS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Colour">
              <input type="color" className="h-10 w-full cursor-pointer rounded-xl border border-slate-300 dark:border-slate-700" value={form.colour} onChange={(e) => setForm({ ...form, colour: e.target.value })} />
            </Field>
            <Field label="Finish">
              <select className={inputCls} value={form.finish} onChange={(e) => setForm({ ...form, finish: e.target.value })}>
                {FINISHES.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Coats">
              <input type="number" min={1} max={5} className={inputCls} value={form.coats} onChange={(e) => setForm({ ...form, coats: Number(e.target.value) || 1 })} />
            </Field>
            <Field label="Coverage (m²/L)">
              <input type="number" min={1} className={inputCls} value={form.coverageRate} onChange={(e) => setForm({ ...form, coverageRate: Number(e.target.value) || 12 })} />
            </Field>
            <Field label="Confidence">
              <select className={inputCls} value={form.confidence} onChange={(e) => setForm({ ...form, confidence: e.target.value as Surface["confidence"] })}>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" checked={form.primerRequired} onChange={(e) => setForm({ ...form, primerRequired: e.target.checked })} className="h-4 w-4 rounded" />
            Primer required
          </label>
          <Field label="Provenance">
            <input className={inputCls} value={form.provenance} onChange={(e) => setForm({ ...form, provenance: e.target.value })} placeholder="e.g. Measured on site 12 Jan 2026" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
            <Button onClick={save}>Save surface</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
