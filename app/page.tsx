"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Sidebar, MobileTopBar, MobileBottomNav, SECTIONS, type Section } from "@/components/Nav";
import { ProjectsView } from "@/components/ProjectsView";
import { PhotosView } from "@/components/PhotosView";
import { StudioView } from "@/components/StudioView";
import { CatalogueView } from "@/components/CatalogueView";
import { PublishView } from "@/components/PublishView";
import { SurfacesView } from "@/components/SurfacesView";
import { View3D } from "@/components/View3D";
import { QuotationView } from "@/components/QuotationView";
import { SettingsView } from "@/components/SettingsView";
import { OfflineBanner } from "@/components/PWA";

export default function Home() {
  const { ready } = useStore();
  const [section, setSection] = useState<Section>("projects");

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-brand-600" size={32} />
      </div>
    );
  }

  const go = (s: Section) => {
    setSection(s);
    window.scrollTo({ top: 0 });
  };
  const title = SECTIONS.find((s) => s.id === section)?.label ?? "";

  return (
    <div className="flex min-h-screen w-full">
      <Sidebar section={section} onNavigate={go} />
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />
        <MobileTopBar section={section} onNavigate={go} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-28 pt-4 sm:px-5 md:pb-10 md:pt-6">
          <h1 className="mb-4 hidden text-2xl font-bold text-slate-900 dark:text-white md:block">{title}</h1>
          {section === "projects" && <ProjectsView onOpenBuilding={() => go("photos")} />}
          {section === "photos" && <PhotosView onGoStudio={() => go("studio")} />}
          {section === "studio" && <StudioView onGoCatalogue={() => go("catalogue")} />}
          {section === "catalogue" && <CatalogueView onGoStudio={() => go("studio")} onGoPublish={() => go("publish")} />}
          {section === "publish" && <PublishView onGoCatalogue={() => go("catalogue")} />}
          {section === "surfaces" && <SurfacesView />}
          {section === "view3d" && <View3D />}
          {section === "quotation" && <QuotationView />}
          {section === "settings" && <SettingsView />}
        </main>
        <footer className="hidden border-t border-slate-200 px-5 py-4 text-center text-[11px] text-slate-400 dark:border-slate-800 dark:text-slate-500 md:block">
          SmartView Pro · Building Visualisation Studio · Walnus Global Ventures · Data is stored in this browser
        </footer>
      </div>
      <MobileBottomNav section={section} onNavigate={go} />
    </div>
  );
}
