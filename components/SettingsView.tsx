"use client";

import { useRef, useState } from "react";
import {
  Settings, KeyRound, Activity, Trash2, Download, Upload, RotateCcw,
  ShieldAlert, CheckCircle2, XCircle, Plus, Pencil,
} from "lucide-react";
import { useStore } from "@/lib/store";
import { uid, type ProviderConfig, type ProviderType } from "@/lib/types";
import { PROVIDER_CATALOGUE, testProviderConnection } from "@/lib/providers";
import { Card, CardHeader, Button, Badge, Modal, Field, inputCls, StatusDot, EmptyState } from "./ui";
import { InstallCard } from "./PWA";

export function SettingsView() {
  const { state, updateProvider, addProvider, deleteProvider, clearDiagnostics, exportAll, importAll, clearAllData } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<ProviderConfig | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, string>>({});
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const openEdit = (p: ProviderConfig) => {
    setEditing(p.id);
    setForm({ ...p });
    setModal(true);
  };
  const [modal, setModal] = useState(false);

  const saveProvider = () => {
    if (!form) return;
    if (form.isPrimary) {
      state.providers.forEach((p) => {
        if (p.id !== form.id && p.isPrimary) updateProvider(p.id, { isPrimary: false });
      });
    }
    updateProvider(form.id, form);
    setModal(false);
  };

  const addNewProvider = (type: ProviderType) => {
    const cat = PROVIDER_CATALOGUE.find((c) => c.type === type);
    const provider: ProviderConfig = {
      id: uid(),
      name: cat?.name ?? type,
      type,
      model: cat?.defaultModel ?? "",
      accountId: "",
      enabled: false,
      isPrimary: false,
      priority: state.providers.length + 1,
      health: "unknown",
      lastTestedAt: null,
      lastError: null,
      usageNote: cat?.description ?? "",
    };
    addProvider(provider);
    openEdit(provider);
  };

  const runTest = async (p: ProviderConfig) => {
    setTesting(p.id);
    const res = await testProviderConnection(p);
    updateProvider(p.id, {
      health: res.ok ? "healthy" : "down",
      lastTestedAt: new Date().toISOString(),
      lastError: res.ok ? null : res.message,
    });
    setTestResult((prev) => ({ ...prev, [p.id]: res.message }));
    setTesting(null);
  };

  const doExport = () => {
    const blob = new Blob([exportAll()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `smartview-studio-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    const text = await file.text();
    const ok = importAll(text);
    setImportMsg(ok ? "Import successful." : "Import failed — invalid file.");
    setTimeout(() => setImportMsg(null), 4000);
  };

  const sanitizedDiagnostics = state.diagnostics.map((d) => ({
    ...d,
    message: d.message.replace(/key=[^&\s]+/gi, "key=[REDACTED]"),
  }));

  return (
    <div className="space-y-4">
      <InstallCard />
      {/* API Manager */}
      <Card>
        <CardHeader
          title="Visualisation API Manager"
          subtitle="Settings → Visualisation API Manager · primary + fallback order with controlled retry (Spec §5)"
          action={
            <div className="flex flex-wrap gap-1.5">
              {PROVIDER_CATALOGUE.filter((c) => !state.providers.some((p) => p.type === c.type)).map((c) => (
                <Button key={c.type} variant="secondary" onClick={() => addNewProvider(c.type)} className="min-h-[34px] px-3 text-xs">
                  <Plus size={13} /> {c.name}
                </Button>
              ))}
            </div>
          }
        />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {state.providers
            .slice()
            .sort((a, b) => a.priority - b.priority)
            .map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <StatusDot status={p.health} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                    {p.name} {p.isPrimary && <Badge tone="blue">Primary</Badge>}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {p.model} · priority {p.priority} · {p.enabled ? "enabled" : "disabled"}
                  </p>
                  {testResult[p.id] && <p className="text-[11px] text-slate-500 dark:text-slate-400">{testResult[p.id]}</p>}
                  {p.lastError && <p className="text-[11px] text-red-600 dark:text-red-400">{p.lastError}</p>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button variant="secondary" onClick={() => runTest(p)} disabled={testing === p.id} className="min-h-[36px] px-3 text-xs">
                    <Activity size={14} /> {testing === p.id ? "Testing…" : "Test"}
                  </Button>
                  <Button variant="secondary" onClick={() => openEdit(p)} className="min-h-[36px] px-3 text-xs">
                    <Pencil size={14} /> Configure
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => updateProvider(p.id, { enabled: !p.enabled })}
                    className="min-h-[36px] px-3 text-xs"
                  >
                    {p.enabled ? "Disable" : "Enable"}
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => { if (confirm(`Remove ${p.name}?`)) deleteProvider(p.id); }}
                    className="min-h-[36px] px-3 text-xs"
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          {state.providers.length === 0 && (
            <EmptyState icon={<KeyRound size={22} />} title="No providers" hint="Add a provider above. Real providers need server-side credentials." />
          )}
        </div>
        <div className="border-t border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-5">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
            <ShieldAlert size={14} className="mt-0.5 shrink-0" />
            Prototype note: keys are stored in this browser only. In production, credentials must be encrypted server-side (Vercel env vars or an encrypted store) and never shipped to browser JavaScript.
          </p>
        </div>
      </Card>

      {/* Diagnostics */}
      <Card>
        <CardHeader
          title="Diagnostics log"
          subtitle="Every generation attempt: provider, request ID, duration, HTTP status, retryability (Spec §11)"
          action={
            <div className="flex gap-1.5">
              <Button variant="secondary" onClick={doExport} className="min-h-[36px] px-3 text-xs">
                <Download size={14} /> Export (sanitized)
              </Button>
              <Button variant="secondary" onClick={() => { if (confirm("Clear diagnostics?")) clearDiagnostics(); }} className="min-h-[36px] px-3 text-xs">
                <Trash2 size={14} /> Clear
              </Button>
            </div>
          }
        />
        <div className="max-h-80 overflow-y-auto">
          {state.diagnostics.length === 0 ? (
            <EmptyState icon={<Activity size={22} />} title="No diagnostics yet" hint="Generate a design to see provider attempts, fallbacks and results recorded here." />
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {sanitizedDiagnostics.slice(0, 60).map((d) => (
                <li key={d.id} className="flex items-start gap-2.5 px-4 py-2.5 text-xs sm:px-5">
                  {d.status.includes("completed") || d.status.includes("saved") ? (
                    <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-green-500" />
                  ) : d.status.includes("failed") ? (
                    <XCircle size={15} className="mt-0.5 shrink-0 text-red-500" />
                  ) : (
                    <Activity size={15} className="mt-0.5 shrink-0 text-amber-500" />
                  )}
                  <div className="min-w-0">
                    <p className="text-slate-800 dark:text-slate-100">
                      <span className="font-medium">{d.status}</span> · {d.provider} · {d.model}
                    </p>
                    <p className="truncate text-slate-500 dark:text-slate-400">{d.message}</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500">
                      {new Date(d.createdAt).toLocaleString()} · job {d.jobId} · req {d.requestId}
                      {d.httpStatus ? ` · HTTP ${d.httpStatus}` : ""}
                      {d.durationMs != null ? ` · ${d.durationMs}ms` : ""}
                      {d.retryable != null ? ` · retryable: ${d.retryable ? "yes" : "no"}` : ""}
                      {d.errorCode ? ` · ${d.errorCode}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {/* Data */}
      <Card>
        <CardHeader title="Data management" subtitle="Local prototype storage — export before clearing" />
        <div className="flex flex-wrap gap-2 p-4 sm:p-5">
          <Button variant="secondary" onClick={doExport}><Download size={15} /> Export all data</Button>
          <Button variant="secondary" onClick={() => importRef.current?.click()}>
            <Upload size={15} /> Import data
          </Button>
          <input ref={importRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = ""; }} />
          <Button variant="danger" onClick={() => { if (confirm("Delete all projects, photographs, designs, catalogues and settings from this browser? This cannot be undone.")) clearAllData(); }}>
            <RotateCcw size={15} /> Clear all data
          </Button>
          {importMsg && <span className="self-center text-xs text-slate-500">{importMsg}</span>}
        </div>
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:px-5">
          <p className="flex items-center gap-1.5"><Settings size={13} /> {state.projects.length} projects · {state.buildings.length} buildings · {state.photos.length} photos · {state.designs.length} designs · {state.surfaces.length} surfaces</p>
        </div>
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title={form ? `Configure — ${form.name}` : "Configure provider"}>
        {form && (
          <div className="space-y-3">
            <Field label="Provider name">
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Model">
              <input className={inputCls} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </Field>
            <p className="rounded-lg bg-slate-100 p-2.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              API credentials are never entered in or stored by the browser. Set them as server-side environment variables
              (CLOUDFLARE_API_TOKEN for Cloudflare, GEMINI_API_KEY for Gemini) and use Test connection to verify.
            </p>
            <Field label="Account ID (Cloudflare / Cloudinary)">
              <input className={inputCls} value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })} placeholder="Account ID" />
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Priority (fallback order)">
                <input type="number" min={1} className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: Number(e.target.value) || 1 })} />
              </Field>
              <Field label="Usage note">
                <input className={inputCls} value={form.usageNote} onChange={(e) => setForm({ ...form, usageNote: e.target.value })} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="checkbox" checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} className="h-4 w-4" />
              Enabled
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="checkbox" checked={form.isPrimary} onChange={(e) => setForm({ ...form, isPrimary: e.target.checked })} className="h-4 w-4" />
              Primary provider
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button>
              <Button onClick={saveProvider}>Save provider</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
