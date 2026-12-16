"use client"

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import {
  TYPES, GESLACHT, MOVEMENTS, STATUSES, MATERIALS, MODEL_NAMES, CALIBERS, CALIBER_MOVEMENT,
} from '@/lib/watch-options'

export type Opt = { code: string; label: string }
export type CaliberOpt = { name: string; movement: string | null; complications: string[] | null }

export const KINDS = [
  'materiaal', 'afwerking', 'materiaal_polsband', 'model_polsband', 'type', 'geslacht',
  'productie_status', 'movement', 'complication', 'stone', 'modelnaam',
] as const
export type Kind = typeof KINDS[number]

const same = (v: readonly string[]): Opt[] => v.map(x => ({ code: x, label: x }))

// Terugvallijsten als de tabel leeg is of ontbreekt (alleen waar watch-options.ts ze kent).
const FALLBACK: Record<Kind, Opt[]> = {
  materiaal: MATERIALS,
  afwerking: [],
  materiaal_polsband: [],
  model_polsband: [],
  type: same(TYPES),
  geslacht: same(GESLACHT),
  productie_status: same(STATUSES),
  movement: same(MOVEMENTS),
  complication: [],
  stone: [],
  modelnaam: same(MODEL_NAMES),
}

const FALLBACK_CALIBERS: CaliberOpt[] = CALIBERS.map(name => ({ name, movement: CALIBER_MOVEMENT[name] ?? null, complications: null }))

export function useWatchLookups() {
  const [lists, setLists] = useState<Record<Kind, Opt[]>>(FALLBACK)
  const [calibers, setCalibers] = useState<CaliberOpt[]>(FALLBACK_CALIBERS)
  const [loaded, setLoaded] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const [lk, cal] = await Promise.all([
      supabase.from('lookups').select('kind, code, label, sort').order('sort').order('label').limit(5000),
      supabase.from('calibers').select('name, movement, complications').order('name').limit(5000),
    ])
    if (!lk.error && lk.data && lk.data.length) {
      const next = { ...FALLBACK }
      for (const k of KINDS) {
        const rows = lk.data.filter(r => r.kind === k).map(r => ({ code: r.code as string, label: r.label as string }))
        if (rows.length) next[k] = rows
      }
      setLists(next)
    }
    if (!cal.error && cal.data && cal.data.length) setCalibers(cal.data as CaliberOpt[])
    setLoaded(true)
  }, [])

  useEffect(() => {
    let alive = true
    Promise.resolve().then(() => { if (alive) load() })
    return () => { alive = false }
  }, [load])

  // Nieuwe keuzewaarde aanmaken (code = label). Geeft een foutmelding of null terug.
  async function addLookup(kind: Kind, value: string): Promise<string | null> {
    const v = value.trim()
    if (!v) return 'Enter a value.'
    if (lists[kind].some(o => o.code.toLowerCase() === v.toLowerCase() || o.label.toLowerCase() === v.toLowerCase())) return 'This value already exists.'
    const { error } = await createClient().from('lookups').insert({ kind, code: v, label: v, sort: lists[kind].length })
    if (error) return error.message
    setLists(prev => ({ ...prev, [kind]: [...prev[kind], { code: v, label: v }] }))
    return null
  }

  async function addCaliber(name: string, movement: string): Promise<string | null> {
    const n = name.trim()
    if (!n) return 'Enter a caliber name.'
    if (calibers.some(c => c.name.toLowerCase() === n.toLowerCase())) return 'This caliber already exists.'
    const { error } = await createClient().from('calibers').insert({ name: n, movement: movement || null, complications: null })
    if (error) return error.message
    setCalibers(prev => [...prev, { name: n, movement: movement || null, complications: null }])
    return null
  }

  return { lists, calibers, loaded, addLookup, addCaliber }
}
