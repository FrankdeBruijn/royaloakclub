-- 003_cleanup.sql — oude import-rommel: losse backslashes (O\'Neal, Winner\'s) in namen en beschrijvingen.
-- Idempotent.
update public.watches set modelnaam = replace(modelnaam, E'\\', '') where position(E'\\' in modelnaam) > 0;
update public.watches set description = replace(description, E'\\', '') where position(E'\\' in description) > 0;

-- Eén schrijfwijze per complication (de oude keuzelijst en de nieuwe data wijken af)
update public.watches w set complications = (
  select array_agg(distinct case c when '30 minutes chronograph' then '30-Minute Chronograph' when 'Hours minutes' then 'Hours & Minutes' else c end)
  from unnest(w.complications) c)
where complications && array['30 minutes chronograph','Hours minutes'];
update public.calibers w set complications = (
  select array_agg(distinct case c when '30 minutes chronograph' then '30-Minute Chronograph' when 'Hours minutes' then 'Hours & Minutes' else c end)
  from unnest(w.complications) c)
where complications && array['30 minutes chronograph','Hours minutes'];
-- Losse afwijkende labels uit handmatig toegevoegde horloges
update public.watches set type = 'RoyalOak' where type = 'Royal Oak';
update public.watches set productie_status = 'Limited' where productie_status = 'Limited Edition';

-- Overbodige spaties achter uurwerknamen ("2612 ")
update public.watches set type_uurwerk = btrim(type_uurwerk) where type_uurwerk <> btrim(type_uurwerk);
