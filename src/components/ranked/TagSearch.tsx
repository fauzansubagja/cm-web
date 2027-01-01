"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cleanTag, isValidTag } from "@/lib/rankedTypes";

export default function TagSearch({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const tag = cleanTag(value);
    if (!isValidTag(tag)) {
      setError("Tag tidak valid. Contoh: #2PP0JCCL");
      return;
    }
    setError("");
    router.push(`/ranked/${tag}`);
  }

  return (
    <form className={`rk-search${compact ? " compact" : ""}`} onSubmit={submit} role="search">
      <label htmlFor="rk-tag" className="rk-sr">
        Player tag
      </label>
      <input
        id="rk-tag"
        className="search-input"
        placeholder="Masukkan player tag, mis. #2PP0JCCL"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          if (error) setError("");
        }}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "rk-tag-error" : undefined}
      />
      <button type="submit" className="btn btn-primary">
        Cek minggu ini
      </button>
      {error && (
        <p id="rk-tag-error" className="rk-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
