"use client"

import { useCallback, useMemo, useState } from 'react'
import Nav from '@/components/Nav'
import ActiveChips from './ActiveChips'
import FilterPanel from './FilterPanel'
import Pagination from './Pagination'
import ResultsHeader from './ResultsHeader'
import ResultsView from './ResultsView'
import SearchBar from './SearchBar'
import { buildChips } from './chips'
import { buildLabels, buildOptions, filterAndSort, yearBounds } from './engine'
import { PAGE_SIZE, activeFilterCount } from './filterState'
import { useSearchFilters } from './useSearchFilters'
import { useWatchData } from './useWatchData'

export default function SearchPage() {
  const { watches, loading, error } = useWatchData()
  const { filters, ready, update, setPage, setFacet, clearAll } = useSearchFilters()
  const [panelOpen, setPanelOpen] = useState(false)
  const closePanel = useCallback(() => setPanelOpen(false), [])

  const labels = useMemo(() => buildLabels(watches), [watches])
  const bounds = useMemo(() => yearBounds(watches), [watches])
  const results = useMemo(() => filterAndSort(watches, filters), [watches, filters])
  const options = useMemo(() => buildOptions(watches, filters, labels), [watches, filters, labels])
  const chips = useMemo(() => buildChips(filters, labels, { setFacet, update }), [filters, labels, setFacet, update])

  const busy = loading || !ready
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE))
  const page = Math.min(filters.page, pages - 1)
  const visible = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const activeCount = activeFilterCount(filters)

  const goToPage = (p: number) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return (
    <main className="min-h-screen bg-[#F8F6F2] text-[#1A1A1A]">
      <Nav sticky />

      <div className="px-6 md:px-10 py-12">
        <div className="flex justify-between items-end mb-10 pb-8 border-b border-[#E8E2D9]">
          <div>
            <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">The Archive</p>
            <h1 className="font-serif text-3xl md:text-5xl font-light">
              All References
              <span className="font-mono text-xl md:text-2xl text-[#CCC] ml-3 md:ml-4">{busy ? '...' : watches.length.toLocaleString()}</span>
            </h1>
          </div>
        </div>

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-stretch">
          <div className="flex-1"><SearchBar value={filters.q} onChange={q => update({ q })} /></div>
          <button type="button" onClick={() => setPanelOpen(true)} aria-expanded={panelOpen} aria-controls="filter-panel"
            className="lg:hidden text-[11px] tracking-[0.2em] uppercase px-6 py-4 border border-[#C9A84C] text-[#C9A84C] bg-white rounded-sm focus-visible:outline-2 focus-visible:outline-[#C9A84C]">
            Filters ({activeCount})
          </button>
        </div>

        <div className="lg:flex lg:gap-10">
          <FilterPanel open={panelOpen} onClose={closePanel} filters={filters} options={options} yearBounds={bounds}
            found={results.length} activeCount={activeCount} onFacet={setFacet}
            onYears={(yearFrom, yearTo) => update({ yearFrom, yearTo })} onClearAll={clearAll} />

          <section className="flex-1 min-w-0" aria-label="Results">
            <ResultsHeader searchedFor={filters.q} found={results.length} loading={busy}
              sort={filters.sort} onSort={sort => update({ sort })}
              view={filters.view} onView={view => update({ view, page: filters.page })}
              showNoImage={filters.showNoImage} onNoImage={showNoImage => update({ showNoImage })} />
            <ActiveChips chips={chips} onClearAll={clearAll} />
            <ResultsView items={visible} view={filters.view} loading={busy} error={error} />
            {!busy && <Pagination page={page} total={results.length} pageSize={PAGE_SIZE} onPage={goToPage} />}
          </section>
        </div>
      </div>
    </main>
  )
}
