import { unstable_cache } from "next/cache";
import { getConfiguredClans } from "@/lib/clanData";
import {
  type APILeagueGroupList,
  type APIPlayer,
  type BattleItem,
  normalizeTag,
} from "@/lib/type";
import api from "@/service/axios";

export interface FeedBattle {
  type: "attack" | "defense";
  time: number; // epoch ms
  stars: number;
  destruction: number;
  trophies: number;
  opponentName: string;
  opponentTag: string;
  army: string;
}

export interface FeedEvent extends FeedBattle {
  id: string;
  tag: string;
  name: string;
  clan: string;
  legendOne: boolean;
  totalTrophies: number;
  day: string; // Legend Day (L1); kosong untuk liga mingguan
  battles: FeedBattle[]; // semua battle pemain pada hari/minggu itu
}

const LIMIT = 5;
const CONCURRENCY = 10;
const LEGEND = ["Legend League I", "Legend League II", "Legend League III"];
const enc = (tag: string) => encodeURIComponent(`#${normalizeTag(tag)}`);

/** Menerima epoch (detik/ms), format CoC (20261129T120000.000Z), atau ISO. */
function toMs(value: unknown): number {
  if (typeof value === "number") return value < 1e12 ? value * 1000 : value;
  const s = String(value ?? "").replace(
    /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/,
    "$1-$2-$3T$4:$5:$6",
  );
  return Date.parse(s) || 0;
}

/** Legend Day berganti pukul 05.00 UTC. */
const legendDay = (offset: number) =>
  new Date(Date.now() - 5 * 3_600_000 - offset * 86_400_000).toISOString().slice(0, 10);

type Who = { tag: string; name: string; clan: string; tier: string; trophies: number };

async function legendOneEvents(who: Who, day: string): Promise<FeedEvent[]> {
  const { data } = await api.get<{ attacks?: BattleItem[]; defenses?: BattleItem[] }>(
    `/v2/player/${enc(who.tag)}/legend/${day}/battlelog`,
  );
  const map = (type: FeedBattle["type"]) => (b: BattleItem): FeedBattle => ({
    type,
    time: toMs(b.time),
    stars: b.stars ?? 0,
    destruction: b.destructionPercentage ?? 0,
    trophies: Math.abs(b.trophies ?? 0),
    opponentName: b.opponent?.name ?? "?",
    opponentTag: b.opponent?.tag ?? "",
    army: b.shareCode ?? "",
  });
  const battles = [
    ...(data.attacks ?? []).map(map("attack")),
    ...(data.defenses ?? []).map(map("defense")),
  ];
  return toEvents(who, battles, day);
}

async function weeklyEvents(who: Who): Promise<FeedEvent[]> {
  const { data: p } = await api.get<APIPlayer>(`/players/${enc(who.tag)}`);
  if (!p.currentLeagueGroupTag || !p.currentLeagueSeasonId) return [];
  const { data } = await api.get<APILeagueGroupList>(
    `/leaguegroup/${encodeURIComponent(p.currentLeagueGroupTag)}/${p.currentLeagueSeasonId}`,
    { params: { playerTag: p.tag } },
  );
  const map = (type: FeedBattle["type"]) => (l: APILeagueGroupList["attackLogs"][number]): FeedBattle => ({
    type,
    time: toMs(l.creationTime),
    stars: l.stars,
    destruction: l.destructionPercentage,
    trophies: l.trophies,
    opponentName: l.opponentName,
    opponentTag: l.opponentPlayerTag,
    army: "",
  });
  const battles = [
    ...(data.attackLogs ?? []).map(map("attack")),
    ...(data.defenseLogs ?? []).map(map("defense")),
  ];
  return toEvents({ ...who, trophies: p.trophies }, battles, "");
}

function toEvents(who: Who, battles: FeedBattle[], day: string): FeedEvent[] {
  battles.sort((a, b) => b.time - a.time);
  // Hanya 5 terbaru per pemain yang mungkin masuk 5 terbaru global.
  return battles.slice(0, LIMIT).map((b, i) => ({
    ...b,
    id: `${who.tag}-${b.type}-${b.time}-${i}`,
    tag: who.tag,
    name: who.name,
    clan: who.clan,
    legendOne: who.tier === "Legend League I",
    totalTrophies: who.trophies,
    day,
    battles,
  }));
}

async function buildFeed(): Promise<FeedEvent[]> {
  const clans = await getConfiguredClans();
  const lists = await Promise.allSettled(
    clans.map(async (c) => {
      const { data } = await api.get(`/clans/${enc(c.tag)}/members`);
      return (data.items ?? []).map(
        (m: any): Who => ({
          tag: m.tag,
          name: m.name,
          clan: c.name,
          tier: m.leagueTier?.name ?? "",
          trophies: m.trophies ?? 0,
        }),
      ) as Who[];
    }),
  );
  if (clans.length && lists.every((l) => l.status === "rejected")) {
    throw new Error("Semua clan gagal dimuat");
  }
  const players = lists
    .flatMap((l) => (l.status === "fulfilled" ? l.value : []))
    .filter((p) => LEGEND.includes(p.tier));

  const events: FeedEvent[] = [];
  for (let i = 0; i < players.length; i += CONCURRENCY) {
    const results = await Promise.allSettled(
      players.slice(i, i + CONCURRENCY).map(async (p) => {
        if (p.tier !== "Legend League I") return weeklyEvents(p);
        const today = await legendOneEvents(p, legendDay(0));
        // Awal hari baru: pakai data kemarin supaya tidak kosong.
        return today.length ? today : legendOneEvents(p, legendDay(1));
      }),
    );
    for (const r of results) if (r.status === "fulfilled") events.push(...r.value);
  }
  return events.sort((a, b) => b.time - a.time).slice(0, LIMIT);
}

export const getFeed = unstable_cache(buildFeed, ["battle-feed"], { revalidate: 180 });
