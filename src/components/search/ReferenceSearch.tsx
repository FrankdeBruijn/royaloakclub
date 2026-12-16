"use client"

import { useId } from 'react'
import { REFERENCE_FACETS } from './facets'
import type { FacetKey, FacetOption } from './types'

type Props = {
  options: Record<FacetKey, FacetOption[]>
  selected: Record<FacetKey, string[]>
  onChange: (key: FacetKey, values: string[]) => void
}

// De 7 delen van de oude referentiezoeker: model, model nr, materiaal, afwerking,
// polsbandmodel, polsbandmateriaal, wijzerplaat. Opties krimpen mee met de rest van de selectie.
export default function ReferenceSearch({ options, selected, onChange }: Props) {
  const uid = useId()
  return (
    <section className="border-b border-[#E8E2D9] py-4">
      <h3 className="text-[10px] tracking-[0.25em] uppercase text-[#1A1A1A] mb-1">Reference</h3>
      <p className="text-[11px] text-[#999] mb-3">Model name · model no. · material · finish · strap model · strap material · dial</p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3">
        {REFERENCE_FACETS.map((def, i) => {
          const id = `${uid}-${def.key}`
          const value = selected[def.key][0] ?? ''
          return (
            <div key={def.key} className={i === 0 ? 'col-span-2' : ''}>
              <label htmlFor={id} className="block text-[9px] tracking-[0.2em] uppercase text-[#999] mb-1">{i + 1}. {def.title}</label>
              <select id={id} value={value} onChange={e => onChange(def.key, e.target.value ? [e.target.value] : [])}
                className="w-full text-[12px] px-2 py-2 border border-[#D0C9BC] bg-white text-[#1A1A1A] rounded-sm focus-visible:outline-2 focus-visible:outline-[#C9A84C]">
                <option value="">All</option>
                {options[def.key].map(o => (
                  <option key={o.value} value={o.value}>{o.value} ({o.count})</option>
                ))}
              </select>
            </div>
          )
        })}
      </div>
    </section>
  )
}
