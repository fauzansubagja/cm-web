import { TownHall } from "@/components/roster";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlayerSearch from "@/components/PlayerSearch";
import { getPlayerOverview } from "@/lib/playerOverview";
import { normalizeTag } from "@/lib/type";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Pemain" };

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const tone = (n: number) => (n > 0 ? "up" : n < 0 ? "down" : "muted");

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag: rawTag } = await params;
  const tag = normalizeTag(decodeURIComponent(rawTag));
  if (!/^[0-9A-Z]{3,15}$/.test(tag)) notFound();

  const data = await getPlayerOverview(tag);
  if (!data) notFound();

  const { profile, days, battles, stats, lastUpdated } = data;
  const latestDay = days[0]?.day;
  const latestBattles = battles.filter((b) => b.day === latestDay);

  return (
    <div className="stack">
      <PlayerSearch />

      <div className="card">
        <div className="clan-head">
          <TownHall level={profile.townHallLevel} size={64} />
          <div>
            <h1>{profile.name}</h1>
            <div className="meta">
              <span className="mono">#{tag}</span>
              {profile.leagueTier?.name ? ` · ${profile.leagueTier.name}` : ""}
            </div>
            {lastUpdated ? (
              <div className="meta" suppressHydrationWarning>
                Diperbarui {new Date(lastUpdated).toLocaleString("id-ID")}
              </div>
            ) : null}
          </div>
          <div className="count gold">{profile.trophies} 🏆</div>
        </div>
      </div>

      {stats ? (
        <div className="grid-4">
          <div className="stat-card">
            <div className="label">Rata-rata bintang</div>
            <div className="value">{stats.avgStars.toFixed(2)}</div>
            <div className="sub">{stats.attacks} serangan</div>
          </div>
          <div className="stat-card">
            <div className="label">Win rate 3★</div>
            <div className="value">
              {(stats.threeStarRate * 100).toFixed(0)}%
            </div>
            <div className="sub">14 hari terakhir</div>
          </div>
          <div className="stat-card">
            <div className="label">Rata-rata kehancuran</div>
            <div className="value">{stats.avgDestruction.toFixed(0)}%</div>
            <div className="sub">per serangan</div>
          </div>
          <div className="stat-card">
            <div className="label">Net trophy</div>
            <div className={`value ${tone(stats.netTrophies)}`}>
              {signed(stats.netTrophies)}
            </div>
            <div className="sub">atk + def</div>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          Belum ada data pertempuran tersimpan untuk pemain ini. Riwayat dimulai
          sejak pemain pertama kali dicari di dashboard ini.
        </div>
      )}

      {days.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2>Riwayat harian</h2>
            <span className="badge badge-red">{days.length} hari</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="player-table rs-compact">
              <thead>
                <tr>
                  <th scope="col">Hari</th>
                  <th scope="col" className="num">Atk</th>
                  <th scope="col" className="num">Def</th>
                  <th scope="col" className="num">Trofi ⚔</th>
                  <th scope="col" className="num">Trofi 🛡</th>
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.day} className="static">
                    <td>{d.day}</td>
                    <td className="num">{d.attacks}</td>
                    <td className="num">{d.defenses}</td>
                    <td className={`num ${tone(d.attack_trophies)}`}>
                      {signed(d.attack_trophies)}
                    </td>
                    <td className={`num ${tone(d.defense_trophies)}`}>
                      {signed(d.defense_trophies)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {latestBattles.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h2>Battlelog {latestDay}</h2>
          </div>
          <div style={{ padding: "0 14px 14px" }}>
            {latestBattles.map((b) => (
              <div
                key={`${b.type}-${b.battle_time}`}
                className={`battle${b.type === "defense" ? " def" : ""}${b.stars === 3 ? " three" : ""}`}
              >
                <span>{b.type === "attack" ? "⚔️ Serangan" : "🛡️ Pertahanan"}</span>
                <span>
                  {"★".repeat(b.stars)}
                  {"☆".repeat(3 - b.stars)} · {b.destruction}%
                </span>
                <span className={tone(b.trophies)}>{signed(b.trophies)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
