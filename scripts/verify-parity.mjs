// Vergelijkt voor ELK model de oude site (localhost:8088) met de nieuwe detailpagina (localhost:3100).
// Gebruik: node scripts/verify-parity.mjs [oude-url] [nieuwe-url]
// Uitvoer: aantal afwijkingen per veld + voorbeelden. Exitcode 1 bij afwijkingen.
const OLD = process.argv[2] || 'http://localhost:8088'
const NEW = process.argv[3] || 'http://localhost:3100'

const dec = s => s.replace(/<[^>]+>/g, '\n').replace(/&amp;/g, '&').replace(/&#0?39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&#40;/g, '(').replace(/&#41;/g, ')').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const lines = s => dec(s).split('\n').map(x => x.trim()).filter(Boolean)
const empty = v => !v || /^(—|--|-|–)$/.test(v.join(' ').trim()) || v.length === 0
const norm = s => s.toLowerCase().replace(/indication/g, 'indicator').replace(/minutes/g, 'minute').replace(/[^a-z0-9]/g, '')
const set = v => empty(v) ? '' : [...new Set(v.map(norm))].sort().join('|')
const one = v => empty(v) ? '' : norm(v.join(' ').replace(/mm$/i, ''))
// de nieuwe site toont achter de afwerking ook de code, (O) — de oude site liet die weg door een bug; dat is bewust méér
const finish = v => empty(v) ? '' : norm(v.join(' ').replace(/\s*\([A-Z?]{1,3}\)\s*$/, ''))
const digits = v => empty(v) ? '' : v.join('').replace(/[^\d]/g, '').replace(/^0+$/, '')

function parseOld(html) {
  const out = {}
  const h1 = html.match(/<h1>Model:\s*([^<]*)<\/h1>/)
  out.ref = h1 ? [h1[1].trim()] : null
  for (const m of html.matchAll(/<td class="left">([^<]+)<\/td>\s*<td class="right">([\s\S]*?)<\/td>/g)) out[m[1].trim()] = lines(m[2])
  const price = {}
  return out
}
function parseNew(html) {
  const out = {}
  for (const m of html.matchAll(/<dt[^>]*>([^<]+)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)) out[m[1].trim().toUpperCase()] = lines(m[2])
  const p = html.match(/Price EU[\s\S]{0,300}?€([\d.,]+)/i); if (p) out['PRICE E.U.'] = [p[1]]
  const d = html.match(/Price USA[\s\S]{0,300}?\$([\d.,]+)/i); if (d) out['PRICE U.S.A.'] = [d[1]]
  return out
}

// veld: [oude label, nieuwe label, vergelijker]
const FIELDS = [
  ['reference', 'ref', 'MODEL', one],
  ['name', 'NAME', 'NAME', one],
  ['type', 'TYPE', 'TYPE', one],
  ['gender', 'GENDER', 'GENDER', one],
  ['finish', 'SURFACE FINISH', 'SURFACE FINISH', finish],
  ['bracelet size', 'BRACELET SIZE', 'BRACELET SIZE', digits],
  ['case size', 'CASE SIZE', 'CASE SIZE', digits],
  ['caliber', 'CALIBER', 'CALIBER', one],
  ['movement', 'MOVEMENT', 'MOVEMENT', one],
  ['complications', 'COMPLICATIONS', 'COMPLICATIONS', set],
  ['stones', 'STONES', 'STONES', set],
  ['units', 'UNITS', 'UNITS', digits],
  ['status', 'STATUS', 'STATUS', one],
  ['year introduced', 'YEAR INTRODUCED', 'YEAR INTRODUCED', digits],
  ['year last made', 'YEAR LAST MADE', 'YEAR LAST MADE', digits],
  ['price eu', 'PRICE E.U.', 'PRICE E.U.', digits],
  ['price usa', 'PRICE U.S.A.', 'PRICE U.S.A.', digits],
]

const ids = []
{
  const r = await fetch(`${NEW}/database`) // alleen om te testen of de site draait
  if (!r.ok) throw new Error('nieuwe site niet bereikbaar')
}
const idList = (process.env.IDS ? process.env.IDS.split(',').map(Number) : Array.from({ length: 1300 }, (_, i) => i + 1))

const stats = Object.fromEntries(FIELDS.map(f => [f[0], { bad: 0, samples: [] }]))
let compared = 0, missingOld = 0, missingNew = 0
async function check(id) {
  const [o, n] = await Promise.all([
    fetch(`${OLD}/product/${id}/x.htm`).then(r => r.ok ? r.text() : null).catch(() => null),
    fetch(`${NEW}/watch/${id}`).then(r => r.ok ? r.text() : null).catch(() => null),
  ])
  if (!o || !/table_product_specifications/.test(o)) { if (n) missingOld++; return }
  if (!n) { missingNew++; return }
  const po = parseOld(o), pn = parseNew(n)
  pn.ref = pn['MODEL']
  compared++
  for (const [key, ol, nl, fn] of FIELDS) {
    const a = fn(po[ol] || null), b = fn(pn[nl] || null)
    if (a !== b) {
      const s = stats[key]; s.bad++
      if (s.samples.length < 4) s.samples.push(`#${id}: oud="${(po[ol] || []).join(' / ')}" nieuw="${(pn[nl] || []).join(' / ')}"`)
    }
  }
}
const queue = [...idList]
await Promise.all(Array.from({ length: 8 }, async () => { while (queue.length) await check(queue.shift()) }))

console.log(`Vergeleken: ${compared} modellen (alleen in oude site: ${missingNew}, alleen in nieuwe: ${missingOld})`)
let total = 0
for (const [k, s] of Object.entries(stats)) {
  total += s.bad
  console.log(`${s.bad === 0 ? '✓' : '✗'} ${k.padEnd(18)} ${s.bad} afwijkingen`)
  s.samples.forEach(x => console.log('     ' + x))
}
process.exit(total ? 1 : 0)
