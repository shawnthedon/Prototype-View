"use client";

import { useState } from "react";
import { Plus, Pencil, Trash2, Building2, FolderKanban } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, CardHeader, Button, Badge, Modal, Field, inputCls, EmptyState } from "./ui";

export function ProjectsView({ onOpenBuilding }: { onOpenBuilding: () => void }) {
  const { state, createProject, updateProject, deleteProject, selectProject, createBuilding, updateBuilding, deleteBuilding, selectBuilding } =
    useStore();
  const [projectModal, setProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<string | null>(null);
  const [buildingModal, setBuildingModal] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", client: "", address: "", notes: "" });
  const [bForm, setBForm] = useState({ name: "", description: "" });

  const project = state.projects.find((p) => p.id === state.selectedProjectId);
  const buildings = state.buildings.filter((b) => b.projectId === state.selectedProjectId);

  const openNewProject = () => {
    setEditingProject(null);
    setForm({ name: "", client: "", address: "", notes: "" });
    setProjectModal(true);
  };
  const openEditProject = (id: string) => {
    const p = state.projects.find((x) => x.id === id);
    if (!p) return;
    setEditingProject(id);
    setForm({ name: p.name, client: p.client, address: p.address, notes: p.notes });
    setProjectModal(true);
  };
  const saveProject = () => {
    if (!form.name.trim()) return;
    if (editingProject) updateProject(editingProject, form);
    else createProject(form);
    setProjectModal(false);
  };

  const openNewBuilding = () => {
    setEditingBuilding(null);
    setBForm({ name: "", description: "" });
    setBuildingModal(true);
  };
  const openEditBuilding = (id: string) => {
    const b = state.buildings.find((x) => x.id === id);
    if (!b) return;
    setEditingBuilding(id);
    setBForm({ name: b.name, description: b.description });
    setBuildingModal(true);
  };
  const saveBuilding = () => {
    if (!bForm.name.trim() || !state.selectedProjectId) return;
    if (editingBuilding) updateBuilding(editingBuilding, bForm);
    else createBuilding({ projectId: state.selectedProjectId, ...bForm });
    setBuildingModal(false);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Projects */}
      <Card>
        <CardHeader
          title="Projects"
          subtitle="A project may contain multiple buildings (Spec §3A)"
          action={<Button onClick={openNewProject}><Plus size={16} /> New project</Button>}
        />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {state.projects.map((p) => {
            const count = state.buildings.filter((b) => b.projectId === p.id).length;
            const active = p.id === state.selectedProjectId;
            return (
              <div
                key={p.id}
                className={`flex items-start gap-3 px-4 py-3 sm:px-5 ${active ? "bg-brand-50 dark:bg-brand-950/30" : ""}`}
              >
                <button className="min-w-0 flex-1 text-left" onClick={() => selectProject(p.id)}>
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{p.name}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {p.client || "No client"} · {p.address || "No address"}
                  </p>
                  <div className="mt-1.5 flex gap-1.5">
                    <Badge tone={active ? "blue" : "slate"}>{count} building{count === 1 ? "" : "s"}</Badge>
                    {active && <Badge tone="green">Selected</Badge>}
                  </div>
                </button>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => openEditProject(p.id)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Edit project">
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete project "${p.name}" and all its buildings, photos and designs?`)) deleteProject(p.id);
                    }}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                    aria-label="Delete project"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
          {state.projects.length === 0 && (
            <EmptyState icon={<FolderKanban size={22} />} title="No projects yet" hint="Create your first SmartView project to begin visualising a property." />
          )}
        </div>
      </Card>

      {/* Buildings */}
      <Card>
        <CardHeader
          title="Buildings"
          subtitle={project ? `Buildings in "${project.name}" — each keeps its own photos & designs` : "Select a project first"}
          action={
            <Button onClick={openNewBuilding} disabled={!project}>
              <Plus size={16} /> Add building
            </Button>
          }
        />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {buildings.map((b) => {
            const photos = state.photos.filter((p) => p.buildingId === b.id).length;
            const designs = state.designs.filter((d) => d.buildingId === b.id).length;
            const active = b.id === state.selectedBuildingId;
            return (
              <div key={b.id} className={`flex items-start gap-3 px-4 py-3 sm:px-5 ${active ? "bg-brand-50 dark:bg-brand-950/30" : ""}`}>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {b.number}
                </div>
                <button className="min-w-0 flex-1 text-left" onClick={() => { selectBuilding(b.id); onOpenBuilding(); }}>
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    Building {b.number} — {b.name}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{b.description || "No description"}</p>
                  <div className="mt-1.5 flex gap-1.5">
                    <Badge tone="slate">{photos} photo{photos === 1 ? "" : "s"}</Badge>
                    <Badge tone="slate">{designs} design{designs === 1 ? "" : "s"}</Badge>
                    {active && <Badge tone="green">Selected</Badge>}
                  </div>
                </button>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => openEditBuilding(b.id)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Edit building">
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete Building ${b.number} and its photos/designs?`)) deleteBuilding(b.id);
                    }}
                    className="rounded-lg p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                    aria-label="Delete building"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
          {buildings.length === 0 && (
            <EmptyState icon={<Building2 size={22} />} title="No buildings" hint="Add buildings to this project. Designs are always scoped to one building — never mixed across buildings." />
          )}
        </div>
      </Card>

      <Modal open={projectModal} onClose={() => setProjectModal(false)} title={editingProject ? "Edit project" : "New project"}>
        <div className="space-y-3">
          <Field label="Project name *">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Sector 4 Commercial Property" />
          </Field>
          <Field label="Client">
            <input className={inputCls} value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })} placeholder="Client name" />
          </Field>
          <Field label="Address">
            <input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Property address" />
          </Field>
          <Field label="Notes">
            <textarea className={inputCls} rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Project notes…" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setProjectModal(false)}>Cancel</Button>
            <Button onClick={saveProject} disabled={!form.name.trim()}>Save project</Button>
          </div>
        </div>
      </Modal>

      <Modal open={buildingModal} onClose={() => setBuildingModal(false)} title={editingBuilding ? "Edit building" : "Add building"}>
        <div className="space-y-3">
          <Field label="Building name *">
            <input className={inputCls} value={bForm.name} onChange={(e) => setBForm({ ...bForm, name: e.target.value })} placeholder="e.g. Main commercial structure" />
          </Field>
          <Field label="Description">
            <textarea className={inputCls} rows={3} value={bForm.description} onChange={(e) => setBForm({ ...bForm, description: e.target.value })} placeholder="Floors, structure, capture notes…" />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setBuildingModal(false)}>Cancel</Button>
            <Button onClick={saveBuilding} disabled={!bForm.name.trim()}>Save building</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
