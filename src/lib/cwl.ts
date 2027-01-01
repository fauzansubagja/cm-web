import { unstable_cache } from "next/cache";
import { buildCwlSummary } from "@/lib/cwlBuild";
import { CWL_DAYS, type CwlSummary } from "@/lib/cwlTypes";
import type { APIClanWar } from "@/lib/type";
import { clanWarLeaguesApi, officialClansApi } from "@/service/endpoints";

const CACHE_TTL_SECONDS = 120;

/**
 * Ambil group CWL sebuah clan beserta semua war Day 1-7.
 * Mengembalikan null jika clan tidak sedang berada di group CWL.
 * Hasil di-cache beberapa menit agar halaman tidak menembak puluhan request tiap dibuka.
 */
async function fetchCwlSummary(clanTag: string): Promise<CwlSummary | null> {
  const group = await officialClansApi.getWarLeagueGroup(clanTag);
  if (!group) return null;

  const wars: { round: number; war: APIClanWar }[] = [];
  await Promise.all(
    (group.rounds ?? []).slice(0, CWL_DAYS).flatMap((r, round) =>
      (r.warTags ?? [])
        .filter((tag) => tag && tag !== "#0")
        .map(async (tag) => {
          try {
            wars.push({ round, war: await clanWarLeaguesApi.getWar(tag) });
          } catch {
            // War yang gagal dimuat dilewati; hari tersebut tampil sebagai belum tersedia.
          }
        }),
    ),
  );

  return buildCwlSummary(clanTag, group, wars);
}

// Cache data Next.js: dipakai bersama antar-request, dan data lama langsung
// disajikan sementara data baru diambil di latar belakang.
export const getCwlSummary = unstable_cache(fetchCwlSummary, ["cwl-summary"], {
  revalidate: CACHE_TTL_SECONDS,
});
