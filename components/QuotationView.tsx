"use client";

import { useMemo, useState } from "react";
import { FileText, Printer } from "lucide-react";
import { useStore } from "@/lib/store";
import { calculateQuotation, formatNaira, DEFAULT_QUOTATION_INPUTS, type QuotationInputs } from "@/lib/quotation";
import { Card, CardHeader, Button, Badge, EmptyState, Field, inputCls } from "./ui";

export function QuotationView() {
  const { state } = useStore();
  const [inputs, setInputs] = useState<QuotationInputs>(DEFAULT_QUOTATION_INPUTS);

  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const project = state.projects.find((p) => p.id === state.selectedProjectId);
  const surfaces = state.surfaces.filter((s) => s.buildingId === state.selectedBuildingId);
  const selectedDesign = state.designs.find((d) => d.buildingId === state.selectedBuildingId && d.isSelected);

  const calc = useMemo(() => calculateQuotation(surfaces, inputs), [surfaces, inputs]);

  const set = (key: keyof QuotationInputs, value: number) => setInputs({ ...inputs, [key]: value });

  if (!building) {
    return (
      <Card>
        <EmptyState icon={<FileText size={22} />} title="No building selected" hint="Select a building to build its quotation." />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Selected design banner */}
      <Card>
        <CardHeader title="Quotation basis" subtitle="Selected visualisation + measured surfaces (Spec §9)" />
        <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-3">
          <div className="md:col-span-1">
            {selectedDesign?.imageDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selectedDesign.imageDataUrl} alt={selectedDesign.name} className="w-full rounded-xl object-cover" />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center rounded-xl bg-slate-100 text-xs text-slate-500 dark:bg-slate-800">
                No preferred design selected — pick one in the Catalogue
              </div>
            )}
          </div>
          <div className="space-y-2 text-sm md:col-span-2">
            <p><span className="font-medium text-slate-500 dark:text-slate-400">Client:</span> {project?.client || "—"}</p>
            <p><span className="font-medium text-slate-500 dark:text-slate-400">Project:</span> {project?.name || "—"}</p>
            <p><span className="font-medium text-slate-500 dark:text-slate-400">Building:</span> Building {building.number} — {building.name}</p>
            <p><span className="font-medium text-slate-500 dark:text-slate-400">Proposed finish:</span> {selectedDesign ? `${selectedDesign.styleCategory} · ${selectedDesign.coating} · ${selectedDesign.finish}` : "—"}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Badge tone="blue">{calc.lines.length} surfaces priced</Badge>
              <Badge tone="slate">{calc.totalPaintableArea.toFixed(0)} m² paintable</Badge>
              <Badge tone="slate">{calc.totalPaintLitres.toFixed(1)} L paint</Badge>
              {calc.totalPrimerLitres > 0 && <Badge tone="slate">{calc.totalPrimerLitres.toFixed(1)} L primer</Badge>}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Quantities use: paint = area × coats ÷ coverage. Prices are operator-entered approved rates — AI-generated prices are never treated as supplier quotations.
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Rates */}
        <Card className="lg:col-span-2">
          <CardHeader title="Approved rates (₦)" subtitle="Operator-managed market / supplier rates" />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Paint ₦/L">
                <input type="number" className={inputCls} value={inputs.paintPricePerLitre} onChange={(e) => set("paintPricePerLitre", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Primer ₦/L">
                <input type="number" className={inputCls} value={inputs.primerPricePerLitre} onChange={(e) => set("primerPricePerLitre", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Labour ₦/m²">
                <input type="number" className={inputCls} value={inputs.labourRatePerM2} onChange={(e) => set("labourRatePerM2", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Surface prep ₦/m²">
                <input type="number" className={inputCls} value={inputs.prepRatePerM2} onChange={(e) => set("prepRatePerM2", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Equipment ₦">
                <input type="number" className={inputCls} value={inputs.equipmentCost} onChange={(e) => set("equipmentCost", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Transport ₦">
                <input type="number" className={inputCls} value={inputs.transportCost} onChange={(e) => set("transportCost", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Margin %">
                <input type="number" className={inputCls} value={inputs.marginPct} onChange={(e) => set("marginPct", Number(e.target.value) || 0)} />
              </Field>
              <Field label="Tax %">
                <input type="number" className={inputCls} value={inputs.taxPct} onChange={(e) => set("taxPct", Number(e.target.value) || 0)} />
              </Field>
            </div>
            <Button variant="secondary" onClick={() => window.print()} className="w-full">
              <Printer size={16} /> Print / save quotation
            </Button>
          </div>
        </Card>

        {/* Breakdown */}
        <Card className="lg:col-span-3">
          <CardHeader title="Cost breakdown" subtitle="Per-surface quantities from the Surface Editor" />
          <div className="p-4 sm:p-5">
            {calc.lines.length === 0 ? (
              <EmptyState icon={<FileText size={22} />} title="No priced surfaces" hint="Add surfaces with areas in the Surface Editor. Surfaces without an area are excluded from quantities." />
            ) : (
              <div className="space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        <th className="py-2 font-medium">Surface</th>
                        <th className="py-2 font-medium">Area</th>
                        <th className="py-2 font-medium">Paint</th>
                        <th className="py-2 font-medium">Primer</th>
                        <th className="py-2 text-right font-medium">Material</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {calc.lines.map((l) => (
                        <tr key={l.surface.id}>
                          <td className="py-2">
                            <p className="font-medium text-slate-900 dark:text-white">{l.surface.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">{l.surface.coating} · {l.surface.coats} coats</p>
                          </td>
                          <td className="py-2">{l.surface.area} m²</td>
                          <td className="py-2">{l.paintLitres.toFixed(1)} L</td>
                          <td className="py-2">{l.primerLitres > 0 ? `${l.primerLitres.toFixed(1)} L` : "—"}</td>
                          <td className="py-2 text-right">{formatNaira(l.materialCost)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <dl className="space-y-1.5 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
                  <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Materials</dt><dd>{formatNaira(calc.materialSubtotal)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Labour</dt><dd>{formatNaira(calc.labourCost)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Surface preparation</dt><dd>{formatNaira(calc.prepCost)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Equipment</dt><dd>{formatNaira(calc.equipmentCost)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Transport</dt><dd>{formatNaira(calc.transportCost)}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Margin ({calc.marginPct}%)</dt><dd>included</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-500 dark:text-slate-400">Tax ({calc.taxPct}%)</dt><dd>included</dd></div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900 dark:border-slate-800 dark:text-white">
                    <dt>Grand total</dt><dd>{formatNaira(calc.grandTotal)}</dd>
                  </div>
                </dl>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Terms: quotation valid 30 days · client approval required before work begins · quantities based on recorded surface estimates (see Surface Editor provenance).
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
