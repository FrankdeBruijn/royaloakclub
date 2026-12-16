"use client"

import { useEffect, useRef } from 'react'
import FacetGroup from './FacetGroup'
import ReferenceSearch from './ReferenceSearch'
import YearRange from './YearRange'
import { SIDEBAR_FACETS } from './facets'
import type { FacetKey, FacetOption, Filters } from './types'

type Props = {
  open: boolean
  onClose: () => void
  filters: Filters
  options: Record<FacetKey, FacetOption[]>
  yearBounds: [number, number] | null
  found: number
  activeCount: number
  onFacet: (key: FacetKey, values: string[]) => void
  onYears: (from: string, to: string) => void
  onClearAll: () => void
}

// Zijbalk op desktop (lg+), uitschuifbare lade op mobiel/tablet.
export default function FilterPanel({ open, onClose, filters, options, yearBounds, found, activeCount, onFacet, onYears, onClearAll }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])

  return (
    <>
      {open && <div className="lg:hidden fixed inset-0 z-[55] bg-black/40" onClick={onClose} aria-hidden="true" />}
      <aside id="filter-panel" aria-label="Filters"
        className={`fixed inset-y-0 left-0 z-[60] w-[88%] max-w-sm bg-[#F8F6F2] border-r border-[#E8E2D9] flex flex-col transition-transform duration-300
          ${open ? 'translate-x-0' : '-translate-x-full max-lg:invisible'}
          lg:static lg:z-auto lg:w-72 xl:w-80 lg:max-w-none lg:translate-x-0 lg:border-r-0 lg:bg-transparent lg:flex-shrink-0 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)]`}>
        <div className="lg:hidden flex items-center justify-between px-5 py-4 border-b border-[#E8E2D9] bg-white">
          <span className="font-serif text-lg">Filters{activeCount > 0 && <span className="font-mono text-sm text-[#C9A84C] ml-2">({activeCount})</span>}</span>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close filters" className="p-2 text-[#888] hover:text-[#1A1A1A] focus-visible:outline-2 focus-visible:outline-[#C9A84C]">✕</button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-5 lg:px-0 lg:pr-4">
          <ReferenceSearch options={options} selected={filters.sel} onChange={onFacet} />
          {SIDEBAR_FACETS.map(def => (
            <FacetGroup key={def.key} def={def} options={options[def.key]} selected={filters.sel[def.key]}
              onChange={v => onFacet(def.key, v)} defaultOpen={def.key === 'type' || def.key === 'gender'} />
          ))}
          <YearRange from={filters.yearFrom} to={filters.yearTo} bounds={yearBounds} onChange={onYears} />
          {activeCount > 0 && (
            <button type="button" onClick={onClearAll} className="hidden lg:block my-4 text-[10px] tracking-[0.15em] uppercase text-[#888] underline underline-offset-4 hover:text-[#C9A84C] focus-visible:outline-2 focus-visible:outline-[#C9A84C]">Clear all filters</button>
          )}
        </div>
        <div className="lg:hidden flex gap-3 p-4 border-t border-[#E8E2D9] bg-white">
          {activeCount > 0 && <button type="button" onClick={onClearAll} className="text-[10px] tracking-[0.15em] uppercase px-4 py-3 border border-[#D0C9BC] text-[#888] rounded-sm">Clear all</button>}
          <button type="button" onClick={onClose} className="flex-1 text-[10px] tracking-[0.2em] uppercase px-4 py-3 bg-[#C9A84C] text-white rounded-sm hover:bg-[#B8973B]">Show {found.toLocaleString()} {found === 1 ? 'model' : 'models'}</button>
        </div>
      </aside>
    </>
  )
}
