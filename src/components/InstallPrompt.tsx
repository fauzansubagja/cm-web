"use client";

import { useEffect, useState } from "react";

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Tampilkan hanya di mobile / tablet
      if (window.innerWidth < 1024) {
        setShow(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handler);

    // Cek apakah sudah diinstall
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setShow(false);
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShow(false);
    }
    setDeferredPrompt(null);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-80">
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4 shadow-lg flex items-center gap-3">
        <div className="flex-1">
          <p className="text-sm font-medium text-white">Pasang Aplikasi</p>
          <p className="text-xs text-zinc-400 mt-0.5">Akses lebih cepat di HP / iPad</p>
        </div>
        <button
          type="button"
          onClick={install}
          className="px-3 py-1.5 bg-amber-500 text-black text-sm font-semibold rounded-lg"
        >
          Pasang
        </button>
        <button
          type="button"
          onClick={() => setShow(false)}
          className="text-zinc-500 hover:text-zinc-300 text-lg leading-none"
          aria-label="Tutup"
        >
          ×
        </button>
      </div>
    </div>
  );
}
