-- Skema Supabase untuk Ranked Dashboard (Fase 1-2)
-- Jalankan di SQL Editor Supabase.

create table if not exists tracked_players (
  tag          text primary key,            -- tanpa '#', huruf besar
  name         text,
  town_hall    int,
  source       text not null default 'follow', -- 'follow' | 'search' | 'top1000'
  added_at     timestamptz not null default now(),
  last_seen_at timestamptz
);

-- Ringkasan per pemain per hari (1 baris/hari/pemain)
create table if not exists player_days (
  tag             text not null references tracked_players(tag) on delete cascade,
  day             date not null,              -- League Day (YYYY-MM-DD)
  tier            text,                       -- 'legend_1' | 'legend_2' | 'legend_3'
  attacks         int  not null default 0,
  defenses        int  not null default 0,
  attack_trophies int  not null default 0,
  defense_trophies int not null default 0,
  trophies        int  not null default 0,    -- total trophy akhir hari
  rank            int,                        -- peringkat (jika tersedia)
  fetched_at      timestamptz not null default now(),
  primary key (tag, day)
);

-- Detail serangan/pertahanan
create table if not exists battles (
  tag          text not null references tracked_players(tag) on delete cascade,
  day          date not null,
  type         text not null check (type in ('attack','defense')),
  battle_time  text not null,                 -- string dari API, jadi bagian kunci unik
  stars        int  not null default 0,
  destruction  int  not null default 0,
  trophies     int  not null default 0,
  primary key (tag, day, type, battle_time)
);
create index if not exists battles_tag_day_idx on battles (tag, day);

-- Ambang naik/turun per minggu, untuk halaman Cut-off
create table if not exists league_cutoffs (
  week_start       date not null,
  tier             text not null,
  promote_trophies int,
  demote_trophies  int,
  sample_size      int,
  primary key (week_start, tier)
);

-- Daftar yang diikuti pengguna (butuh Supabase Auth)
create table if not exists follows (
  user_id uuid not null references auth.users(id) on delete cascade,
  tag     text not null references tracked_players(tag) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, tag)
);

-- RLS: data statistik publik-baca, tulis hanya via service role
alter table tracked_players enable row level security;
alter table player_days     enable row level security;
alter table battles         enable row level security;
alter table league_cutoffs  enable row level security;
alter table follows         enable row level security;

create policy "public read tracked_players" on tracked_players for select using (true);
create policy "public read player_days"     on player_days     for select using (true);
create policy "public read battles"         on battles         for select using (true);
create policy "public read league_cutoffs"  on league_cutoffs  for select using (true);

create policy "own follows read"   on follows for select using (auth.uid() = user_id);
create policy "own follows insert" on follows for insert with check (auth.uid() = user_id);
create policy "own follows delete" on follows for delete using (auth.uid() = user_id);
