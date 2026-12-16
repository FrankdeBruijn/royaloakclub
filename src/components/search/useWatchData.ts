"use client"

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { toSearchWatch } from './facets'
import type { SearchRow, SearchWatch } from './types'

const COLUMNS = [
  'id', 'model_id', 'image', 'type', 'geslacht', 'modelnaam', 'materiaal', 'movement', 'productie_status',
  'type_uurwerk', 'prijs_euro', 'jaar_geintroduceerd', 'diameter_kast', 'limited_edition', 'model_nummer',
  'afwerking', 'afwerking_code', 'model_polsband', 'materiaal_polsband', 'materiaal_polsband_code',
  'wijzerplaat', 'complications', 'stones',
].join(',')
// Zonder de nieuwe kolommen (supabase/001_schema.sql nog niet toegepast) blijft de zoekpagina werken, met minder filters.
const BASE_COLUMNS = ['id', 'model_id', 'image', 'type', 'geslacht', 'modelnaam', 'materiaal', 'movement', 'productie_status',
  'type_uurwerk', 'prijs_euro', 'jaar_geintroduceerd', 'diameter_kast', 'limited_edition', 'complications'].join(',')
const BLOCK = 1000

// Supabase geeft standaard maximaal 1000 rijen terug; haal dus in blokken op.
async function fetchAll<T>(build: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const all: T[] = []
  for (let from = 0; ; from += BLOCK) {
    const { data, error } = await build(from, from + BLOCK - 1)
    if (error) throw new Error(error.message)
    const rows = data || []
    all.push(...rows)
    if (rows.length < BLOCK) return all
  }
}

// Haalt eenmalig alle horloges op (+ de eerste extra foto als fallback). Filteren gebeurt client-side.
export function useWatchData() {
  const [watches, setWatches] = useState<SearchWatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const load = (cols: string) => fetchAll<SearchRow>((a, b) => supabase.from('watches').select(cols).order('id').range(a, b) as unknown as PromiseLike<{ data: SearchRow[] | null; error: { message: string } | null }>)
        const [rows, imgs] = await Promise.all([
          load(COLUMNS).catch(() => load(BASE_COLUMNS)),
          fetchAll<{ watch_id: number; filename: string }>((a, b) => supabase.from('watch_images').select('watch_id, filename').order('watch_id').order('sort_order').range(a, b)),
        ])
        const first = new Map<number, string>()
        for (const i of imgs) if (!first.has(i.watch_id)) first.set(i.watch_id, i.filename)
        if (!cancelled) setWatches(rows.map(r => toSearchWatch(r, first.get(r.id) ?? null)))
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Could not load the archive')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  return { watches, loading, error }
}
