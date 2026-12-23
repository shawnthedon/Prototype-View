"use client";

import { useState } from "react";
import {
  FolderKanban,
  Camera,
  Palette,
  LayoutGrid,
  Send,
  Layers,
  Box,
  FileText,
  Settings,
  Sun,
  Moon,
  Sparkles,
  Menu,
  X,
} from "lucide-react";
import { useStore } from "@/lib/store";

export type Section =
  | "projects"
  | "photos"
  | "studio"
  | "catalogue"
  | "publish"
  | "surfaces"
  | "view3d"
  | "quotation"
  | "settings";

export const SECTIONS: Array<{ id: Section; label: string; icon: React.ReactNode }> = [
  { id: "projects", label: "Projects", icon: <FolderKanban size={20} /> },
  { id: "photos", label: "Photographs", icon: <Camera size={20} /> },
  { id: "studio", label: "Design Studio", icon: <Palette size={20} /> },
  { id: "catalogue", label: "Catalogue", icon: <LayoutGrid size={20} /> },
  { id: "publish", label: "Publish", icon: <Send size={20} /> },
  { id: "surfaces", label: "Surface Editor", icon: <Layers size={20} /> },
  { id: "view3d", label: "3D View", icon: <Box size={20} /> },
  { id: "quotation", label: "Quotation", icon: <FileText size={20} /> },
  { id: "settings", label: "Settings", icon: <Settings size={20} /> },
];

const BOTTOM: Section[] = ["projects", "photos", "studio", "catalogue", "publish"];
const BOTTOM_LABEL: Record<string, string> = {
  projects: "Projects",
  photos: "Photos",
  studio: "Studio",
  catalogue: "Catalogue",
  publish: "Publish",
};

export function Sidebar({ section, onNavigate }: { section: Section; onNavigate: (s: Section) => void }) {
  const { state, setTheme } = useStore();
  const project = state.projects.find((p) => p.id === state.selectedProjectId);
  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 md:flex">
      <div className="border-b border-slate-100 px-5 py-5 dark:border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
            <Sparkles size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-tight text-slate-900 dark:text-white">SmartView Pro</p>
            <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-400">Building Visualisation Studio</p>
          </div>
        </div>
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
            className={`mb-1 flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
              section === s.id
                ? "bg-brand-600 text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {s.icon}
            <span className="truncate">{s.label}</span>
          </button>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3 dark:border-slate-800">
        <button
          onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {state.theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          {state.theme === "dark" ? "Light theme" : "Dark theme"}
        </button>
      </div>
    </aside>
  );
}

export function MobileTopBar({ section, onNavigate }: { section: Section; onNavigate: (s: Section) => void }) {
  const { state, setTheme } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const project = state.projects.find((p) => p.id === state.selectedProjectId);
  const building = state.buildings.find((b) => b.id === state.selectedBuildingId);
  const go = (s: Section) => {
    setMenuOpen(false);
    onNavigate(s);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
        <div className="flex items-center gap-2 px-3 py-2.5">
          <button
            onClick={() => setMenuOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
              {SECTIONS.find((s) => s.id === section)?.label}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {project?.name ?? "No project"}
              {building ? ` · B${building.number}` : ""}
            </p>
          </div>
          <button
            onClick={() => setTheme(state.theme === "dark" ? "light" : "dark")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {state.theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMenuOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-base font-semibold text-slate-900 dark:text-white">All sections</p>
              <button
                onClick={() => setMenuOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SECTIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => go(s.id)}
                  className={`flex min-h-[64px] flex-col items-start justify-center gap-1.5 rounded-xl border p-3 text-left text-sm font-medium ${
                    section === s.id
                      ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300"
                      : "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  }`}
                >
                  {s.icon}
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function MobileBottomNav({ section, onNavigate }: { section: Section; onNavigate: (s: Section) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
      <div className="grid grid-cols-5">
        {BOTTOM.map((id) => {
          const meta = SECTIONS.find((s) => s.id === id)!;
          const active = section === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-2 text-[11px] font-medium ${
                active ? "text-brand-600 dark:text-brand-400" : "text-slate-500 dark:text-slate-400"
              }`}
            >
              {meta.icon}
              <span className="truncate">{BOTTOM_LABEL[id]}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
