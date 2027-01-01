"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";

function ago(from: number, now: number): string {
  const s = Math.max(0, Math.floor((now - from) / 1000));
  if (s < 10) return "baru saja";
  if (s < 60) return `${s} detik lalu`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} menit lalu`;
  return `${Math.floor(m / 60)} jam lalu`;
}

/**
 * Indikator "terakhir diperbarui" + tombol refresh manual.
 * Jika `intervalSec` diisi, halaman di-refresh otomatis (router.refresh) hanya saat
 * tab terlihat dan online, sehingga tidak membuang request di tab latar belakang.
 */
export default function LiveStatus({
  renderedAt,
  intervalSec,
}: {
  renderedAt: string;
  intervalSec?: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [now, setNow] = useState<number | null>(null);
  const from = new Date(renderedAt).getTime();

  const refresh = useCallback(() => {
    startTransition(() => router.refresh());
  }, [router]);

  // Label waktu relatif (diisi setelah mount agar tidak hydration mismatch).
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, [renderedAt]);

  useEffect(() => {
    if (!intervalSec) return;
    const tick = () => {
      if (document.visibilityState === "visible" && navigator.onLine) refresh();
    };
    const id = setInterval(tick, intervalSec * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - from > intervalSec * 1000) {
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [intervalSec, refresh, from]);

  return (
    <div className="live-status" role="status" aria-live="polite">
      <span className={`live-dot${intervalSec ? " on" : ""}`} aria-hidden="true" />
      <span>{now ? `Diperbarui ${ago(from, now)}` : "Memuat…"}</span>
      <button
        type="button"
        className="live-refresh"
        onClick={refresh}
        disabled={pending}
        aria-label="Perbarui data sekarang"
      >
        <span className={pending ? "spin" : undefined} aria-hidden="true">↻</span>
      </button>
    </div>
  );
}
