"use client";

import { useEffect, useState } from "react";
import { Download, WifiOff, Smartphone, CheckCircle2 } from "lucide-react";
import { Card, CardHeader, Button } from "./ui";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Registers the service worker in production builds only. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Registration failure leaves the app fully usable online.
    });
  }, []);
  return null;
}

/** Tracks install availability and standalone (installed) mode. */
export function useInstallState() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(!!standalone);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferred) return "unavailable" as const;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    return outcome;
  };

  return { canInstall: !!deferred, installed, install };
}

/** Shows connection status. Data stays on the device, so the app keeps working offline. */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-amber-500 px-3 py-1.5 text-xs font-medium text-white">
      <WifiOff size={14} /> Offline. Your saved work is available. AI generation needs a connection.
    </div>
  );
}

export function InstallCard() {
  const { canInstall, installed, install } = useInstallState();
  const [msg, setMsg] = useState<string | null>(null);
  const ios = typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

  return (
    <Card>
      <CardHeader title="Install app" subtitle="Add SmartView Pro to your home screen" />
      <div className="space-y-3 p-4 sm:p-5">
        {installed ? (
          <p className="flex items-center gap-2 text-sm text-green-700 dark:text-green-300">
            <CheckCircle2 size={18} /> Installed. The app opens full screen and works offline.
          </p>
        ) : canInstall ? (
          <Button
            onClick={async () => {
              const outcome = await install();
              setMsg(outcome === "accepted" ? "Installed." : "Install dismissed.");
            }}
            className="w-full sm:w-auto"
          >
            <Download size={16} /> Install SmartView Pro
          </Button>
        ) : (
          <div className="flex gap-2 rounded-xl bg-slate-100 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Smartphone size={16} className="mt-0.5 shrink-0" />
            {ios
              ? "On iPhone or iPad: tap Share, then “Add to Home Screen”."
              : "Use your browser menu and choose “Install app” or “Add to Home screen”. The option appears when the browser allows it."}
          </div>
        )}
        {msg && <p className="text-xs text-slate-500 dark:text-slate-400">{msg}</p>}
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          The app shell and your saved projects work offline on this device. Photographs and generated images stay in this browser only. AI generation and catalogue font or logo lookups need a connection. API credentials are never stored in the app or cached.
        </p>
      </div>
    </Card>
  );
}
