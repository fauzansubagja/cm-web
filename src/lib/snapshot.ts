import { getSupabaseWriteClient } from "@/lib/supabaseAdmin";
import api from "@/service/axios";

type RawBattle = {
  time?: string;
  stars?: number;
  destructionPercentage?: number;
  trophies?: number;
};

/** League Day mulai 05:00 UTC (08:00 Helsinki). Mengembalikan tanggal hari liga. */
export function leagueDay(now = new Date()): string {
  const d = new Date(now.getTime() - 5 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

export async function snapshotPlayer(tag: string, day: string) {
  const sb = getSupabaseWriteClient();
  const enc = encodeURIComponent(`#${tag}`);

  const res = await api
    .get(`/v2/player/${enc}/legend/${day}/battlelog`)
    .catch(() => null);
  const attacks: RawBattle[] = res?.data?.attacks ?? [];
  const defenses: RawBattle[] = res?.data?.defenses ?? [];

  // Tetap tandai sudah dicek agar halaman pemain tidak memanggil API berulang
  await sb
    .from("tracked_players")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("tag", tag);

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

  return { tag, ok: !e1 && !e2, error: e1?.message ?? e2?.message };
}
