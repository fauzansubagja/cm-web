import { createClient } from "@supabase/supabase-js";

/**
 * Client tulis khusus server. Memakai service role key (melewati RLS),
 * jadi hanya boleh dipanggil setelah sesi admin diverifikasi.
 * Jangan pernah memberi prefix NEXT_PUBLIC_ pada key ini.
 */
export function getSupabaseWriteClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diatur di server.");
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
