# Setup fitur Ranked / Player

1. Supabase → SQL Editor → jalankan isi `supabase/ranked-schema.sql`.
2. Tambahkan env (lihat `.env.example`): `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
   Env lama (.env, .env.local) tetap dipakai; berkas itu TIDAK disertakan di zip ini.
3. `npm install` lalu `npm run dev`; buka `/player` dan cari satu player tag.
4. Deploy ke Vercel; cron `/api/cron/snapshot` berjalan tiap 3 jam (lihat `vercel.json`).
   Tes manual: header `Authorization: Bearer <CRON_SECRET>`.
