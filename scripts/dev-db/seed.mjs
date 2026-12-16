// Maakt seed.sql: tabellen zoals in Supabase (voor zover de app ze gebruikt) + live publieke data.
import { readFileSync } from 'node:fs'
const d = f => JSON.parse(readFileSync(new URL(`./data/${f}.json`, import.meta.url), 'utf8'))
const q = v => v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`
const watches = [...d('w0'), ...d('w1000')]
const imgs = [...d('wi0'), ...d('wi1000')]
let s = `
create role anon nologin; create role authenticated nologin;
create schema if not exists storage;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(bucket_id text, name text);
alter table storage.objects enable row level security;
create schema if not exists auth;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),''),'{}')::jsonb $$;
create table public.admins(id uuid default gen_random_uuid(), email text, created_at timestamptz default now());
insert into public.admins(email) values ('test-admin@example.com');
create table public.watches(id serial primary key, model_id text, image text, type text, geslacht text, modelnaam text, materiaal text, movement text, productie_status text, type_uurwerk text, prijs_euro text, prijs_dollar text, jaar_geintroduceerd int, diameter_kast text, description text, limited_edition int, complications text[]);
create table public.watch_images(id serial primary key, watch_id int, filename text, sort_order int, created_at timestamptz default now());
create table public.submissions(id serial primary key, created_at timestamptz default now(), status text default 'pending', data jsonb);
create table public.feedback(id serial primary key, created_at timestamptz default now(), status text default 'new', message text);
alter table public.watches enable row level security; alter table public.watch_images enable row level security;
alter table public.admins enable row level security; alter table public.submissions enable row level security; alter table public.feedback enable row level security;
create policy lezen on public.watches for select using (true);
create policy lezen on public.watch_images for select using (true);
create policy admins_eigen on public.admins for select using (true);
create policy admin_alles on public.watches for all using (exists(select 1 from public.admins a where a.email = auth.jwt()->>'email')) with check (exists(select 1 from public.admins a where a.email = auth.jwt()->>'email'));
create policy admin_alles on public.watch_images for all using (exists(select 1 from public.admins a where a.email = auth.jwt()->>'email')) with check (exists(select 1 from public.admins a where a.email = auth.jwt()->>'email'));
`
for (const w of watches)
  s += `insert into public.watches(id,model_id,image,type,geslacht,modelnaam,materiaal,movement,productie_status,type_uurwerk,prijs_euro,prijs_dollar,jaar_geintroduceerd,diameter_kast,description,limited_edition,complications) values (${w.id},${q(w.model_id)},${q(w.image)},${q(w.type)},${q(w.geslacht)},${q(w.modelnaam)},${q(w.materiaal)},${q(w.movement)},${q(w.productie_status)},${q(w.type_uurwerk)},${q(w.prijs_euro)},${q(w.prijs_dollar)},${w.jaar_geintroduceerd ?? 'NULL'},${q(w.diameter_kast)},${q(w.description)},${w.limited_edition ?? 'NULL'},${w.complications ? 'ARRAY[' + w.complications.map(q).join(',') + ']::text[]' : 'NULL'});\n`
for (const i of imgs)
  s += `insert into public.watch_images(id,watch_id,filename,sort_order) values (${i.id},${i.watch_id},${q(i.filename)},${i.sort_order ?? 0});\n`
s += `select setval('watches_id_seq', (select max(id) from watches)); select setval('watch_images_id_seq', (select max(id) from watch_images));\n`
s += `grant usage on schema public to anon, authenticated; grant select on all tables in schema public to anon, authenticated; grant all on all tables in schema public to authenticated; grant usage on all sequences in schema public to authenticated;\n`
console.log(s)
