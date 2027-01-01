import type { APILeagueGroupList, APILeagueGroupLog, APILeagueGroupMember } from "@/lib/type";
import api from "@/service/axios";

export interface SideStat {
  count: number;
  stars: number;
  destruction: number; // rata-rata %
  trophies: number;
}

export interface WeekRow {
  tag: string;
  name: string;
  clan: string;
  trophies: number;
  // null = log pemain ini gagal dimuat
  off: SideStat | null;
  def: SideStat | null;
}

export interface WeekGroup {
  rows: WeekRow[];
  logs: Map<string, { attacks: APILeagueGroupLog[]; defenses: APILeagueGroupLog[] }>;
  failed: number;
}

const TTL_MS = 5 * 60_000;
const CONCURRENCY = 10;
// Satu promise per grup: permintaan bersamaan tidak memicu ±100 request dua kali.
const groups = new Map<string, { at: number; data: Promise<WeekGroup> }>();

function summarize(logs: APILeagueGroupLog[]): SideStat {
  const sum = (f: (l: APILeagueGroupLog) => number) => logs.reduce((s, l) => s + (f(l) || 0), 0);
  return {
    count: logs.length,
    stars: sum((l) => l.stars),
    destruction: logs.length ? sum((l) => l.destructionPercentage) / logs.length : 0,
    trophies: sum((l) => l.trophies),
  };
}

async function build(groupTag: string, seasonId: number, viewer: string): Promise<WeekGroup> {
  const url = `/leaguegroup/${encodeURIComponent(groupTag)}/${seasonId}`;
  const get = (playerTag: string) =>
    api.get<APILeagueGroupList>(url, { params: { playerTag } }).then((r) => r.data);

  const members: APILeagueGroupMember[] = (await get(viewer)).members ?? [];
  const logs: WeekGroup["logs"] = new Map();
  let failed = 0;

  for (let i = 0; i < members.length; i += CONCURRENCY) {
    await Promise.all(
      members.slice(i, i + CONCURRENCY).map(async (m) => {
        try {
          const data = await get(m.playerTag);
          const byTime = (a: APILeagueGroupLog, b: APILeagueGroupLog) =>
            String(a.creationTime).localeCompare(String(b.creationTime));
          logs.set(m.playerTag, {
            attacks: [...(data.attackLogs ?? [])].sort(byTime),
            defenses: [...(data.defenseLogs ?? [])].sort(byTime),
          });
        } catch {
          failed += 1;
        }
      }),
    );
  }

  const rows = members.map((m): WeekRow => {
    const l = logs.get(m.playerTag);
    return {
      tag: m.playerTag,
      name: m.playerName,
      clan: m.clanName,
      trophies: m.leagueTrophies,
      off: l ? summarize(l.attacks) : null,
      def: l ? summarize(l.defenses) : null,
    };
  });
  rows.sort(
    (a, b) =>
      b.trophies - a.trophies ||
      (b.off?.stars ?? 0) - (a.off?.stars ?? 0) ||
      (b.off?.destruction ?? 0) - (a.off?.destruction ?? 0),
  );
  return { rows, logs, failed };
}

export function getWeekGroup(groupTag: string, seasonId: number, viewer: string): Promise<WeekGroup> {
  const key = `${groupTag}:${seasonId}`;
  const now = Date.now();
  for (const [k, v] of groups) if (now - v.at > TTL_MS) groups.delete(k);

  const hit = groups.get(key);
  if (hit) return hit.data;

  const data = build(groupTag, seasonId, viewer);
  groups.set(key, { at: now, data });
  // Hasil gagal atau tidak lengkap jangan disimpan.
  data.then((g) => g.failed && groups.delete(key)).catch(() => groups.delete(key));
  return data;
}
