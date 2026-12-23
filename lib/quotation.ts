// Measurements & Quotation engine (Spec §9)
// Paint quantity = Total paintable area × coats ÷ coverage rate
// Pricing uses operator-entered approved rates — never AI-generated prices.

import type { Surface } from "./types";

export interface SurfaceQuantity {
  surface: Surface;
  paintLitres: number;
  primerLitres: number;
  materialCost: number;
}

export interface QuotationCalc {
  lines: SurfaceQuantity[];
  totalPaintableArea: number;
  totalPaintLitres: number;
  totalPrimerLitres: number;
  materialSubtotal: number;
  labourCost: number;
  prepCost: number;
  equipmentCost: number;
  transportCost: number;
  otherCost: number;
  marginPct: number;
  taxPct: number;
  grandTotal: number;
}

export interface QuotationInputs {
  paintPricePerLitre: number;
  primerPricePerLitre: number;
  labourRatePerM2: number;
  prepRatePerM2: number;
  equipmentCost: number;
  transportCost: number;
  otherCost: number;
  marginPct: number;
  taxPct: number;
}

// No preset prices: every rate must be entered from approved supplier/operator rates.
export const DEFAULT_QUOTATION_INPUTS: QuotationInputs = {
  paintPricePerLitre: 0,
  primerPricePerLitre: 0,
  labourRatePerM2: 0,
  prepRatePerM2: 0,
  equipmentCost: 0,
  transportCost: 0,
  otherCost: 0,
  marginPct: 0,
  taxPct: 7.5,
};

export function calculateQuotation(
  surfaces: Surface[],
  inputs: QuotationInputs
): QuotationCalc {
  const lines: SurfaceQuantity[] = surfaces
    .filter((s) => (s.area ?? 0) > 0)
    .map((s) => {
      const area = s.area ?? 0;
      const paintLitres = (area * s.coats) / s.coverageRate;
      const primerLitres = s.primerRequired ? area / s.coverageRate : 0;
      const materialCost =
        paintLitres * inputs.paintPricePerLitre +
        primerLitres * inputs.primerPricePerLitre;
      return { surface: s, paintLitres, primerLitres, materialCost };
    });

  const totalPaintableArea = lines.reduce((a, l) => a + (l.surface.area ?? 0), 0);
  const totalPaintLitres = lines.reduce((a, l) => a + l.paintLitres, 0);
  const totalPrimerLitres = lines.reduce((a, l) => a + l.primerLitres, 0);
  const materialSubtotal = lines.reduce((a, l) => a + l.materialCost, 0);
  const labourCost = totalPaintableArea * inputs.labourRatePerM2;
  const prepCost = totalPaintableArea * inputs.prepRatePerM2;
  const subtotal =
    materialSubtotal +
    labourCost +
    prepCost +
    inputs.equipmentCost +
    inputs.transportCost +
    inputs.otherCost;
  const withMargin = subtotal * (1 + inputs.marginPct / 100);
  const grandTotal = withMargin * (1 + inputs.taxPct / 100);

  return {
    lines,
    totalPaintableArea,
    totalPaintLitres,
    totalPrimerLitres,
    materialSubtotal,
    labourCost,
    prepCost,
    equipmentCost: inputs.equipmentCost,
    transportCost: inputs.transportCost,
    otherCost: inputs.otherCost,
    marginPct: inputs.marginPct,
    taxPct: inputs.taxPct,
    grandTotal,
  };
}

export function formatNaira(n: number): string {
  return "₦" + Math.round(n).toLocaleString("en-NG");
}
