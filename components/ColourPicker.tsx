"use client";

import React, { useRef, useState } from "react";
import { ChevronDown, Pipette } from "lucide-react";
import { inputCls } from "./ui";

// ---- colour maths (HSV <-> hex) ----
export function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return { h: 0, s: 0, v: 0.6 };
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

export function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (k: number) => Math.round((k + m) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

export function isValidHex(v: string) {
  return /^#?[0-9a-f]{6}$/i.test(v.trim());
}

/** Full-spectrum swatch grid: 24 hues × 6 tones, plus a neutral ramp. */
export const SPECTRUM: string[] = (() => {
  const out: string[] = [];
  const tones: Array<[number, number]> = [
    [0.95, 0.35], // tint
    [1, 0.7],
    [1, 1],
    [0.85, 1],
    [0.7, 0.85],
    [0.45, 0.6], // shade
  ];
  for (let i = 0; i < 24; i++) {
    const h = i * 15;
    for (const [s, v] of tones) out.push(hsvToHex(h, s, v));
  }
  for (let i = 0; i <= 11; i++) out.push(hsvToHex(0, 0, i / 11));
  return out;
})();

export function ColourPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const hsv = hexToHsv(value);
  const [hue, setHue] = useState(hsv.h);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    // Sync external changes (e.g. spectrum swatch or reset)
    setPrevValue(value);
    setDraft(value);
    if (hexToHsv(value).s > 0) setHue(hexToHsv(value).h);
  }

  const applyHsv = (h: number, s: number, v: number) => {
    const hex = hsvToHex(h, s, v);
    setHue(h);
    setDraft(hex);
    onChange(hex);
  };

  const pointerSV = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = svRef.current?.getBoundingClientRect();
    if (!r) return;
    const s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const v = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
    applyHsv(hue, s, v);
  };

  const pointerHue = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = hueRef.current?.getBoundingClientRect();
    if (!r) return;
    const h = Math.min(359.9, Math.max(0, ((e.clientX - r.left) / r.width) * 360));
    applyHsv(h, hsv.s || 1, hsv.v || 1);
  };

  const dragHandlers = (fn: (e: React.PointerEvent<HTMLDivElement>) => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      fn(e);
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.buttons === 0 && e.pointerType === "mouse") return;
      if (e.buttons === 0 && e.pointerType !== "mouse") return;
      fn(e);
    },
  });

  const cur = isValidHex(value) ? value : "#808080";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full min-h-[44px] items-center gap-3 text-left"
        aria-expanded={open}
      >
        <span
          className="h-9 w-9 shrink-0 rounded-lg border border-black/10 shadow-inner dark:border-white/20"
          style={{ backgroundColor: cur }}
        />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
          <span className="block font-mono text-sm text-slate-900 dark:text-white">{cur}</span>
        </span>
        <ChevronDown size={18} className={`text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          {/* Saturation / brightness area */}
          <div
            ref={svRef}
            role="slider"
            aria-label={`${label} saturation and brightness`}
            aria-valuetext={cur}
            tabIndex={0}
            className="relative h-40 w-full cursor-crosshair touch-none select-none rounded-lg"
            style={{
              backgroundColor: hsvToHex(hue, 1, 1),
              backgroundImage:
                "linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0))",
            }}
            {...dragHandlers(pointerSV)}
          >
            <span
              className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
              style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: cur }}
            />
          </div>

          {/* Hue slider */}
          <div
            ref={hueRef}
            role="slider"
            aria-label={`${label} hue`}
            aria-valuenow={Math.round(hue)}
            tabIndex={0}
            className="relative h-8 w-full cursor-pointer touch-none select-none rounded-full"
            style={{
              background:
                "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)",
            }}
            {...dragHandlers(pointerHue)}
          >
            <span
              className="pointer-events-none absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
              style={{ left: `${(hue / 360) * 100}%`, backgroundColor: hsvToHex(hue, 1, 1) }}
            />
          </div>

          {/* Hex entry */}
          <div className="flex items-center gap-2">
            <Pipette size={16} className="shrink-0 text-slate-400" />
            <input
              className={`${inputCls} font-mono uppercase`}
              value={draft}
              inputMode="text"
              autoCapitalize="characters"
              maxLength={7}
              aria-label={`${label} hex value`}
              onChange={(e) => {
                setDraft(e.target.value);
                if (isValidHex(e.target.value)) {
                  const normalised = e.target.value.startsWith("#") ? e.target.value : `#${e.target.value}`;
                  const v = normalised.toUpperCase();
                  setHue(hexToHsv(v).h);
                  onChange(v);
                }
              }}
            />
          </div>

          {/* Full spectrum swatches */}
          <div>
            <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">Full spectrum</p>
            <div className="grid grid-cols-12 gap-1">
              {SPECTRUM.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Use ${c}`}
                  onClick={() => {
                    setHue(hexToHsv(c).h);
                    setDraft(c);
                    onChange(c);
                  }}
                  className={`aspect-square w-full rounded-[4px] border ${
                    c === cur ? "border-slate-900 ring-2 ring-brand-500 dark:border-white" : "border-black/10"
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
