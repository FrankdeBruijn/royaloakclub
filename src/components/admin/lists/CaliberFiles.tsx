"use client"

import { useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { fileUrl } from '@/lib/format'
import { btnDanger, btnGhost, btnGold, inputCls } from './ui'

export type CaliberFile = { id: number; caliber: string; kind: 'image' | 'download'; filename: string; title: string | null }

// Bestanden van één uurwerk: foto's (kind image) of downloads (kind download).
export default function CaliberFiles({ supabase, caliber, kind, files, onChanged, onError }: {
  supabase: SupabaseClient; caliber: string; kind: 'image' | 'download'
  files: CaliberFile[]; onChanged: () => void; onError: (m: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [title, setTitle] = useState('')

  async function upload(list: FileList | null) {
    if (!list?.length) return
    setBusy(true)
    for (const f of Array.from(list)) {
      const safe = f.name.replace(/[^A-Za-z0-9._-]+/g, '_')
      const path = `caliber_${Date.now()}_${safe}`
      const { error } = await supabase.storage.from('watch-files').upload(path, f, { contentType: f.type || undefined })
      if (error) { onError(`Upload of ${f.name} failed: ${error.message}`); continue }
      const { data: ins, error: e2 } = await supabase.from('caliber_files').insert({ caliber, kind, filename: path, title: f.name }).select('id')
      if (e2 || !ins?.length) {
        await supabase.storage.from('watch-files').remove([path])
        onError(`Saving ${f.name} failed: ${e2 ? e2.message : 'Not saved — are you logged in as an admin?'}`)
      }
    }
    if (input.current) input.current.value = ''
    setBusy(false); onChanged()
  }

  async function rename(f: CaliberFile) {
    setBusy(true)
    const { data, error } = await supabase.from('caliber_files').update({ title: title.trim() || null }).eq('id', f.id).select('id')
    setBusy(false)
    if (error) onError(error.message)
    else if (!data?.length) onError('Not saved — are you logged in as an admin?')
    else { setEditId(null); onChanged() }
  }

  async function remove(f: CaliberFile) {
    if (!confirm(`Delete "${f.title || f.filename}"?`)) return
    setBusy(true)
    const { data, error } = await supabase.from('caliber_files').delete().eq('id', f.id).select('id')
    if (error) { onError(error.message); setBusy(false); return }
    if (!data?.length) { onError('Not deleted — are you logged in as an admin?'); setBusy(false); return }
    // Bestand alleen uit opslag halen als geen andere rij ernaar verwijst
    const { count } = await supabase.from('caliber_files').select('id', { count: 'exact', head: true }).eq('filename', f.filename)
    if (!count) await supabase.storage.from('watch-files').remove([f.filename])
    setBusy(false); onChanged()
  }

  const isImg = (n: string) => /\.(jpe?g|png|gif|webp|avif)$/i.test(n)

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA]">{kind === 'image' ? 'Movement photos' : 'Downloads'} ({files.length})</p>
        <button onClick={() => input.current?.click()} disabled={busy} className={btnGold}>{busy ? '...' : 'Upload'}</button>
        <input ref={input} type="file" multiple hidden accept={kind === 'image' ? 'image/*' : undefined} onChange={e => upload(e.target.files)} />
      </div>
      {files.length === 0 ? <p className="text-xs text-[#CCC] py-2">None yet</p> : (
        <ul className={kind === 'image' ? 'grid grid-cols-2 sm:grid-cols-3 gap-3' : 'divide-y divide-[#F0EDE8]'}>
          {files.map(f => (
            <li key={f.id} className={kind === 'image' ? 'border border-[#E8E2D9] rounded-lg p-2' : 'py-2'}>
              {kind === 'image' && isImg(f.filename) && (
                <a href={fileUrl(f.filename)} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fileUrl(f.filename)} alt={f.title || f.filename} loading="lazy" className="w-full h-28 object-contain bg-[#F8F6F2] rounded mb-2" />
                </a>
              )}
              {editId === f.id ? (
                <form onSubmit={e => { e.preventDefault(); rename(f) }} className="flex flex-wrap gap-2">
                  <input autoFocus value={title} onChange={e => setTitle(e.target.value)} className={`${inputCls} flex-1 basis-32`} />
                  <button type="submit" disabled={busy} className={btnGold}>Save</button>
                  <button type="button" onClick={() => setEditId(null)} className={btnGhost}>Cancel</button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-x-2">
                  <a href={fileUrl(f.filename)} target="_blank" rel="noreferrer" className="text-xs text-[#1A1A1A] hover:text-[#C9A84C] break-all flex-1 min-w-0">{f.title || f.filename}</a>
                  <button onClick={() => { setEditId(f.id); setTitle(f.title ?? '') }} className={btnGhost}>Rename</button>
                  <button onClick={() => remove(f)} disabled={busy} className={btnDanger}>Delete</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
