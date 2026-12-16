"use client"

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase-browser'
import { fileUrl } from '@/lib/format'
import type { WatchFile } from '@/lib/supabase'

export type PendingFile = { file: File; title: string }

const safeName = (n: string) => n.replace(/[^A-Za-z0-9._-]+/g, '_')

// Uploadt één bijlage naar bucket watch-files en maakt de rij in watch_files. Geeft een foutmelding of null.
export async function uploadWatchFile(watchId: number, file: File, title: string): Promise<string | null> {
  const supabase = createClient()
  const path = `w${watchId}_${Date.now()}_${safeName(file.name)}`
  const up = await supabase.storage.from('watch-files').upload(path, file, { upsert: false, contentType: file.type || undefined })
  if (up.error) return `${file.name}: ${up.error.message}`
  const ins = await supabase.from('watch_files').insert({ watch_id: watchId, filename: path, title: title || file.name }).select('id')
  if (ins.error || !ins.data?.length) {
    await supabase.storage.from('watch-files').remove([path])
    return `${file.name}: ${ins.error ? ins.error.message : 'Not saved — are you logged in as an admin?'}`
  }
  return null
}

const BTN = 'text-[10px] tracking-[0.15em] uppercase'

export default function WatchFiles({ watchId, pending, onPendingChange }: {
  watchId: number | null
  pending: PendingFile[]
  onPendingChange: (p: PendingFile[]) => void
}) {
  const supabase = createClient()
  const [files, setFiles] = useState<WatchFile[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    if (watchId == null) return
    const { data, error } = await createClient().from('watch_files').select('*').eq('watch_id', watchId).order('id')
    if (error) setError(error.message)
    else setFiles((data || []) as WatchFile[])
  }, [watchId])
  useEffect(() => {
    let alive = true
    Promise.resolve().then(() => { if (alive) load() })
    return () => { alive = false }
  }, [load])

  async function onPick(list: FileList | null) {
    if (!list) return
    const picked = Array.from(list)
    if (input.current) input.current.value = ''
    setError('')
    if (watchId == null) {
      onPendingChange([...pending, ...picked.map(file => ({ file, title: file.name }))])
      return
    }
    setBusy(true)
    const errs: string[] = []
    for (const f of picked) {
      const e = await uploadWatchFile(watchId, f, f.name)
      if (e) errs.push(e)
    }
    if (errs.length) setError(errs.join(' · '))
    await load()
    setBusy(false)
  }

  async function saveTitle(f: WatchFile, title: string) {
    if (title === (f.title ?? '')) return
    const { data, error } = await supabase.from('watch_files').update({ title }).eq('id', f.id).select('id')
    if (error) setError(error.message)
    else if (!data?.length) setError('Not saved — are you logged in as an admin?')
    else setFiles(prev => prev.map(x => x.id === f.id ? { ...x, title } : x))
  }

  async function remove(f: WatchFile) {
    setError('')
    const rm = await supabase.storage.from('watch-files').remove([f.filename])
    if (rm.error) { setError(rm.error.message); return }
    const del = await supabase.from('watch_files').delete().eq('id', f.id).select('id')
    if (del.error) setError(del.error.message)
    else if (!del.data?.length) setError('Not deleted — are you logged in as an admin?')
    else setFiles(prev => prev.filter(x => x.id !== f.id))
  }

  const rowInput = 'flex-1 min-w-0 px-2 py-1.5 border border-[#E8E2D9] focus:border-[#C9A84C] outline-none bg-[#FAFAF8] text-xs'

  return (
    <div className="bg-white rounded-xl border border-[#E8E2D9] p-6">
      <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-3">Downloads ({watchId == null ? pending.length : files.length})</p>
      <ul className="flex flex-col gap-2 mb-3">
        {files.map(f => (
          <li key={f.id} className="flex items-center gap-2">
            <a href={fileUrl(f.filename)} target="_blank" rel="noreferrer" className="text-[#C9A84C] text-xs shrink-0" title={f.filename}>↗</a>
            <input defaultValue={f.title ?? ''} onBlur={e => saveTitle(f, e.target.value)} className={rowInput} aria-label="Title" />
            <button type="button" onClick={() => remove(f)} className={`${BTN} text-red-400 hover:text-red-600`}>Delete</button>
          </li>
        ))}
        {pending.map((p, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="text-[9px] text-[#AAA] shrink-0">new</span>
            <input value={p.title} onChange={e => onPendingChange(pending.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} className={rowInput} aria-label="Title" />
            <button type="button" onClick={() => onPendingChange(pending.filter((_, j) => j !== i))} className={`${BTN} text-red-400 hover:text-red-600`}>Remove</button>
          </li>
        ))}
      </ul>
      {error && <p className="text-[11px] text-red-500 mb-2">{error}</p>}
      <input ref={input} type="file" multiple className="hidden" onChange={e => onPick(e.target.files)} />
      <button type="button" onClick={() => input.current?.click()} disabled={busy}
        className="w-full py-2.5 border border-dashed border-[#E8E2D9] text-[10px] tracking-[0.2em] uppercase text-[#AAA] hover:border-[#C9A84C] hover:text-[#C9A84C] transition-colors disabled:opacity-50">
        {busy ? 'Uploading...' : '+ Add download'}
      </button>
      {watchId == null && <p className="text-[9px] text-[#BBB] mt-2">Files are uploaded when the watch is saved.</p>}
    </div>
  )
}
