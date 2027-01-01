/** Tipe dan fungsi murni untuk fitur Ranked Tracker (aman dipakai di server maupun client). */

export interface RankedLogItem {
  tag: string;
  name: string;
  stars: number;
  destruction: number;
  trophies: number;
  time: string | null; // ISO
}

export interface RankedGroupMember {
  rank: number;
  tag: string;
  name: string;
  clanName: string;
  trophies: number;
  atkWins: number;
  atkLosses: number;
  defWins: number;
  defLosses: number;
  isMe: boolean;
}

export interface RankedWeek {
  player: {
    tag: string;
    name: string;
    townHallLevel: number;
    trophies: number;
    clanName: string | null;
    leagueName: string | null;
    leagueIcon: string | null;
  };
  inRanked: boolean;
  seasonId: number | null;
  groupTag: string | null;
  group: { total: number; rank: number | null; members: RankedGroupMember[] };
  attacks: RankedLogItem[];
  defenses: RankedLogItem[];
  fetchedAt: string;
}

export interface RankedGroupTrophies {
  /** key = player tag tanpa '#'. atk = total trophy serangan (+), def = total trophy pertahanan (−). */
  members: Record<string, { atk: number; def: number; atkN: number; defN: number }>;
  fetchedAt: string;
}

const TAG_RE = /^[0289PYLQGRJCUV]{3,15}$/;

/** decodeURIComponent yang tidak melempar error pada input rusak (mis. "%E0%A4"). */
export function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** "#abc0" → "ABC0" (tanpa #, huruf O menjadi angka 0 seperti di game). */
export function cleanTag(raw: string): string {
  return raw.trim().toUpperCase().replace(/^#/, "").replace(/O/g, "0");
}

export function isValidTag(tag: string): boolean {
  return TAG_RE.test(tag);
}

/** Format waktu CoC "20260901T123000.000Z" → ISO "2026-09-01T12:30:00.000Z". */
export function parseCocTime(value?: string | null): string | null {
  if (!value) return null;
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(?:\.(\d{3}))?Z?$/.exec(value);
  if (m) return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}.${m[7] ?? "000"}Z`;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const pct = (part: number, total: number) => (total ? (part / total) * 100 : 0);

export interface RankedStats {
  attackCount: number;
  defenseCount: number;
  avgStars: number;
  avgDestruction: number;
  threeStarRate: number;
  zeroStarRate: number;
  gained: number;
  lost: number;
  net: number;
  avgStarsConceded: number;
  notTripledRate: number;
}

export function computeStats(attacks: RankedLogItem[], defenses: RankedLogItem[]): RankedStats {
  const n = attacks.length;
  const d = defenses.length;
  const gained = sum(attacks.map((a) => a.trophies));
  const lost = sum(defenses.map((x) => Math.abs(x.trophies)));
  return {
    attackCount: n,
    defenseCount: d,
    avgStars: n ? sum(attacks.map((a) => a.stars)) / n : 0,
    avgDestruction: n ? sum(attacks.map((a) => a.destruction)) / n : 0,
    threeStarRate: pct(attacks.filter((a) => a.stars === 3).length, n),
    zeroStarRate: pct(attacks.filter((a) => a.stars === 0).length, n),
    gained,
    lost,
    net: gained - lost,
    avgStarsConceded: d ? sum(defenses.map((x) => x.stars)) / d : 0,
    notTripledRate: pct(defenses.filter((x) => x.stars < 3).length, d),
  };
}

/** Jumlah serangan per jam (0-23) menurut zona waktu browser. Hanya dipanggil di client. */
export function hourlyAttacks(attacks: RankedLogItem[]): number[] {
  const hours = Array.from({ length: 24 }, () => 0);
  for (const a of attacks) {
    if (!a.time) continue;
    const h = new Date(a.time).getHours();
    if (h >= 0 && h < 24) hours[h] += 1;
  }
  return hours;
}
