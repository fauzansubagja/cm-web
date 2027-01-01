"use client";

import { useQuery } from "@tanstack/react-query";
import { Fragment, useMemo, useState } from "react";
import {
  LbCard,
  LegendControls,
  RankNum,
  type SortOption,
  StatRow,
  TierIcon,
  signed,
} from "@/components/legend";
import {
  type LegendBattleLogItem,
  type LegendMember,
  useLegendLeaderboard,
} from "@/hook/useLegend1Leaderboard";

export type { SortOption };

function atkTrophiesOf(m: LegendMember): number {
  return Number(
    m.totalattackTrophies ??
      m.stat?.attackTrophies ??
      m.stat?.attack?.trophies ??
      m.rankedHistory?.items?.[0]?.attackTrophies ??
      0,
  );
}

function defTrophiesOf(m: LegendMember): number {
  return Number(
    m.totaldefenseTrophies ??
      m.stat?.defenseTrophies ??
      m.stat?.defense?.trophies ??
      m.rankedHistory?.items?.[0]?.defenseTrophies ??
      0,
  );
}

export default function Legend1Leaderboard() {
  const [sortBy, setSortBy] = useState<SortOption>("trophies");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedTag, setExpandedTag] = useState<string | null>(null);

  const { members, total, loading, isFetching, error, refetch } = useLegendLeaderboard(1);

  const processed = useMemo(() => {
    const q = searchTerm.trim().toLowerCase().replace(/^#/, "");
    const list = members.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.tag.toLowerCase().replace("#", "").includes(q),
    );
    const byTrophies = (a: LegendMember, b: LegendMember) => (b.trophies ?? 0) - (a.trophies ?? 0);
    return [...list].sort((a, b) => {
      if (sortBy === "atk") return atkTrophiesOf(b) - atkTrophiesOf(a) || byTrophies(a, b);
      if (sortBy === "def") return defTrophiesOf(b) - defTrophiesOf(a) || byTrophies(a, b);
      return byTrophies(a, b);
    });
  }, [members, searchTerm, sortBy]);

  const trophyList = members.map((m) => m.trophies ?? 0);
  const highest = trophyList.length ? Math.max(...trophyList) : 0;
  const average = trophyList.length ? trophyList.reduce((a, b) => a + b, 0) / trophyList.length : 0;
  const top = [...members].sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0))[0];

  return (
    <>
      <div className="page-header">
        <h1>Ranked Leaderboard</h1>
        <p>Legend League I · trofi seluruh member clan</p>
      </div>

      <LegendControls
        total={total}
        sortBy={sortBy}
        onSort={setSortBy}
        searchTerm={searchTerm}
        onSearch={setSearchTerm}
        onRefresh={() => refetch()}
        refreshing={isFetching}
      />

      {error && <div className="alert">Terjadi kesalahan saat memuat data: {error}</div>}

      {!loading && !error && (
        <StatRow players={members.length} highest={highest} average={average} topName={top?.name} />
      )}

      <LbCard title="Legend League I" badge={`${processed.length} players`}>
        {loading ? (
          <p className="empty-state">
            <span className="spin">↻</span> Memuat data Legend League I...
          </p>
        ) : processed.length === 0 ? (
          <p className="empty-state">
            {searchTerm
              ? `Tidak ada pemain yang cocok dengan "${searchTerm}".`
              : "Belum ada data anggota untuk Legend League I."}
          </p>
        ) : (
          <table className="player-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th className="num">Trofi</th>
                <th className="hide-mobile">Serangan</th>
                <th className="hide-mobile">Pertahanan</th>
                <th aria-label="Detail" />
              </tr>
            </thead>
            <tbody>
              {processed.map((m, i) => (
                <MemberRow
                  key={m.tag}
                  rank={i + 1}
                  member={m}
                  open={expandedTag === m.tag}
                  onToggle={() => setExpandedTag((p) => (p === m.tag ? null : m.tag))}
                />
              ))}
            </tbody>
          </table>
        )}
      </LbCard>
    </>
  );
}

function MemberRow({
  rank,
  member,
  open,
  onToggle,
}: {
  rank: number;
  member: LegendMember;
  open: boolean;
  onToggle: () => void;
}) {
  const latest = member.rankedHistory?.items?.[0];
  const stat = member.stat && !Array.isArray(member.stat) ? member.stat : null;
  const atkCount = stat?.attacks ?? latest?.attacks ?? 0;
  const defCount = stat?.defenses ?? latest?.defenses ?? 0;
  const atkT = member.totalattackTrophies ?? atkTrophiesOf(member);
  const defT = member.totaldefenseTrophies ?? defTrophiesOf(member);

  return (
    <Fragment>
      <tr
        className={`lb-row${open ? " open" : ""}`}
        onClick={onToggle}
        tabIndex={0}
        aria-expanded={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        <td>
          <RankNum pos={rank} />
        </td>
        <td>
          <span className="player-name">
            <TierIcon url={member.leagueTier?.iconUrls?.small} name={member.leagueTier?.name} />
            <span>
              {member.name || "Tanpa Nama"}
              <span className="sub mono">{member.tag}</span>
            </span>
          </span>
          <span className="only-mobile sub">
            ⚔ <span className="up">{signed(atkT)}</span> · 🛡 <span className="down">{signed(defT)}</span>
          </span>
        </td>
        <td className="num gold" style={{ fontWeight: 800 }}>
          {(member.trophies ?? 0).toLocaleString()}
        </td>
        <td className="hide-mobile">
          <div className="cell-pair">
            <b className="up">{signed(atkT)}</b>
            <small>{atkCount} atk</small>
          </div>
        </td>
        <td className="hide-mobile">
          <div className="cell-pair">
            <b className="down">{signed(defT)}</b>
            <small>{defCount} def</small>
          </div>
        </td>
        <td className="num">
          <span className="lb-chevron" aria-hidden="true">
            ▾
          </span>
        </td>
      </tr>

      {open && (
        <tr className="lb-detail static">
          <td colSpan={6}>
            {member.error ? <p className="down">{member.error}</p> : <DayList member={member} />}
          </td>
        </tr>
      )}
    </Fragment>
  );
}

function DayList({ member }: { member: LegendMember }) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  const items = [...(member.rankedHistory?.items ?? [])].sort((a, b) => a.day.localeCompare(b.day));

  const formatSeason = (iso?: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };

  const seasonLabel = member.seasonStart && member.seasonEnd
    ? `${formatSeason(member.seasonStart)} – ${formatSeason(member.seasonEnd)}`
    : "Riwayat harian";

  const totalAtk = items.reduce((s, it) => s + (it.attacks ?? 0), 0);
  const totalDef = items.reduce((s, it) => s + (it.defenses ?? 0), 0);

  // Hitung START/END dari closingTrophies
  const rows = items.map((item, idx) => {
    const end = item.closingTrophies ?? null;
    const net = item.trophies ?? 0;
    const start = end != null ? end - net : null;
    return { ...item, start, end, net, dayNum: idx + 1 };
  });

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>
          Legend Season Logs ({seasonLabel})
        </div>
        <div className="muted" style={{ fontSize: "0.8rem", marginTop: 2 }}>
          • {totalAtk} attacks and {totalDef} defenses won
        </div>
      </div>

      {items.length === 0 ? (
        <p className="muted" style={{ fontSize: "0.85rem" }}>
          Belum ada riwayat harian Legend League.
        </p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
            <thead>
              <tr style={{ color: "var(--text-3)", fontWeight: 600, textAlign: "right" }}>
                <th style={{ textAlign: "left", padding: "6px 8px" }}>DAY</th>
                <th style={{ padding: "6px 8px" }}>ATK</th>
                <th style={{ padding: "6px 8px" }}>DEF</th>
                <th style={{ padding: "6px 8px" }}>+/-</th>
                <th style={{ padding: "6px 8px" }}>START</th>
                <th style={{ padding: "6px 8px" }}>END</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const dayOpen = openDay === row.day;
                return (
                  <Fragment key={`${member.tag}-${row.day}`}>
                    <tr
                      onClick={() => setOpenDay(dayOpen ? null : row.day)}
                      style={{ cursor: "pointer", borderTop: "1px solid var(--border)" }}
                    >
                      <td style={{ padding: "8px", fontWeight: 600 }}>{row.dayNum}</td>
                      <td className="up" style={{ textAlign: "right", padding: "8px", fontWeight: 700 }}>
                        {signed(row.attackTrophies ?? 0)}*
                      </td>
                      <td className="down" style={{ textAlign: "right", padding: "8px", fontWeight: 700 }}>
                        {signed(row.defenseTrophies ?? 0)}*
                      </td>
                      <td className={row.net >= 0 ? "up" : "down"} style={{ textAlign: "right", padding: "8px", fontWeight: 800 }}>
                        {signed(row.net)}
                      </td>
                      <td style={{ textAlign: "right", padding: "8px" }}>{row.start ?? "—"}</td>
                      <td style={{ textAlign: "right", padding: "8px" }}>{row.end ?? "—"}</td>
                    </tr>
                    {dayOpen && (
                      <tr>
                        <td colSpan={6} style={{ padding: "0 8px 8px" }}>
                          <DayBattles tag={member.tag} day={row.day} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          <p className="muted" style={{ fontSize: "0.75rem", textAlign: "center", marginTop: 10 }}>
            The information may not include all attacks and defenses.
          </p>
        </div>
      )}
    </div>
  );
}

function DayBattles({ tag, day }: { tag: string; day: string }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["legend-battlelog", tag, day],
    queryFn: async ({ signal }) => {
      const res = await fetch(
        `/api/leagues/legends/battlelog?tag=${encodeURIComponent(tag.replace(/^#/, ""))}&day=${day}`,
        { signal },
      );
      if (!res.ok) throw new Error("Gagal memuat battlelog");
      return (await res.json()) as {
        attacks: LegendBattleLogItem[];
        defenses: LegendBattleLogItem[];
      };
    },
    staleTime: 3 * 60 * 1000,
  });

  const attacks = data?.attacks ?? [];
  const defenses = data?.defenses ?? [];

  const sum = (list: LegendBattleLogItem[]) => list.reduce((s, b) => s + (b.trophies ?? 0), 0);
  const avg = (list: LegendBattleLogItem[]) => list.length ? (sum(list) / list.length).toFixed(1) : "0";

  const relativeTime = (iso?: string) => {
    if (!iso) return "";
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} minutes ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hours ago`;
    return `${Math.floor(hrs / 24)} days ago`;
  };

  const BattleCol = ({
    title,
    count,
    list,
    kind,
  }: {
    title: string;
    count: number;
    list: LegendBattleLogItem[];
    kind: "atk" | "def";
  }) => {
    const total = sum(list);
    return (
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>
          {title} ({count}/8)
        </div>
        <div className={kind === "atk" ? "up" : "down"} style={{ fontWeight: 800, fontSize: "1.05rem" }}>
          {signed(total)}
          <span className="muted" style={{ fontWeight: 500, fontSize: "0.75rem", marginLeft: 6 }}>
            ({avg(list)} average)
          </span>
        </div>
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 3 }}>
          {list.length === 0 ? (
            <span className="muted" style={{ fontSize: "0.78rem" }}>No data</span>
          ) : (
            list.map((b, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", padding: "2px 0" }}>
                <span className={kind === "atk" ? "up" : "down"} style={{ fontWeight: 700 }}>
                  {kind === "atk" ? "⚔" : "🛡"} {signed(b.trophies ?? 0)}
                </span>
                <span className="muted">{relativeTime(b.time)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ padding: "10px 4px 6px" }}>
      {isLoading ? (
        <p className="muted" style={{ fontSize: "0.8rem" }}>
          <span className="spin">↻</span> Memuat battlelog...
        </p>
      ) : isError ? (
        <p className="muted" style={{ fontSize: "0.8rem" }}>
          Detail battlelog tidak tersedia untuk tanggal ini.
        </p>
      ) : (
        <div style={{ display: "flex", gap: 24 }}>
          <BattleCol title="Attacks" count={attacks.length} list={attacks} kind="atk" />
          <BattleCol title="Defenses" count={defenses.length} list={defenses} kind="def" />
        </div>
      )}
    </div>
  );
}
