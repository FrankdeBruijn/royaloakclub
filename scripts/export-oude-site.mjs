// Haalt de gegevens uit de draaiende oude site (docker-container oude-site-db-1)
// en schrijft:
//   supabase/002_data.sql           — UPDATEs voor watches + inserts voor lookups, calibers, bestanden
//   upload-pakket/watch-files/*     — bijlagen en movement-foto's met leesbare, unieke namen
// Gebruik: node scripts/export-oude-site.mjs   (vanuit de repo-root)
import { execFileSync } from 'node:child_process'
import { mkdirSync, copyFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const OUDE = process.env.OUDE_SITE || join(process.env.HOME, 'Projects/royal-oak-club/oude-site/site')
const OUT_SQL = 'supabase/002_data.sql'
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
const lit = v => v == null || v === '' ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`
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
 'tekst', p.tekst, 'uurwerk', tu.type_uurwerk_val)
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
L(`SELECT JSON_OBJECT('a', complications_val) FROM prod_2_complications ORDER BY complications_val`).forEach((r, i) => add('complication', r.a, r.a, null, i))
L(`SELECT JSON_OBJECT('a', TRIM(stones_val)) FROM prod_2_stones ORDER BY stones_val`).forEach((r, i) => add('stone', r.a, r.a, null, i))
L(`SELECT JSON_OBJECT('a', modelnaam_val) FROM prod_2_modelnaam ORDER BY modelnaam_val`).forEach((r, i) => add('modelnaam', r.a, r.a, null, i))

// ---- schrijven ------------------------------------------------------------
let sql = `-- 002_data.sql — gegenereerd door scripts/export-oude-site.mjs uit de oude site (royaloak.sql).
-- Veilig opnieuw te draaien: UPDATEs zijn idempotent, lookups/calibers/bestanden worden eerst leeggemaakt.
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
  // beschrijving alleen vullen als de nieuwe site er nog geen heeft
  if (p.tekst && p.tekst.replace(/<[^>]*>|&nbsp;|\s/g, '')) parts.push(`description=coalesce(description, ${lit(p.tekst)})`)
  sql += `update public.watches set ${parts.join(', ')} where id=${p.id};\n`
}
// movement uit het uurwerktype voor alle horloges waar het nog leeg is
sql += `\n-- movement afleiden uit uurwerktype\n`
sql += `delete from public.calibers;\n`
for (const c of calibers) {
  sql += `insert into public.calibers(name, movement, complications) values (${lit(he(c.name))}, ${lit(he(c.movement))}, ${arr(c.compl ? c.compl.split('|').map(he) : [])});\n`
}
sql += `update public.watches w set movement = c.movement from public.calibers c where c.name = w.type_uurwerk and w.movement is null and c.movement is not null;\n`
sql += `update public.watches w set complications = c.complications from public.calibers c where c.name = w.type_uurwerk and w.complications is null and c.complications is not null;\n`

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
  sql += `insert into public.pages(slug, title, body) values (${lit(SLUGS[p.id])}, ${lit(he(p.titel))}, ${lit(p.tekst)}) on conflict (slug) do nothing;\n`
}
sql += `commit;\n`
writeFileSync(OUT_SQL, sql)
console.log({ products: products.length, calibers: calibers.length, lookups: lookups.length, files: files.length, copied, missing })
