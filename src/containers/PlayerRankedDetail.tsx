"use client";

import { useQuery } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { signed } from "@/components/legend";
import WeekView, { type WeekData } from "@/containers/WeekView";

interface LegendDay {
  day: string;
  attacks: number;
  defenses: number;
  attackTrophies: number;
  defenseTrophies: number;
  trophies: number;
  closingTrophies?: number | null;
}

interface LegendDetail {
  seasonStart: string;
  seasonEnd: string;
  items: LegendDay[];
}

interface BattleItem {
  time?: string;
  trophies?: number;
  stars?: number;
  destruction?: number;
  duration?: number;
}

export default function PlayerRankedDetail({
  tag,
  leagueName,
}: {
  tag: string;
  leagueName?: string | null;
}) {
  const name = (leagueName ?? "").trim();
  const isL1 = name === "Legend League I" || name === "Legend I";

  if (isL1) return <LegendSeason tag={tag} />;
  return <YourWeekSection tag={tag} />;
}

function LegendSeason({ tag }: { tag: string }) {
  const [openDay, setOpenDay] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery<LegendDetail>({
    queryKey: ["player-legend", tag],
    queryFn: async () => {
      const res = await fetch(`/api/player/${tag}/legend`);
      if (!res.ok) throw new Error("Gagal");
      return res.json();
    },
  });

  if (isLoading) return <p className="muted">Memuat Legend Season Logs...</p>;
  if (isError || !data) return <p className="muted">Gagal memuat season logs.</p>;

  const items = [...data.items].sort((a, b) => a.day.localeCompare(b.day));
  const rows = items.map((it, i) => {
    const end = it.closingTrophies ?? null;
    const net = it.trophies ?? 0;
    const start = end != null ? end - net : null;
    return { ...it, start, end, net, dayNum: i + 1 };
  });

  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="card">
      <div className="card-header">
        <h2>Legend Season Logs</h2>
        <span className="badge">
          {fmt(data.seasonStart)} – {fmt(data.seasonEnd)}
        </span>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table className="player-table" style={{ fontSize: "0.82rem" }}>
          <thead>
            <tr>
              <th>DAY</th>
              <th className="num">ATK</th>
              <th className="num">DEF</th>
              <th className="num">+/-</th>
              <th className="num">START</th>
              <th className="num">END</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const isOpen = openDay === r.day;
              return (
                <Fragment key={r.day}>
                  <tr
                    onClick={() => setOpenDay(isOpen ? null : r.day)}
                    style={{ cursor: "pointer" }}
                  >
                    <td style={{ fontWeight: 600 }}>{r.dayNum}</td>
                    <td className="num up">{signed(r.attackTrophies)}*</td>
                    <td className="num down">{signed(r.defenseTrophies)}*</td>
                    <td className={`num ${r.net >= 0 ? "up" : "down"}`} style={{ fontWeight: 700 }}>
                      {signed(r.net)}
                    </td>
                    <td className="num">{r.start ?? "—"}</td>
                    <td className="num">{r.end ?? "—"}</td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={6} style={{ padding: "8px 12px 12px", background: "var(--surface-2)" }}>
                        <DayBattles tag={tag} day={r.day} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: "0.75rem", textAlign: "center", padding: "8px 0 12px" }}>
        The information may not include all attacks and defenses.
      </p>
    </div>
  );
}

function DayBattles({ tag, day }: { tag: string; day: string }) {
  const { data, isLoading, isError } = useQuery<{ attacks: BattleItem[]; defenses: BattleItem[] }>({
    queryKey: ["legend-battlelog", tag, day],
    queryFn: async () => {
      const res = await fetch(
        `/api/leagues/legends/battlelog?tag=${encodeURIComponent(tag)}&day=${day}`,
      );
      if (!res.ok) throw new Error("Gagal");
      return res.json();
    },
    staleTime: 3 * 60 * 1000,
  });

  const attacks = data?.attacks ?? [];
  const defenses = data?.defenses ?? [];

  const sum = (list: BattleItem[]) => list.reduce((s, b) => s + (b.trophies ?? 0), 0);
  const avg = (list: BattleItem[]) => (list.length ? (sum(list) / list.length).toFixed(1) : "0");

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

  const Col = ({
    title,
    list,
    kind,
  }: {
    title: string;
    list: BattleItem[];
    kind: "atk" | "def";
  }) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>
        {title} ({list.length}/8)
      </div>
      <div className={kind === "atk" ? "up" : "down"} style={{ fontWeight: 800, fontSize: "1.05rem" }}>
        {signed(sum(list))}
        <span className="muted" style={{ fontWeight: 500, fontSize: "0.75rem", marginLeft: 6 }}>
          ({avg(list)} average)
        </span>
      </div>
      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 3 }}>
        {list.length === 0 ? (
          <span className="muted" style={{ fontSize: "0.78rem" }}>No data</span>
        ) : (
          list.map((b, i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem" }}>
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

  if (isLoading) return <p className="muted" style={{ fontSize: "0.8rem" }}>Memuat battlelog...</p>;
  if (isError) return <p className="muted" style={{ fontSize: "0.8rem" }}>Detail tidak tersedia.</p>;

  return (
    <div style={{ display: "flex", gap: 24, padding: "4px 0" }}>
      <Col title="Attacks" list={attacks} kind="atk" />
      <Col title="Defenses" list={defenses} kind="def" />
    </div>
  );
}

function YourWeekSection({ tag }: { tag: string }) {
  const { data, isLoading, isError } = useQuery<WeekData>({
    queryKey: ["player-week", tag],
    queryFn: async () => {
      const res = await fetch(`/api/week?tag=${tag}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal");
      return json;
    },
  });

  if (isLoading) return <p className="muted">Memuat data minggu...</p>;
  if (isError || !data) return <p className="muted">Gagal memuat data Your Week.</p>;

  return (
    <div className="card">
      <div className="card-header">
        <h2>Your Week</h2>
        <span className="badge badge-gold">Legend II ke bawah</span>
      </div>
      <WeekView data={data} onSelect={() => {}} />
    </div>
  );
}