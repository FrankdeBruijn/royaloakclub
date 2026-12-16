import type { SupabaseClient } from '@supabase/supabase-js'

// Haalt één kolom van alle horloges op (gepagineerd, de API kapt op 1000 rijen af).
export async function fetchWatchColumn(supabase: SupabaseClient, col: string): Promise<{ id: number; v: unknown }[]> {
  const out: { id: number; v: unknown }[] = []
  const size = 1000
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase.from('watches').select(`id, ${col}`).order('id').range(from, from + size - 1)
    if (error) throw new Error(error.message)
    const rows = (data ?? []) as unknown as Record<string, unknown>[]
    for (const r of rows) out.push({ id: r.id as number, v: r[col] })
    if (rows.length < size) break
  }
  return out
}

// Telt per waarde hoeveel horloges hem gebruiken (tekst- of array-kolom).
export function countValues(rows: { v: unknown }[]): Map<string, number> {
  const m = new Map<string, number>()
  for (const { v } of rows) {
    const vals = Array.isArray(v) ? (v as string[]) : v == null || v === '' ? [] : [String(v)]
    for (const x of new Set(vals)) m.set(x, (m.get(x) ?? 0) + 1)
  }
  return m
}

// Vervangt in watches.<col> de waarde oud door nieuw (ook binnen text[]-kolommen). Geeft aantal bijgewerkte horloges.
export async function renameInWatches(supabase: SupabaseClient, col: string, isArray: boolean, oldV: string, newV: string): Promise<number> {
  if (!isArray) {
    const { data, error } = await supabase.from('watches').update({ [col]: newV }).eq(col, oldV).select('id')
    if (error) throw new Error(error.message)
    return data?.length ?? 0
  }
  const { data, error } = await supabase.from('watches').select(`id, ${col}`).contains(col, [oldV])
  if (error) throw new Error(error.message)
  let n = 0
  for (const r of (data ?? []) as unknown as Record<string, unknown>[]) {
    const arr = ((r[col] as string[]) ?? []).map(x => (x === oldV ? newV : x))
    const { error: e2 } = await supabase.from('watches').update({ [col]: [...new Set(arr)] }).eq('id', r.id as number)
    if (e2) throw new Error(e2.message)
    n++
  }
  return n
}
