import { ALL_FACETS } from './facets'
import type { LabelMap } from './engine'
import type { Chip } from './ActiveChips'
import type { FacetKey, Filters } from './types'

// Eén verwijderbare chip per actief filter.
export function buildChips(
  f: Filters, labels: LabelMap,
  actions: { setFacet: (k: FacetKey, v: string[]) => void; update: (p: Partial<Filters>) => void },
): Chip[] {
  const chips: Chip[] = []
  if (f.q) chips.push({ id: 'q', label: `Search: ${f.q}`, onRemove: () => actions.update({ q: '' }) })
  for (const def of ALL_FACETS) {
    const prefix = def.key === 'rname' ? 'Ref model' : def.key.startsWith('r') ? `Ref ${def.title.toLowerCase()}` : def.title
    for (const v of f.sel[def.key]) {
      const l = labels[def.key].get(v)
      const text = l ? `${l.code ? `[${l.code}] ` : ''}${l.label}` : v
      chips.push({ id: `${def.key}:${v}`, label: `${prefix}: ${text}`, onRemove: () => actions.setFacet(def.key, f.sel[def.key].filter(s => s !== v)) })
    }
  }
  if (f.yearFrom || f.yearTo) {
    chips.push({ id: 'years', label: `Year: ${f.yearFrom || '…'} – ${f.yearTo || '…'}`, onRemove: () => actions.update({ yearFrom: '', yearTo: '' }) })
  }
  return chips
}
