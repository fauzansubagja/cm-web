"use client";

import Link from "next/link";
import { useFollowing, type Followed } from "@/hook/useFollowing";
import { useRankedWeek } from "@/hook/useRankedWeek";
import { computeStats } from "@/lib/rankedTypes";
import LeagueIcon from "@/components/LeagueIcon";

function FollowCard({ item, onRemove }: { item: Followed; onRemove: () => void }) {
  const { data, isLoading, isError } = useRankedWeek(item.tag);
  const stats = data ? computeStats(data.attacks, data.defenses) : null;

  // Prefer local league icon if we can map it, else fall back to API icon
  const leagueId = data?.player.league?.name?.toLowerCase().replace(/\s+/g, "_");

  return (
    <div className="rk-follow-card">
      <Link href={`/ranked/${item.tag}`} className="rk-follow-main">
        {leagueId ? (
          <LeagueIcon leagueId={leagueId} type="ranked" size={36} />
        ) : data?.player.leagueIcon ? (
          <img src={data.player.leagueIcon} alt="" width={36} height={36} />
        ) : (
          <span className="rk-follow-ph" aria-hidden="true" />
        )}
        <div>
          <div className="rk-follow-name">{data?.player.name ?? item.name}</div>
          <div className="rk-follow-sub">
            {isLoading && "Memuat…"}
            {isError && "Gagal memuat"}
            {data &&
              (data.inRanked
                ? `#${data.group.rank} dari ${data.group.total} · ${data.player.trophies.toLocaleString("id-ID")} 🏆`
                : "Tidak di ranked minggu ini")}
          </div>
        </div>
        {stats && data?.inRanked && (
          <span className={`badge ${stats.net >= 0 ? "badge-green" : "badge-red"}`}>
            {stats.net >= 0 ? "+" : ""}
            {stats.net}
          </span>
        )}
      </Link>
      <button
        type="button"
        className="rk-icon-btn"
        onClick={onRemove}
        aria-label={`Berhenti mengikuti ${item.name}`}
      >
        ✕
      </button>
    </div>
  );
}

export default function FollowingList() {
  const { list, unfollow } = useFollowing();

  if (list.length === 0) {
    return (
      <p className="empty-state">
        Belum ada pemain yang diikuti. Buka halaman seorang pemain lalu tekan “Ikuti”.
      </p>
    );
  }

  return (
    <div className="rk-follow-grid">
      {list.map((f) => (
        <FollowCard key={f.tag} item={f} onRemove={() => unfollow(f.tag)} />
      ))}
    </div>
  );
}
