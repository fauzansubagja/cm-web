import { NextResponse } from "next/server";
import { playersApi } from "@/service/endpoints";
import { normalizeTag } from "@/lib/type";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ tag: string }> },
) {
  try {
    const { tag: raw } = await params;
    const tag = normalizeTag(raw);
    if (!/^[0-9A-Z]{3,15}$/.test(tag)) {
      return NextResponse.json({ error: "Tag tidak valid" }, { status: 400 });
    }

    const p = await playersApi.getPlayer(tag);
    return NextResponse.json({
      tag: p.tag,
      name: p.name,
      townHallLevel: p.townHallLevel,
      trophies: p.trophies,
      role: p.role ?? "",
      league: p.leagueTier?.name ?? "",
      leagueIcon: p.leagueTier?.iconUrls?.small ?? p.leagueTier?.iconUrls?.tiny ?? "",
      clanName: p.clan?.name ?? "",
      clanBadge: p.clan?.badgeUrls?.small ?? p.clan?.badgeUrls?.medium ?? "",
    });
  } catch {
    return NextResponse.json({ error: "Player tidak ditemukan" }, { status: 404 });
  }
}
