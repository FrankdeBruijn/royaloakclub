"use client"

import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminNav from '@/components/AdminNav'
import { useAdminUser } from '@/components/admin/lists/useAdminUser'
import { Banner, ConfirmDialog, PageShell, Spinner, btnDanger, btnGhost, btnGold, inputCls } from '@/components/admin/lists/ui'
import { LOOKUP_KINDS, type LookupKind } from '@/components/admin/lists/lookup-config'
import { countValues, fetchWatchColumn, renameInWatches } from '@/components/admin/lists/usage'

type Row = { id: number; kind: string; code: string; label: string; sort: number | null }
// Deze codes staan als segment in watches.model_id; hernoemen is niet veilig.
const CODE_LOCKED = ['materiaal', 'afwerking', 'materiaal_polsband', 'model_polsband']
const NOT_SAVED = 'Not saved — are you logged in as an admin?'

type Pending = { row: Row; code: string; label: string; watchCount: number; caliberCount: number }

export default function LookupsPage() {
  const { supabase, email, ready } = useAdminUser()
  const [kindKey, setKindKey] = useState(LOOKUP_KINDS[0].kind)
  const cfg: LookupKind = LOOKUP_KINDS.find(k => k.kind === kindKey)!
  const [rows, setRows] = useState<Row[]>([])
  const [usage, setUsage] = useState<Map<string, number>>(new Map())
  const [caliberUse, setCaliberUse] = useState<Map<string, number>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState('')
  const [editId, setEditId] = useState<number | null>(null)
  const [eCode, setECode] = useState('')
  const [eLabel, setELabel] = useState('')
  const [nCode, setNCode] = useState('')
  const [nLabel, setNLabel] = useState('')
  const [pending, setPending] = useState<Pending | null>(null)
  const [delRow, setDelRow] = useState<Row | null>(null)

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const { data, error: e } = await supabase.from('lookups').select('*').eq('kind', kindKey).order('sort').order('id')
      if (e) throw new Error(e.message)
      setRows((data ?? []) as Row[])
      setUsage(countValues(await fetchWatchColumn(supabase, cfg.col)))
      if (cfg.caliberCol) {
        const col = cfg.caliberCol
        const { data: c, error: e2 } = await supabase.from('calibers').select(`id, ${col}`)
        if (e2) throw new Error(e2.message)
        setCaliberUse(countValues(((c ?? []) as unknown as Record<string, unknown>[]).map(r => ({ v: r[col] }))))
      } else setCaliberUse(new Map())
    } catch (e) { setError(e instanceof Error ? e.message : 'Loading failed') }
    setLoading(false)
  }, [supabase, kindKey, cfg.col, cfg.caliberCol])

  useEffect(() => { if (ready) load() }, [ready, load])
  useEffect(() => { setEditId(null); setFilter(''); setOk(null) }, [kindKey])

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase()
    return f ? rows.filter(r => r.code.toLowerCase().includes(f) || r.label.toLowerCase().includes(f)) : rows
  }, [rows, filter])

  const codeLocked = CODE_LOCKED.includes(kindKey)
  const inUse = (r: Row) => (usage.get(r.code) ?? 0) + (caliberUse.get(r.code) ?? 0)

  async function add() {
    const code = nCode.trim(); const label = cfg.single ? code : nLabel.trim()
    if (!code || !label) { setError('Please fill in all fields.'); return }
    if (rows.some(r => r.code === code)) { setError(`"${code}" already exists in this list.`); return }
    setBusy(true); setError(null)
    const sort = rows.reduce((m, r) => Math.max(m, r.sort ?? 0), 0) + 1
    const { data, error: e } = await supabase.from('lookups').insert({ kind: kindKey, code, label, sort }).select('id')
    setBusy(false)
    if (e) { setError(e.message); return }
    if (!data?.length) { setError(NOT_SAVED); return }
    setNCode(''); setNLabel(''); setOk('Item added.'); load()
  }

  function startEdit(r: Row) { setEditId(r.id); setECode(r.code); setELabel(r.label); setError(null) }

  function askSave(r: Row) {
    const code = codeLocked ? r.code : eCode.trim(); const label = cfg.single ? code : eLabel.trim()
    if (!code || !label) { setError('Please fill in all fields.'); return }
    if (code === r.code && label === r.label) { setEditId(null); return }
    if (code !== r.code && rows.some(x => x.code === code)) { setError(`"${code}" already exists in this list.`); return }
    // Alleen een gewijzigde code, of een gewijzigd label bij kinds met een label-kolom, raakt horloges.
    const touches = code !== r.code || (!!cfg.labelCol && label !== r.label)
    const watchCount = touches ? usage.get(r.code) ?? 0 : 0
    const caliberCount = code !== r.code ? caliberUse.get(r.code) ?? 0 : 0
    if (watchCount + caliberCount > 0) setPending({ row: r, code, label, watchCount, caliberCount })
    else save(r, code, label, false)
  }

  async function renameCalibers(oldV: string, newV: string) {
    const col = cfg.caliberCol!
    if (!cfg.array) {
      const { error: e } = await supabase.from('calibers').update({ [col]: newV }).eq(col, oldV)
      if (e) throw new Error(e.message)
      return
    }
    const { data, error: e } = await supabase.from('calibers').select(`id, ${col}`).contains(col, [oldV])
    if (e) throw new Error(e.message)
    for (const c of (data ?? []) as unknown as Record<string, unknown>[]) {
      const arr = [...new Set(((c[col] as string[]) ?? []).map(x => (x === oldV ? newV : x)))]
      const { error: e2 } = await supabase.from('calibers').update({ [col]: arr }).eq('id', c.id as number)
      if (e2) throw new Error(e2.message)
    }
  }

  async function save(r: Row, code: string, label: string, migrate: boolean) {
    setBusy(true); setError(null)
    try {
      const { data: saved, error: e } = await supabase.from('lookups').update({ code, label }).eq('id', r.id).select('id')
      if (e) throw new Error(e.message)
      if (!saved?.length) throw new Error(NOT_SAVED)
      let moved = 0
      if (migrate) {
        if (code !== r.code) {
          moved = await renameInWatches(supabase, cfg.col, !!cfg.array, r.code, code)
          if (cfg.caliberCol) await renameCalibers(r.code, code)
        }
        if (cfg.labelCol && label !== r.label) {
          // zelfde formaat als WatchForm: afwerking = "Label (CODE)", strap material = alleen label
          const watchLabel = cfg.kind === 'afwerking' ? `${label} (${code})` : label
          const { data, error: e3 } = await supabase.from('watches').update({ [cfg.labelCol]: watchLabel }).eq(cfg.col, code).select('id')
          if (e3) throw new Error(e3.message)
          moved = Math.max(moved, data?.length ?? 0)
        }
      }
      setOk(migrate ? `Saved. ${moved} watches updated.` : 'Saved.')
      setEditId(null); setPending(null); await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Saving failed') }
    setBusy(false)
  }

  async function remove(r: Row) {
    setBusy(true); setError(null)
    try {
      // Vlak voor het verwijderen opnieuw controleren (gebruik kan intussen veranderd zijn)
      let fresh = countValues(await fetchWatchColumn(supabase, cfg.col)).get(r.code) ?? 0
      if (cfg.caliberCol) {
        const col = cfg.caliberCol
        const { data: c, error: ec } = await supabase.from('calibers').select(`id, ${col}`)
        if (ec) throw new Error(ec.message)
        fresh += countValues(((c ?? []) as unknown as Record<string, unknown>[]).map(x => ({ v: x[col] }))).get(r.code) ?? 0
      }
      if (fresh > 0) { setError(`Cannot delete: still used by ${fresh} watches/calibers.`); setDelRow(null); setBusy(false); load(); return }
      const { data: del, error: e } = await supabase.from('lookups').delete().eq('id', r.id).select('id')
      if (e) throw new Error(e.message)
      if (!del?.length) throw new Error('Not deleted — are you logged in as an admin?')
      setOk('Item deleted.'); setDelRow(null); await load()
    } catch (e) { setError(e instanceof Error ? e.message : 'Delete failed') }
    setBusy(false)
  }

  async function writeOrder(next: Row[]) {
    setBusy(true); setError(null)
    const changed = next.map((r, i) => ({ r, i })).filter(({ r, i }) => r.sort !== i)
    const results = await Promise.all(changed.map(({ r, i }) => supabase.from('lookups').update({ sort: i }).eq('id', r.id).select('id')))
    const err = results.find(x => x.error)?.error
    if (err) setError(err.message)
    else if (results.some(x => !x.data?.length)) setError(NOT_SAVED)
    setBusy(false); load()
  }

  function move(r: Row, dir: -1 | 1) {
    const i = rows.findIndex(x => x.id === r.id); const j = i + dir
    if (j < 0 || j >= rows.length) return
    const next = [...rows]; [next[i], next[j]] = [next[j], next[i]]
    writeOrder(next)
  }

  function sortAlpha() {
    writeOrder([...rows].sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true, sensitivity: 'base' })))
  }

  return (
    <main className="min-h-screen bg-[#F8F6F2]">
      <AdminNav email={email} />
      <PageShell title="Lists" subtitle="Manage the choice lists used in the watch forms and filters (the old “Parameters”).">
        <div className="flex flex-wrap gap-2 mb-6">
          {LOOKUP_KINDS.map(k => (
            <button key={k.kind} onClick={() => setKindKey(k.kind)}
              className={`text-[11px] tracking-[0.12em] uppercase px-3 py-2 rounded border transition-colors ${k.kind === kindKey ? 'bg-[#C9A84C] border-[#C9A84C] text-white' : 'bg-white border-[#E8E2D9] text-[#888] hover:text-[#C9A84C]'}`}>
              {k.title}
            </button>
          ))}
        </div>

        {error && <Banner kind="error" onClose={() => setError(null)}>{error}</Banner>}
        {ok && <Banner kind="ok" onClose={() => setOk(null)}>{ok}</Banner>}

        <div className="bg-white border border-[#E8E2D9] rounded-xl p-4 mb-6">
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-3">Add to “{cfg.title}”</p>
          {codeLocked && <p className="text-[11px] text-[#AAA] mb-3">Note: the code of an existing item cannot be changed later, because it is part of the watch references. Only the label can be edited.</p>}
          <form onSubmit={e => { e.preventDefault(); add() }} className="flex flex-wrap gap-2">
            <input value={nCode} onChange={e => setNCode(e.target.value)} placeholder={cfg.single ? 'Value' : 'Code (e.g. ST)'} className={`${inputCls} flex-1 basis-40`} />
            {!cfg.single && <input value={nLabel} onChange={e => setNLabel(e.target.value)} placeholder="Label" className={`${inputCls} flex-[2] basis-48`} />}
            <button type="submit" disabled={busy} className={btnGold}>Add</button>
          </form>
        </div>

        <div className="flex flex-wrap gap-3 items-center mb-3">
          <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search in list…" className={`${inputCls} flex-1 basis-56`} />
          <span className="text-[11px] text-[#AAA]">{shown.length} of {rows.length}</span>
          <button onClick={sortAlpha} disabled={busy || !rows.length} className={btnGhost}>Sort A–Z</button>
        </div>

        {loading ? <Spinner /> : shown.length === 0 ? (
          <p className="text-center text-[#AAA] py-16 font-serif text-xl">No items</p>
        ) : (
          <ul className="bg-white border border-[#E8E2D9] rounded-xl divide-y divide-[#F0EDE8]">
            {shown.map(r => {
              const n = usage.get(r.code) ?? 0
              const nc = caliberUse.get(r.code) ?? 0
              const editing = editId === r.id
              return (
                <li key={r.id} className="px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  {editing ? (
                    <form onSubmit={e => { e.preventDefault(); askSave(r) }} className="flex flex-wrap gap-2 flex-1 items-center">
                      <input autoFocus={!codeLocked} value={eCode} onChange={e => setECode(e.target.value)} readOnly={codeLocked} disabled={codeLocked}
                        title={codeLocked ? 'Code cannot be changed: it is part of the watch references' : undefined}
                        className={`${inputCls} flex-1 basis-36 ${codeLocked ? 'bg-[#F8F6F2] text-[#888]' : ''}`} />
                      {!cfg.single && <input autoFocus={codeLocked} value={eLabel} onChange={e => setELabel(e.target.value)} className={`${inputCls} flex-[2] basis-44`} />}
                      <button type="submit" disabled={busy} className={btnGold}>Save</button>
                      <button type="button" onClick={() => setEditId(null)} className={btnGhost}>Cancel</button>
                    </form>
                  ) : (
                    <>
                      <div className="flex-1 min-w-[10rem] text-sm break-words">
                        {!cfg.single && <strong className="text-[#C9A84C] mr-2">[{r.code}]</strong>}
                        <span>{cfg.single ? r.code : r.label}</span>
                      </div>
                      <span className={`text-[10px] tracking-[0.15em] uppercase ${n + nc ? 'text-[#888]' : 'text-[#CCC]'}`}>
                        {n} watch{n === 1 ? '' : 'es'}{nc ? ` · ${nc} caliber${nc === 1 ? '' : 's'}` : ''}
                      </span>
                      <div className="flex items-center">
                        <button onClick={() => move(r, -1)} disabled={busy || !!filter} className={btnGhost} aria-label="Move up" title="Move up">↑</button>
                        <button onClick={() => move(r, 1)} disabled={busy || !!filter} className={btnGhost} aria-label="Move down" title="Move down">↓</button>
                        <button onClick={() => startEdit(r)} className={btnGhost}>Edit</button>
                        <button onClick={() => setDelRow(r)} disabled={inUse(r) > 0}
                          title={inUse(r) ? `Cannot be deleted: in use by ${n} watches${nc ? ` and ${nc} calibers` : ''}` : 'Delete'}
                          className={btnDanger}>Delete</button>
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </PageShell>

      {pending && (
        <ConfirmDialog title="Update existing watches?" busy={busy} confirmLabel="Save and update watches"
          onCancel={() => setPending(null)} onConfirm={() => save(pending.row, pending.code, pending.label, true)}
          extra={<button onClick={() => save(pending.row, pending.code, pending.label, false)} disabled={busy} className={btnGhost}>Save list only</button>}>
          <p><strong>{pending.row.code}</strong> → <strong>{pending.code}</strong>{pending.label !== pending.row.label ? ` (“${pending.label}”)` : ''}</p>
          <p className="mt-2">
            {pending.watchCount} watch{pending.watchCount === 1 ? '' : 'es'} use this value
            {pending.caliberCount ? ` and ${pending.caliberCount} caliber${pending.caliberCount === 1 ? '' : 's'}` : ''}.
            Update them too? If you only save the list, they keep the old value, which then no longer appears in the list.
          </p>
        </ConfirmDialog>
      )}

      {delRow && (
        <ConfirmDialog title="Delete item?" busy={busy} confirmLabel="Delete" onCancel={() => setDelRow(null)} onConfirm={() => remove(delRow)}>
          “{delRow.label}” ({delRow.code}) is not used by any watch and will be removed from “{cfg.title}”.
        </ConfirmDialog>
      )}
    </main>
  )
}
