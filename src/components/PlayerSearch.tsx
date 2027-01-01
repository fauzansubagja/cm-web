"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function PlayerSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const tag = value.trim().replace(/^#/, "").toUpperCase();
    if (!/^[0-9A-Z]{3,15}$/.test(tag)) {
      setError("Format player tag tidak valid.");
      return;
    }
    setError("");
    router.push(`/player/${tag}`);
  }

  return (
    <form onSubmit={submit}>
      <div className="filters">
        <input
          className="search-input"
          placeholder="Player tag, mis. #ABC123"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Player tag"
        />
        <button type="submit" className="filter-btn active">
          Cari
        </button>
      </div>
      {error ? <div className="alert">{error}</div> : null}
    </form>
  );
}
