import { isAxiosError } from "axios";
import { NextResponse } from "next/server";
import api from "@/service/axios";
import { normalizeTag } from "@/lib/type";

const KNOWN_SEASON_START = "2026-12-28";
const KNOWN_SEASON_END = "2027-01-25";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ tag: string }> },
) {
  try {
    const { tag: raw } = await params;
    const tag = normalizeTag(raw);
    if (!/^[0-9A-Z]{3,15}$/.test(tag)) {
      return NextResponse.json({ error: "Tag tidak valid" }, { status: 400 });
    }

    const encoded = encodeURIComponent(`#${tag}`);
    const todayStr = new Date().toISOString().split("T")[0];
    const before = todayStr < KNOWN_SEASON_END ? todayStr : KNOWN_SEASON_END;

    const [seasonRes, seriesRes] = await Promise.all([
      api.get(`/v2/player/${encoded}/legend/season`).catch(() => null),
      api
        .get(
          `/v2/player/${encoded}/legend/series?time[after]=${KNOWN_SEASON_START}&time[before]=${before}`,
        )
        .catch(() => ({ data: { items: [] } })),
    ]);

    const rawItems = seriesRes.data?.items ?? [];
    const dataByDay = new Map<string, any>();
    for (const item of rawItems) {
      const d = item.day.split("T")[0];
      if (d >= KNOWN_SEASON_START && d <= todayStr) dataByDay.set(d, item);
    }

    const days: string[] = [];
    const cursor = new Date(KNOWN_SEASON_START);
    const end = new Date(todayStr > KNOWN_SEASON_END ? KNOWN_SEASON_END : todayStr);
    while (cursor <= end) {
      days.push(cursor.toISOString().split("T")[0]);
      cursor.setDate(cursor.getDate() + 1);
    }

    const items = days.map((day) => {
      const it = dataByDay.get(day);
      return {
        day,
        attacks: it?.attacks ?? 0,
        defenses: it?.defenses ?? 0,
        attackTrophies: it?.attackTrophies ?? 0,
        defenseTrophies: it?.defenseTrophies ?? 0,
        trophies: it?.trophies ?? 0,
        closingTrophies: it?.closingTrophies ?? null,
      };
    });

    return NextResponse.json({
      tag: `#${tag}`,
      seasonStart: `${KNOWN_SEASON_START}T05:00:00.000Z`,
      seasonEnd: `${KNOWN_SEASON_END}T05:00:00.000Z`,
      stats: seasonRes?.data?.stats ?? null,
      items,
    });
  } catch (error) {
    if (isAxiosError(error)) {
      return NextResponse.json(
        { error: error.response?.data || "Gagal" },
        { status: error.response?.status || 500 },
      );
    }
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
