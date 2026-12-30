"use client"

import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { createClient } from '@/lib/supabase-browser'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AdminNav from '@/components/AdminNav'
import { useWatchLookups } from '@/components/admin/watch-lookups'

const PAGE_SIZE = 50
const COLS = ['ID', 'Model', 'Reference', 'Type', 'Caliber', 'Year', 'Status', 'Photo', 'Text', '']
const SELECT = 'id, modelnaam, model_id, type, type_uurwerk, jaar_geintroduceerd, productie_status, image, description'
const SEARCH_FIELDS = ['modelnaam', 'model_id', 'model_nummer', 'materiaal', 'afwerking_code', 'model_polsband', 'materiaal_polsband_code', 'wijzerplaat', 'type_uurwerk']

type Row = {
  id: number; modelnaam: string | null; model_id: string | null; type: string | null; type_uurwerk: string | null
  jaar_geintroduceerd: number | null; productie_status: string | null; image: string | null; description: string | null
}

const SEL = 'px-3 py-3 border border-[#D0C9BC] bg-white text-xs text-[#555] outline-none focus:border-[#C9A84C]'

export default function AdminPage() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const { lists } = useWatchLookups()
  const [rows, setRows] = useState<Row[]>([])
  const [total, setTotal] = useState(0)
  const [counts, setCounts] = useState<{ all: number; noPhoto: number; noText: number } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [noPhoto, setNoPhoto] = useState(false)
  const [noText, setNoText] = useState(false)
  const [noCaliber, setNoCaliber] = useState(false)
  const [noRef, setNoRef] = useState(false)
  const [noYear, setNoYear] = useState(false)
  const [sort, setSort] = useState<'new' | 'old' | 'name'>('new')
  const [notice, setNotice] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [email, setEmail] = useState<string | null>(null)
  const [authed, setAuthed] = useState(false)
  const reqId = useRef(0)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push('/login')
      else { setEmail(user.email ?? null); setAuthed(true) }
    })
  }, [supabase, router])

  // Na opslaan zonder foto komt de beheerder hier terug met ?nophoto=<id>: één keer melden, daarna de URL opschonen.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('nophoto')
    if (!id) return
    Promise.resolve().then(() => setNotice(`Watch ${id} was saved, but it has no photo yet, so it will not appear in the public database list until you add one.`))
    window.history.replaceState(null, '', '/admin')
  }, [])

  useEffect(() => {
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(0) }, 300)
    return () => clearTimeout(t)
  }, [search])

  const loadCounts = useCallback(async () => {
    const head = () => supabase.from('watches').select('id', { count: 'exact', head: true })
    const [a, p, t] = await Promise.all([
      head(),
      head().or('image.is.null,image.eq.'),
      head().or('description.is.null,description.eq.'),
    ])
    setCounts({ all: a.count ?? 0, noPhoto: p.count ?? 0, noText: t.count ?? 0 })
  }, [supabase])
  useEffect(() => { if (authed) Promise.resolve().then(loadCounts) }, [authed, loadCounts])

  const fetchWatches = useCallback(async () => {
    const id = ++reqId.current
    setLoading(true)
    setError('')
    let q = supabase.from('watches').select(SELECT, { count: 'exact' })
    // Komma's en haakjes hebben een betekenis in een or()-filter; die laten we uit de zoekterm.
    // Alleen letters, cijfers, spatie en - . _ / blijven over, zodat quotes/backslashes geen 400 geven.
    const term = debounced.replace(/[^\p{L}\p{N} ._/-]/gu, ' ').replace(/\s+/g, ' ').trim()
    if (term) q = q.or(SEARCH_FIELDS.map(f => `${f}.ilike.%${term}%`).join(','))
    if (type) q = q.eq('type', type)
    if (status) q = q.eq('productie_status', status)
    if (noPhoto) q = q.or('image.is.null,image.eq.')
    if (noText) q = q.or('description.is.null,description.eq.')
    if (noCaliber) q = q.or('type_uurwerk.is.null,type_uurwerk.eq.')
    if (noRef) q = q.or('model_id.is.null,model_id.eq.')
    if (noYear) q = q.is('jaar_geintroduceerd', null)
    const ordered = sort === 'name' ? q.order('modelnaam', { ascending: true }).order('id', { ascending: false })
      : q.order('id', { ascending: sort === 'old' })
    const { data, count, error } = await ordered.range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
    if (id !== reqId.current) return
    if (error) setError(error.message)
    setRows((data || []) as Row[])
    setTotal(count || 0)
    setLoading(false)
  }, [supabase, debounced, type, status, noPhoto, noText, noCaliber, noRef, noYear, sort, page])
  useEffect(() => { if (authed) Promise.resolve().then(fetchWatches) }, [authed, fetchWatches])

  const filtered = !!(debounced || type || status || noPhoto || noText || noCaliber || noRef || noYear)
  const reset = () => { setSearch(''); setType(''); setStatus(''); setNoPhoto(false); setNoText(false); setNoCaliber(false); setNoRef(false); setNoYear(false); setPage(0) }
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <main className="min-h-screen bg-[#F8F6F2]">
      <AdminNav email={email} />

      <div className="px-6 md:px-10 py-10">
        <div className="flex flex-wrap justify-between items-end gap-4 mb-6 pb-6 border-b border-[#E8E2D9]">
          <div>
            <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">Admin Dashboard</p>
            <h1 className="font-serif text-3xl md:text-4xl font-light">
              Manage Watches <span className="font-mono text-2xl text-[#CCC] ml-3">{counts?.all ?? '…'}</span>
            </h1>
            {counts && (
              <p className="text-[11px] text-[#AAA] mt-2">
                <button type="button" onClick={() => { setNoPhoto(true); setPage(0) }} className="underline decoration-dotted hover:text-[#C9A84C]">{counts.noPhoto} without photo</button>
                {' · '}
                <button type="button" onClick={() => { setNoText(true); setPage(0) }} className="underline decoration-dotted hover:text-[#C9A84C]">{counts.noText} without description</button>
              </p>
            )}
          </div>
          <Link href="/admin/watch/new" className="px-6 py-3 bg-[#C9A84C] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#B8973B] transition-colors rounded-sm">+ Add Watch</Link>
        </div>

        {notice && (
          <div role="status" className="mb-4 flex items-start justify-between gap-4 border border-amber-300 bg-amber-50 text-amber-900 text-xs px-4 py-3 rounded-sm">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-amber-700 hover:text-amber-900" aria-label="Dismiss">✕</button>
          </div>
        )}

        {/* SEARCH + FILTERS */}
        <div className="flex flex-wrap gap-3 items-stretch mb-4">
          <div className="flex flex-1 min-w-[260px] max-w-xl border border-[#D0C9BC] focus-within:border-[#C9A84C] transition-colors bg-white">
            <span className="px-4 flex items-center text-[#CCC]">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </span>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search model, reference, material, strap, dial, caliber…"
              className="flex-1 bg-transparent py-3 text-sm placeholder-[#CCC] outline-none text-[#1A1A1A]" />
            {search && <button onClick={() => setSearch('')} className="px-4 text-[#CCC] hover:text-[#1A1A1A]" aria-label="Clear search">✕</button>}
          </div>
          <select value={type} onChange={e => { setType(e.target.value); setPage(0) }} className={SEL} aria-label="Type">
            <option value="">All types</option>
            {lists.type.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
          </select>
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(0) }} className={SEL} aria-label="Status">
            <option value="">All statuses</option>
            {lists.productie_status.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
          </select>
          <label className="flex items-center gap-2 px-3 border border-[#D0C9BC] bg-white text-xs text-[#555] cursor-pointer">
            <input type="checkbox" checked={noPhoto} onChange={e => { setNoPhoto(e.target.checked); setPage(0) }} /> Without photo
          </label>
          <label className="flex items-center gap-2 px-3 border border-[#D0C9BC] bg-white text-xs text-[#555] cursor-pointer">
            <input type="checkbox" checked={noText} onChange={e => { setNoText(e.target.checked); setPage(0) }} /> Without description
          </label>
          <label className="flex items-center gap-2 px-3 border border-[#D0C9BC] bg-white text-xs text-[#555] cursor-pointer">
            <input type="checkbox" checked={noCaliber} onChange={e => { setNoCaliber(e.target.checked); setPage(0) }} /> Without caliber
          </label>
          <label className="flex items-center gap-2 px-3 border border-[#D0C9BC] bg-white text-xs text-[#555] cursor-pointer">
            <input type="checkbox" checked={noRef} onChange={e => { setNoRef(e.target.checked); setPage(0) }} /> Without reference
          </label>
          <label className="flex items-center gap-2 px-3 border border-[#D0C9BC] bg-white text-xs text-[#555] cursor-pointer">
            <input type="checkbox" checked={noYear} onChange={e => { setNoYear(e.target.checked); setPage(0) }} /> Without year
          </label>
          <select value={sort} onChange={e => { setSort(e.target.value as 'new' | 'old' | 'name'); setPage(0) }} className={SEL} aria-label="Sort">
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
            <option value="name">Name A–Z</option>
          </select>
          {filtered && <button onClick={reset} className="text-[10px] tracking-[0.2em] uppercase text-[#C9A84C] px-2">Reset</button>}
        </div>
        <p className="text-[11px] text-[#AAA] mb-4">
          {loading ? 'Loading…' : filtered ? `${total} of ${counts?.all ?? '…'} watches match` : `${total} watches`}
        </p>
        {error && <p className="text-sm text-red-500 mb-4">Could not load watches: {error}</p>}

        {/* TABLE */}
        <div className="bg-white rounded-xl border border-[#E8E2D9] overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b border-[#E8E2D9]">
                {COLS.map((h, i) => <th key={i} className="px-4 py-4 text-left text-[9px] tracking-[0.2em] uppercase text-[#AAA]">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="border-b border-[#F0EDE8]">
                      {COLS.map((_, j) => <td key={j} className="px-4 py-4"><div className="h-3 bg-[#F0EDE8] rounded animate-pulse w-3/4" /></td>)}
                    </tr>
                  ))
                : rows.length === 0
                  ? <tr><td colSpan={COLS.length} className="px-4 py-10 text-center text-sm text-[#AAA]">No watches found.</td></tr>
                  : rows.map((w, i) => (
                    <tr key={w.id} className={`border-b border-[#F0EDE8] hover:bg-[#FAFAF8] transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-[#FDFCFB]'}`}>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#AAA]">{w.id}</td>
                      <td className="px-4 py-3 font-serif text-sm text-[#1A1A1A]">{w.modelnaam || '—'}</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#C9A84C] whitespace-nowrap">{w.model_id || '—'}</td>
                      <td className="px-4 py-3 text-[11px] text-[#888]">{w.type?.replace('RoyalOak ', '') || '—'}</td>
                      <td className="px-4 py-3 text-[11px] text-[#888]">{w.type_uurwerk || '—'}</td>
                      <td className="px-4 py-3 text-[11px] text-[#888]">{w.jaar_geintroduceerd || '—'}</td>
                      <td className="px-4 py-3 text-[11px] text-[#888]">{w.productie_status || '—'}</td>
                      <td className="px-4 py-3">{w.image ? <span className="text-[10px] text-green-500">✓</span> : <span title="Without a photo this watch is hidden in the public database list (only visible with 'Show no-image')" className="text-[10px] text-amber-600 whitespace-nowrap">no photo · hidden on site</span>}</td>
                      <td className="px-4 py-3">{w.description ? <span className="text-[10px] text-green-500">✓</span> : <span className="text-[10px] text-[#DDD]">—</span>}</td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/watch/${w.id}/edit`} className="text-[10px] tracking-[0.15em] uppercase text-[#C9A84C] hover:text-[#B8973B] transition-colors">Edit →</Link>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>

        {total > PAGE_SIZE && (
          <div className="flex justify-center gap-3 mt-8">
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
              className="text-[10px] tracking-[0.2em] uppercase px-6 py-3 border border-[#D0C9BC] text-[#888] hover:border-[#C9A84C] hover:text-[#C9A84C] disabled:opacity-30 transition-all bg-white rounded-sm">← Prev</button>
            <span className="text-[10px] px-6 py-3 text-[#AAA] font-mono bg-white border border-[#E8E2D9] rounded-sm">{page + 1} / {pages}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={(page + 1) * PAGE_SIZE >= total}
              className="text-[10px] tracking-[0.2em] uppercase px-6 py-3 border border-[#D0C9BC] text-[#888] hover:border-[#C9A84C] hover:text-[#C9A84C] disabled:opacity-30 transition-all bg-white rounded-sm">Next →</button>
          </div>
        )}
      </div>
    </main>
  )
}
