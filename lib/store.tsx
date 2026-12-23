"use client";

// Global Studio store — React Context + localStorage persistence.
// Production replaces this with a server database (Supabase/Postgres) +
// encrypted credential store; the state shape stays the same.

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  StudioState,
  Project,
  Building,
  BuildingPhoto,
  Design,
  Surface,
  ProviderConfig,
  DiagnosticLog,
} from "./types";
import { uid, nowIso } from "./types";
import { buildSeedState } from "./seed";

const STORAGE_KEY = "smartview-studio-v1";

interface StoreContextValue {
  state: StudioState;
  ready: boolean;
  // projects
  createProject: (input: { name: string; client: string; address: string; notes: string }) => string;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  selectProject: (id: string) => void;
  // buildings
  createBuilding: (input: { projectId: string; name: string; description: string }) => string;
  updateBuilding: (id: string, patch: Partial<Building>) => void;
  deleteBuilding: (id: string) => void;
  selectBuilding: (id: string) => void;
  // photos
  addPhoto: (photo: BuildingPhoto) => void;
  updatePhoto: (id: string, patch: Partial<BuildingPhoto>) => void;
  deletePhoto: (id: string) => void;
  selectPhoto: (id: string) => void;
  // designs
  addDesign: (design: Design) => void;
  updateDesign: (id: string, patch: Partial<Design>) => void;
  deleteDesign: (id: string) => void;
  // surfaces
  addSurface: (surface: Surface) => void;
  updateSurface: (id: string, patch: Partial<Surface>) => void;
  deleteSurface: (id: string) => void;
  // providers
  updateProvider: (id: string, patch: Partial<ProviderConfig>) => void;
  addProvider: (provider: ProviderConfig) => void;
  deleteProvider: (id: string) => void;
  // diagnostics
  logDiagnostic: (entry: Omit<DiagnosticLog, "id" | "createdAt">) => void;
  clearDiagnostics: () => void;
  // theme
  setTheme: (theme: "light" | "dark") => void;
  // data
  resetDemoData: () => void;
  exportAll: () => string;
  importAll: (json: string) => boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StudioState | null>(null);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as StudioState;
          setState(parsed);
        } else {
          const seed = await buildSeedState();
          setState(seed);
        }
      } catch {
        const seed = await buildSeedState();
        setState(seed);
      }
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!state) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Storage full (large images) — keep in-memory state, warn via diagnostics
      }
    }, 400);
  }, [state]);

  useEffect(() => {
    if (!state) return;
    document.documentElement.classList.toggle("dark", state.theme === "dark");
  }, [state?.theme]);

  const patch = useCallback((fn: (s: StudioState) => StudioState) => {
    setState((prev) => (prev ? fn(prev) : prev));
  }, []);

  const value = useMemo<StoreContextValue>(() => {
    const fallback: StudioState = {
      projects: [], buildings: [], photos: [], designs: [], surfaces: [],
      providers: [], diagnostics: [],
      selectedProjectId: null, selectedBuildingId: null, selectedPhotoId: null,
      theme: "light",
    };
    const s = state ?? fallback;

    return {
      state: s,
      ready,
      createProject: (input) => {
        const id = uid();
        const t = nowIso();
        patch((prev) => ({
          ...prev,
          projects: [...prev.projects, { id, ...input, createdAt: t, updatedAt: t }],
          selectedProjectId: id,
          selectedBuildingId: null,
          selectedPhotoId: null,
        }));
        return id;
      },
      updateProject: (id, patchObj) =>
        patch((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === id ? { ...p, ...patchObj, updatedAt: nowIso() } : p
          ),
        })),
      deleteProject: (id) =>
        patch((prev) => {
          const buildings = prev.buildings.filter((b) => b.projectId !== id);
          const buildingIds = new Set(buildings.map((b) => b.id));
          const photos = prev.photos.filter((p) => p.projectId !== id);
          const designs = prev.designs.filter((d) => d.projectId !== id);
          const surfaces = prev.surfaces.filter((x) => x.projectId !== id);
          const remaining = prev.projects.filter((p) => p.id !== id);
          const selProject = prev.selectedProjectId === id ? remaining[0]?.id ?? null : prev.selectedProjectId;
          const selBuilding =
            prev.selectedBuildingId && buildingIds.has(prev.selectedBuildingId)
              ? prev.selectedBuildingId
              : buildings.find((b) => b.projectId === selProject)?.id ?? null;
          return {
            ...prev,
            projects: remaining,
            buildings,
            photos,
            designs,
            surfaces,
            selectedProjectId: selProject,
            selectedBuildingId: selBuilding,
            selectedPhotoId: null,
          };
        }),
      selectProject: (id) =>
        patch((prev) => {
          const firstBuilding = prev.buildings.find((b) => b.projectId === id);
          const firstPhoto = firstBuilding
            ? prev.photos.find((p) => p.buildingId === firstBuilding.id)
            : undefined;
          return {
            ...prev,
            selectedProjectId: id,
            selectedBuildingId: firstBuilding?.id ?? null,
            selectedPhotoId: firstPhoto?.id ?? null,
          };
        }),
      createBuilding: (input) => {
        const id = uid();
        const t = nowIso();
        patch((prev) => {
          const number =
            prev.buildings.filter((b) => b.projectId === input.projectId).length + 1;
          return {
            ...prev,
            buildings: [
              ...prev.buildings,
              { id, projectId: input.projectId, number, name: input.name, description: input.description, createdAt: t, updatedAt: t },
            ],
            selectedBuildingId: id,
            selectedPhotoId: null,
          };
        });
        return id;
      },
      updateBuilding: (id, patchObj) =>
        patch((prev) => ({
          ...prev,
          buildings: prev.buildings.map((b) =>
            b.id === id ? { ...b, ...patchObj, updatedAt: nowIso() } : b
          ),
        })),
      deleteBuilding: (id) =>
        patch((prev) => {
          const buildings = prev.buildings.filter((b) => b.id !== id);
          const sel =
            prev.selectedBuildingId === id
              ? buildings.find((b) => b.projectId === prev.selectedProjectId)?.id ?? null
              : prev.selectedBuildingId;
          return {
            ...prev,
            buildings,
            photos: prev.photos.filter((p) => p.buildingId !== id),
            designs: prev.designs.filter((d) => d.buildingId !== id),
            surfaces: prev.surfaces.filter((x) => x.buildingId !== id),
            selectedBuildingId: sel,
            selectedPhotoId: null,
          };
        }),
      selectBuilding: (id) =>
        patch((prev) => {
          const firstPhoto = prev.photos.find((p) => p.buildingId === id);
          return { ...prev, selectedBuildingId: id, selectedPhotoId: firstPhoto?.id ?? null };
        }),
      addPhoto: (photo) =>
        patch((prev) => ({
          ...prev,
          photos: [...prev.photos, photo],
          selectedPhotoId: photo.id,
        })),
      updatePhoto: (id, patchObj) =>
        patch((prev) => ({
          ...prev,
          photos: prev.photos.map((p) => (p.id === id ? { ...p, ...patchObj } : p)),
        })),
      deletePhoto: (id) =>
        patch((prev) => ({
          ...prev,
          photos: prev.photos.filter((p) => p.id !== id),
          designs: prev.designs.filter((d) => d.photoId !== id),
          selectedPhotoId: prev.selectedPhotoId === id ? null : prev.selectedPhotoId,
        })),
      selectPhoto: (id) => patch((prev) => ({ ...prev, selectedPhotoId: id })),
      addDesign: (design) =>
        patch((prev) => ({ ...prev, designs: [...prev.designs, design] })),
      updateDesign: (id, patchObj) =>
        patch((prev) => ({
          ...prev,
          designs: prev.designs.map((d) => (d.id === id ? { ...d, ...patchObj } : d)),
        })),
      deleteDesign: (id) =>
        patch((prev) => ({ ...prev, designs: prev.designs.filter((d) => d.id !== id) })),
      addSurface: (surface) =>
        patch((prev) => ({ ...prev, surfaces: [...prev.surfaces, surface] })),
      updateSurface: (id, patchObj) =>
        patch((prev) => ({
          ...prev,
          surfaces: prev.surfaces.map((x) => (x.id === id ? { ...x, ...patchObj } : x)),
        })),
      deleteSurface: (id) =>
        patch((prev) => ({ ...prev, surfaces: prev.surfaces.filter((x) => x.id !== id) })),
      updateProvider: (id, patchObj) =>
        patch((prev) => ({
          ...prev,
          providers: prev.providers.map((p) => (p.id === id ? { ...p, ...patchObj } : p)),
        })),
      addProvider: (provider) =>
        patch((prev) => ({ ...prev, providers: [...prev.providers, provider] })),
      deleteProvider: (id) =>
        patch((prev) => ({ ...prev, providers: prev.providers.filter((p) => p.id !== id) })),
      logDiagnostic: (entry) =>
        patch((prev) => ({
          ...prev,
          diagnostics: [
            { ...entry, id: uid(), createdAt: nowIso() },
            ...prev.diagnostics,
          ].slice(0, 300),
        })),
      clearDiagnostics: () => patch((prev) => ({ ...prev, diagnostics: [] })),
      setTheme: (theme) => patch((prev) => ({ ...prev, theme })),
      resetDemoData: () => {
        buildSeedState().then((seed) => setState(seed));
      },
      exportAll: () => JSON.stringify(s, null, 2),
      importAll: (json) => {
        try {
          const parsed = JSON.parse(json) as StudioState;
          if (!parsed.projects || !parsed.buildings) return false;
          setState(parsed);
          return true;
        } catch {
          return false;
        }
      },
    };
  }, [state, ready, patch]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
