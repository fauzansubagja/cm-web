"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { FaShield } from "react-icons/fa6";
import { GiCrossedSwords } from "react-icons/gi";
import type { FeedBattle, FeedEvent } from "@/lib/feed";

const gameLink = (query: string) => `https://link.clashofclans.com/en?${query}`;
const profileLink = (tag: string) =>
  gameLink(`action=OpenPlayerProfile&tag=${encodeURIComponent(tag)}`);
const stars = (n: number) => "★".repeat(n) + "☆".repeat(Math.max(0, 3 - n));
// Di Legend I pertahanan mengurangi trofi; di liga mingguan menambah.
const sign = (b: FeedBattle, legendOne: boolean) => (legendOne && b.type === "defense" ? -1 : 1);
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

export default function BattleFeed() {
  const { data, error, isLoading } = useQuery<FeedEvent[]>({
    queryKey: ["battle-feed"],
    queryFn: async () => {
      const res = await fetch("/api/feed");
      if (!res.ok) throw new Error("Gagal memuat notifikasi.");
      return res.json();
    },
    refetchInterval: 180_000,
  });

  return (
    <section>
      <div className="section-title">
        <h2>Serangan & Pertahanan Terbaru</h2>
        <span className="badge badge-red">Legend</span>
      </div>
      {isLoading && <div className="skeleton skeleton-block" style={{ height: 180 }} />}
      {error && <div className="alert">{error.message}</div>}
      {data?.length === 0 && (
        <div className="card">
          <p className="empty-state">Belum ada battle dari pemain Legend di clan yang terdaftar.</p>
        </div>
      )}
      <div className="feed-grid">
        {data?.map((e) => <FeedCard key={e.id} event={e} />)}
      </div>
    </section>
  );
}

function FeedCard({ event: e }: { event: FeedEvent }) {
  const [open, setOpen] = useState<"me" | "opponent" | null>(null);
  const attacks = e.battles.filter((b) => b.type === "attack");
  const defenses = e.battles.filter((b) => b.type === "defense");
  const off = attacks.reduce((s, b) => s + b.trophies, 0);
  const def = defenses.reduce((s, b) => s + b.trophies * sign(b, e.legendOne), 0);

  const opponent = useQuery<{ attacks: FeedBattle[]; defenses: FeedBattle[] }>({
    queryKey: ["opponent-day", e.opponentTag, e.day],
    queryFn: async () => {
      const res = await fetch(
        `/api/leagues/legends/battlelog?tag=${encodeURIComponent(e.opponentTag)}&day=${e.day}`,
      );
      if (!res.ok) throw new Error("Gagal");
      return res.json();
    },
    enabled: open === "opponent",
  });

  return (
    <article className={`feed-card ${e.type}`}>
      <div className="feed-head">
        <h3>
          <Side type={e.type} /> {e.name}
          <small>
            {e.clan} · 🏆 {e.totalTrophies.toLocaleString("id-ID")}
          </small>
        </h3>
        <b className={`feed-score ${e.trophies * sign(e, e.legendOne) < 0 ? "down" : "up"}`}>
          {signed(e.trophies * sign(e, e.legendOne))}
        </b>
      </div>
      <p className="feed-result">
        <span className="wk-star" role="img" aria-label={`${e.stars} bintang`}>{stars(e.stars)}</span> {e.destruction}% vs{" "}
        <a href={profileLink(e.opponentTag)} target="_blank" rel="noopener noreferrer">{e.opponentName}</a>
      </p>
      <dl className="feed-stats">
        <div><dt>Off</dt><dd>{signed(off)}/{attacks.length}</dd></div>
        <div><dt>Def</dt><dd>{signed(def)}/{defenses.length}</dd></div>
        <div><dt>Net</dt><dd>{signed(off + def)}</dd></div>
      </dl>
      <p className="feed-meta">
        {e.tag}
        {e.time > 0 && (
          <time suppressHydrationWarning>
            {new Date(e.time).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
          </time>
        )}
      </p>
      <div className="feed-actions">
        {e.army && (
          <a className="btn btn-ghost" href={gameLink(`action=CopyArmy&army=${encodeURIComponent(e.army)}`)} target="_blank" rel="noopener noreferrer">
            Army
          </a>
        )}
        <button type="button" className="btn btn-primary" aria-expanded={open === "me"} onClick={() => setOpen(open === "me" ? null : "me")}>
          {e.legendOne ? "Day" : "Week"}
        </button>
        {e.legendOne && e.opponentTag && (
          <button type="button" className="btn btn-ghost" aria-expanded={open === "opponent"} onClick={() => setOpen(open === "opponent" ? null : "opponent")}>
            Lawan
          </button>
        )}
      </div>
      {open === "me" && <DayList battles={e.battles} legendOne={e.legendOne} />}
      {open === "opponent" &&
        (opponent.data ? (
          <DayList battles={[...opponent.data.attacks, ...opponent.data.defenses]} legendOne />
        ) : (
          <p className="muted">{opponent.isError ? "Gagal memuat data lawan." : "Memuat..."}</p>
        ))}
    </article>
  );
}

function DayList({ battles, legendOne }: { battles: FeedBattle[]; legendOne: boolean }) {
  if (battles.length === 0) return <p className="muted">Belum ada battle.</p>;
  return (
    <ul className="feed-day">
      {battles.map((b, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: battle tidak punya id unik
        <li key={i}>
          <span><Side type={b.type} /> {b.opponentName}</span>
          <span className="wk-star">{stars(b.stars)}</span>
          <span>{b.destruction}%</span>
          <span>{signed(Math.abs(b.trophies) * sign(b, legendOne))}</span>
        </li>
      ))}
    </ul>
  );
}

function Side({ type }: { type: FeedBattle["type"] }) {
  return type === "attack" ? (
    <GiCrossedSwords className="icon" role="img" aria-label="Serangan" />
  ) : (
    <FaShield className="icon" role="img" aria-label="Pertahanan" />
  );
}
