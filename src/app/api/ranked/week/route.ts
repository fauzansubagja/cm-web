import { isAxiosError } from "axios";
import { NextResponse } from "next/server";
import { getCache, setCache } from "@/lib/cache";
import { rateLimit } from "@/lib/rateLimit";
import {
  cleanTag,
  isValidTag,
  parseCocTime,
  type RankedGroupMember,
  type RankedLogItem,
  type RankedWeek,
} from "@/lib/rankedTypes";
import api from "@/service/axios";

const CACHE_TTL_SECONDS = 90;
const LIMIT_PER_MINUTE = 30;

interface RawLog {
  opponentPlayerTag?: string;
  opponentName?: string;
  stars?: number;
  destructionPercentage?: number;
  trophies?: number;
  creationTime?: string;
}

interface RawGroupMember {
  playerTag: string;
  playerName?: string;
  clanName?: string;
  leagueTrophies?: number;
  attackWinCount?: number;
  attackLoseCount?: number;
  defenseWinCount?: number;
  defenseLoseCount?: number;
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

function toLog(l: RawLog): RankedLogItem {
  return {
    tag: (l.opponentPlayerTag ?? "").replace(/^#/, ""),
    name: l.opponentName ?? "?",
    stars: l.stars ?? 0,
    destruction: l.destructionPercentage ?? 0,
    trophies: l.trophies ?? 0,
    time: parseCocTime(l.creationTime),
  };
}

const byTimeDesc = (a: RankedLogItem, b: RankedLogItem) =>
  (b.time ? Date.parse(b.time) : 0) - (a.time ? Date.parse(a.time) : 0);

export async function GET(req: Request) {
  const tag = cleanTag(new URL(req.url).searchParams.get("tag") ?? "");
  if (!isValidTag(tag)) {
    return NextResponse.json({ error: "Format player tag tidak valid." }, { status: 400 });
  }

  const limit = await rateLimit(`ranked:${clientIp(req)}`, LIMIT_PER_MINUTE, 60);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const cacheKey = `ranked-week:${tag}`;
  const cached = await getCache<RankedWeek>(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "X-Cache": "HIT", "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  }

  try {
    const hashTag = encodeURIComponent(`#${tag}`);
    const { data: p } = await api.get(`/players/${hashTag}`);

    const groupTag: string | undefined = p.currentLeagueGroupTag;
    const seasonId: number | undefined = p.currentLeagueSeasonId;

    let members: RankedGroupMember[] = [];
    let attacks: RankedLogItem[] = [];
    let defenses: RankedLogItem[] = [];

    if (groupTag && seasonId != null) {
      try {
        const { data: g } = await api.get(
          `/leaguegroup/${encodeURIComponent(groupTag)}/${seasonId}`,
          { params: { playerTag: `#${tag}` } },
        );
        const raw: RawGroupMember[] = g?.members ?? [];
        members = raw
          .map((m) => ({
            rank: 0,
            tag: m.playerTag.replace(/^#/, ""),
            name: m.playerName ?? "?",
            clanName: m.clanName ?? "",
            trophies: m.leagueTrophies ?? 0,
            atkWins: m.attackWinCount ?? 0,
            atkLosses: m.attackLoseCount ?? 0,
            defWins: m.defenseWinCount ?? 0,
            defLosses: m.defenseLoseCount ?? 0,
            isMe: m.playerTag.replace(/^#/, "") === tag,
          }))
          .sort((a, b) => b.trophies - a.trophies)
          .map((m, i) => ({ ...m, rank: i + 1 }));
        attacks = ((g?.attackLogs ?? []) as RawLog[]).map(toLog).sort(byTimeDesc);
        defenses = ((g?.defenseLogs ?? []) as RawLog[]).map(toLog).sort(byTimeDesc);
      } catch (e) {
        // 404 = belum/tidak ada grup untuk pemain ini → perlakukan sebagai "tidak di ranked".
        if (!(isAxiosError(e) && e.response?.status === 404)) throw e;
      }
    }

    const me = members.find((m) => m.isMe);
    const result: RankedWeek = {
      player: {
        tag,
        name: p.name ?? "?",
        townHallLevel: p.townHallLevel ?? 0,
        trophies: me?.trophies ?? p.trophies ?? 0,
        clanName: p.clan?.name ?? null,
        leagueName: p.leagueTier?.name ?? null,
        leagueIcon: p.leagueTier?.iconUrls?.small ?? null,
      },
      inRanked: members.length > 0,
      seasonId: seasonId ?? null,
      groupTag: members.length > 0 ? (groupTag ?? null) : null,
      group: { total: members.length, rank: me?.rank ?? null, members },
      attacks,
      defenses,
      fetchedAt: new Date().toISOString(),
    };

    await setCache(cacheKey, result, CACHE_TTL_SECONDS);
    return NextResponse.json(result, {
      headers: { "X-Cache": "MISS", "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  } catch (e) {
    if (isAxiosError(e)) {
      const status = e.response?.status;
      if (status === 404) {
        return NextResponse.json({ error: "Player tidak ditemukan." }, { status: 404 });
      }
      if (status === 429) {
        return NextResponse.json({ error: "API Clash of Clans sedang sibuk. Coba lagi." }, { status: 503 });
      }
    }
    console.error("ranked/week error", e);
    return NextResponse.json({ error: "Gagal mengambil data ranked." }, { status: 502 });
  }
}
