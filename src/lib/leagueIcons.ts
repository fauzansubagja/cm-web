// Mapping nama league dari API → nama file lokal
// API biasanya mengirim: "Legend League I", "Skeleton League 1", "Barbarian League 4", dll.

export function getRankedLeagueIcon(leagueName: string | undefined | null): string | null {
  if (!leagueName) return null;

  const lower = leagueName.toLowerCase().trim();

  // Legend League (khusus)
  if (lower.includes("legend")) {
    if (lower.includes("iii") || lower.includes("3")) return "/leagues/ranked/legend_league_3.png";
    if (lower.includes("ii") || lower.includes("2")) return "/leagues/ranked/legend_league_2.png";
    if (lower.includes("i") || lower.includes("1")) return "/leagues/ranked/legend_league_1.png";
    return "/leagues/ranked/legend_league.png";
  }

  // Ranked biasa: "Skeleton League 1" → skeleton_league_1
  // "Barbarian League 4" → barbarian_league_4
  const cleaned = lower
    .replace(/\s+/g, "_")
    .replace(/league_/g, "league_")
    .replace(/[^a-z0-9_]/g, "");

  // Coba beberapa variasi
  const candidates = [
    `/leagues/ranked/${cleaned}.png`,
    `/leagues/ranked/${cleaned.replace(/_league_/, "_league_")}.png`,
  ];

  // Untuk sekarang kembalikan yang paling mungkin
  return `/leagues/ranked/${cleaned}.png`;
}

export function getCwlLeagueIcon(leagueName: string | undefined | null): string | null {
  if (!leagueName) return null;
  const cleaned = leagueName.toLowerCase().replace(/\s+/g, "_");
  return `/leagues/cwl/${cleaned}.png`;
}
