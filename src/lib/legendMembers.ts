import { getConfiguredClans } from "@/lib/clanData";
import { normalizeTag, type APIClanMember } from "@/lib/type";
import api from "@/service/axios";

/** Gabungan member dari semua clan di tabel `clans` (tanpa duplikat). */
export async function getAllClanMembers(): Promise<APIClanMember[]> {
  const clans = await getConfiguredClans();
  const results = await Promise.allSettled(
    clans.map((c) =>
      api.get(`/clans/${encodeURIComponent(`#${normalizeTag(c.tag)}`)}/members`),
    ),
  );

  const ok = results.filter((r) => r.status === "fulfilled");
  // Satu clan gagal tidak menggagalkan yang lain; semua gagal = error.
  const failed = results.find((r) => r.status === "rejected");
  if (ok.length === 0 && failed) throw failed.reason;

  const members: APIClanMember[] = ok.flatMap((r) => r.value.data?.items ?? []);
  return [...new Map(members.map((m) => [m.tag, m])).values()];
}
