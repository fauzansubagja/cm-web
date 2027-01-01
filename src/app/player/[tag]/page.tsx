import { TownHall } from "@/components/roster";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PlayerSearch from "@/components/PlayerSearch";
import PlayerRankedDetail from "@/containers/PlayerRankedDetail";
import { playersApi } from "@/service/endpoints";
import { normalizeTag } from "@/lib/type";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Pemain" };

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag: rawTag } = await params;
  const tag = normalizeTag(decodeURIComponent(rawTag));
  if (!/^[0-9A-Z]{3,15}$/.test(tag)) notFound();

  let profile;
  try {
    profile = await playersApi.getPlayer(tag);
  } catch {
    notFound();
  }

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
          </div>
          <div className="count gold">{profile.trophies} 🏆</div>
        </div>
      </div>

      <PlayerRankedDetail tag={tag} leagueName={profile.leagueTier?.name} />
    </div>
  );
}
