import { NextResponse } from "next/server";
import { getCache, setCache } from "@/lib/cache";
import type { BattleItem } from "@/lib/type";
import { normalizeTag } from "@/lib/type";
import api from "@/service/axios";

const TTL_SECONDS = 180;

function compact(list: BattleItem[], type: "attack" | "defense") {
  return list.map((b) => ({
    type,
    time: b.time,
    stars: b.stars ?? 0,
    destruction: b.destructionPercentage ?? 0,
    destructionPercentage: b.destructionPercentage ?? 0,
    trophies: b.trophies ?? 0,
    duration: b.duration ?? 0,
  }));
}

/** Battlelog satu pemain untuk satu hari. Dipanggil lazy saat baris hari dibuka. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tag = normalizeTag(searchParams.get("tag") ?? "");
  const day = searchParams.get("day") ?? "";

  if (!/^[0-9A-Z]{3,15}$/.test(tag) || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return NextResponse.json({ error: "Parameter tidak valid" }, { status: 400 });
  }

  const key = `legend-battlelog:${tag}:${day}`;
  const hit = getCache<unknown>(key);
  if (hit) {
    return NextResponse.json(hit, { headers: { "X-Cache": "HIT" } });
  }

  try {
    const res = await api
      .get(`/v2/player/${encodeURIComponent(`#${tag}`)}/legend/${day}/battlelog`)
      .catch(() => null);
    const data = {
      attacks: compact(res?.data?.attacks ?? [], "attack"),
      defenses: compact(res?.data?.defenses ?? [], "defense"),
    };
    setCache(key, data, TTL_SECONDS);
    return NextResponse.json(data, {
      headers: {
        "X-Cache": "MISS",
        "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "Gagal mengambil battlelog" }, { status: 500 });
  }
}
