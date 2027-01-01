import Image from "next/image";
import type { ReactNode } from "react";

/** Gambar yang tersedia di public/th/ (th2.webp s.d. th19.webp). */
const MIN_ART = 2;
const MAX_ART = 19;

export function TownHall({ level, size = 48 }: { level?: number; size?: number }) {
  const label = level ? `Town Hall ${level}` : "Town Hall tidak diketahui";
  if (!level || level < MIN_ART || level > MAX_ART) {
    return (
      <span className="rs-th-fallback" style={{ width: size, height: size }} role="img" aria-label={label}>
        {level || "?"}
      </span>
    );
  }
  return (
    <Image
      src={`/th/th${level}.webp`}
      alt={label}
      width={size}
      height={size}
      className="rs-th"
      style={{ width: size, height: size }}
    />
  );
}

/** Kelompokkan per level TH, tertinggi dulu. Urutan di dalam kelompok dipertahankan. */
export function groupByTownHall<T extends { townHallLevel?: number }>(list: T[]): [number, T[]][] {
  const map = new Map<number, T[]>();
  for (const item of list) {
    const level = item.townHallLevel ?? 0;
    const bucket = map.get(level);
    if (bucket) bucket.push(item);
    else map.set(level, [item]);
  }
  return [...map].sort((a, b) => b[0] - a[0]);
}

/** Komposisi TH clan. Ketuk satu TH untuk menyaring, ketuk lagi untuk menampilkan semua. */
export function TownHallStrip({
  members,
  active,
  onChange,
}: {
  members: { townHallLevel?: number }[];
  active: number | null;
  onChange: (level: number | null) => void;
}) {
  if (members.length === 0) return null;
  return (
    <div className="rs-strip" role="group" aria-label="Saring menurut Town Hall">
      {groupByTownHall(members).map(([level, list]) => (
        <button
          key={level}
          type="button"
          className="rs-strip-item"
          aria-pressed={active === level}
          aria-label={`TH ${level || "tidak diketahui"}, ${list.length} pemain`}
          onClick={() => onChange(active === level ? null : level)}
        >
          <TownHall level={level} size={52} />
          <span className="rs-strip-level">TH{level || "?"}</span>
          <span className="rs-strip-count">{list.length}</span>
        </button>
      ))}
    </div>
  );
}

export function TownHallGroups<T extends { townHallLevel?: number }>({
  members,
  render,
}: {
  members: T[];
  render: (member: T) => ReactNode;
}) {
  return (
    <>
      {groupByTownHall(members).map(([level, list]) => (
        <section key={level} className="rs-group">
          <header className="rs-group-head">
            <TownHall level={level} size={40} />
            <h3>{level ? `Town Hall ${level}` : "TH belum diketahui"}</h3>
            <span>{list.length} pemain</span>
          </header>
          <ul className="rs-grid">{list.map(render)}</ul>
        </section>
      ))}
    </>
  );
}
