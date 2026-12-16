#!/usr/bin/env bash
# Lokale testomgeving: Postgres + PostgREST met dezelfde tabellen als Supabase, gevuld met de
# publieke gegevens van de live site + supabase/001_schema.sql + 002_data/*.sql.
# Geen geheimen nodig. Gebruik:
#   bash scripts/dev-db/up.sh
#   NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=$(cat scripts/dev-db/data/anon.jwt) npm run dev
set -euo pipefail
cd "$(dirname "$0")/../.."
# alleen voor deze lokale wegwerp-omgeving (niet bereikbaar buiten deze machine); nooit hergebruiken
SECRET="dev-secret-dev-secret-dev-secret-1234"
docker rm -f rocdb rocrest rocproxy >/dev/null 2>&1 || true
docker network create rocnet >/dev/null 2>&1 || true
docker run -d --name rocdb --network rocnet -e POSTGRES_PASSWORD=x -p 55433:5432 postgres:16 >/dev/null
until docker exec rocdb pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done; sleep 2
P() { docker exec -i rocdb psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }

node scripts/dev-db/seed.mjs > scripts/dev-db/data/seed.sql
P < scripts/dev-db/data/seed.sql
P < supabase/001_schema.sql
for f in supabase/002_data/*.sql; do P < "$f"; done
P < supabase/003_cleanup.sql
P -c "grant select on all tables in schema public to anon, authenticated; grant all on all tables in schema public to authenticated; grant usage on all sequences in schema public to authenticated;"

node -e '
const c=require("crypto");const b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
const mk=p=>{const h=b({alg:"HS256",typ:"JWT"})+"."+b(p);return h+"."+c.createHmac("sha256",process.argv[1]).update(h).digest("base64url")};
const fs=require("fs");fs.writeFileSync("scripts/dev-db/data/anon.jwt",mk({role:"anon",iss:"dev"}));
fs.writeFileSync("scripts/dev-db/data/admin.jwt",mk({role:"authenticated",email:"test-admin@example.com",iss:"dev"}));
' "$SECRET"

docker run -d --name rocrest --network rocnet \
  -e PGRST_DB_URI="postgres://postgres:x@rocdb:5432/postgres" -e PGRST_DB_SCHEMAS=public \
  -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET="$SECRET" postgrest/postgrest:latest >/dev/null
# supabase-js praat met /rest/v1/…; nginx zet dat om naar PostgREST
docker run -d --name rocproxy --network rocnet -p 54321:80 -v "$PWD/scripts/dev-db/nginx.conf:/etc/nginx/conf.d/default.conf:ro" nginx:alpine >/dev/null
sleep 3
curl -s "http://localhost:54321/rest/v1/watches?select=id&limit=1" -H "apikey: $(cat scripts/dev-db/data/anon.jwt)" && echo " <- PostgREST werkt"
