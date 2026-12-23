"use client";

import { useMemo, useState } from "react";
import { Box, Info } from "lucide-react";
import { useStore } from "@/lib/store";
import { Card, CardHeader, Badge, EmptyState } from "./ui";

// Isometric SVG building whose faces reflect Surface Editor colours.
// This is a geometry placeholder (Spec §8): it demonstrates surface-specific
// finishes on a 3D form. AI concepts, reconstructed geometry and measured
// models are always labelled separately and never conflated.

interface Face {
  id: string;
  label: string;
  points: string;
  fallback: string;
}

const FACES: Face[] = [
  { id: "front", label: "Front façade", points: "150,210 330,210 330,360 150,360", fallback: "#D8CFC0" },
  { id: "side", label: "Side wall", points: "330,210 420,170 420,320 330,360", fallback: "#C9BFAE" },
  { id: "roof", label: "Roof parapet", points: "150,210 240,170 420,170 330,210", fallback: "#6B4A3A" },
  { id: "plinth", label: "Plinth", points: "150,330 330,330 330,360 150,360", fallback: "#5A4A3A" },
  { id: "columns", label: "Columns", points: "190,230 215,230 215,330 190,330", fallback: "#FFFFFF" },
  { id: "bands", label: "Decorative band", points: "150,270 330,270 330,282 150,282", fallback: "#2B3A4A" },
];

export function View3D() {
  const { state } = useStore();
  const [selectedFace, setSelectedFace] = useState<string>("front");
  const [orbit, setOrbit] = useState(0);

  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const surfaces = state.surfaces.filter((s) => s.buildingId === state.selectedBuildingId);

  const colourFor = useMemo(() => {
    const map: Record<string, string> = {};
    const find = (keys: string[]) => surfaces.find((s) => keys.some((k) => s.name.toLowerCase().includes(k)));
    const front = find(["main", "façade", "facade"]);
    const side = find(["side"]);
    const roof = find(["parapet", "roof"]);
    const plinth = find(["plinth"]);
    const columns = find(["column"]);
    const bands = find(["band", "surround"]);
    if (front) map["front"] = front.colour;
    if (side) map["side"] = side.colour;
    if (roof) map["roof"] = roof.colour;
    if (plinth) map["plinth"] = plinth.colour;
    if (columns) map["columns"] = columns.colour;
    if (bands) map["bands"] = bands.colour;
    return map;
  }, [surfaces]);

  const selectedSurface = surfaces.find((s) => {
    const face = FACES.find((f) => f.id === selectedFace);
    return face && s.name.toLowerCase().includes(face.label.split(" ")[0].toLowerCase());
  });

  if (!building) {
    return (
      <Card>
        <EmptyState icon={<Box size={22} />} title="No building selected" hint="Select a building to preview its geometry with surface finishes." />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title={`3D geometry — Building ${building.number}`}
          subtitle="Surface finishes applied to geometry (placeholder for SmartView 3D reconstruction)"
          action={<Badge tone="purple">Reconstructed geometry — not a measured model</Badge>}
        />
        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="overflow-hidden rounded-2xl bg-gradient-to-b from-sky-100 to-sky-50 dark:from-slate-800 dark:to-slate-900">
              <svg
                viewBox="0 0 570 420"
                className="mx-auto w-full max-w-xl"
                style={{ transform: `perspective(900px) rotateY(${orbit}deg)`, transition: "transform 0.3s" }}
              >
                {/* ground */}
                <ellipse cx="285" cy="375" rx="230" ry="28" fill="rgba(0,0,0,0.08)" />
                {FACES.map((f) => (
                  <polygon
                    key={f.id}
                    points={f.points}
                    fill={colourFor[f.id] ?? f.fallback}
                    stroke={selectedFace === f.id ? "#3380fc" : "rgba(0,0,0,0.25)"}
                    strokeWidth={selectedFace === f.id ? 3 : 1.5}
                    className="cursor-pointer"
                    onClick={() => setSelectedFace(f.id)}
                  />
                ))}
                {/* windows on front */}
                {[0, 1, 2].map((row) =>
                  [0, 1, 2].map((col) => (
                    <rect
                      key={`${row}-${col}`}
                      x={175 + col * 55}
                      y={225 + row * 38}
                      width="34"
                      height="24"
                      rx="2"
                      fill="rgba(43,58,74,0.85)"
                      stroke="rgba(255,255,255,0.6)"
                      strokeWidth="1"
                    />
                  ))
                )}
                {/* windows on side */}
                {[0, 1].map((row) =>
                  [0, 1].map((col) => (
                    <polygon
                      key={`s-${row}-${col}`}
                      points={`${350 + col * 32},${232 + row * 38} ${368 + col * 32},${224 + row * 38} ${368 + col * 32},${242 + row * 38} ${350 + col * 32},${250 + row * 38}`}
                      fill="rgba(43,58,74,0.8)"
                    />
                  ))
                )}
              </svg>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">Orbit</span>
              <input
                type="range"
                min={-25}
                max={25}
                value={orbit}
                onChange={(e) => setOrbit(Number(e.target.value))}
                className="w-full accent-brand-600"
              />
              <span className="w-10 text-right text-xs text-slate-500">{orbit}°</span>
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              <Info size={13} className="mt-0.5 shrink-0" />
              Tap a face to inspect its surface assignment. Colours update live from the Surface Editor.
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Selected face</p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                {FACES.find((f) => f.id === selectedFace)?.label}
              </p>
              {selectedSurface ? (
                <div className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <p><span className="font-medium">Coating:</span> {selectedSurface.coating}</p>
                  <p><span className="font-medium">Colour:</span> {selectedSurface.colour}</p>
                  <p><span className="font-medium">Finish:</span> {selectedSurface.finish} · {selectedSurface.coats} coats</p>
                  <p><span className="font-medium">Area:</span> {selectedSurface.area ?? "—"} m² · {selectedSurface.confidence} confidence</p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  No matching surface in the Surface Editor yet. Add one to bind a coating to this face.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Output classification (Spec §8)</p>
              <ul className="mt-2 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li><Badge tone="blue">AI visual concept</Badge> — catalogue images from photos.</li>
                <li><Badge tone="purple">Reconstructed geometry</Badge> — this 3D form from capture.</li>
                <li><Badge tone="amber">Measured model</Badge> — only with validated dimensions + provenance.</li>
              </ul>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                These three outputs are never presented as interchangeable. A generated image is never treated as a metrically accurate model.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Surfaces bound</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{surfaces.length}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">of 6 geometry faces</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
