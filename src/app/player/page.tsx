import type { Metadata } from "next";
import PlayerSearch from "@/components/PlayerSearch";

export const metadata: Metadata = { title: "Cari Pemain" };

export default function PlayerIndex() {
  return (
    <div className="stack">
      <div className="section-title">
        <h2>Cari Pemain</h2>
      </div>
      <PlayerSearch />
      <div className="empty-state">
        Masukkan player tag untuk melihat statistik ranked dan riwayat
        pertempuran.
      </div>
    </div>
  );
}
