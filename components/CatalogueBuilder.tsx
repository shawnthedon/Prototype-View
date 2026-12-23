"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, ChevronUp, ChevronDown, Upload, X, LayoutTemplate, Eye } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, CardHeader, Button, Field, EmptyState, inputCls } from "./ui";
import { ColourPicker } from "./ColourPicker";
import {
  CATALOGUE_TEMPLATES,
  gridFor,
  LAYOUT_CELLS,
  loadCatalogueAssets,
  renderCataloguePage,
  getTemplate,
} from "@/lib/catalogue";
import { readFileAsDataUrl, loadImage, validateImageFile } from "@/lib/imagePrep";
import {
  uid,
  type BorderStyle,
  type Catalogue,
  type CataloguePage,
  type CatalogueCompany,
  type Design,
  type HeaderStyle,
  type PageLayout,
  type PageOrientation,
  type TemplateId,
} from "@/lib/types";

const BORDERS: Array<{ id: BorderStyle; label: string }> = [
  { id: "none", label: "None" },
  { id: "thin", label: "Thin" },
  { id: "double", label: "Double" },
  { id: "rounded", label: "Rounded" },
  { id: "corner", label: "Corner brackets" },
  { id: "thick", label: "Heavy" },
];
const HEADERS: Array<{ id: HeaderStyle; label: string }> = [
  { id: "band", label: "Colour band" },
  { id: "line", label: "Line" },
  { id: "minimal", label: "Minimal centred" },
];
const LAYOUTS: Array<{ id: PageLayout; label: string }> = [
  { id: "single", label: "1 per page" },
  { id: "two-up", label: "2 per page" },
  { id: "grid-2x2", label: "4 per page" },
];

export function CatalogueBuilder() {
  const { state, createCatalogue, updateCatalogue, deleteCatalogue, selectCatalogue } = useStore();
  const cat = state.catalogues.find((c) => c.id === state.selectedCatalogueId) ?? null;
  const [newName, setNewName] = useState("");
  const [newTemplate, setNewTemplate] = useState<TemplateId>("classic");
  const [showNew, setShowNew] = useState(state.catalogues.length === 0);

  const createNow = () => {
    createCatalogue(newTemplate, newName.trim() || `${getTemplate(newTemplate).name} catalogue`);
    setNewName("");
    setShowNew(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Catalogues" subtitle="Start from one of five blank templates" />
        <div className="space-y-4 p-4 sm:p-5">
          {state.catalogues.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {state.catalogues.map((c) => (
                <button
                  key={c.id}
                  onClick={() => selectCatalogue(c.id)}
                  className={`min-h-[40px] rounded-xl px-3 py-2 text-sm font-medium ${
                    c.id === cat?.id
                      ? "bg-brand-600 text-white"
                      : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}

          {(showNew || state.catalogues.length === 0) ? (
            <div className="space-y-3 rounded-xl border border-dashed border-slate-300 p-3 dark:border-slate-700">
              <div className="grid gap-2 sm:grid-cols-2">
                {CATALOGUE_TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setNewTemplate(t.id)}
                    className={`rounded-xl border-2 p-3 text-left ${
                      newTemplate === t.id ? "border-brand-600" : "border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    <div className="mb-2 flex h-16 overflow-hidden rounded-lg border border-black/10">
                      <div className="w-1/3" style={{ backgroundColor: t.theme.background }} />
                      <div className="flex flex-1 flex-col">
                        <div className="h-1/3" style={{ backgroundColor: t.theme.primary }} />
                        <div className="flex-1 bg-slate-100" style={{ backgroundColor: t.theme.background === "#111827" ? "#1f2937" : "#f1f5f9" }} />
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.description}</p>
                  </button>
                ))}
              </div>
              <Field label="Catalogue name">
                <input className={inputCls} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={`${getTemplate(newTemplate).name} catalogue`} />
              </Field>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button onClick={createNow} className="w-full sm:w-auto"><LayoutTemplate size={16} /> Create blank catalogue</Button>
                {state.catalogues.length > 0 && (
                  <Button variant="ghost" onClick={() => setShowNew(false)} className="w-full sm:w-auto">Cancel</Button>
                )}
              </div>
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setShowNew(true)} className="w-full sm:w-auto"><Plus size={16} /> New catalogue</Button>
          )}
        </div>
      </Card>

      {cat && <CatalogueEditor key={cat.id} cat={cat} onUpdate={(p) => updateCatalogue(cat.id, p)} onDelete={() => {
        if (confirm(`Delete catalogue "${cat.name}"? Designs are not deleted.`)) deleteCatalogue(cat.id);
      }} />}
    </div>
  );
}

function CatalogueEditor({
  cat,
  onUpdate,
  onDelete,
}: {
  cat: Catalogue;
  onUpdate: (patch: Partial<Catalogue>) => void;
  onDelete: () => void;
}) {
  const { state } = useStore();
  const [previewPage, setPreviewPage] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const pool = useMemo(
    () =>
      state.designs.filter(
        (d) => d.projectId === state.selectedProjectId && d.status === "completed" && d.imageDataUrl
      ),
    [state.designs, state.selectedProjectId]
  );
  const designById = useMemo(() => new Map(state.designs.map((d) => [d.id, d])), [state.designs]);

  const setCompany = (patch: Partial<CatalogueCompany>) => onUpdate({ company: { ...cat.company, ...patch } });
  const setTheme = (patch: Partial<Catalogue["theme"]>) => onUpdate({ theme: { ...cat.theme, ...patch } });

  const setPages = (pages: CataloguePage[]) => onUpdate({ pages });
  const updatePage = (id: string, patch: Partial<CataloguePage>) =>
    setPages(cat.pages.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const movePage = (index: number, dir: -1 | 1) => {
    const next = [...cat.pages];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setPages(next);
  };
  const cells = LAYOUT_CELLS[cat.layout];

  // Live preview of the selected page
  useEffect(() => {
    let cancelled = false;
    const page = cat.pages[previewPage] ? previewPage : 0;
    const designs = state.designs;
    setPreviewBusy(true);
    setPreviewError(null);
    (async () => {
      try {
        const assets = await loadCatalogueAssets(cat, designs);
        if (cancelled) return;
        const canvas = renderCataloguePage(cat, page, new Map(designs.map((d) => [d.id, d])), assets);
        // Preview image is a reduced copy; the export pipeline renders at full resolution.
        const scaled = document.createElement("canvas");
        scaled.width = 620;
        scaled.height = Math.round((620 * canvas.height) / canvas.width);
        scaled.getContext("2d")?.drawImage(canvas, 0, 0, scaled.width, scaled.height);
        if (!cancelled) setPreviewUrl(scaled.toDataURL("image/jpeg", 0.85));
      } catch (err) {
        if (!cancelled) setPreviewError(err instanceof Error ? err.message : "Preview failed.");
      } finally {
        if (!cancelled) setPreviewBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [cat, previewPage, state.designs]);

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      alert(err);
      return;
    }
    const src = await readFileAsDataUrl(file);
    const img = await loadImage(src);
    // Reduce large logos to at most 800px on the long side to keep catalogue files small.
    const scale = Math.min(1, 800 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    onUpdate({ logoDataUrl: c.toDataURL("image/png") });
  };

  const addDesignToPage = (pageId: string, designId: string) => {
    const page = cat.pages.find((p) => p.id === pageId);
    if (!page || !designId) return;
    updatePage(pageId, { designIds: [...page.designIds, designId] });
  };
  const removeDesignFromPage = (pageId: string, designId: string) => {
    const page = cat.pages.find((p) => p.id === pageId);
    if (!page) return;
    updatePage(pageId, { designIds: page.designIds.filter((x) => x !== designId) });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        {/* Identity */}
        <Card>
          <CardHeader
            title="Catalogue details"
            subtitle={`Template: ${getTemplate(cat.templateId).name}`}
            action={
              <Button variant="danger" onClick={onDelete} className="!min-h-[40px]">
                <Trash2 size={15} /> Delete
              </Button>
            }
          />
          <div className="space-y-3 p-4 sm:p-5">
            <Field label="Catalogue name">
              <input className={inputCls} value={cat.name} onChange={(e) => onUpdate({ name: e.target.value })} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Company name">
                <input className={inputCls} value={cat.company.name} onChange={(e) => setCompany({ name: e.target.value })} />
              </Field>
              <Field label="Tagline">
                <input className={inputCls} value={cat.company.tagline} onChange={(e) => setCompany({ tagline: e.target.value })} />
              </Field>
              <Field label="Address">
                <input className={inputCls} value={cat.company.address} onChange={(e) => setCompany({ address: e.target.value })} />
              </Field>
              <Field label="Phone">
                <input className={inputCls} type="tel" inputMode="tel" value={cat.company.phone} onChange={(e) => setCompany({ phone: e.target.value })} />
              </Field>
              <Field label="Email">
                <input className={inputCls} type="email" inputMode="email" value={cat.company.email} onChange={(e) => setCompany({ email: e.target.value })} />
              </Field>
              <Field label="Website">
                <input className={inputCls} inputMode="url" value={cat.company.website} onChange={(e) => setCompany({ website: e.target.value })} />
              </Field>
              <Field label="Registration no.">
                <input className={inputCls} value={cat.company.registration} onChange={(e) => setCompany({ registration: e.target.value })} />
              </Field>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">Logo</p>
              <div className="flex items-center gap-3">
                <div className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
                  {cat.logoDataUrl ? <img src={cat.logoDataUrl} alt="Company logo" className="max-h-full max-w-full object-contain" /> : <span className="text-[11px] text-slate-400">No logo</span>}
                </div>
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-slate-100 px-3 text-sm font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <Upload size={16} /> Upload
                  <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} />
                </label>
                {cat.logoDataUrl && (
                  <Button variant="ghost" onClick={() => onUpdate({ logoDataUrl: null })}><X size={15} /> Remove</Button>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Header / footer / layout */}
        <Card>
          <CardHeader title="Header, footer & layout" />
          <div className="space-y-4 p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Header text (defaults to company name)">
                <input className={inputCls} value={cat.headerText} onChange={(e) => onUpdate({ headerText: e.target.value })} />
              </Field>
              <Field label="Footer text">
                <input className={inputCls} value={cat.footerText} onChange={(e) => onUpdate({ footerText: e.target.value })} />
              </Field>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">Header style</p>
              <SegGroup value={cat.headerStyle} options={HEADERS} onChange={(v) => onUpdate({ headerStyle: v })} />
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">Border style</p>
              <SegGroup value={cat.borderStyle} options={BORDERS} onChange={(v) => onUpdate({ borderStyle: v })} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">Designs per page</p>
                <SegGroup value={cat.layout} options={LAYOUTS} onChange={(v) => onUpdate({ layout: v })} />
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-400">Page orientation</p>
                <SegGroup
                  value={cat.orientation}
                  options={[{ id: "portrait" as PageOrientation, label: "Portrait" }, { id: "landscape" as PageOrientation, label: "Landscape" }]}
                  onChange={(v) => onUpdate({ orientation: v })}
                />
              </div>
            </div>
            <label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={cat.showPageNumbers} onChange={(e) => onUpdate({ showPageNumbers: e.target.checked })} />
              Show page numbers
            </label>
          </div>
        </Card>

        {/* Colours */}
        <Card>
          <CardHeader title="Colours" subtitle="Used for header, text, borders and background" />
          <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5">
            <ColourPicker label="Header / primary" value={cat.theme.primary} onChange={(v) => setTheme({ primary: v })} />
            <ColourPicker label="Accent" value={cat.theme.accent} onChange={(v) => setTheme({ accent: v })} />
            <ColourPicker label="Text" value={cat.theme.text} onChange={(v) => setTheme({ text: v })} />
            <ColourPicker label="Page background" value={cat.theme.background} onChange={(v) => setTheme({ background: v })} />
            <ColourPicker label="Border" value={cat.theme.borderColour} onChange={(v) => setTheme({ borderColour: v })} />
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        {/* Preview */}
        <Card>
          <CardHeader
            title="Preview"
            subtitle={previewBusy ? "Rendering…" : `Page ${previewPage + 1} of ${cat.pages.length}`}
          />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-center rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
              {previewUrl ? (
                <img src={previewUrl} alt={`Catalogue page ${previewPage + 1} preview`} className="max-h-[60vh] w-auto max-w-full rounded-md shadow" />
              ) : (
                <div className="flex h-48 items-center text-xs text-slate-500">{previewError ?? "Preparing preview…"}</div>
              )}
            </div>
            {cat.pages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {cat.pages.map((p, i) => (
                  <button
                    key={p.id}
                    onClick={() => setPreviewPage(i)}
                    className={`min-h-[40px] shrink-0 rounded-lg border px-3 text-xs font-medium ${
                      i === previewPage ? "border-brand-600 text-brand-700 dark:text-brand-300" : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <Eye size={12} className="mr-1 inline" />Page {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Pages */}
        <Card>
          <CardHeader
            title="Pages"
            subtitle={`${cells} design${cells === 1 ? "" : "s"} per page · ${cat.orientation}`}
            action={
              <Button
                variant="secondary"
                className="!min-h-[40px]"
                onClick={() => onUpdate({ pages: [...cat.pages, { id: uid(), title: "", designIds: [] }] })}
              >
                <Plus size={15} /> Add page
              </Button>
            }
          />
          <div className="space-y-3 p-4 sm:p-5">
            {cat.pages.length === 0 && (
              <EmptyState icon={<LayoutTemplate size={22} />} title="No pages" hint="Add a page to start placing designs." />
            )}
            {cat.pages.map((page, index) => (
              <div key={page.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                <div className="mb-2 flex items-center gap-2">
                  <span className="shrink-0 text-xs font-semibold text-slate-500">#{index + 1}</span>
                  <input
                    className={`${inputCls} min-w-0`}
                    value={page.title}
                    placeholder="Page title (optional)"
                    onChange={(e) => updatePage(page.id, { title: e.target.value })}
                    aria-label={`Page ${index + 1} title`}
                  />
                  <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" onClick={() => movePage(index, -1)} disabled={index === 0} aria-label="Move page up">
                    <ChevronUp size={18} />
                  </button>
                  <button className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" onClick={() => movePage(index, 1)} disabled={index === cat.pages.length - 1} aria-label="Move page down">
                    <ChevronDown size={18} />
                  </button>
                  <button
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                    onClick={() => setPages(cat.pages.filter((p) => p.id !== page.id))}
                    aria-label="Delete page"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <div className="mb-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {page.designIds.map((id) => {
                    const d: Design | undefined = designById.get(id);
                    return (
                      <div key={id} className="relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                        <div className="aspect-square bg-slate-100 dark:bg-slate-800">
                          {d?.imageDataUrl && <img src={d.imageDataUrl} alt={d.name} className="h-full w-full object-cover" />}
                        </div>
                        <p className="truncate px-1.5 py-1 text-[10px] text-slate-600 dark:text-slate-300">{d ? `${d.number}. ${d.name}` : "Missing design"}</p>
                        <button
                          onClick={() => removeDesignFromPage(page.id, id)}
                          className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
                          aria-label="Remove design from page"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
                {page.designIds.length > cells && (
                  <p className="mb-2 text-xs text-amber-700 dark:text-amber-300">
                    Only the first {cells} will fit on this page at the current layout. Move the rest to another page.
                  </p>
                )}

                <select
                  className={inputCls}
                  value=""
                  onChange={(e) => addDesignToPage(page.id, e.target.value)}
                  aria-label="Add design to page"
                >
                  <option value="">{pool.length ? "Add a generated design…" : "No generated designs in this project yet"}</option>
                  {pool.map((d) => (
                    <option key={d.id} value={d.id}>{d.number}. {d.name}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function SegGroup<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          aria-pressed={value === o.id}
          className={`min-h-[40px] rounded-xl border px-3 text-sm font-medium ${
            value === o.id
              ? "border-brand-600 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200"
              : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
