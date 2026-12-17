#!/usr/bin/env bash
# Laadt SQL-bestanden rechtstreeks in de Supabase-database (psql), zonder dat de inhoud
# door een chat of MCP hoeft. De verbindingsstring staat NIET in de repo, maar in
#   ~/.royaloak-db-url   (één regel, chmod 600)
# Formaat (Supabase > Connect > "Session pooler"):
#   postgresql://postgres.tiinckbwtmwrmmpuhfsy:WACHTWOORD@aws-0-<regio>.pooler.supabase.com:5432/postgres
#
# Gebruik:
#   scripts/db/load.sh supabase/002_data/02_horloges_0*.sql supabase/003_cleanup.sql
#   scripts/db/load.sh -c "select count(*) from public.watches"
set -euo pipefail

PSQL="$(command -v psql || echo /opt/homebrew/opt/libpq/bin/psql)"
URL_FILE="${ROC_DB_URL_FILE:-$HOME/.royaloak-db-url}"

[ -x "$PSQL" ] || { echo "psql ontbreekt: brew install libpq" >&2; exit 1; }
[ -r "$URL_FILE" ] || { echo "Geen $URL_FILE (zie kop van dit script)" >&2; exit 1; }
perm=$(stat -f %Lp "$URL_FILE")
[ "$perm" = "600" ] || { echo "Zet rechten: chmod 600 $URL_FILE (nu $perm)" >&2; exit 1; }

URL="$(tr -d '\n' < "$URL_FILE")"

if [ "${1:-}" = "-c" ]; then
  exec "$PSQL" "$URL" -v ON_ERROR_STOP=1 -c "$2"
fi

for f in "$@"; do
  echo "→ $f"
  "$PSQL" "$URL" -v ON_ERROR_STOP=1 -q --single-transaction -f "$f"
done
echo "klaar"
