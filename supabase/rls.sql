-- Jalankan SETELAH SUPABASE_SERVICE_ROLE_KEY terpasang di server.
-- Hasil: publik hanya bisa membaca; tulis hanya lewat service role.
-- Perhatian: semua policy lama pada kedua tabel ini dihapus.
begin;

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies
           where schemaname = 'public' and tablename in ('clans', 'cwl_members')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

alter table public.clans enable row level security;
alter table public.cwl_members enable row level security;

create policy "baca publik" on public.clans
  for select to anon, authenticated using (true);
create policy "baca publik" on public.cwl_members
  for select to anon, authenticated using (true);

revoke insert, update, delete, truncate on public.clans, public.cwl_members
  from anon, authenticated;

commit;
