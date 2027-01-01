import { redisEnabled, redisPipeline, redisCommand } from "@/lib/redis";

export interface RateLimitResult {
  ok: boolean;
  retryAfter: number; // detik
}

const mem = new Map<string, { count: number; resetAt: number }>();

function memHit(key: string, limit: number, windowSec: number): RateLimitResult {
  const now = Date.now();
  if (mem.size > 5_000) {
    for (const [k, v] of mem) if (v.resetAt <= now) mem.delete(k);
    while (mem.size > 10_000) {
      const oldest = mem.keys().next().value;
      if (!oldest) break;
      mem.delete(oldest);
    }
  }
  const cur = mem.get(key);
  if (!cur || cur.resetAt <= now) {
    mem.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { ok: true, retryAfter: 0 };
  }
  cur.count += 1;
  return { ok: cur.count <= limit, retryAfter: Math.ceil((cur.resetAt - now) / 1000) };
}

/**
 * Fixed-window rate limiter. Terdistribusi lewat Upstash Redis bila tersedia
 * (INCR + EXPIRE NX), selain itu memakai Map lokal. Gagal-terbuka bila Redis error,
 * tetapi batas lokal tetap berlaku sebagai lapisan dasar.
 */
export async function rateLimit(key: string, limit: number, windowSec: number): Promise<RateLimitResult> {
  const local = memHit(key, limit, windowSec);
  if (!redisEnabled()) return local;
  try {
    const redisKey = `cm:rl:${key}`;
    const [count, , ttl] = await redisPipeline<number>([
      ["INCR", redisKey],
      ["EXPIRE", redisKey, windowSec, "NX"],
      ["TTL", redisKey],
    ]);
    const ok = count <= limit && local.ok;
    return { ok, retryAfter: ttl > 0 ? ttl : windowSec };
  } catch {
    return local;
  }
}

export async function rateLimitReset(key: string): Promise<void> {
  mem.delete(key);
  if (redisEnabled()) {
    try {
      await redisCommand(["DEL", `cm:rl:${key}`]);
    } catch {
      /* abaikan */
    }
  }
}
