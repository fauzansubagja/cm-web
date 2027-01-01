import { getFeed } from "@/lib/feed";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    return Response.json(await getFeed());
  } catch (err) {
    console.error("GET feed:", err instanceof Error ? err.message : err);
    return Response.json({ error: "Gagal memuat notifikasi." }, { status: 502 });
  }
}
