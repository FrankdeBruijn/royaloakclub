-- 001_schema.sql — uitbreiding voor volledige pariteit met de oude Royal Oak-site.
-- Alleen toevoegen; er wordt niets verwijderd of hernoemd. Veilig opnieuw te draaien.
-- Draaien in de Supabase SQL-editor, daarna supabase/002_data/*.sql en 003_cleanup.sql (zie docs/PARITEIT-OUDE-SITE.md).

-- ---- extra velden op watches ------------------------------------------------
alter table public.watches
  add column if not exists model_nummer text,               -- het 5-cijferige modelnummer (14790)
  add column if not exists afwerking text,
  add column if not exists afwerking_code text,
  add column if not exists model_polsband text,
  add column if not exists materiaal_polsband text,
  add column if not exists materiaal_polsband_code text,
  add column if not exists breedte_polsband text,
  add column if not exists wijzerplaat text,
  add column if not exists laatste_jaar_geproduceerd integer,
  add column if not exists stones text[],
  add column if not exists youtube text;

-- ---- uurwerken (calibers) ----------------------------------------------------
create table if not exists public.calibers (
  id serial primary key,
  name text not null unique,
  movement text,
  complications text[]
);
create table if not exists public.caliber_files (
  id serial primary key,
  caliber text not null,
  kind text not null check (kind in ('image','download')),
  filename text not null,
  title text
);
create index if not exists caliber_files_caliber_idx on public.caliber_files (caliber);

-- ---- downloads per horloge ---------------------------------------------------
create table if not exists public.watch_files (
  id serial primary key,
  watch_id integer not null,
  filename text not null,
  title text
);
create index if not exists watch_files_watch_idx on public.watch_files (watch_id);

-- ---- keuzelijsten (beheerbaar in de admin) ----------------------------------
create table if not exists public.lookups (
  id serial primary key,
  kind text not null,
  code text not null,
  label text not null,
  sort integer default 0,
  unique (kind, code)
);

-- ---- pagina's en nieuws -------------------------------------------------------
create table if not exists public.pages (
  slug text primary key,
  title text not null,
  body text not null default '',
  updated_at timestamptz default now()
);
create table if not exists public.news (
  id serial primary key,
  title text not null,
  body text not null default '',
  image text,
  published boolean not null default true,
  published_at timestamptz not null default now()
);

-- ---- adminrechten: één functie, hoofdletterongevoelig, onafhankelijk van de rechten op public.admins ----
-- Let op (Supabase-dashboard, Authentication): zet e-mailbevestiging AAN en schakel open registratie uit als
-- niemand zich zelf hoeft aan te melden; de adminrechten leunen op het e-mailadres in het JWT.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---- rechten (RLS) -------------------------------------------------------------
-- Lezen: iedereen (publieke site). Schrijven: alleen e-mailadressen in public.admins.
do $$
declare t text;
begin
  foreach t in array array['calibers','caliber_files','watch_files','lookups','pages','news'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "lezen" on public.%I', t);
    execute format('create policy "lezen" on public.%I for select using (true)', t);
    execute format('drop policy if exists "admins schrijven" on public.%I', t);
    execute format($p$create policy "admins schrijven" on public.%I for all
      using (public.is_admin())
      with check (public.is_admin())$p$, t);
  end loop;
end $$;
-- Niet-gepubliceerd nieuws alleen voor admins
drop policy if exists "lezen" on public.news;
create policy "lezen" on public.news for select
  using (published or public.is_admin());

-- ---- opslag voor bijlagen en nieuwsfoto's ---------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('watch-files', 'watch-files', true, 31457280,
  array['image/jpeg','image/png','image/webp','image/gif','application/pdf','application/zip','application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "watch-files lezen" on storage.objects;
create policy "watch-files lezen" on storage.objects for select using (bucket_id = 'watch-files');
drop policy if exists "watch-files admins schrijven" on storage.objects;
create policy "watch-files admins schrijven" on storage.objects for all
  using (bucket_id = 'watch-files' and public.is_admin())
  with check (bucket_id = 'watch-files' and public.is_admin());
