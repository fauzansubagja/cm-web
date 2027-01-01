"use client";

import LeagueIcon from "@/components/LeagueIcon";
import { useEffect, useMemo, useRef, useState } from "react";
import { TownHall, TownHallGroups, TownHallStrip } from "@/components/roster";
import type { APIClanMember } from "@/lib/type";
import { normalizeTag } from "@/lib/type";

type RoleFilter = "all" | "starter" | "sub";

const ROLE_LABEL: Record<string, string> = {
  leader: "Leader",
  coLeader: "Co-Leader",
  admin: "Elder",
  member: "Member",
};

interface Props {
  members: APIClanMember[];
  /** Tag (tanpa #) member yang terdaftar di daftar CWL clan ini. */
  cwlTags: string[];
  clanName: string;
}

export default function RosterTable({ members, cwlTags, clanName }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RoleFilter>("all");
  const [byTrophies, setByTrophies] = useState(false);
  const [selected, setSelected] = useState<APIClanMember | null>(null);

  const [level, setLevel] = useState<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Popup: pindahkan fokus ke dalam, Esc menutup, lalu fokus kembali ke asal.
  useEffect(() => {
    if (!selected) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
      // Satu-satunya elemen yang bisa difokus di popup adalah tombol tutup.
      if (e.key === "Tab") e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [selected]);

  const starters = useMemo(() => new Set(cwlTags.map((t) => normalizeTag(t))), [cwlTags]);
  const isStarter = (m: APIClanMember) => starters.has(normalizeTag(m.tag));

  const list = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, "");
    let out = members.filter((m) => {
      if (level !== null && (m.townHallLevel ?? 0) !== level) return false;
      if (filter === "starter" && !isStarter(m)) return false;
      if (filter === "sub" && isStarter(m)) return false;
      if (q && !m.name.toLowerCase().includes(q) && !normalizeTag(m.tag).toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    out = [...out].sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0));
    return out;
    // biome-ignore lint/correctness/useExhaustiveDependencies: isStarter bergantung pada `starters`
  }, [members, query, filter, level, starters]);

  const tile = (m: APIClanMember, showTownHall: boolean) => (
    <li key={m.tag}>
      <button
        type="button"
        className="rs-tile"
        onClick={() => setSelected(m)}
        aria-haspopup="dialog"
        aria-label={`Lihat detail ${m.name || "pemain"} ${m.tag}`}
      >
        {showTownHall && <TownHall level={m.townHallLevel} size={44} />}
        <span className="rs-who">
          <span className="rs-name">{m.name || "Tanpa Nama"}</span>
          <span className="rs-sub">
            {isStarter(m) && <span className="rs-starter">Starter</span>}
            {m.leagueTier?.name ?? "Unranked"}
          </span>
        </span>
        <span className="rs-score">
          {m.leagueTier?.name && (
            <LeagueIcon
              leagueId={m.leagueTier.name.toLowerCase().replace(/\s+/g, "_")}
              type="ranked"
              size={22}
            />
          )}
          <b>{(m.trophies ?? 0).toLocaleString("id-ID")}</b>
        </span>
      </button>
    </li>
  );

  return (
    <>
      <div className="rs-title">
        <h2>{clanName}</h2>
        <span>{list.length} dari {members.length} pemain</span>
      </div>

      <TownHallStrip members={members} active={level} onChange={setLevel} />

      <div className="filters">
        <input
          className="search-input"
          placeholder="Cari nama atau tag..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Cari pemain"
        />
        {(["all", "starter", "sub"] as const).map((f) => (
          <button
            key={f}
            type="button"
            className={`filter-btn${filter === f ? " active" : ""}`}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
          >
            {f === "all" ? "Semua" : f === "starter" ? "Starter" : "Cadangan"}
          </button>
        ))}
        <button
          type="button"
          className={`filter-btn${byTrophies ? " active" : ""}`}
          onClick={() => setByTrophies((v) => !v)}
          aria-pressed={byTrophies}
        >
          Urutkan trofi
        </button>
      </div>

      {list.length === 0 ? (
        <p className="empty-state">
          {query ? `Tidak ada pemain yang cocok dengan "${query}".` : "Tidak ada pemain untuk filter ini."}
        </p>
      ) : byTrophies ? (
        <ul className="rs-grid">{list.map((m) => tile(m, true))}</ul>
      ) : (
        <TownHallGroups members={list} render={(m) => tile(m, false)} />
      )}

      <div
        className={`modal-overlay${selected ? " open" : ""}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelected(null);
        }}
        aria-hidden={!selected}
      >
        {selected && (
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="roster-player-modal-title">
            <div className="modal-header">
              <h2 id="roster-player-modal-title">{selected.name}</h2>
              <button ref={closeRef} type="button" className="modal-close" onClick={() => setSelected(null)} aria-label="Tutup">
                ×
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
                <TownHall level={selected.townHallLevel} size={64} />
                <div>
                  <div style={{ fontWeight: 700 }}>{selected.leagueTier?.name ?? "Unranked"}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-3)" }}>{selected.tag}</div>
                </div>
                <span
                  className={`badge ${isStarter(selected) ? "badge-red" : "badge-gray"}`}
                  style={{ marginLeft: "auto" }}
                >
                  {isStarter(selected) ? "STARTER" : "SUB"}
                </span>
              </div>
              <div className="stats-grid">
                <div className="stat-box">
                  <div className="sval">{(selected.trophies ?? 0).toLocaleString()}</div>
                  <div className="slabel">Trophies</div>
                </div>
                <div className="stat-box">
                  <div className="sval">{(selected.donations ?? 0).toLocaleString()}</div>
                  <div className="slabel">Donations</div>
                </div>
                <div className="stat-box">
                  <div className="sval">{(selected.donationsReceived ?? 0).toLocaleString()}</div>
                  <div className="slabel">Received</div>
                </div>
                <div className="stat-box">
                  <div className="sval">{ROLE_LABEL[selected.role ?? "member"] ?? selected.role}</div>
                  <div className="slabel">Clan Role</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
