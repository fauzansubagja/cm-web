# Ranked Dashboard — berkas Fase 1

1. Jalankan `schema.sql` di Supabase (SQL Editor).
2. Salin `src/app/api/cron/snapshot/route.ts` ke proyek (path sama).
3. Tambahkan `vercel.json` (atau gabungkan bagian `crons`).
4. Set env di Vercel: `CRON_SECRET` (string acak panjang), `SUPABASE_SERVICE_ROLE_KEY`.
   Vercel Cron otomatis mengirim `Authorization: Bearer $CRON_SECRET`.
5. Masukkan pemain ke `tracked_players` (dari pencarian/follow), lalu panggil
   `/api/cron/snapshot` sekali secara manual untuk tes.

Catatan:
- Plan Hobby Vercel membatasi cron (frekuensi dan durasi); sesuaikan jadwal dan
  `MAX_PLAYERS_PER_RUN`.
- `trophies` total harian dan `rank` belum diisi; ambil dari endpoint
  `/v2/player/{tag}/legend/series` (sudah dipakai di route legends/1) di iterasi berikutnya.
- Struktur respons ClashKing belum divalidasi dengan Zod; tambahkan sebelum produksi.
