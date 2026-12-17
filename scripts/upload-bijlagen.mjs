// Uploadt upload-pakket/watch-files/* naar Storage-bucket `watch-files` (bestandsnaam = pad in de bucket).
// Gebruik:  node --env-file=.env.local scripts/upload-bijlagen.mjs
// Vereist NEXT_PUBLIC_SUPABASE_URL en SUPABASE_SERVICE_KEY (nooit loggen, nooit in git).
import { createClient } from '@supabase/supabase-js'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_KEY
if (!url || !key) { console.error('NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_KEY ontbreekt'); process.exit(1) }

const dir = 'upload-pakket/watch-files'
const types = { '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' }
const sb = createClient(url, key, { auth: { persistSession: false } })

let ok = 0, fout = 0
for (const f of (await readdir(dir)).sort()) {
  const ct = types[path.extname(f).toLowerCase()]
  if (!ct) { console.log('overgeslagen:', f); continue }
  const { error } = await sb.storage.from('watch-files').upload(f, await readFile(path.join(dir, f)), { contentType: ct, upsert: true })
  if (error) { fout++; console.error('FOUT', f, error.message) } else ok++
}
console.log(`geüpload: ${ok}, fouten: ${fout}`)
process.exit(fout ? 1 : 0)
