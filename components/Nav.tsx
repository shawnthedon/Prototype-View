"use client";

import {
  FolderKanban,
  Building2,
  Camera,
  Palette,
  LayoutGrid,
  Layers,
  Box,
  FileText,
  Settings,
  Sun,
  Moon,
  Sparkles,
} from "lucide-react";
import { useStore } from "@/lib/store";

export type Section =
  | "projects"
  | "buildings"
  | "photos"
  | "studio"
  | "catalogue"
  | "surfaces"
  | "view3d"
  | "quotation"
  | "settings";

export const SECTIONS: Array<{ id: Section; label: string; icon: React.ReactNode }> = [
  { id: "projects", label: "Projects", icon: <FolderKanban size={19} /> },
  { id: "buildings", label: "Buildings", icon: <Building2 size={19} /> },
  { id: "photos", label: "Photographs", icon: <Camera size={19} /> },
  { id: "studio", label: "Design Studio", icon: <Palette size={19} /> },
  { id: "catalogue", label: "Catalogue", icon: <LayoutGrid size={19} /> },
  { id: "surfaces", label: "Surface Editor", icon: <Layers size={19} /> },
  { id: "view3d", label: "3D View", icon: <Box size={19} /> },
  { id: "quotation", label: "Quotation", icon: <FileText size={19} /> },
  { id: "settings", label: "Settings", icon: <Settings size={19} /> },
];

export function Sidebar({
  section,
  onNavigate,
}: {
  section: Section;
  onNavigate: (s: Section) => void;
}) {
  const { state, setTheme } = useStore();
  const project = state.projects.find((p) => p.id === state.selectedProjectId);
  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 md:flex">
      <div className="border-b border-slate-100 px-5 py-5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
            <Sparkles size={20} />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900 dark:text-white">
              SmartView Pro
            </p>
            <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-400">
              Building Visualisation Studio
            </p>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">
          Walnus Global Ventures
        </p>
      </div>

      <div className="border-b border-slate-100 px-5 py-3 dark:border-slate-800">
        <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
          {project?.name ?? "No project selected"}
        </p>
        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
          {building ? `Building ${building.number} — ${building.name}` : "No building selected"}
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => onNavigate(s.id)}
            className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              section === s.id
                ? "bg-brand-600 text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {s.icon}
            {s.label}
          </button>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3 dark:border-slate-800">
        <button
          onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {state.theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
          {state.theme === "dark" ? "Light theme" : "Dark theme"}
        </button>
        <p className="px-3 pt-2 text-[10px] leading-relaxed text-slate-400 dark:text-slate-500">
          Prototype v1.0 · Data stored locally in this browser
        </p>
      </div>
    </aside>
  );
}

export function MobileTopBar({ onNavigate }: { onNavigate: (s: Section) => void }) {
  const { state, setTheme } = useStore();
  const project = state.projects.find((p) => p.id === state.selectedProjectId);
  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
      <div className="flex items-center gap-2.5 px-4 py-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
          <Sparkles size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
            SmartView Pro Studio
          </p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
            {project?.name ?? "No project"} · {building ? `B${building.number}` : "No building"}
          </p>
        </div>
        <button
          onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Toggle theme"
        >
          {state.theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <button
          onClick={() => onNavigate("settings")}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Settings"
        >
          <Settings size={20} />
        </button>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  section,
  onNavigate,
}: {
  section: Section;
  onNavigate: (s: Section) => void;
}) {
  const items: Section[] = ["projects", "photos", "studio", "catalogue", "quotation"];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
      <div className="grid grid-cols-5">
        {items.map((id) => {
          const meta = SECTIONS.find((s) => s.id === id)!;
          const active = section === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium ${
                active ? "text-brand-600 dark:text-brand-400" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {meta.icon}
              {meta.label.split(" ")[0]}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
