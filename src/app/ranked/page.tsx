import type { Metadata } from "next";
import Link from "next/link";
import FollowingList from "@/components/ranked/FollowingList";
import TagSearch from "@/components/ranked/TagSearch";

export const metadata: Metadata = {
  title: "Ranked Tracker",
  description: "Cek minggu ranked pemain mana pun: peringkat grup, serangan, pertahanan, dan performa.",
};

export default function RankedPage() {
  return (
    <>
      <div className="page-header">
        <h1>Ranked Tracker</h1>
        <p>Cek minggu ranked pemain mana pun (Legend I, II, III, dan liga lainnya).</p>
      </div>

      <div className="card" style={{ padding: 18, marginBottom: 24 }}>
        <TagSearch />
      </div>

      <div className="section-title">
        <h2 id="following">Following</h2>
      </div>
      <FollowingList />

      <div className="section-title" style={{ marginTop: 32 }}>
        <h2>Leaderboard clan</h2>
      </div>
      <div className="rk-links">
        <Link href="/leagues/legends/1" className="btn btn-ghost">Legend I</Link>
        <Link href="/leagues/legends/2" className="btn btn-ghost">Legend II</Link>
        <Link href="/leagues/legends/3" className="btn btn-ghost">Legend III</Link>
      </div>
    </>
  );
}
