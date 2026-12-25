"use client";

import { useMemo, useState } from "react";
import { Download, Share2, FileDown, LayoutTemplate, Loader2, CheckCircle2, AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, CardHeader, Button, Badge, EmptyState, inputCls } from "./ui";
import {
  EXPORT_FORMATS,
  buildExportFiles,
  downloadFile,
  gridFor,
  getTemplate,
  shareFiles,
  type ExportFormat,
} from "@/lib/catalogue";

export function PublishView({ onGoCatalogue }: { onGoCatalogue: () => void }) {
  const { state, updateCatalogue, selectCatalogue } = useStore();
  const cat = state.catalogues.find((c) => c.id === state.selectedCatalogueId) ?? null;
  const [formats, setFormats] = useState<ExportFormat[]>(["pdf"]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const designCount = useMemo(
    () => (cat ? new Set(cat.pages.flatMap((p) => p.designIds)).size : 0),
    [cat]
  );
  const placed = cat ? cat.pages.reduce((n, p) => n + p.designIds.length, 0) : 0;
  const emptyPages = cat ? cat.pages.filter((p) => p.designIds.length === 0).length : 0;

  const toggle = (f: ExportFormat) =>
    setFormats((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));

  const run = async () => {
    if (!cat) return;
    if (formats.length === 0) {
      setError("Choose at least one format.");
      return;
    }
    if (placed === 0) {
      setError("Add at least one design to a catalogue page before publishing.");
      return;
    }
    setBusy(true);
    setError(null);
    setFiles([]);
    setShareNote(null);
    try {
      const built = await buildExportFiles(cat, state.designs, formats, setStatus);
      setFiles(built);
      setStatus(`Ready: ${built.length} file${built.length === 1 ? "" : "s"}`);
      updateCatalogue(cat.id, { updatedAt: new Date().toISOString() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed.");
      setStatus(null);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    if (files.length === 0) return;
    try {
      const result = await shareFiles(files, cat?.name ?? "Catalogue");
      setShareNote(
        result === "shared" ? "Shared." : result === "downloaded" ? "This browser cannot share files directly, so the files were downloaded." : "Share cancelled."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sharing failed.");
    }
  };

  if (state.catalogues.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<LayoutTemplate size={22} />}
          title="No catalogue to publish"
          hint="Create a blank catalogue from one of the five templates, add designs, then publish."
          action={<Button onClick={onGoCatalogue}>Open Catalogue</Button>}
        />
      </Card>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader title="Catalogue to publish" subtitle="Choose the catalogue and check its contents" />
        <div className="space-y-4 p-4 sm:p-5">
          <select className={inputCls} value={cat?.id ?? ""} onChange={(e) => selectCatalogue(e.target.value)} aria-label="Catalogue">
            {state.catalogues.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {cat && (
            <>
              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <Stat label="Pages" value={cat.pages.length} />
                <Stat label="Designs" value={designCount} />
                <Stat label="Layout" value={`${gridFor(cat.layout, cat.orientation).cols * gridFor(cat.layout, cat.orientation).rows}/pg`} />
                <Stat label="Orientation" value={cat.orientation === "landscape" ? "Land." : "Port."} />
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge tone="blue">{getTemplate(cat.templateId).name} template</Badge>
                {cat.company.name ? <Badge tone="green">{cat.company.name}</Badge> : <Badge tone="amber">Company name missing</Badge>}
                {emptyPages > 0 && <Badge tone="amber">{emptyPages} empty page{emptyPages === 1 ? "" : "s"}</Badge>}
              </div>
              {placed === 0 && (
                <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" /> No designs are placed on any page yet.
                </div>
              )}
              <Button variant="ghost" onClick={onGoCatalogue}>Edit in Catalogue → Customise</Button>
            </>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Export formats" subtitle="Select one or more" />
        <div className="space-y-4 p-4 sm:p-5">
          <div className="grid gap-2 sm:grid-cols-2">
            {EXPORT_FORMATS.map((f) => {
              const on = formats.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggle(f.id)}
                  aria-pressed={on}
                  className={`flex min-h-[52px] items-center gap-3 rounded-xl border-2 px-3 py-2 text-left ${
                    on ? "border-brand-600 bg-brand-50 dark:bg-brand-900/30" : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-400"}`}>
                    {on && <CheckMark />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-900 dark:text-white">{f.label}</span>
                    <span className="block text-[11px] uppercase text-slate-500">.{f.ext}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <Button onClick={run} disabled={!cat || busy || formats.length === 0} className="w-full">
            {busy ? <Loader2 size={18} className="animate-spin" /> : <FileDown size={18} />}
            {busy ? status ?? "Exporting…" : "Generate export"}
          </Button>

          {error && (
            <div className="flex gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-800 dark:bg-red-900/30 dark:text-red-200">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}

          {files.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-medium text-green-700 dark:text-green-300">
                <CheckCircle2 size={18} /> {status}
              </div>
              <Button variant="secondary" onClick={share} className="w-full">
                <Share2 size={18} /> Share (Android / system share)
              </Button>
              {shareNote && <p className="text-xs text-slate-500 dark:text-slate-400">{shareNote}</p>}
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                {files.map((f) => (
                  <li key={f.name} className="flex items-center gap-3 px-3 py-2">
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-800 dark:text-slate-100">{f.name}</span>
                    <span className="shrink-0 text-[11px] text-slate-500">{(f.size / 1024).toFixed(0)} KB</span>
                    <button onClick={() => downloadFile(f)} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={`Download ${f.name}`}>
                      <Download size={18} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800">
      <p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

function CheckMark() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2 6.5l2.5 2.5L10 3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
