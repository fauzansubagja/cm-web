import { getSupabaseWriteClient } from "@/lib/supabaseAdmin";
import { leagueDay, snapshotPlayer } from "@/lib/snapshot";
import { playersApi } from "@/service/endpoints";
import type { APIPlayer } from "@/lib/type";

const REFRESH_AFTER_MS = 5 * 60 * 1000;
const MAX_TRACKED = Number(process.env.MAX_TRACKED_PLAYERS ?? 2000);
const HISTORY_DAYS = 14;

export type DayRow = {
  day: string;
  attacks: number;
  defenses: number;
  attack_trophies: number;
  defense_trophies: number;
};

export type BattleRow = {
  day: string;
  type: "attack" | "defense";
  battle_time: string;
  stars: number;
  destruction: number;
  trophies: number;
};

export type PlayerOverview = {
  profile: APIPlayer;
  days: DayRow[];
  battles: BattleRow[];
  stats: {
    attacks: number;
    avgStars: number;
    threeStarRate: number;
    avgDestruction: number;
    netTrophies: number;
  } | null;
  lastUpdated: string | null;
};

export async function getPlayerOverview(
  tag: string,
): Promise<PlayerOverview | null> {
  let profile: APIPlayer;
  try {
    profile = await playersApi.getPlayer(tag);
  } catch {
    return null; // tag tidak ada atau API tidak bisa diakses
  }

  const sb = getSupabaseWriteClient();

  const { data: existing } = await sb
    .from("tracked_players")
    .select("tag,last_seen_at")
    .eq("tag", tag)
    .maybeSingle();

  let lastSeen: string | null = existing?.last_seen_at ?? null;

  if (!existing) {
    const { count } = await sb
      .from("tracked_players")
      .select("tag", { count: "exact", head: true });
    if ((count ?? 0) < MAX_TRACKED) {
      await sb.from("tracked_players").insert({
        tag,
        name: profile.name,
        town_hall: profile.townHallLevel,
        source: "search",
      });
    }
  } else {
    await sb
      .from("tracked_players")
      .update({ name: profile.name, town_hall: profile.townHallLevel })
      .eq("tag", tag);
  }

  const stale =
    !lastSeen || Date.now() - new Date(lastSeen).getTime() > REFRESH_AFTER_MS;
  if (stale) {
    await snapshotPlayer(tag, leagueDay());
    lastSeen = new Date().toISOString();
  }

  const since = new Date(Date.now() - HISTORY_DAYS * 86400 * 1000)
    .toISOString()
    .slice(0, 10);

  const [{ data: days }, { data: battles }] = await Promise.all([
    sb
      .from("player_days")
      .select("day,attacks,defenses,attack_trophies,defense_trophies")
      .eq("tag", tag)
      .gte("day", since)
      .order("day", { ascending: false }),
    sb
      .from("battles")
      .select("day,type,battle_time,stars,destruction,trophies")
      .eq("tag", tag)
      .gte("day", since)
      .order("battle_time", { ascending: false }),
  ]);

  const atk = (battles ?? []).filter((b) => b.type === "attack");
  const stats = atk.length
    ? {
        attacks: atk.length,
        avgStars: atk.reduce((s, b) => s + b.stars, 0) / atk.length,
        threeStarRate: atk.filter((b) => b.stars === 3).length / atk.length,
        avgDestruction:
          atk.reduce((s, b) => s + b.destruction, 0) / atk.length,
        // Asumsi: trophy pertahanan bernilai bertanda (negatif saat kalah)
        netTrophies: (days ?? []).reduce(
          (s, d) => s + d.attack_trophies + d.defense_trophies,
          0,
        ),
      }
    : null;

  return {
    profile,
    days: (days ?? []) as DayRow[],
    battles: (battles ?? []) as BattleRow[],
    stats,
    lastUpdated: lastSeen,
  };
}
