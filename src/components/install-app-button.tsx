"use client";

import { useEffect, useState } from "react";
import { Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Status = "unknown" | "installable" | "installed" | "ios" | "manual";

/**
 * "Instalar" button for the landing page.
 * - Chrome / Edge / Android: opens the browser's own install prompt.
 * - iPhone / iPad: there is no prompt, so it points to the Safari steps.
 * - Already installed (opened as an app): says so instead.
 */
export function InstallAppButton() {
  const [status, setStatus] = useState<Status>("unknown");
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const ios =
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    // Decide after mount so server and client render the same thing first.
    queueMicrotask(() =>
      setStatus(standalone ? "installed" : ios ? "ios" : "manual")
    );

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as BeforeInstallPromptEvent);
      setStatus("installable");
    };
    const onInstalled = () => {
      setPromptEvent(null);
      setStatus("installed");
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    setPromptEvent(null);
    if (outcome === "accepted") setStatus("installed");
  }

  if (status === "installed") {
    return (
      <p className="inline-flex items-center gap-2 text-sm font-medium text-primary">
        <Check className="size-4" aria-hidden="true" />
        Ya la tenés instalada en este dispositivo.
      </p>
    );
  }

  if (status === "installable") {
    return (
      <Button size="lg" className="h-12 px-6 text-base" onClick={install}>
        <Download className="size-4" aria-hidden="true" />
        Instalar Piggy Bank
      </Button>
    );
  }

  if (status === "ios") {
    return (
      <p className="text-sm text-muted-foreground">
        Estás en iPhone: abrí esta página en Safari y seguí los pasos de abajo.
      </p>
    );
  }

  // "unknown" (first render) or a browser without an install prompt.
  return null;
}
