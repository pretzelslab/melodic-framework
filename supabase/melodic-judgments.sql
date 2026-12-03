-- Phase 2: listen-and-compare judgments (see docs/melodic-raaga-identification.md).
-- Run once in the Supabase SQL editor. Creates a new table only; does not touch
-- melodic_song_requests. Anon (the public site) can INSERT but not read,
-- update or delete. Read via the service-role key (admin / exports) only.
-- No personal data: no IP, email, or user id is stored.

create table if not exists melodic_judgments (
  id                 uuid primary key default gen_random_uuid(),
  created_at         timestamptz not null default now(),
  song_title         text not null check (char_length(song_title) between 1 and 200),
  movie              text check (movie is null or char_length(movie) <= 200),
  identify_method    text not null check (identify_method in ('listen_compare', 'title_lookup', 'sargam')),
  chosen_raaga_id    text check (chosen_raaga_id is null or char_length(chosen_raaga_id) <= 40),  -- null = "Not sure"
  submitted_raaga_id text not null check (char_length(submitted_raaga_id) <= 40),
  shortlist          jsonb not null default '[]'::jsonb check (jsonb_typeof(shortlist) = 'array' and jsonb_array_length(shortlist) <= 40),
  filters            jsonb not null default '{}'::jsonb check (jsonb_typeof(filters) = 'object' and pg_column_size(filters) < 1000),
  played             jsonb not null default '[]'::jsonb check (jsonb_typeof(played) = 'array' and jsonb_array_length(played) <= 40),
  sa_hz              numeric check (sa_hz is null or sa_hz between 50 and 1000)
);

create index if not exists melodic_judgments_title_idx on melodic_judgments (lower(song_title));

alter table melodic_judgments enable row level security;

drop policy if exists "submit judgment" on melodic_judgments;
create policy "submit judgment"
  on melodic_judgments for insert
  to anon
  with check (true);  -- column checks above bound what can be written

-- No select/update/delete policies: anon cannot read or change judgments.
