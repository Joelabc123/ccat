"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Download } from "lucide-react";

type InstallEvent = Event & { prompt(): Promise<unknown> };
const InstallContext = createContext<(() => void) | null>(null);

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const showInstall = (event: Event) => {
      event.preventDefault();
      setInstall(event as InstallEvent);
    };
    const hideInstall = () => setInstall(null);

    window.addEventListener("beforeinstallprompt", showInstall);
    window.addEventListener("appinstalled", hideInstall);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
        console.warn("CCAT: Der Offline-Hinweis konnte nicht eingerichtet werden.");
      });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", showInstall);
      window.removeEventListener("appinstalled", hideInstall);
    };
  }, []);

  const prompt = install && (() => {
    setInstall(null);
    void install.prompt().catch(() => undefined);
  });
  return <InstallContext.Provider value={prompt}>{children}</InstallContext.Provider>;
}

export function PwaInstall() {
  const prompt = useContext(InstallContext);
  return prompt && (
    <button className="nav-link install-app" type="button" onClick={prompt}>
      <Download size={18} /> Installieren
    </button>
  );
}
