"use client";

import { useState } from "react";

type Upgrade = {
  name: string;
  timeLeft: string;
  builder: number;
};

export default function AccountDetailPage({ params }: { params: { tag: string } }) {
  const [tab, setTab] = useState<"overview" | "upgrades" | "ranked">("overview");

  const upgrades: Upgrade[] = [
    { name: "Archer Queen", timeLeft: "2d 4h", builder: 1 },
    { name: "X-Bow", timeLeft: "18h", builder: 2 },
    { name: "Wall", timeLeft: "5h", builder: 3 },
  ];

  return (
    <>
      <div className="page-header">
        <h1>Account #{params.tag}</h1>
        <p>Detail akun dan tracking upgrade / ranked.</p>
      </div>

      <div className="flex gap-2 mb-6">
        {(["overview", "upgrades", "ranked"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === t ? "bg-amber-500 text-black" : "bg-zinc-800 text-zinc-300"
            }`}
          >
            {t === "overview" ? "Overview" : t === "upgrades" ? "Upgrades" : "Ranked"}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label="Town Hall" value="16" />
          <StatCard label="Trophies" value="5,200" />
          <StatCard label="Free Builders" value="1 / 6" />
        </div>
      )}

      {tab === "upgrades" && (
        <div className="space-y-3">
          {upgrades.map((u) => (
            <div key={u.name} className="card p-4 flex justify-between items-center">
              <div>
                <div className="font-medium">{u.name}</div>
                <div className="text-xs text-zinc-400">Builder {u.builder}</div>
              </div>
              <div className="text-amber-400 font-mono">{u.timeLeft}</div>
            </div>
          ))}
          <div className="card p-4 border-dashed border-zinc-700 text-center text-zinc-400 text-sm">
            + Saran upgrade berikutnya akan muncul di sini
          </div>
        </div>
      )}

      {tab === "ranked" && (
        <div className="card p-6">
          <div className="grid gap-4 md:grid-cols-3">
            <StatCard label="Attacks Left" value="3 / 8" />
            <StatCard label="Current Rank" value="#12" />
            <StatCard label="Predicted" value="#8 – #15" />
          </div>
          <p className="mt-4 text-sm text-zinc-400">
            Live defence log dan rank prediction akan ditampilkan di sini.
          </p>
        </div>
      )}
    </>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4">
      <div className="text-xs text-zinc-400 uppercase tracking-wide">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
