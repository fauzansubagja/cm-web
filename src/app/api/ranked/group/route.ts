import { isAxiosError } from "axios";
import { NextResponse } from "next/server";
import { getCache, setCache } from "@/lib/cache";
import { rateLimit } from "@/lib/rateLimit";
import { cleanTag, isValidTag, type RankedGroupTrophies } from "@/lib/rankedTypes";
import api from "@/service/axios";

export const maxDuration = 30;

const CACHE_TTL_SECONDS = 180;
const LIMIT_PER_MINUTE = 10;
const CONCURRENCY = 8;
const GROUP_TAG_RE = /^[0-9A-Za-z#_-]{3,40}$/;

interface RawLog {
  trophies?: number;
}

function clientIp(req: Request): string {
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/**
 * Total trophy serangan (+) dan pertahanan (−) untuk SETIAP pemain dalam satu grup ranked.
 * API hanya memberi log per pemain, jadi kita ambil satu per anggota (dibatasi konkurensi)
 * lalu cache per grup+season: semua pemain di grup yang sama berbagi hasil yang sama.
 */
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const tag = cleanTag(params.get("tag") ?? "");
  const groupTag = params.get("group") ?? "";
  const season = params.get("season") ?? "";

  if (!isValidTag(tag) || !GROUP_TAG_RE.test(groupTag) || !/^\d{1,8}$/.test(season)) {
    return NextResponse.json({ error: "Parameter tidak valid." }, { status: 400 });
  }

  const cacheKey = `ranked-group:v2:${groupTag}:${season}`; // v2: Bertahan = Trophy − Serang
  const cached = await getCache<RankedGroupTrophies>(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: { "X-Cache": "HIT" } });
  }

  const limit = await rateLimit(`ranked-group:${clientIp(req)}`, LIMIT_PER_MINUTE, 60);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  try {
    const base = `/leaguegroup/${encodeURIComponent(groupTag)}/${season}`;
    const { data: g } = await api.get(base, { params: { playerTag: `#${tag}` } });
    const groupMembers = (g?.members ?? []) as { playerTag: string; leagueTrophies?: number }[];
    const tags: string[] = groupMembers.map((m) => m.playerTag.replace(/^#/, ""));
    // Trophy total tiap pemain (kolom "Trophy"): Serang + Bertahan harus selalu sama dengan ini.
    const total: Record<string, number> = {};
    for (const m of groupMembers) total[m.playerTag.replace(/^#/, "")] = m.leagueTrophies ?? 0;

    const members: RankedGroupTrophies["members"] = {};

    for (let i = 0; i < tags.length; i += CONCURRENCY) {
      const chunk = tags.slice(i, i + CONCURRENCY);
      const results = await Promise.allSettled(
        chunk.map(async (t) => {
          const { data } = await api.get(base, { params: { playerTag: `#${t}` } });
          const atkLogs = ((data?.attackLogs ?? []) as RawLog[]).map((l) => l.trophies ?? 0);
          const defCount = ((data?.defenseLogs ?? []) as RawLog[]).length;
          const atk = sum(atkLogs);
          // Bertahan = Trophy − Serang, sehingga Serang + Bertahan = Trophy pemain.
          return { t, atk, def: (total[t] ?? 0) - atk, atkN: atkLogs.length, defN: defCount };
        }),
      );
      results.forEach((r) => {
        if (r.status === "fulfilled") {
          members[r.value.t] = {
            atk: r.value.atk,
            def: r.value.def,
            atkN: r.value.atkN,
            defN: r.value.defN,
          };
        }
      });
    }

    const result: RankedGroupTrophies = { members, fetchedAt: new Date().toISOString() };
    await setCache(cacheKey, result, CACHE_TTL_SECONDS);
    return NextResponse.json(result, { headers: { "X-Cache": "MISS" } });
  } catch (e) {
    if (isAxiosError(e) && e.response?.status === 404) {
      return NextResponse.json({ error: "Grup tidak ditemukan." }, { status: 404 });
    }
    console.error("ranked/group error", e);
    return NextResponse.json({ error: "Gagal mengambil data grup." }, { status: 502 });
  }
}
