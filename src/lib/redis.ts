/**
 * Klien Upstash Redis minimal berbasis REST (tanpa dependensi tambahan).
 * Jika UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN tidak diisi,
 * `redisEnabled()` bernilai false dan seluruh fitur memakai fallback in-memory.
 */
const URL_ENV = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
const TOKEN_ENV = process.env.UPSTASH_REDIS_REST_TOKEN;

export function redisEnabled(): boolean {
  return Boolean(URL_ENV && TOKEN_ENV);
}

type Command = (string | number)[];

async function call<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${URL_ENV}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${TOKEN_ENV}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(1500), // Redis lambat tidak boleh menahan halaman
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  return (await res.json()) as T;
}

export async function redisCommand<T = unknown>(command: Command): Promise<T> {
  const { result } = await call<{ result: T }>("", command);
  return result;
}

export async function redisPipeline<T = unknown>(commands: Command[]): Promise<T[]> {
  const rows = await call<{ result: T }[]>("/pipeline", commands);
  return rows.map((r) => r.result);
}
