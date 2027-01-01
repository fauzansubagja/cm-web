import { NextResponse } from "next/server";
import { getSupabaseWriteClient } from "@/lib/supabaseAdmin";
import { normalizeTag } from "@/lib/type";
import api from "@/service/axios";

// Dipanggil oleh Vercel Cron / pg_cron. Lindungi dengan CRON_SECRET.
export const maxDuration = 60;

const CONCURRENCY = 4;
const MAX_PLAYERS_PER_RUN = 100;

type RawBattle = {
  time?: string;
  stars?: number;
  destructionPercentage?: number;
  trophies?: number;
};

/** League Day mulai 05:00 UTC (08:00 Helsinki). Pakai tanggal "hari liga". */
function leagueDay(now = new Date()): string {
  const d = new Date(now.getTime() - 5 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

async function snapshotPlayer(tag: string, day: string) {
  const sb = getSupabaseWriteClient();
  const enc = encodeURIComponent(`#${tag}`);

  const res = await api
    .get(`/v2/player/${enc}/legend/${day}/battlelog`)
    .catch(() => null);
  const attacks: RawBattle[] = res?.data?.attacks ?? [];
  const defenses: RawBattle[] = res?.data?.defenses ?? [];
  if (!attacks.length && !defenses.length) return { tag, skipped: true };

  const rows = [
    ...attacks.map((b) => ({ ...b, type: "attack" as const })),
    ...defenses.map((b) => ({ ...b, type: "defense" as const })),
  ]
    .filter((b) => b.time)
    .map((b) => ({
      tag,
      day,
      type: b.type,
      battle_time: b.time as string,
      stars: b.stars ?? 0,
      destruction: b.destructionPercentage ?? 0,
      trophies: b.trophies ?? 0,
    }));

  const sum = (list: RawBattle[]) =>
    list.reduce((s, b) => s + (b.trophies ?? 0), 0);

  const { error: e1 } = await sb
    .from("battles")
    .upsert(rows, { onConflict: "tag,day,type,battle_time" });
  const { error: e2 } = await sb.from("player_days").upsert(
    {
      tag,
      day,
      attacks: attacks.length,
      defenses: defenses.length,
      attack_trophies: sum(attacks),
      defense_trophies: sum(defenses),
      fetched_at: new Date().toISOString(),
    },
    { onConflict: "tag,day" },
  );
  await sb
    .from("tracked_players")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("tag", tag);

  return { tag, ok: !e1 && !e2, error: e1?.message ?? e2?.message };
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = getSupabaseWriteClient();
  const day = leagueDay();

  // Pemain yang paling lama belum di-snapshot didahulukan
  const { data: players, error } = await sb
    .from("tracked_players")
    .select("tag")
    .order("last_seen_at", { ascending: true, nullsFirst: true })
    .limit(MAX_PLAYERS_PER_RUN);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const tags = (players ?? []).map((p) => normalizeTag(p.tag));
  const results: unknown[] = [];
  for (let i = 0; i < tags.length; i += CONCURRENCY) {
    const chunk = tags.slice(i, i + CONCURRENCY);
    results.push(...(await Promise.all(chunk.map((t) => snapshotPlayer(t, day)))));
  }

  return NextResponse.json({ day, processed: tags.length, results });
}
