"use client"

import { useCallback, useEffect, useState } from 'react'
import { emptyFilters, parseFilters, serializeFilters } from './filterState'
import type { FacetKey, Filters } from './types'

// Filterstatus <-> URL. `ready` blijft false tot de URL is uitgelezen, zodat de
// beginwaarden nooit over de URL heen worden teruggeschreven (race-condition-bescherming).
export function useSearchFilters() {
  const [filters, setFilters] = useState<Filters>(emptyFilters)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // De URL bestaat pas client-side; één keer inlezen bij binnenkomst is hier bewust.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFilters(parseFilters(window.location.search))
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    const qs = serializeFilters(filters)
    window.history.replaceState(null, '', qs ? `${window.location.pathname}?${qs}` : window.location.pathname)
  }, [ready, filters])

  // Elke wijziging van een filter springt terug naar pagina 1; alleen setPage houdt de pagina vast.
  const update = useCallback((patch: Partial<Filters>) => setFilters(f => ({ ...f, page: 0, ...patch })), [])
  const setPage = useCallback((page: number) => setFilters(f => ({ ...f, page })), [])

  const setFacet = useCallback((key: FacetKey, values: string[]) =>
    setFilters(f => ({ ...f, page: 0, sel: { ...f.sel, [key]: values } })), [])

  const clearAll = useCallback(() => setFilters(f => ({ ...emptyFilters(), showNoImage: f.showNoImage, sort: f.sort, view: f.view })), [])

  return { filters, ready, update, setPage, setFacet, clearAll }
}
