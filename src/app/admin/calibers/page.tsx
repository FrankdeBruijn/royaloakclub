"use client"

import { useCallback, useEffect, useMemo, useState } from 'react'
import AdminNav from '@/components/AdminNav'
import CaliberFiles, { type CaliberFile } from '@/components/admin/lists/CaliberFiles'
import { useAdminUser } from '@/components/admin/lists/useAdminUser'
import { Banner, ConfirmDialog, PageShell, Spinner, btnDanger, btnGhost, btnGold, inputCls } from '@/components/admin/lists/ui'
import { countValues, fetchWatchColumn } from '@/components/admin/lists/usage'

type Caliber = { id: number; name: string; movement: string | null; complications: string[] | null }

export default function CalibersPage() {
  const { supabase, email, ready } = useAdminUser()
  const [calibers, setCalibers] = useState<Caliber[]>([])
  const [files, setFiles] = useState<CaliberFile[]>([])
  const [movements, setMovements] = useState<string[]>([])
  const [compOptions, setCompOptions] = useState<string[]>([])
  const [usage, setUsage] = useState<Map<string, number>>(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)
  // bewerkformulier van het geopende uurwerk
  const [name, setName] = useState('')
  const [movement, setMovement] = useState('')
  const [comps, setComps] = useState<string[]>([])
  const [newName, setNewName] = useState('')
  const [confirm, setConfirm] = useState<null | { kind: 'rename' | 'apply' | 'delete'; c: Caliber }>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const [c, f, m, k, u] = await Promise.all([
        supabase.from('calibers').select('*').order('name'),
        supabase.from('caliber_files').select('*').order('id'),
        supabase.from('lookups').select('code').eq('kind', 'movement').order('sort'),
        supabase.from('lookups').select('code').eq('kind', 'complication').order('sort'),
        fetchWatchColumn(supabase, 'type_uurwerk'),
      ])
      const err = c.error || f.error || m.error || k.error
      if (err) throw new Error(err.message)
      setCalibers((c.data ?? []) as Caliber[])
      setFiles((f.data ?? []) as CaliberFile[])
      setMovements((m.data ?? []).map(r => r.code))
      setCompOptions((k.data ?? []).map(r => r.code))
      setUsage(countValues(u))
    } catch (e) { setError(e instanceof Error ? e.message : 'Loading failed') }
    setLoading(false)
  }, [supabase])

  useEffect(() => { if (ready) load() }, [ready, load])

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase()
    return q ? calibers.filter(c => c.name.toLowerCase().includes(q)) : calibers
  }, [calibers, search])

  const open = calibers.find(c => c.id === openId) ?? null
  const filesOf = (n: string, kind: 'image' | 'download') => files.filter(f => f.caliber === n && f.kind === kind)

  function toggle(c: Caliber) {
    if (openId === c.id) { setOpenId(null); return }
    setOpenId(c.id); setName(c.name); setMovement(c.movement ?? ''); setComps(c.complications ?? []); setError(null); setOk(null)
  }

  async function addCaliber() {
    const n = newName.trim()
    if (!n) { setError('Please enter a caliber name.'); return }
    if (calibers.some(c => c.name.toLowerCase() === n.toLowerCase())) { setError(`Caliber "${n}" already exists.`); return }
    setBusy(true); setError(null)
    const { data, error: e } = await supabase.from('calibers').insert({ name: n, movement: null, complications: [] }).select('id')
    setBusy(false)
    if (e) { setError(e.message); return }
    if (!data?.length) { setError('Not saved — are you logged in as an admin?'); return }
    setNewName(''); setOk('Caliber added.'); load()
  }

  async function saveDetails(c: Caliber) {
    setBusy(true); setError(null)
    const { data, error: e } = await supabase.from('calibers').update({ movement: movement || null, complications: comps }).eq('id', c.id).select('id')
    setBusy(false)
    if (e) { setError(e.message); return }
    if (!data?.length) { setError('Not saved — are you logged in as an admin?'); return }
    setOk('Saved.'); load()
  }

  async function applyToWatches(c: Caliber) {
    setBusy(true); setError(null)
    const { data, error: e } = await supabase.from('watches')
      .update({ movement: movement || null, complications: comps }).eq('type_uurwerk', c.name).select('id')
    if (e) { setError(e.message); setBusy(false); setConfirm(null); return }
    // ook het uurwerk zelf bijwerken, zodat uurwerk en horloges gelijk lopen
    const { data: d2, error: e2 } = await supabase.from('calibers').update({ movement: movement || null, complications: comps }).eq('id', c.id).select('id')
    if (e2) setError(e2.message)
    else if (!d2?.length) setError('Watches were updated, but the caliber itself was not saved — are you logged in as an admin?')
    else setOk(`Saved. ${data?.length ?? 0} watches updated.`)
    setBusy(false); setConfirm(null); load()
  }

  function askRename(c: Caliber) {
    const n = name.trim()
    if (!n) { setError('Name cannot be empty.'); return }
    if (n === c.name) return
    if (calibers.some(x => x.id !== c.id && x.name.toLowerCase() === n.toLowerCase())) { setError(`Caliber "${n}" already exists.`); return }
    setConfirm({ kind: 'rename', c })
  }

  async function doRename(c: Caliber) {
    const n = name.trim()
    setBusy(true); setError(null)
    // Eerst horloges en bestanden, pas als dat lukt de uurwerk-rij; bij een fout alles terugzetten.
    let watchesDone = false, filesDone = false
    try {
      const { data, error: e1 } = await supabase.from('watches').update({ type_uurwerk: n }).eq('type_uurwerk', c.name).select('id')
      if (e1) throw new Error(`Watches could not be updated: ${e1.message}`)
      watchesDone = true
      const { error: e2 } = await supabase.from('caliber_files').update({ caliber: n }).eq('caliber', c.name)
      if (e2) throw new Error(`Files could not be updated: ${e2.message}`)
      filesDone = true
      const { data: d3, error: e3 } = await supabase.from('calibers').update({ name: n }).eq('id', c.id).select('id')
      if (e3) throw new Error(e3.message)
      if (!d3?.length) throw new Error('Not saved — are you logged in as an admin?')
      setOk(`Renamed. ${data?.length ?? 0} watches updated.`)
    } catch (e) {
      const problems: string[] = []
      if (filesDone) {
        const { error: r } = await supabase.from('caliber_files').update({ caliber: c.name }).eq('caliber', n)
        if (r) problems.push(`files: ${r.message}`)
      }
      if (watchesDone) {
        const { error: r } = await supabase.from('watches').update({ type_uurwerk: c.name }).eq('type_uurwerk', n)
        if (r) problems.push(`watches: ${r.message}`)
      }
      const base = `Rename failed: ${e instanceof Error ? e.message : 'unknown error'}.`
      setError(problems.length
        ? `${base} Rolling back also failed (${problems.join('; ')}) — check "${c.name}" / "${n}" manually.`
        : `${base} Earlier steps were rolled back; nothing was changed.`)
    }
    setBusy(false); setConfirm(null); load()
  }

  async function doDelete(c: Caliber) {
    setBusy(true); setError(null)
    try {
      const fresh = countValues(await fetchWatchColumn(supabase, 'type_uurwerk')).get(c.name) ?? 0
      if (fresh > 0) throw new Error(`Cannot delete: still used by ${fresh} watches.`)
      const own = files.filter(f => f.caliber === c.name)
      const { data, error: e2 } = await supabase.from('calibers').delete().eq('id', c.id).select('id')
      if (e2) throw new Error(e2.message)
      if (!data?.length) throw new Error('Not deleted — are you logged in as an admin?')
      // Caliber is weg; nu bestanden opruimen (fouten melden, niet negeren)
      const left: string[] = []
      const { error: e3 } = await supabase.from('caliber_files').delete().eq('caliber', c.name)
      if (e3) left.push(`file records: ${e3.message}`)
      else if (own.length) {
        const { error: e4 } = await supabase.storage.from('watch-files').remove(own.map(f => f.filename))
        if (e4) left.push(`stored files: ${e4.message}`)
      }
      setOpenId(null)
      if (left.length) setError(`Caliber deleted, but cleanup failed (${left.join('; ')}).`)
      else setOk('Caliber deleted.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Delete failed') }
    setBusy(false); setConfirm(null); load()
  }

  const allComps = [...compOptions, ...comps.filter(x => !compOptions.includes(x))]
  const allMovs = movement && !movements.includes(movement) ? [...movements, movement] : movements

  return (
    <main className="min-h-screen bg-[#F8F6F2]">
      <AdminNav email={email} />
      <PageShell title="Calibers" subtitle="Movements: type, complications, photos and downloads.">
        {error && <Banner kind="error" onClose={() => setError(null)}>{error}</Banner>}
        {ok && <Banner kind="ok" onClose={() => setOk(null)}>{ok}</Banner>}

        <div className="bg-white border border-[#E8E2D9] rounded-xl p-4 mb-6">
          <form onSubmit={e => { e.preventDefault(); addCaliber() }} className="flex flex-wrap gap-2">
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="New caliber (e.g. 2121)" className={`${inputCls} flex-1 basis-48`} />
            <button type="submit" disabled={busy} className={btnGold}>Add caliber</button>
          </form>
        </div>

        <div className="flex items-center gap-3 mb-3">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search calibers…" className={`${inputCls} flex-1`} />
          <span className="text-[11px] text-[#AAA] whitespace-nowrap">{shown.length} of {calibers.length}</span>
        </div>

        {loading ? <Spinner /> : shown.length === 0 ? (
          <p className="text-center text-[#AAA] py-16 font-serif text-xl">No calibers</p>
        ) : (
          <ul className="space-y-2">
            {shown.map(c => {
              const n = usage.get(c.name) ?? 0
              const isOpen = open?.id === c.id
              return (
                <li key={c.id} className="bg-white border border-[#E8E2D9] rounded-xl">
                  <button onClick={() => toggle(c)} className="w-full text-left px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1" aria-expanded={isOpen}>
                    <span className="font-serif text-lg flex-1 min-w-[6rem]">{c.name}</span>
                    <span className="text-xs text-[#888]">{c.movement || '—'}</span>
                    <span className="text-[10px] tracking-[0.15em] uppercase text-[#AAA]">
                      {n} watch{n === 1 ? '' : 'es'} · {(c.complications ?? []).length} compl.
                    </span>
                    <span className="text-[#C9A84C]">{isOpen ? '−' : '+'}</span>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#F0EDE8] px-4 py-5 space-y-6">
                      <div>
                        <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-2">Name</p>
                        <div className="flex flex-wrap gap-2">
                          <input value={name} onChange={e => setName(e.target.value)} className={`${inputCls} flex-1 basis-48`} />
                          <button onClick={() => askRename(c)} disabled={busy || name.trim() === c.name} className={btnGhost}>Rename</button>
                        </div>
                      </div>

                      <div>
                        <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-2">Movement</p>
                        <select value={movement} onChange={e => setMovement(e.target.value)} className={`${inputCls} w-full sm:w-64`}>
                          <option value="">—</option>
                          {allMovs.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>

                      <div>
                        <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-2">Complications</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1">
                          {allComps.map(x => (
                            <label key={x} className="flex items-center gap-2 text-sm py-1">
                              <input type="checkbox" checked={comps.includes(x)}
                                onChange={e => setComps(e.target.checked ? [...comps, x] : comps.filter(y => y !== x))} />
                              {x}
                            </label>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2 mt-4">
                          <button onClick={() => saveDetails(c)} disabled={busy} className={btnGold}>Save</button>
                          <button onClick={() => setConfirm({ kind: 'apply', c })} disabled={busy || n === 0} className={btnGhost}
                            title={n === 0 ? 'No watches use this caliber' : undefined}>Apply to all watches with this caliber ({n})</button>
                        </div>
                      </div>

                      <CaliberFiles supabase={supabase} caliber={c.name} kind="image" files={filesOf(c.name, 'image')} onChanged={load} onError={setError} />
                      <CaliberFiles supabase={supabase} caliber={c.name} kind="download" files={filesOf(c.name, 'download')} onChanged={load} onError={setError} />

                      <div className="pt-4 border-t border-[#F0EDE8]">
                        <button onClick={() => setConfirm({ kind: 'delete', c })} disabled={busy || n > 0} className={btnDanger}
                          title={n > 0 ? `Cannot be deleted: used by ${n} watches` : undefined}>Delete caliber</button>
                        {n > 0 && <span className="text-[11px] text-[#AAA] ml-2">Used by {n} watches</span>}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </PageShell>

      {confirm?.kind === 'rename' && (
        <ConfirmDialog title="Rename caliber?" busy={busy} confirmLabel="Rename" onCancel={() => setConfirm(null)} onConfirm={() => doRename(confirm.c)}>
          “{confirm.c.name}” → “{name.trim()}”. This also updates {usage.get(confirm.c.name) ?? 0} watches and {files.filter(f => f.caliber === confirm.c.name).length} files.
        </ConfirmDialog>
      )}
      {confirm?.kind === 'apply' && (
        <ConfirmDialog title="Apply to all watches?" busy={busy} confirmLabel="Apply" onCancel={() => setConfirm(null)} onConfirm={() => applyToWatches(confirm.c)}>
          Movement “{movement || '—'}” and {comps.length} complication{comps.length === 1 ? '' : 's'} will overwrite the values of {usage.get(confirm.c.name) ?? 0} watches with caliber {confirm.c.name}.
        </ConfirmDialog>
      )}
      {confirm?.kind === 'delete' && (
        <ConfirmDialog title="Delete caliber?" busy={busy} confirmLabel="Delete" onCancel={() => setConfirm(null)} onConfirm={() => doDelete(confirm.c)}>
          Caliber {confirm.c.name} and its {files.filter(f => f.caliber === confirm.c.name).length} files will be removed permanently.
        </ConfirmDialog>
      )}
    </main>
  )
}
