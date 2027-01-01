"use client";

import { useCallback, useSyncExternalStore } from "react";

export interface Followed {
  tag: string;
  name: string;
}

const KEY = "clanmaster:following";
const MAX_FOLLOWED = 20;
const EMPTY: Followed[] = [];

const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedValue: Followed[] = EMPTY;

function sanitize(input: unknown): Followed[] {
  if (!Array.isArray(input)) return EMPTY;
  const out: Followed[] = [];
  for (const item of input) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as Followed).tag === "string" &&
      typeof (item as Followed).name === "string"
    ) {
      out.push({ tag: (item as Followed).tag, name: (item as Followed).name });
    }
  }
  return out.slice(0, MAX_FOLLOWED);
}

function readSnapshot(): Followed[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cachedRaw) return cachedValue;
    cachedRaw = raw;
    cachedValue = raw ? sanitize(JSON.parse(raw)) : EMPTY;
    return cachedValue;
  } catch {
    return EMPTY;
  }
}

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function write(next: Followed[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage penuh / diblokir: abaikan */
  }
  cachedRaw = null; // paksa baca ulang
  emit();
}

/** Daftar pemain yang diikuti, disimpan di localStorage (tanpa login). */
export function useFollowing() {
  const list = useSyncExternalStore(subscribe, readSnapshot, () => EMPTY);

  const follow = useCallback((item: Followed) => {
    const current = readSnapshot();
    if (current.some((f) => f.tag === item.tag)) return;
    write([item, ...current].slice(0, MAX_FOLLOWED));
  }, []);

  const unfollow = useCallback((tag: string) => {
    write(readSnapshot().filter((f) => f.tag !== tag));
  }, []);

  return { list, follow, unfollow };
}
