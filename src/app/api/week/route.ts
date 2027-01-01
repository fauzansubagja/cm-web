import { isAxiosError } from "axios";
import { type APIPlayer, normalizeTag } from "@/lib/type";
import { getWeekGroup } from "@/lib/week";
import api from "@/service/axios";

export const maxDuration = 60;

const fail = (error: string, status: number) =>
  Response.json({ error }, { status });

/** Ranked week seorang pemain (Legend II ke bawah) beserta seluruh grupnya. */
export async function GET(req: Request) {
  const tag = normalizeTag(new URL(req.url).searchParams.get("tag") ?? "");
  if (!/^[0-9A-Z]{3,15}$/.test(tag)) return fail("Format player tag tidak valid.", 400);

  try {
    const { data: player } = await api.get<APIPlayer>(`/players/${encodeURIComponent(`#${tag}`)}`);
    const tier = player.leagueTier?.name ?? "";
    if (tier === "Legend League I") {
      return fail("Your Week hanya untuk Legend II ke bawah. Legend I ada di menu Ranked.", 422);
    }
    const groupTag = player.currentLeagueGroupTag;
    const seasonId = player.currentLeagueSeasonId;
    if (!groupTag || !seasonId) {
      return fail("Pemain ini belum ikut turnamen ranked minggu ini.", 404);
    }

    const group = await getWeekGroup(groupTag, seasonId, player.tag);
    const own = group.logs.get(player.tag);
    return Response.json({
      player: { tag: player.tag, name: player.name, townHall: player.townHallLevel, tier, tierId: player.leagueTier?.id ?? 0 },
      rows: group.rows,
      attackLogs: own?.attacks ?? [],
      defenseLogs: own?.defenses ?? [],
      failed: group.failed,
    });
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 404) {
      return fail("Pemain atau grup minggu ini tidak ditemukan.", 404);
    }
    console.error("GET week:", isAxiosError(err) ? err.response?.status : err);
    return fail("Gagal mengambil data. Coba lagi sebentar.", 502);
  }
}
