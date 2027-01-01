import { NextResponse } from "next/server";
import { leagueDay, snapshotPlayer } from "@/lib/snapshot";
import { getSupabaseWriteClient } from "@/lib/supabaseAdmin";
import { normalizeTag } from "@/lib/type";

// Dipanggil oleh Vercel Cron / pg_cron. Lindungi dengan CRON_SECRET.
export const maxDuration = 60;

const CONCURRENCY = 4;
const MAX_PLAYERS_PER_RUN = 100;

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
