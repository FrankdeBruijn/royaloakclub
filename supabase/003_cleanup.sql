-- 003_cleanup.sql — oude import-rommel: losse backslashes (O\'Neal, Winner\'s) in namen en beschrijvingen.
-- Idempotent.
update public.watches set modelnaam = replace(modelnaam, E'\\', '') where position(E'\\' in modelnaam) > 0;
update public.watches set description = replace(description, E'\\', '') where position(E'\\' in description) > 0;
