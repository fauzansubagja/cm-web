import { isAxiosError } from "axios";
import { NextResponse } from "next/server";
import { isAdminSession } from "@/lib/adminAuth";
import { getCache, setCache } from "@/lib/cache";
import type { APIClanMember, LegendSeriesItem } from "@/lib/type";
import api from "@/service/axios";
import { getAllClanMembers } from "@/lib/legendMembers";

const CACHE_KEY = "legend_league_1";
const CACHE_TTL_SECONDS = 180;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh =
      searchParams.get("forceRefresh") === "true" && (await isAdminSession());

    if (!forceRefresh) {
      const cachedData = getCache(CACHE_KEY);
      if (cachedData) {
        return NextResponse.json(cachedData, {
          headers: {
            "X-Cache": "HIT",
            "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300",
          },
        });
      }
    }

    const members = await getAllClanMembers();

    const legendLeagueMembers = members
      .filter((member) => member.leagueTier?.name === "Legend League I")
      .sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0));

    // Proses data pemain per kelompok (chunk) agar koneksi tetap stabil
    const chunkSize = 10;
    const legendHistory: Array<{
      tag: string;
      name: string;
      stat: unknown;
      trophies: number;
      totalattackTrophies?: number;
      totaldefenseTrophies?: number;
      leagueTier?: APIClanMember["leagueTier"];
      rankedHistory?: {
        items: Array<{
          day: string;
          attacks: number;
          defenses: number;
          attackTrophies: number;
          defenseTrophies: number;
          trophies: number;
        }>;
      } | null;
      rankday?: Array<{
        day: string;
        battlelog: {
          attacks: Array<{
            type: "attack";
            time?: string;
            stars?: number;
            destruction?: number;
            destructionPercentage?: number;
            trophies?: number;
          }>;
          defenses: Array<{
            type: "defense";
            time?: string;
            stars?: number;
            destruction?: number;
            destructionPercentage?: number;
            trophies?: number;
          }>;
          items: Array<{
            type: "attack" | "defense";
            time?: string;
            stars?: number;
            destruction?: number;
            destructionPercentage?: number;
            trophies?: number;
          }>;
        };
      }>;
      error?: string;
    }> = [];

    for (let i = 0; i < legendLeagueMembers.length; i += chunkSize) {
      const chunk = legendLeagueMembers.slice(i, i + chunkSize);
      const chunkResults = await Promise.allSettled(
        chunk.map(async (member) => {
          const rawMemberTag = member.tag.trim().toUpperCase();
          const memberTagWithHash = rawMemberTag.startsWith("#")
            ? rawMemberTag
            : `#${rawMemberTag}`;
          const encodedPTag = encodeURIComponent(memberTagWithHash);

          const statRankRes = await api
            .get(`/v2/player/${encodedPTag}/legend/season`)
            .catch(() => null);

          // Season aktual: 28 Dec 2026 – 25 Jan 2027
          const KNOWN_SEASON_START = "2026-12-28";
          const KNOWN_SEASON_END = "2027-01-25";

          const apiStart = statRankRes?.data?.seasonStart?.split("T")[0] ?? null;
          const apiEnd = statRankRes?.data?.seasonEnd?.split("T")[0] ?? null;

          // Pakai known dates untuk header & filter
          const startDateStr = KNOWN_SEASON_START;
          const endDateStr = KNOWN_SEASON_END;

          // Hanya ambil sampai hari ini (jangan include hari masa depan)
          const todayStr = new Date().toISOString().split("T")[0];
          const effectiveBefore = todayStr < endDateStr ? todayStr : endDateStr;

          const seriesParams = new URLSearchParams();
          seriesParams.set("time[after]", startDateStr);
          seriesParams.set("time[before]", effectiveBefore);

          const seriesUrl = `/v2/player/${encodedPTag}/legend/series?${seriesParams.toString()}`;

          const seriesRes = await api.get(seriesUrl).catch(() => ({ data: { items: [] } }));

          const rawItems: LegendSeriesItem[] = seriesRes.data?.items ?? [];

          // Buat map hari yang punya data
          const dataByDay = new Map<string, LegendSeriesItem>();
          for (const item of rawItems) {
            const d = item.day.split("T")[0];
            if (d >= startDateStr && d <= todayStr) {
              dataByDay.set(d, item);
            }
          }

          // Generate semua hari dari season start sampai hari ini
          const allDays: string[] = [];
          const cursor = new Date(startDateStr);
          const end = new Date(todayStr > endDateStr ? endDateStr : todayStr);
          while (cursor <= end) {
            allDays.push(cursor.toISOString().split("T")[0]);
            cursor.setDate(cursor.getDate() + 1);
          }

          const filteredItems = allDays.map((day) => {
            const item = dataByDay.get(day);
            return {
              day,
              attacks: item?.attacks ?? 0,
              defenses: item?.defenses ?? 0,
              attackTrophies: item?.attackTrophies ?? 0,
              defenseTrophies: item?.defenseTrophies ?? 0,
              trophies: item?.trophies ?? 0,
              closingTrophies: item?.closingTrophies ?? null,
            };
          });

          // Gunakan filteredItems untuk proses selanjutnya
          const compactItems = [...filteredItems]
            .sort((a, b) => b.day.localeCompare(a.day)); // newest first

          // Total trofi serangan dan pertahanan dihitung dari seluruh hari di musim ini
          const totalattackTrophies = compactItems.reduce(
            (sum, atk) => sum + (atk.attackTrophies || 0),
            0,
          );
          const totaldefenseTrophies = compactItems.reduce(
            (sum, def) => sum + (def.defenseTrophies || 0),
            0,
          );

          // Battlelog per hari TIDAK diambil di sini lagi: dimuat lazy lewat
          // /api/leagues/legends/battlelog saat baris hari dibuka di UI.

          // Normalisasi stats musim agar sinkron dengan ekspektasi tampilan UI
          const rawStats = statRankRes?.data?.stats ?? null;
          const stat = rawStats
            ? {
                ...rawStats,
                attack: {
                  stars: rawStats.offenseStars
                    ? Number(
                        (
                          (rawStats.offenseStars.one * 1 +
                            rawStats.offenseStars.two * 2 +
                            rawStats.offenseStars.three * 3) /
                          (rawStats.attacks || 1)
                        ).toFixed(2),
                      )
                    : (rawStats.attack?.stars ?? 0),
                  destruction: rawStats.attack?.destruction ?? 0,
                  trophies: rawStats.averageOffense
                    ? Math.round(rawStats.averageOffense)
                    : (rawStats.attack?.trophies ?? 0),
                },
                defense: {
                  stars: rawStats.defenseStars
                    ? Number(
                        (
                          (rawStats.defenseStars.one * 1 +
                            rawStats.defenseStars.two * 2 +
                            rawStats.defenseStars.three * 3) /
                          (rawStats.defenses || 1)
                        ).toFixed(2),
                      )
                    : (rawStats.defense?.stars ?? 0),
                  destruction: rawStats.defense?.destruction ?? 0,
                  trophies: rawStats.averageDefense
                    ? Math.round(rawStats.averageDefense)
                    : (rawStats.defense?.trophies ?? 0),
                },
              }
            : null;

          return {
            tag: member.tag,
            name: member.name,
            stat,
            trophies: member.trophies,
            totalattackTrophies,
            totaldefenseTrophies,
            leagueTier: member.leagueTier,
            seasonStart: `${KNOWN_SEASON_START}T05:00:00.000Z`,
            seasonEnd: `${KNOWN_SEASON_END}T05:00:00.000Z`,
            rankedHistory: {
              items: compactItems,
            },
          };
        }),
      );

      chunkResults.forEach((result, index) => {
        if (result.status === "fulfilled") {
          legendHistory.push(result.value);
        } else {
          const member = chunk[index];
          legendHistory.push({
            tag: member.tag,
            name: member.name,
            stat: null,
            trophies: member.trophies,
            leagueTier: member.leagueTier,
            rankedHistory: null,
            error: "History tidak tersedia",
          });
        }
      });
    }

    const responseData = {
      success: true,
      total: legendHistory.length,
      members: legendHistory,
    };

    setCache(CACHE_KEY, responseData, CACHE_TTL_SECONDS);

    return NextResponse.json(responseData, {
      headers: {
        "X-Cache": "MISS",
        "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    if (isAxiosError(error)) {
      console.error(
        "Axios Error:",
        error.response?.status,
        error.response?.data,
      );
      return NextResponse.json(
        { error: error.response?.data || "Gagal mengambil data" },
        { status: error.response?.status || 500 },
      );
    }

    console.error("Server Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
