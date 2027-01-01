"use client";

import { TownHall } from "@/components/roster";
import { useState } from "react";
import type { APILeagueGroupLog } from "@/lib/type";
import { getZones } from "@/lib/leagueZones";
import type { SideStat, WeekRow } from "@/lib/week";

export interface WeekData {
  player: { tag: string; name: string; townHall: number; tier: string; tierId: number };
  rows: WeekRow[];
  attackLogs: APILeagueGroupLog[];
  defenseLogs: APILeagueGroupLog[];
  failed: number;
}

const CAP: Record<string, number> = { "Legend League II": 30, "Legend League III": 24 };
const RANK_TABS = [
  ["all", "Rankings"],
  ["off", "Offensive"],
  ["def", "Defensive"],
] as const;
type RankMode = (typeof RANK_TABS)[number][0];

export default function WeekView({ data, onSelect }: { data: WeekData; onSelect: (tag: string) => void }) {
  const [tab, setTab] = useState<"me" | "group">("me");
  const [mode, setMode] = useState<RankMode>("all");

  const { player, rows } = data;
  const index = rows.findIndex((r) => r.tag === player.tag);
  const me = rows[index];
  const cap = CAP[player.tier] ?? 0;
  const zones = getZones(player.tierId, rows.length);
  // Zona hanya berlaku untuk peringkat keseluruhan.
  const zoneOf = (i: number) =>
    mode !== "all" ? "" : i < zones.promote ? "wk-up" : i >= rows.length - zones.demote ? "wk-down" : "";

  const sorted =
    mode === "all"
      ? rows
      : [...rows].sort(
          (a, b) => (b[mode]?.trophies ?? -1) - (a[mode]?.trophies ?? -1),
        );

  return (
    <>
      <p className="wk-name rs-th-name">
        <TownHall level={player.townHall} size={48} />
        <span>
          <strong>{player.name}</strong> · {player.tier}
        </span>
      </p>
      <div className="wk-chips">
        <Chip label="Peringkat" value={me ? `${index + 1}/${rows.length}` : "—"} />
        <Chip label="🏆 Trofi" value={me?.trophies ?? "—"} />
        <Chip label="⚔ Serangan" value={data.attackLogs.length} />
        <Chip label="🛡 Pertahanan" value={data.defenseLogs.length} />
      </div>

      {data.failed > 0 && (
        <div className="alert" role="status">
          Data {data.failed} pemain gagal dimuat. Tekan Cek lagi untuk mencoba ulang.
        </div>
      )}

      <div className="round-tabs" role="tablist" style={{ marginBottom: 12 }}>
        <Tab active={tab === "me"} onClick={() => setTab("me")}>Attacks & Defenses</Tab>
        <Tab active={tab === "group"} onClick={() => setTab("group")}>Group Rankings</Tab>
      </div>

      {tab === "me" ? (
        <div className="lb-grid">
          <LogList title="⚔ Attacks" logs={data.attackLogs} cap={cap} empty="Belum menyerang." />
          <LogList title="🛡 Defenses" logs={data.defenseLogs} cap={cap} empty="Belum diserang." />
        </div>
      ) : (
        <div className="card">
          <div className="round-tabs" role="tablist" style={{ padding: "12px 12px 8px" }}>
            {RANK_TABS.map(([id, label]) => (
              <Tab key={id} active={mode === id} onClick={() => setMode(id)}>{label}</Tab>
            ))}
          </div>
          {mode === "all" && (
            <div className="wk-legend">
              <span className="wk-key up">▲ Promosi: {zones.promote} teratas</span>
              <span className="wk-key down">▼ Demosi: {zones.demote} terbawah</span>
            </div>
          )}
          <table className="player-table wk-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                {mode !== "def" && <th className="num">⚔ Bintang</th>}
                {mode !== "off" && <th className="num">🛡 Bintang</th>}
                <th className="num">🏆</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr key={r.tag} className={`${zoneOf(i)}${r.tag === player.tag ? " wk-me" : ""}`}>
                  <td>
                    {i + 1}
                    {zoneOf(i) && <span className="sr-zone">{zoneOf(i) === "wk-up" ? "▲" : "▼"}</span>}
                  </td>
                  <td>
                    <button type="button" className="wk-player" onClick={() => onSelect(r.tag)}>
                      {r.name}
                    </button>
                    <span className="sub">{r.clan || "Tanpa clan"}</span>
                  </td>
                  {mode !== "def" && <StarCell stat={r.off} />}
                  {mode !== "off" && <StarCell stat={r.def} />}
                  <td className="num gold">
                    {mode === "all" ? r.trophies : (r[mode]?.trophies ?? "—")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Chip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="wk-chip">
      <small>{label}</small>
      <b>{value}</b>
    </div>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`round-tab${active ? " active" : ""}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function StarCell({ stat }: { stat: SideStat | null }) {
  if (!stat) return <td className="num">—</td>;
  const avg = stat.count ? stat.stars / stat.count : 0;
  return (
    <td className="num">
      {stat.stars}★<span className="muted"> /{stat.count}</span>
      <span className="sub">
        {avg.toFixed(2)} · {stat.destruction.toFixed(1)}%
      </span>
    </td>
  );
}

function LogList({ title, logs, cap, empty }: { title: string; logs: APILeagueGroupLog[]; cap: number; empty: string }) {
  const stars = logs.reduce((s, l) => s + l.stars, 0);
  const trophies = logs.reduce((s, l) => s + l.trophies, 0);
  const remaining = Math.max(0, cap - logs.length);

  return (
    <div className="card">
      <div className="card-header">
        <h2>{title}</h2>
        <span className="badge badge-gold">🏆 +{trophies}</span>
      </div>
      <div className="wk-chips wk-stars">
        <Chip label="Rata-rata" value={`${logs.length ? (stars / logs.length).toFixed(2) : 0}★`} />
        {[3, 2, 1, 0].map((n) => {
          const count = logs.filter((l) => l.stars === n).length;
          return (
            <Chip
              key={n}
              label={`${n}★ · ${logs.length ? Math.round((count / logs.length) * 100) : 0}%`}
              value={count}
            />
          );
        })}
      </div>
      {logs.length === 0 && <p className="empty-state">{empty}</p>}
      <ol className="wk-logs">
        {logs.map((l, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: log tidak punya id unik
          <li key={i}>
            <span className="wk-no">{i + 1}</span>
            <span className="wk-opp">{l.opponentName}</span>
            <span className="wk-star" role="img" aria-label={`${l.stars} bintang`}>
              {"★".repeat(l.stars) + "☆".repeat(Math.max(0, 3 - l.stars))}
            </span>
            <span>{l.destructionPercentage}%</span>
            <span className="gold">+{l.trophies}</span>
          </li>
        ))}
      </ol>
      {remaining > 0 && logs.length > 0 && <p className="empty-state">Sisa {remaining} slot.</p>}
    </div>
  );
}
