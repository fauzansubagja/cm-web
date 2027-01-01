"use client";

import { useQuery } from "@tanstack/react-query";
import type { RankedGroupTrophies } from "@/lib/rankedTypes";

/** Trophy serangan/pertahanan semua anggota grup. Dimuat terpisah agar tabel tampil dulu. */
export function useRankedGroup(tag: string, groupTag: string | null, seasonId: number | null) {
  return useQuery<RankedGroupTrophies, Error>({
    queryKey: ["ranked-group", groupTag, seasonId],
    enabled: Boolean(groupTag && seasonId != null),
    queryFn: async ({ signal }) => {
      const qs = new URLSearchParams({
        tag,
        group: groupTag ?? "",
        season: String(seasonId ?? ""),
      });
      const res = await fetch(`/api/ranked/group?${qs}`, { signal });
      if (!res.ok) throw new Error("Gagal memuat trophy grup.");
      return (await res.json()) as RankedGroupTrophies;
    },
    staleTime: 3 * 60_000,
    refetchInterval: 3 * 60_000,
    retry: 1,
  });
}
