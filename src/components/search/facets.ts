import { decodeHtml, imageUrl, LIMITED_CLASSES } from '@/lib/format'
import type { FacetKey, SearchRow, SearchWatch } from './types'

export type FacetDef = {
  key: FacetKey
  title: string
  param: string                      // naam in de URL
  mode: 'one' | 'all'                // één waarde (radio/select) of alle gekozen waarden (checkbox, EN)
}

export const SIDEBAR_FACETS: FacetDef[] = [
  { key: 'type', title: 'Type', param: 'type', mode: 'one' },
  { key: 'gender', title: 'Gender', param: 'gender', mode: 'one' },
  { key: 'material', title: 'Material', param: 'material', mode: 'one' },
  { key: 'finish', title: 'Surface finish', param: 'finish', mode: 'one' },
  { key: 'strap', title: 'Bracelet material', param: 'strap', mode: 'one' },
  { key: 'complications', title: 'Complications', param: 'compl', mode: 'all' },
  { key: 'movement', title: 'Movement', param: 'movement', mode: 'one' },
  { key: 'stones', title: 'Stones', param: 'stones', mode: 'all' },
  { key: 'status', title: 'Status', param: 'status', mode: 'one' },
  { key: 'limited', title: 'Limited to', param: 'limited', mode: 'one' },
]

// De 7 delen van de oude referentiezoeker.
export const REFERENCE_FACETS: FacetDef[] = [
  { key: 'rname', title: 'Model name', param: 'r_name', mode: 'one' },
  { key: 'rnr', title: 'Model no.', param: 'r_nr', mode: 'one' },
  { key: 'rmat', title: 'Material', param: 'r_mat', mode: 'one' },
  { key: 'rfin', title: 'Finish', param: 'r_fin', mode: 'one' },
  { key: 'rband', title: 'Strap model', param: 'r_band', mode: 'one' },
  { key: 'rbmat', title: 'Strap material', param: 'r_bmat', mode: 'one' },
  { key: 'rdial', title: 'Dial', param: 'r_dial', mode: 'one' },
]

export const ALL_FACETS: FacetDef[] = [...SIDEBAR_FACETS, ...REFERENCE_FACETS]
export const FACET_BY_KEY = Object.fromEntries(ALL_FACETS.map(f => [f.key, f])) as Record<FacetKey, FacetDef>

const clean = (s: string | null | undefined) => (s ?? '').trim()
const one = (s: string | null | undefined): string[] => (clean(s) ? [clean(s)] : [])

// "Standard (Classic) (O)" -> "Standard (Classic)"; de code staat apart in de lijst.
export const stripCode = (label: string, code: string) =>
  code && label.endsWith(`(${code})`) ? label.slice(0, -(code.length + 2)).trim() : label

function limitedKeys(n: number | null): string[] {
  const keys: string[] = []
  if (!n) return ['regular']
  for (const c of LIMITED_CLASSES) if (c.key !== 'regular' && n >= c.min && n <= c.max) keys.push(c.key)
  return keys
}

// Nederlands/Engels prijsformaat ("€ 12.500,-", "12,500.00", "$ 1250") naar getal.
export function parsePrice(s: string | null | undefined): number | null {
  if (!s) return null
  let t = s.replace(/[^0-9.,]/g, '')
  if (!t) return null
  if (t.includes(',') && t.includes('.')) {
    t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')
  } else if (t.includes(',')) {
    t = /,\d{3}$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')
  } else if (/\.\d{3}$/.test(t) || (t.match(/\./g) || []).length > 1) {
    t = t.replace(/\./g, '')
  }
  const n = parseFloat(t)
  return Number.isFinite(n) ? n : null
}

export function toSearchWatch(r: SearchRow, extraFile: string | null): SearchWatch {
  const parts = (r.model_id || '').split('.')
  const matCode = parts.length > 1 ? clean(parts[1]) : ''
  const finCode = clean(r.afwerking_code)
  const bandMatCode = clean(r.materiaal_polsband_code)
  const nr = clean(r.model_nummer) || (parts.length > 1 ? clean(parts[0]) : '')
  const name = decodeHtml(r.modelnaam)
  const material = matCode || clean(r.materiaal)
  const finish = finCode || clean(r.afwerking)
  const strap = bandMatCode || clean(r.materiaal_polsband)
  const photos = [r.image, extraFile].filter((p, i, a): p is string => !!p && a.indexOf(p) === i).map(imageUrl)
  return {
    ...r,
    name,
    photos,
    price: parsePrice(r.prijs_euro),
    fv: {
      type: one(r.type), gender: one(r.geslacht), material: one(material), finish: one(finish),
      strap: one(strap), movement: one(r.movement), status: one(r.productie_status),
      limited: limitedKeys(r.limited_edition),
      complications: (r.complications || []).map(clean).filter(Boolean),
      stones: (r.stones || []).map(clean).filter(Boolean),
      rname: one(name), rnr: one(nr), rmat: one(matCode), rfin: one(finCode),
      rband: one(r.model_polsband), rbmat: one(bandMatCode), rdial: one(r.wijzerplaat),
    },
  }
}

export const TYPE_ORDER = ['RoyalOak', 'RoyalOak OffShore', 'RoyalOak Lady', 'Concept', 'Pocketwatch']
