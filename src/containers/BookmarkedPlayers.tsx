"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { TownHall } from "@/components/roster";
import { normalizeTag } from "@/lib/type";

const BOOKMARK_KEY = "bookmarked-players";

interface Bookmark {
  tag: string;
  name?: string;
  league?: string;
  trophies?: number;
  role?: string;
  clanName?: string;
  icon?: string;
  townHall?: number;
  clanBadge?: string;
}

export default function BookmarkedPlayers() {
  const [input, setInput] = useState("");
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      if (raw) setBookmarks(JSON.parse(raw));
    } catch {}
  }, []);

  function save(list: Bookmark[]) {
    setBookmarks(list);
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(list));
    } catch {}
  }

  async function add(raw: string) {
    const tag = normalizeTag(raw);
    if (!tag || bookmarks.some((b) => b.tag === tag)) return;
    try {
      const res = await fetch(`/api/player/${tag}/lookup`);
      const p = await res.json();
      if (!res.ok) throw new Error(p.error);
      save([
        ...bookmarks,
        {
          tag,
          name: p.name ?? `#${tag}`,
          league: p.league ?? "",
          trophies: p.trophies ?? 0,
          role: p.role ?? "",
          clanName: p.clanName ?? "",
          icon: p.leagueIcon ?? "",
          townHall: p.townHallLevel ?? 0,
          clanBadge: p.clanBadge ?? "",
        },
      ]);
    } catch {
      save([...bookmarks, { tag, name: `#${tag}` }]);
    }
    setInput("");
  }

  function remove(tag: string) {
    save(bookmarks.filter((b) => b.tag !== tag));
  }

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header">
        <h2>Bookmarked Players</h2>
      </div>

      <form
        className="filters"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          add(input);
        }}
        style={{ padding: "12px 18px" }}
      >
        <input
          className="search-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Player tag, contoh #ABC123"
          aria-label="Bookmark player tag"
        />
        <button type="submit" className="btn btn-primary">
          Bookmark
        </button>
      </form>

      {bookmarks.length === 0 ? (
        <p className="muted" style={{ padding: "0 18px 16px", fontSize: "0.85rem" }}>
          Belum ada player yang di-bookmark.
        </p>
      ) : (
        <div>
          {bookmarks.map((b) => (
            <div
              key={b.tag}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 16px",
                borderTop: "1px solid var(--border)",
              }}
            >
              {b.clanBadge ? (
                <img src={b.clanBadge} alt="" width={36} height={36} style={{ borderRadius: 4 }} />
              ) : b.icon ? (
                <img src={b.icon} alt="" width={32} height={32} style={{ borderRadius: 4 }} />
              ) : (
                <TownHall level={b.townHall} size={32} />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <Link href={`/player/${b.tag}`} style={{ fontWeight: 700, color: "inherit", textDecoration: "none" }}>
                  {b.name ?? `#${b.tag}`}
                </Link>
                <div className="muted" style={{ fontSize: "0.72rem", marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                  {b.icon ? <img src={b.icon} alt="" width={14} height={14} /> : null}
                  {b.league ? <span>{b.league}</span> : null}
                  {b.clanName ? <span>· {b.clanName}</span> : null}
                  {b.role ? <span>· {b.role}</span> : null}
                </div>
              </div>
              <div style={{ fontWeight: 800, color: "var(--gold, #e0a)", fontSize: "0.95rem" }}>
                {b.trophies?.toLocaleString() ?? "—"}
              </div>
              <button
                type="button"
                onClick={() => remove(b.tag)}
                style={{ background: "none", border: "none", color: "var(--text-3)", cursor: "pointer", padding: 4 }}
                aria-label="Hapus bookmark"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                  <path d="M10 11v6" />
                  <path d="M14 11v6" />
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
