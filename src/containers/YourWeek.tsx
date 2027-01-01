"use client";

import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
import WeekView, { type WeekData } from "@/containers/WeekView";
import { normalizeTag } from "@/lib/type";

const STORAGE_KEY = "your-week-tag";

export default function YourWeek() {
  const [input, setInput] = useState("");
  const [tag, setTag] = useState("");

  // Ingat tag terakhir di perangkat ini.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setInput(`#${saved}`);
        setTag(saved);
      }
    } catch {}
  }, []);

  const { data, error, isFetching, refetch } = useQuery<WeekData>({
    queryKey: ["your-week", tag],
    queryFn: async () => {
      const res = await fetch(`/api/week?tag=${tag}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Gagal mengambil data.");
      return json;
    },
    enabled: Boolean(tag),
    staleTime: 60_000,
    retry: false,
  });

  function show(raw: string) {
    const clean = normalizeTag(raw);
    if (!clean) return;
    setInput(`#${clean}`);
    if (clean === tag) {
      refetch();
      return;
    }
    setTag(clean);
    try {
      localStorage.setItem(STORAGE_KEY, clean);
    } catch {}
  }

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h2>Your Week</h2>
          <span className="badge badge-gold">Legend II ke bawah</span>
        </div>
        <form
          className="filters"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            show(input);
          }}
          style={{ padding: "12px 18px", marginBottom: 0 }}
        >
          <input
            className="search-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Player tag, contoh #ABC123"
            aria-label="Player tag"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
          />
          <button type="submit" className="btn btn-primary" disabled={isFetching}>
            {isFetching ? "Memuat..." : "Cek"}
          </button>
        </form>
        {isFetching && !data && (
          <p className="empty-state" role="status">Mengumpulkan data seluruh grup, mohon tunggu...</p>
        )}
        {error && <div className="alert" role="alert">{error.message}</div>}
      </div>

      {data && <WeekView data={data} onSelect={show} />}
    </>
  );
}
