/**
 * Zona promosi/demosi per liga. Kunci = nomor tier (leagueTier.id - 105000000):
 * 1–33 = Skeleton 1 s.d. Electro 33, 34 = Legend III, 35 = Legend II.
 * Ubah di sini kalau Supercell mengganti aturannya.
 */

// [promosi %, demosi %]
const PERCENT: [number, number][] = [
  [50, 0], [50, 5], [50, 5], [50, 5], [50, 5], [50, 5], // 1–6
  [50, 5], [40, 10], [40, 10], // Archer 7–9
  [35, 10], [40, 15], [35, 15], // Wizard 10–12
  [30, 15], [40, 15], [35, 15], // Valkyrie 13–15
  [30, 15], [40, 15], [35, 15], // Witch 16–18
  [30, 15], [35, 20], [30, 20], // Golem 19–21
  [30, 20], [35, 20], [30, 20], // P.E.K.K.A 22–24
  [25, 20], [35, 20], [30, 20], // Titan 25–27
  [25, 20], [20, 20], [20, 20], // Dragon 28–30
  [20, 20], [20, 20], [15, 15], // Electro 31–33
];

// Legend memakai jumlah pemain tetap, bukan persen.
const LEGEND: Record<number, { promote: number; demote: number }> = {
  34: { promote: 5, demote: 20 },
  35: { promote: 3, demote: 20 },
};

export function getZones(tierId: number, groupSize: number) {
  const tier = tierId - 105000000;
  if (LEGEND[tier]) return LEGEND[tier];
  const pct = PERCENT[tier - 1];
  if (!pct) return { promote: 0, demote: 0 };
  return {
    promote: Math.round((groupSize * pct[0]) / 100),
    demote: Math.round((groupSize * pct[1]) / 100),
  };
}
