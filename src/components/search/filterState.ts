import { ALL_FACETS } from './facets'
import type { FacetKey, Filters, SortKey, ViewMode } from './types'

export const PAGE_SIZE = 48
export const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Model name' },
  { key: 'ref', label: 'Reference' },
  { key: 'year', label: 'Year (oldest first)' },
  { key: 'year_desc', label: 'Year (newest first)' },
  { key: 'price', label: 'Price (low to high)' },
  { key: 'price_desc', label: 'Price (high to low)' },
]

export function emptyFilters(): Filters {
  return {
    sel: Object.fromEntries(ALL_FACETS.map(f => [f.key, []])) as unknown as Record<FacetKey, string[]>,
    q: '', yearFrom: '', yearTo: '', showNoImage: false, sort: 'name', view: 'grid', page: 0,
  }
}

export function parseFilters(search: string): Filters {
  const p = new URLSearchParams(search)
  const f = emptyFilters()
  for (const def of ALL_FACETS) {
    const vals = p.getAll(def.param).map(v => v.trim()).filter(Boolean)
    f.sel[def.key] = def.mode === 'one' ? vals.slice(0, 1) : [...new Set(vals)]
  }
  f.q = p.get('q') || ''
  f.yearFrom = /^\d{1,4}$/.test(p.get('from') || '') ? p.get('from')! : ''
  f.yearTo = /^\d{1,4}$/.test(p.get('to') || '') ? p.get('to')! : ''
  f.showNoImage = p.get('noimage') === '1'
  const sort = p.get('sort') as SortKey | null
  if (sort && SORT_OPTIONS.some(o => o.key === sort)) f.sort = sort
  f.view = (p.get('view') as ViewMode) === 'list' ? 'list' : 'grid'
  const pg = parseInt(p.get('page') || '1', 10)
  f.page = pg > 1 ? pg - 1 : 0
  return f
}

export function serializeFilters(f: Filters): string {
  const p = new URLSearchParams()
  for (const def of ALL_FACETS) for (const v of f.sel[def.key]) p.append(def.param, v)
  if (f.q) p.set('q', f.q)
  if (f.yearFrom) p.set('from', f.yearFrom)
  if (f.yearTo) p.set('to', f.yearTo)
  if (f.showNoImage) p.set('noimage', '1')
  if (f.sort !== 'name') p.set('sort', f.sort)
  if (f.view !== 'grid') p.set('view', 'list')
  if (f.page > 0) p.set('page', String(f.page + 1))
  return p.toString()
}

// Aantal actieve filters (voor de knop "Filters (n)"). Zoektekst en sortering tellen niet mee.
export function activeFilterCount(f: Filters): number {
  let n = 0
  for (const def of ALL_FACETS) n += f.sel[def.key].length
  if (f.yearFrom || f.yearTo) n += 1
  return n
}

export function hasAnyFilter(f: Filters): boolean {
  return activeFilterCount(f) > 0 || !!f.q
}
