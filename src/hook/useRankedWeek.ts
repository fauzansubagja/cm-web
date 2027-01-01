"use client";

import { useQuery } from "@tanstack/react-query";
import type { RankedWeek } from "@/lib/rankedTypes";

export function useRankedWeek(tag: string) {
  return useQuery<RankedWeek, Error>({
    queryKey: ["ranked-week", tag],
    queryFn: async ({ signal }) => {
      const res = await fetch(`/api/ranked/week?tag=${encodeURIComponent(tag)}`, { signal });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || "Gagal memuat data ranked.");
      }
      return (await res.json()) as RankedWeek;
    },
    staleTime: 30_000,
    refetchInterval: 60_000, // berhenti otomatis saat tab di latar belakang
    retry: 1,
  });
}
