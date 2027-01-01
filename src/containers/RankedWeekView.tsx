"use client";

import { TownHall } from "@/components/roster";
import LeagueIcon from "@/components/LeagueIcon";
import Link from "next/link";
import { useState } from "react";
import { useFollowing } from "@/hook/useFollowing";
import { useRankedGroup } from "@/hook/useRankedGroup";
import { useRankedWeek } from "@/hook/useRankedWeek";
import {
  computeStats,
  hourlyAttacks,
  type RankedLogItem,
  type RankedWeek,
} from "@/lib/rankedTypes";

type TabId = "week" | "live" | "perf";
const TABS: { id: TabId; label: string }[] = [
  { id: "week", label: "Minggu ini" },
  { id: "live", label: "Live" },
  { id: "perf", label: "Performa" },
];

/** `now` = waktu data terakhir diambil (stabil per render, sehingga fungsi ini murni). */
function timeAgo(iso: string | null, now: number): string {
  if (!iso) return "";
  const s = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  if (s < 60) return "baru saja";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} mnt lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  return `${Math.floor(h / 24)} hari lalu`;
}

const stars = (n: number) => "★".repeat(n) + "☆".repeat(Math.max(0, 3 - n));

function Skeleton() {
  return (
    <div aria-busy="true">
      <div className="skeleton skeleton-title" />
      <div className="grid-4" style={{ marginTop: 16 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton skeleton-block" />
        ))}
      </div>
      <div className="skeleton skeleton-block" style={{ height: 280 }} />
    </div>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

function WeekTab({ data }: { data: RankedWeek }) {
  const { rank, total, members } = data.group;
  const { data: extra, isLoading: extraLoading } = useRankedGroup(
    data.player.tag,
    data.groupTag,
    data.seasonId,
  );
  const mine = computeStats(data.attacks, data.defenses);
  const me = members.find((m) => m.isMe);
  const above = rank && rank > 1 ? members[rank - 2] : null;
  const below = rank && rank < total ? members[rank] : null;

  return (
    <>
      <div className="grid-4">
        <div className="stat-card">
          <div className="label">Peringkat grup</div>
          <div className="value">
            #{rank} <span className="rk-dim">/ {total}</span>
          </div>
          <div className="sub">Minggu ranked saat ini</div>
        </div>
        <div className="stat-card">
          <div className="label">Trophy</div>
          <div className="value" style={{ color: "var(--gold)" }}>
            {data.player.trophies.toLocaleString("id-ID")}
          </div>
          <div className="sub">
            {me ? `Serang ${signed(mine.gained)} · Bertahan ${signed(data.player.trophies - mine.gained)}` : "—"}
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Ke posisi atas</div>
          <div className="value">{above ? `+${above.trophies - data.player.trophies}` : "—"}</div>
          <div className="sub">{above ? `#${above.rank} ${above.name}` : "Kamu di posisi teratas"}</div>
        </div>
        <div className="stat-card">
          <div className="label">Unggul dari bawah</div>
          <div className="value">{below ? `${data.player.trophies - below.trophies}` : "—"}</div>
          <div className="sub">{below ? `#${below.rank} ${below.name}` : "Kamu di posisi terbawah"}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Grup minggu ini</h2>
          <span className="badge badge-gray">{total} pemain</span>
        </div>
        <div className="rk-table-wrap">
          <table className="player-table">
            <caption className="rk-sr">Peringkat pemain dalam grup ranked</caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Pemain</th>
                <th scope="col">Trophy</th>
                <th scope="col">Serang</th>
                <th scope="col">Bertahan</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.tag} className={m.isMe ? "rk-me" : undefined} aria-current={m.isMe ? "true" : undefined}>
                  <td>{m.rank}</td>
                  <td>
                    {m.isMe ? (
                      <strong>{m.name}</strong>
                    ) : (
                      <Link href={`/ranked/${m.tag}`} className="rk-link">
                        {m.name}
                      </Link>
                    )}
                    {m.clanName && <div className="rk-dim rk-small">{m.clanName}</div>}
                  </td>
                  <td>{m.trophies.toLocaleString("id-ID")}</td>
                  {(() => {
                    // Baris sendiri langsung dari log yang sudah dimuat; baris lain dari data grup.
                    const e = m.isMe ? { atk: mine.gained, def: m.trophies - mine.gained } : extra?.members[m.tag];
                    if (!e) {
                      return (
                        <>
                          <td className="rk-dim">{extraLoading ? "…" : "—"}</td>
                          <td className="rk-dim">{extraLoading ? "…" : "—"}</td>
                        </>
                      );
                    }
                    return (
                      <>
                        <td title={`${m.atkWins}W-${m.atkLosses}L`} style={{ color: "var(--green)", fontWeight: 600 }}>
                          {signed(e.atk)}
                        </td>
                        <td title={`${m.defWins}W-${m.defLosses}L`} style={{ color: "var(--red)", fontWeight: 600 }}>
                          {signed(e.def)}
                        </td>
                      </>
                    );
                  })()}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function LogList({ title, items, empty, verb, now }: { title: string; items: RankedLogItem[]; empty: string; verb: string; now: number }) {
  return (
    <div className="card">
      <div className="card-header">
        <h2>{title}</h2>
        <span className="badge badge-gray">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="empty-state">{empty}</p>
      ) : (
        <ul className="rk-log">
          {items.map((l, i) => (
            <li key={`${l.tag}-${l.time}-${i}`}>
              <div>
                <Link href={`/ranked/${l.tag}`} className="rk-link">
                  {l.name}
                </Link>
                <div className="rk-dim rk-small">
                  {verb} · {timeAgo(l.time, now)}
                </div>
              </div>
              <div className="rk-log-right">
                <span className="rk-stars" aria-label={`${l.stars} bintang`}>{stars(l.stars)}</span>
                <span className="rk-dim rk-small">{l.destruction}%</span>
                {l.trophies !== 0 && (
                  <span className={`badge ${verb === "Menyerang kamu" ? "badge-red" : "badge-green"}`}>
                    {verb === "Menyerang kamu" ? "-" : "+"}
                    {Math.abs(l.trophies)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LiveTab({ data, now }: { data: RankedWeek; now: number }) {
  return (
    <div className="rk-two">
      <LogList title="Siapa yang menyerangmu" items={data.defenses} empty="Belum ada yang menyerangmu." verb="Menyerang kamu" now={now} />
      <LogList title="Serangan kamu" items={data.attacks} empty="Kamu belum menyerang minggu ini." verb="Kamu serang" now={now} />
    </div>
  );
}

function PerfTab({ data }: { data: RankedWeek }) {
  const s = computeStats(data.attacks, data.defenses);
  const hours = hourlyAttacks(data.attacks);
  const max = Math.max(1, ...hours);

  if (s.attackCount === 0 && s.defenseCount === 0) {
    return (
      <div className="card">
        <p className="empty-state">Belum ada pertandingan minggu ini untuk dianalisis.</p>
      </div>
    );
  }

  return (
    <>
      <div className="grid-4">
        <div className="stat-card">
          <div className="label">Rata-rata bintang</div>
          <div className="value">{s.avgStars.toFixed(2)}</div>
          <div className="sub">{s.attackCount} serangan</div>
        </div>
        <div className="stat-card">
          <div className="label">3 bintang</div>
          <div className="value" style={{ color: "var(--green)" }}>{s.threeStarRate.toFixed(0)}%</div>
          <div className="sub">Gagal (0★): {s.zeroStarRate.toFixed(0)}%</div>
        </div>
        <div className="stat-card">
          <div className="label">Bertahan (tidak di-3★)</div>
          <div className="value">{s.notTripledRate.toFixed(0)}%</div>
          <div className="sub">{s.defenseCount} pertahanan · rata-rata {s.avgStarsConceded.toFixed(2)}★</div>
        </div>
        <div className="stat-card">
          <div className="label">Trophy bersih</div>
          <div className="value" style={{ color: s.net >= 0 ? "var(--green)" : "var(--red)" }}>
            {s.net >= 0 ? "+" : ""}
            {s.net}
          </div>
          <div className="sub">+{s.gained} / -{s.lost}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Jam serangan (zona waktu perangkatmu)</h2>
          <span className="badge badge-gray">avg destruksi {s.avgDestruction.toFixed(0)}%</span>
        </div>
        <div className="rk-hours" role="img" aria-label="Grafik jumlah serangan per jam">
          {hours.map((n, h) => (
            <div key={h} className="rk-hour" title={`${String(h).padStart(2, "0")}:00 — ${n} serangan`}>
              <div className="rk-bar" style={{ height: `${(n / max) * 100}%` }} />
              <span>{h % 3 === 0 ? h : ""}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default function RankedWeekView({ tag }: { tag: string }) {
  const { data, isLoading, isError, error, refetch, isFetching, dataUpdatedAt } = useRankedWeek(tag);
  const { list, follow, unfollow } = useFollowing();
  const [tab, setTab] = useState<TabId>("week");

  if (isLoading) return <Skeleton />;

  if (isError || !data) {
    return (
      <div className="card" style={{ padding: 24, textAlign: "center" }}>
        <h2 style={{ marginBottom: 8 }}>Data tidak bisa dimuat</h2>
        <p className="empty-state" style={{ marginBottom: 16 }}>{error?.message}</p>
        <button type="button" className="btn btn-primary" onClick={() => refetch()}>
          Coba lagi
        </button>
      </div>
    );
  }

  const following = list.some((f) => f.tag === tag);
  const p = data.player;

  return (
    <>
      <div className="rk-head">
        <div className="rk-head-main">
          {p.leagueName && (
            <LeagueIcon
              leagueId={p.leagueName.toLowerCase().replace(/\s+/g, "_")}
              type="ranked"
              size={56}
            />
          )}
          <TownHall level={p.townHallLevel} size={56} />
          <div>
            <h1 className="rk-name">{p.name}</h1>
            <div className="rk-dim rk-small">
              #{p.tag} · TH{p.townHallLevel}
              {p.clanName ? ` · ${p.clanName}` : ""}
            </div>
            {p.leagueName && <span className="badge badge-gold">{p.leagueName}</span>}
          </div>
        </div>
        <div className="rk-head-actions">
          <button
            type="button"
            className={`btn ${following ? "btn-ghost" : "btn-primary"}`}
            onClick={() => (following ? unfollow(tag) : follow({ tag, name: p.name }))}
            aria-pressed={following}
          >
            {following ? "Berhenti mengikuti" : "Ikuti"}
          </button>
          <button
            type="button"
            className="live-refresh"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Perbarui data"
          >
            <span className={isFetching ? "spin" : undefined} aria-hidden="true">↻</span>
          </button>
        </div>
      </div>
      <p className="rk-dim rk-small" role="status" aria-live="polite">
        Diperbarui {new Date(dataUpdatedAt).toLocaleTimeString("id-ID")} · auto-refresh tiap 60 detik
      </p>

      {!data.inRanked ? (
        <div className="card" style={{ marginTop: 16 }}>
          <p className="empty-state">
            Pemain ini belum punya grup ranked minggu ini (belum ikut ranked atau belum ada pertandingan).
          </p>
        </div>
      ) : (
        <>
          <div className="rk-tabs" role="tablist" aria-label="Bagian ranked">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`rk-tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls={`rk-panel-${t.id}`}
                className={`rk-tab${tab === t.id ? " active" : ""}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`rk-panel-${tab}`} aria-labelledby={`rk-tab-${tab}`}>
            {tab === "week" && <WeekTab data={data} />}
            {tab === "live" && <LiveTab data={data} now={dataUpdatedAt} />}
            {tab === "perf" && <PerfTab data={data} />}
          </div>
        </>
      )}
    </>
  );
}
