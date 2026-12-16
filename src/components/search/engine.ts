import { LIMITED_CLASSES } from '@/lib/format'
import { ALL_FACETS, FACET_BY_KEY, TYPE_ORDER, stripCode } from './facets'
import type { FacetKey, FacetOption, Filters, SearchWatch } from './types'

export type LabelMap = Record<FacetKey, Map<string, { label: string; code?: string }>>

const num = (s: string) => (/^\d{1,4}$/.test(s.trim()) ? parseInt(s, 10) : null)
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })

// Label per facetwaarde, afgeleid uit de horlogedata zelf (meest voorkomende tekst per code).
export function buildLabels(watches: SearchWatch[]): LabelMap {
  const out = Object.fromEntries(ALL_FACETS.map(f => [f.key, new Map()])) as LabelMap
  const tally: Record<string, Map<string, Map<string, number>>> = { material: new Map(), finish: new Map(), strap: new Map() }
  const bump = (k: string, code: string, text: string) => {
    if (!text) return
    const m = tally[k].get(code) ?? new Map<string, number>()
    m.set(text, (m.get(text) || 0) + 1)
    tally[k].set(code, m)
  }
  for (const w of watches) {
    if (w.fv.material[0]) bump('material', w.fv.material[0], (w.materiaal || '').trim())
    if (w.fv.finish[0]) bump('finish', w.fv.finish[0], stripCode((w.afwerking || '').trim(), w.afwerking_code || ''))
    if (w.fv.strap[0]) bump('strap', w.fv.strap[0], (w.materiaal_polsband || '').trim())
  }
  const best = (k: string, code: string) => {
    const m = tally[k].get(code)
    if (!m) return ''
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0][0]
  }
  for (const w of watches) {
    for (const f of ALL_FACETS) {
      for (const v of w.fv[f.key]) {
        if (out[f.key].has(v)) continue
        let label = v
        let code: string | undefined
        if (f.key === 'limited') label = LIMITED_CLASSES.find(c => c.key === v)?.label || v
        else if (f.key === 'material' || f.key === 'finish' || f.key === 'strap') {
          const t = best(f.key, v)
          if (t && t !== v) { label = t; code = v }
        }
        out[f.key].set(v, { label, code })
      }
    }
  }
  return out
}

function matches(w: SearchWatch, f: Filters, skip?: FacetKey): boolean {
  for (const def of ALL_FACETS) {
    if (def.key === skip) continue
    const sel = f.sel[def.key]
    if (sel.length === 0) continue
    const have = w.fv[def.key]
    if (def.mode === 'one' ? !have.includes(sel[0]) : !sel.every(s => have.includes(s))) return false
  }
  const from = num(f.yearFrom)
  const to = num(f.yearTo)
  if (from !== null || to !== null) {
    const y = w.jaar_geintroduceerd
    if (y == null) return false
    if (from !== null && y < from) return false
    if (to !== null && y > to) return false
  }
  if (f.q.trim()) {
    const q = f.q.trim().toLowerCase()
    const hay = `${w.name} ${w.model_id || ''} ${w.type_uurwerk || ''}`.toLowerCase()
    if (!hay.includes(q)) return false
  }
  if (!f.showNoImage && !w.image && w.photos.length === 0) return false
  return true
}

const cmpName = (a: SearchWatch, b: SearchWatch) =>
  collator.compare(a.name, b.name) || collator.compare(a.model_id || '', b.model_id || '')
const cmpNull = (x: number | null, y: number | null, dir: 1 | -1) =>
  x === y ? 0 : x === null ? 1 : y === null ? -1 : (x - y) * dir

export function filterAndSort(watches: SearchWatch[], f: Filters): SearchWatch[] {
  const rows = watches.filter(w => matches(w, f))
  const by: Record<Filters['sort'], (a: SearchWatch, b: SearchWatch) => number> = {
    name: cmpName,
    ref: (a, b) => collator.compare(a.model_id || '￿', b.model_id || '￿') || cmpName(a, b),
    year: (a, b) => cmpNull(a.jaar_geintroduceerd, b.jaar_geintroduceerd, 1) || cmpName(a, b),
    year_desc: (a, b) => cmpNull(a.jaar_geintroduceerd, b.jaar_geintroduceerd, -1) || cmpName(a, b),
    price: (a, b) => cmpNull(a.price, b.price, 1) || cmpName(a, b),
    price_desc: (a, b) => cmpNull(a.price, b.price, -1) || cmpName(a, b),
  }
  return rows.sort(by[f.sort])
}

// Opties per facet met aantallen. Facetten met één keuze tellen mee zonder hun eigen
// selectie (zo zie je de alternatieven); checkbox-facetten tellen mee met alles.
export function buildOptions(watches: SearchWatch[], f: Filters, labels: LabelMap): Record<FacetKey, FacetOption[]> {
  const out = {} as Record<FacetKey, FacetOption[]>
  for (const def of ALL_FACETS) {
    const counts = new Map<string, number>()
    for (const w of watches) {
      if (!matches(w, f, def.mode === 'one' ? def.key : undefined)) continue
      for (const v of w.fv[def.key]) counts.set(v, (counts.get(v) || 0) + 1)
    }
    for (const s of f.sel[def.key]) if (!counts.has(s)) counts.set(s, 0)
    const opts: FacetOption[] = [...counts.entries()].map(([value, count]) => {
      const l = labels[def.key].get(value)
      return { value, count, label: l?.label ?? value, code: l?.code }
    })
    out[def.key] = opts.sort(optionComparator(def.key))
  }
  return out
}

function optionComparator(key: FacetKey) {
  if (key === 'type') {
    const rank = (v: string) => { const i = TYPE_ORDER.indexOf(v); return i < 0 ? 99 : i }
    return (a: FacetOption, b: FacetOption) => rank(a.value) - rank(b.value) || collator.compare(a.label, b.label)
  }
  if (key === 'limited') {
    const rank = (v: string) => LIMITED_CLASSES.findIndex(c => c.key === v)
    return (a: FacetOption, b: FacetOption) => rank(a.value) - rank(b.value)
  }
  if (key === 'material' || key === 'finish' || key === 'strap') {
    return (a: FacetOption, b: FacetOption) => collator.compare(a.label, b.label) || collator.compare(a.code || '', b.code || '')
  }
  return (a: FacetOption, b: FacetOption) => collator.compare(a.label, b.label)
}

export function yearBounds(watches: SearchWatch[]): [number, number] | null {
  let lo = Infinity, hi = -Infinity
  for (const w of watches) {
    const y = w.jaar_geintroduceerd
    if (y == null) continue
    if (y < lo) lo = y
    if (y > hi) hi = y
  }
  return lo === Infinity ? null : [lo, hi]
}

export { FACET_BY_KEY }
