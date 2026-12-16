# Pariteit met de oude Royal Oak-site

Doel (Koen): de nieuwe site kan alles wat de oude PHP-site kon, in de nieuwe look, met extra functies.
Branch: `nieuwe-site-parity`. De live site verandert pas na merge naar `main`.

## Wat er nu bij is

| Onderdeel | Oud | Nieuw |
|---|---|---|
| Zoeken | Zijbalk met meekrimpende filters | Zelfde filters (type, gender, material, finish, strap, complications, movement, stones, status, "limited to", jaar, 7-delige referentiezoeker) met aantallen, chips, URL-deelbaar, filterlade op mobiel, sorteren, raster/lijst |
| Detailpagina | 19 velden, movement-foto's, downloads, impressie | Alle velden, referentie in 6 delen, movement-foto's en -downloads, downloads per horloge, YouTube, lichtbox, gerelateerde modellen, vorige/volgende, SEO/JSON-LD |
| Pagina's | Home, News (RSS), Contact, History, Collectors | Uit de database, bewerkbaar in `/admin/pages`; eigen nieuwsbeheer `/admin/news` (i.p.v. RSS) |
| Admin horloges | Formulier met keuzelijsten, stones, referentie, bijlagen | `WatchForm`: alle velden, referentiebouwer, caliber vult movement/complications, stones, bijlagen, RichText, dubbele-referentiecontrole, "save as new" |
| Admin lijsten | Parameters | `/admin/lookups` (hernoemen/verwijderen met gebruikscontrole) en `/admin/calibers` (uurwerken + foto's/downloads) |
| Gebruikers | Eigen tabel | Blijft Supabase-login + tabel `admins` |

Niet overgenomen (bewust): oude config-schermen (websites, bedrijfsgegevens, SEO-parameters), de RSS-lezer, de oude pagina-plugins per pagina (foto/bijlage/YouTube op pagina's).

## Live zetten — volgorde

1. **Supabase → SQL editor**, in deze volgorde, elk bestand los plakken en Run:
   1. `supabase/001_schema.sql` — nieuwe kolommen en tabellen, rechten, opslagbucket `watch-files`. Alleen toevoegen, niets verwijderd.
   2. `supabase/002_data/01_basis.sql` — lijsten, uurwerken, bestandsverwijzingen, pagina's.
   3. `supabase/002_data/02_horloges_01.sql` t/m `02_horloges_06.sql` — de extra velden per horloge (afwerking, polsband, wijzerplaat, stones, …). Vult alleen aan; bestaande beschrijvingen, prijzen en foto's worden niet overschreven.
   4. `supabase/003_cleanup.sql` — losse backslashes (O\'Neal), dubbele schrijfwijzen bij complications, spaties achter uurwerknamen.
   Alles is veilig opnieuw te draaien.
2. **Supabase → Storage → bucket `watch-files`**: sleep de bestanden uit `upload-pakket/watch-files/` erin (121 bestanden, 80 MB; staat niet in git). Zonder dit tonen movement-foto's en downloads een kapotte link.
3. **Voorbeeld bekijken**: push van de branch maakt een Vercel-preview. Controleer `/database`, een detailpagina, `/news`, en in de admin een horloge bewerken.
4. **Merge naar `main`** als Koen akkoord is.

## Controle die al gedaan is

- `scripts/verify-parity.mjs` vergelijkt voor elk model de oude en nieuwe pagina (17 velden). Resultaat: alle 1.153 modellen komen overeen; afwijkingen zijn alleen (a) de drie horloges die alleen in de nieuwe site bestaan, (b) velden waar de nieuwe site meer weet, (c) 8× een ander "units" (de nieuwe site had zelf al een aantal), 6× "48 (54 with crown)" dat nu "48" is.
- Alle referenties (`model_id`) zijn uit de oude velden terug te bouwen: 1.153 van 1.153 gelijk.

## Lokaal testen zonder productie aan te raken

```bash
bash scripts/dev-db/up.sh        # Postgres + PostgREST in Docker, gevuld met de live data + de SQL hierboven
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=$(cat scripts/dev-db/data/anon.jwt) npm run dev
node scripts/verify-parity.mjs   # vergelijkt met de oude site op localhost:8088 (docker compose in oude-site/)
```

De data-SQL opnieuw genereren uit de oude site: `node scripts/export-oude-site.mjs`.

## Datakwaliteit (los van deze klus, voor Koen)

- Testhorloges verwijderen: id 1297 "test frank", id 1298 "TEST MAILFLOW 8".
- Horloge 1300 had afwijkende labels (`Royal Oak`, `Limited Edition`); `003_cleanup.sql` zet die gelijk aan de lijsten.
- Alleen 2 horloges hadden `movement` ingevuld; de rest wordt nu afgeleid uit het uurwerk.
