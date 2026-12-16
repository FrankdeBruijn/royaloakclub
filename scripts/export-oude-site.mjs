// Haalt de gegevens uit de draaiende oude site (docker-container oude-site-db-1)
// en schrijft:
//   supabase/002_data.sql           — UPDATEs voor watches + inserts voor lookups, calibers, bestanden
//   upload-pakket/watch-files/*     — bijlagen en movement-foto's met leesbare, unieke namen
// Gebruik: node scripts/export-oude-site.mjs   (vanuit de repo-root)
import { execFileSync } from 'node:child_process'
import { mkdirSync, copyFileSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const OUDE = process.env.OUDE_SITE || join(process.env.HOME, 'Projects/royal-oak-club/oude-site/site')
const OUT_DIR = 'supabase/002_data'
const OUT_FILES = 'upload-pakket/watch-files'
mkdirSync(OUT_FILES, { recursive: true })

function q(sql) {
  const out = execFileSync('docker', ['exec', 'oude-site-db-1', 'sh', '-c',
    'mysql --raw -uroot -p"$MARIADB_ROOT_PASSWORD" --default-character-set=utf8mb4 -N -B royaloak -e "$0"', sql],
    { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  return out.trim()
}
// JSON uit MariaDB: één regel per rij
function rows(sql) {
  // --raw: anders escapet mysql -B de backslashes uit JSON_OBJECT en wordt de JSON ongeldig
  const out = q(sql)
  return out ? out.split('\n').map(l => JSON.parse(l)) : []
}
const he = s => String(s ?? '')
  .replace(/&#40;/g, '(').replace(/&#41;/g, ')').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').trim()
// De nieuwe site schrijft complications anders dan de oude keuzelijst; hier de canonieke (nieuwe) namen.
const COMPL = { '10 minute countdown': '10-Minute Countdown', '30 minutes chronograph': '30-Minute Chronograph', '48 month indicator': '48-Month Indicator',
  'Day Date': 'Day-Date', 'Day - Night indicator': 'Day/Night Indicator', 'Hours minutes': 'Hours & Minutes', 'Hours minutes seconds': 'Hours, Minutes & Seconds',
  'leap year indication': 'Leap Year Indicator', 'Minute repeater': 'Minute Repeater', 'Moonphase': 'Moon Phase', 'second time zone': 'Second Time Zone', 'week indication': 'Week Indicator' }
const canon = v => COMPL[v] || v
// Eén statement = één regel: tekst met regeleinden of backslashes wordt als E'…'-literal geschreven
const lit = v => {
  if (v == null || v === '') return 'NULL'
  const t = String(v)
  if (!/[\n\r\\]/.test(t)) return `'${t.replace(/'/g, "''")}'`
  return `E'${t.replace(/\\/g, '\\\\').replace(/'/g, "''").replace(/\r/g, '\\r').replace(/\n/g, '\\n')}'`
}
const num = v => v == null || v === '' || Number(v) === 0 ? 'NULL' : String(Number(v))
const arr = a => a && a.length ? `ARRAY[${a.map(lit).join(',')}]::text[]` : 'NULL'

// ---- producten ------------------------------------------------------------
const products = rows(`
SELECT JSON_OBJECT(
 'id', p.id, 'model', p.model_id, 'mat_code', m.materiaal_code,
 'afw_code', a.afwerking_code, 'afw_val', a.afwerking_val,
 'mp', mp.model_polsband_val, 'mpb_code', mpb.materiaal_polsband_code, 'mpb_val', mpb.materiaal_polsband_val,
 'wijzer', p.wijzerplaat, 'breedte', p.breedte_polsband,
 'laatste', p.laatste_jaar_geproduceerd, 'aantal', p.aantal_geproduceerd,
 'tekst', p.tekst, 'uurwerk', tu.type_uurwerk_val, 'peur', p.prijs_euro, 'pusd', p.prijs_dollar)
FROM product p
LEFT JOIN prod_2_materiaal m ON m.materiaal_id=p.materiaal
LEFT JOIN prod_2_afwerking a ON a.afwerking_id=p.afwerking
LEFT JOIN prod_2_model_polsband mp ON mp.model_polsband_id=p.model_polsband
LEFT JOIN prod_2_materiaal_polsband mpb ON mpb.materiaal_polsband_id=p.materiaal_polsband
LEFT JOIN prod_2_type_uurwerk tu ON tu.type_uurwerk_id=p.type_uurwerk
ORDER BY p.id`)

const stonesBy = {}
for (const r of rows(`SELECT JSON_OBJECT('p', sp.product_id, 's', TRIM(s.stones_val)) FROM stones_2_product sp JOIN prod_2_stones s ON s.stones_id=sp.stones_id ORDER BY sp.product_id, s.stones_val`))
  (stonesBy[r.p] ||= []).push(he(r.s))

// ---- uurwerken (calibers) -------------------------------------------------
const calibers = rows(`SELECT JSON_OBJECT('id', tu.type_uurwerk_id, 'name', tu.type_uurwerk_val,
  'movement', (SELECT GROUP_CONCAT(mv.movement_val SEPARATOR ', ') FROM type_uurwerk_2_movement t2m JOIN prod_2_movement mv ON mv.movement_id=t2m.movement_id WHERE t2m.type_uurwerk_id=tu.type_uurwerk_id),
  'compl', (SELECT GROUP_CONCAT(c.complications_val ORDER BY c.complications_val SEPARATOR '|') FROM type_uurwerk_2_complications t2c JOIN prod_2_complications c ON c.complications_id=t2c.complications_id WHERE t2c.type_uurwerk_id=tu.type_uurwerk_id))
  FROM prod_2_type_uurwerk tu WHERE tu.type_uurwerk_id > 1 ORDER BY tu.type_uurwerk_id`)

const files = rows(`SELECT JSON_OBJECT('id', file_id, 'type', check_type, 'owner', check_id, 'kind', check_upload, 'dir', dir, 'naam', naam, 'file', bestand_naam, 'ext', extension)
  FROM bestanden WHERE (check_type='product' AND check_upload='bijlagen') OR (check_type='type_uurwerk') ORDER BY file_id`)

// ---- lookups --------------------------------------------------------------
const lookups = []
const add = (kind, code, label, label2, sort) => lookups.push({ kind, code, label: he(label), label2: he(label2), sort })
const L = (sql) => rows(sql)
L(`SELECT JSON_OBJECT('c', materiaal_code, 'a', materiaal_val, 'b', materiaal_val_2) FROM prod_2_materiaal ORDER BY materiaal_code`).forEach((r, i) => add('materiaal', r.c, `${r.a} / ${r.b}`, null, i))
L(`SELECT JSON_OBJECT('c', afwerking_code, 'a', afwerking_val) FROM prod_2_afwerking ORDER BY afwerking_code`).forEach((r, i) => add('afwerking', r.c, r.a, null, i))
L(`SELECT JSON_OBJECT('c', materiaal_polsband_code, 'a', materiaal_polsband_val) FROM prod_2_materiaal_polsband ORDER BY materiaal_polsband_code`).forEach((r, i) => add('materiaal_polsband', r.c, r.a, null, i))
L(`SELECT JSON_OBJECT('a', model_polsband_val) FROM prod_2_model_polsband ORDER BY model_polsband_val`).forEach((r, i) => add('model_polsband', r.a, r.a, null, i))
L(`SELECT JSON_OBJECT('a', type_val) FROM prod_2_type ORDER BY type_id`).forEach((r, i) => add('type', r.a, r.a, null, i))
L(`SELECT JSON_OBJECT('a', geslacht_val) FROM prod_2_geslacht ORDER BY geslacht_id`).forEach((r, i) => add('geslacht', r.a, r.a, null, i))
L(`SELECT JSON_OBJECT('a', productie_status_val) FROM prod_2_productie_status ORDER BY productie_status_val`).forEach((r, i) => add('productie_status', r.a, r.a, null, i))
L(`SELECT JSON_OBJECT('a', movement_val) FROM prod_2_movement ORDER BY movement_id`).forEach((r, i) => add('movement', r.a, r.a, null, i))
;[...new Set(L(`SELECT JSON_OBJECT('a', complications_val) FROM prod_2_complications ORDER BY complications_val`).map(r => canon(he(r.a))))].forEach((a, i) => add('complication', a, a, null, i))
L(`SELECT JSON_OBJECT('a', TRIM(stones_val)) FROM prod_2_stones ORDER BY stones_val`).forEach((r, i) => add('stone', r.a, r.a, null, i))
L(`SELECT JSON_OBJECT('a', modelnaam_val) FROM prod_2_modelnaam ORDER BY modelnaam_val`).forEach((r, i) => add('modelnaam', r.a, r.a, null, i))

// ---- schrijven ------------------------------------------------------------
let sql = `-- 002_data.sql — gegenereerd door scripts/export-oude-site.mjs uit de oude site (royaloak.sql).
-- 01_basis.sql is EENMALIG (leegt en vult lijsten, uurwerken en bestandsverwijzingen) en weigert een tweede run;
-- de 02_horloges_*.sql-bestanden zijn idempotent.
-- Raakt GEEN bestaande teksten, foto's, prijzen of beschrijvingen die in de nieuwe site zijn aangepast;
-- alleen velden die er nog niet waren (afwerking, polsband, wijzerplaat, stones, ...) worden gevuld.
begin;
`
for (const p of products) {
  const parts = []
  if (p.afw_code) { parts.push(`afwerking=${lit(he(p.afw_val) + (p.afw_code ? ` (${p.afw_code})` : ''))}`); parts.push(`afwerking_code=${lit(p.afw_code)}`) }
  if (p.mp) parts.push(`model_polsband=${lit(p.mp)}`)
  if (p.mpb_val) { parts.push(`materiaal_polsband=${lit(he(p.mpb_val))}`); parts.push(`materiaal_polsband_code=${lit(p.mpb_code)}`) }
  if (p.wijzer) parts.push(`wijzerplaat=${lit(p.wijzer)}`)
  if (p.breedte && Number(p.breedte) > 0) parts.push(`breedte_polsband=${lit(p.breedte)}`)
  if (p.laatste > 0) parts.push(`laatste_jaar_geproduceerd=${num(p.laatste)}`)
  if (stonesBy[p.id]) parts.push(`stones=${arr(stonesBy[p.id])}`)
  parts.push(`model_nummer=${lit(p.model)}`)
  // prijzen alleen aanvullen waar de nieuwe site er nog geen heeft
  if (Number(p.peur) > 0) parts.push(`prijs_euro=case when coalesce(prijs_euro,'') in ('','0') then ${lit(String(Number(p.peur)))} else prijs_euro end`)
  if (Number(p.pusd) > 0) parts.push(`prijs_dollar=case when coalesce(prijs_dollar,'') in ('','0') then ${lit(String(Number(p.pusd)))} else prijs_dollar end`)
  // beschrijving alleen vullen als de nieuwe site er nog geen heeft
  if (p.tekst && p.tekst.replace(/<[^>]*>|&nbsp;|\s/g, '')) parts.push(`description=coalesce(description, ${lit(p.tekst)})`)
  sql += `update public.watches set ${parts.join(', ')} where id=${p.id};\n`
}
// movement uit het uurwerktype voor alle horloges waar het nog leeg is
sql += `\n-- movement afleiden uit uurwerktype\n`
sql += `delete from public.calibers;\n`
for (const c of calibers) {
  sql += `insert into public.calibers(name, movement, complications) values (${lit(he(c.name))}, ${lit(he(c.movement))}, ${arr(c.compl ? [...new Set(c.compl.split('|').map(he).map(canon))] : [])});\n`
}
sql += `update public.watches w set movement = c.movement from public.calibers c where c.name = btrim(w.type_uurwerk) and w.movement is null and c.movement is not null;\n`
sql += `update public.watches w set complications = c.complications from public.calibers c where c.name = btrim(w.type_uurwerk) and w.complications is null and c.complications is not null;\n`

sql += `\ndelete from public.lookups;\n`
for (const l of lookups)
  sql += `insert into public.lookups(kind, code, label, sort) values (${lit(l.kind)}, ${lit(l.code)}, ${lit(l.label)}, ${l.sort}) on conflict (kind, code) do nothing;\n`

// bestanden
const caliberName = Object.fromEntries(calibers.map(c => [c.id, he(c.name)]))
sql += `\ndelete from public.watch_files;\ndelete from public.caliber_files;\n`
let missing = 0, copied = 0
const used = new Set()
for (const f of files) {
  const src = join(OUDE, f.dir, f.file)
  if (!existsSync(src)) { missing++; continue }
  const base = he(f.naam).replace(/[^\w.\- ()]+/g, '_').replace(/\s+/g, '_')
  let name = `${f.type === 'product' ? 'w' + f.owner : 'c' + f.owner}_${base}`
  if (used.has(name)) name = `${f.file.slice(0, 8)}_${name}`
  used.add(name)
  copyFileSync(src, join(OUT_FILES, name)); copied++
  if (f.type === 'product')
    sql += `insert into public.watch_files(watch_id, filename, title) values (${f.owner}, ${lit(name)}, ${lit(he(f.naam))});\n`
  else if (caliberName[f.owner])
    sql += `insert into public.caliber_files(caliber, kind, filename, title) values (${lit(caliberName[f.owner])}, ${lit(f.kind === 'bijlagen' ? 'download' : 'image')}, ${lit(name)}, ${lit(he(f.naam))});\n`
}
// pagina's (de 'News'-pagina is alleen een 'in aanbouw'-tekst en wordt overgeslagen)
const SLUGS = { 1: 'home', 3: 'contact', 12: 'history', 13: 'collectors' }
for (const p of rows(`SELECT JSON_OBJECT('id', id, 'titel', titel, 'tekst', tekst) FROM pagina`)) {
  if (!SLUGS[p.id]) continue
  // de homepagina-tekst was in de oude site per regel in een eigen <p> afgebroken: samenvoegen tot nette alinea's
  if (p.id === 1) p.tekst = '<p>This independent Royal Oak website is a tribute to the past and current Royal Oak and Offshore models made by Audemars Piguet. It is a reference and resource guide for collectors and aficionados.</p><p>' + he(p.tekst.split('<div>').pop().replace(/<\/?[^>]+>/g, '').replace(/\\t|\s+/g, ' ')).replace(/^\s+/, '') + '</p>'
  sql += `insert into public.pages(slug, title, body) values (${lit(SLUGS[p.id])}, ${lit(he(p.titel))}, ${lit(p.tekst)}) on conflict (slug) do nothing;\n`
}
sql += `commit;\n`
// Opsplitsen: de Supabase SQL-editor verwerkt geen bestanden van 600 KB. Eerst basis (lijsten, uurwerken, bestanden,
// pagina's), daarna de horloge-updates in blokken van ±100 KB. Elk bestand is een eigen transactie en los te draaien.
rmSync(OUT_DIR, { recursive: true, force: true })
mkdirSync(OUT_DIR, { recursive: true })
const all = sql.split('\n')
const head = all.filter(l => l.startsWith('--'))
const updates = all.filter(l => l.startsWith('update public.watches set') && l.includes('model_nummer='))
const guard = "do $$ begin if exists (select 1 from public.lookups) or exists (select 1 from public.calibers) then raise exception 'Basisdata is al geladen; opnieuw draaien zou in de admin aangepaste lijsten, uurwerken en bijlagen wissen.'; end if; end $$;"
const basis = [guard, ...all.filter(l => l && !l.startsWith('--') && l !== 'begin;' && l !== 'commit;' && !updates.includes(l))]
writeFileSync(join(OUT_DIR, '01_basis.sql'), [...head, 'begin;', ...basis, 'commit;', ''].join('\n'))
let part = 1, buf = [], size = 0
const flush = () => { if (!buf.length) return; writeFileSync(join(OUT_DIR, `02_horloges_${String(part++).padStart(2, '0')}.sql`), ['begin;', ...buf, 'commit;', ''].join('\n')); buf = []; size = 0 }
for (const u of updates) { buf.push(u); size += u.length; if (size > 90000) flush() }
flush()
console.log({ products: products.length, calibers: calibers.length, lookups: lookups.length, files: files.length, copied, missing })
