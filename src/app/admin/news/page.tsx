"use client"

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import AdminNav from '@/components/AdminNav'
import RichText from '@/components/admin/RichText'
import { fileUrl } from '@/lib/format'
import type { NewsItem } from '@/lib/supabase'

type Draft = { id: number | null; title: string; body: string; image: string | null; published: boolean; date: string }

const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}
const emptyDraft = (): Draft => ({ id: null, title: '', body: '', image: null, published: true, date: toLocalInput(new Date().toISOString()) })

export default function AdminNewsPage() {
  const supabase = createClient()
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [authed, setAuthed] = useState(false)
  const [items, setItems] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('news').select('*').order('published_at', { ascending: false })
    if (error) setError(error.message)
    setItems((data || []) as NewsItem[])
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/login'); return }
      setEmail(user.email ?? null)
      setAuthed(true)
      load()
    })
  }, [supabase, router, load])

  function edit(n: NewsItem) {
    setError(''); setNotice('')
    setDraft({ id: n.id, title: n.title, body: n.body, image: n.image, published: n.published, date: toLocalInput(n.published_at) })
  }

  async function upload(file: File) {
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return }
    setUploading(true); setError('')
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '')
    const path = `news/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`
    const { error } = await supabase.storage.from('watch-files').upload(path, file, { contentType: file.type })
    setUploading(false)
    if (error) { setError(`Upload failed: ${error.message}`); return }
    setDraft(d => d && { ...d, image: path })
  }

  async function save() {
    if (!draft) return
    if (!draft.title.trim()) { setError('Title is required.'); return }
    const when = new Date(draft.date)
    if (isNaN(when.getTime())) { setError('Please enter a valid date.'); return }
    setSaving(true); setError(''); setNotice('')
    const row = { title: draft.title.trim(), body: draft.body, image: draft.image, published: draft.published, published_at: when.toISOString() }
    const q = draft.id === null
      ? supabase.from('news').insert(row).select('*')
      : supabase.from('news').update(row).eq('id', draft.id).select('*')
    const { data, error } = await q
    setSaving(false)
    if (error) { setError(error.message); return }
    if (!data?.length) { setError('Not saved — are you logged in as an admin?'); return }
    setNotice('Saved.')
    setDraft(d => d && { ...d, id: (data[0] as NewsItem).id })
    load()
  }

  async function remove(n: NewsItem) {
    if (!window.confirm(`Delete "${n.title}"? This cannot be undone.`)) return
    setError('')
    const { data, error } = await supabase.from('news').delete().eq('id', n.id).select('id')
    if (error) { setError(error.message); return }
    if (!data?.length) { setError('Not deleted — are you logged in as an admin?'); return }
    if (draft?.id === n.id) setDraft(null)
    load()
  }

  if (!authed) return <main className="min-h-screen bg-[#F8F6F2]" />

  const input = 'w-full border border-[#E8E2D9] px-4 py-3 text-sm focus:outline-none focus:border-[#C9A84C]'
  const label = 'text-[10px] tracking-[0.2em] uppercase text-[#AAA] block mb-1'

  return (
    <main className="min-h-screen bg-[#F8F6F2]">
      <AdminNav email={email} />
      <div className="px-6 md:px-10 py-10 max-w-5xl">
        <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">Admin</p>
        <div className="flex items-end justify-between gap-4 mb-8">
          <h1 className="font-serif text-4xl font-light">News</h1>
          <button onClick={() => { setError(''); setNotice(''); setDraft(emptyDraft()) }}
            className="px-6 py-3 bg-[#1A1A1A] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C9A84C] transition-colors">+ New item</button>
        </div>

        {error && <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-3">{error}</p>}

        {draft && (
          <div className="bg-white border border-[#E8E2D9] rounded-xl p-5 md:p-8 space-y-5 mb-10">
            <h2 className="font-serif text-2xl">{draft.id === null ? 'New news item' : 'Edit news item'}</h2>
            <div><label className={label}>Title</label>
              <input className={input} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></div>
            <div className="grid sm:grid-cols-2 gap-5">
              <div><label className={label}>Date</label>
                <input type="datetime-local" className={input} value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} /></div>
              <div><label className={label}>Status</label>
                <label className="flex items-center gap-3 py-3 text-sm cursor-pointer">
                  <input type="checkbox" checked={draft.published} onChange={e => setDraft({ ...draft, published: e.target.checked })} className="w-4 h-4 accent-[#C9A84C]" />
                  Published (visible on the site)
                </label></div>
            </div>
            <div>
              <label className={label}>Image</label>
              {draft.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileUrl(draft.image)} alt="" className="max-h-40 mb-3 border border-[#E8E2D9]" />
              )}
              <div className="flex flex-wrap items-center gap-4">
                <input type="file" accept="image/*" disabled={uploading} onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} className="text-sm max-w-full" />
                {uploading && <span className="text-sm text-[#888]">Uploading…</span>}
                {draft.image && <button onClick={() => setDraft({ ...draft, image: null })} className="text-[10px] tracking-[0.2em] uppercase text-[#888] hover:text-red-500">Remove image</button>}
              </div>
            </div>
            <div><label className={label}>Text</label>
              <RichText key={draft.id ?? 'new'} value={draft.body} onChange={body => setDraft(d => d && { ...d, body })} placeholder="News text…" /></div>
            <div className="flex flex-wrap items-center gap-4">
              <button onClick={save} disabled={saving || uploading}
                className="px-8 py-3 bg-[#1A1A1A] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C9A84C] transition-colors disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>
              <button onClick={() => setDraft(null)} className="text-[11px] tracking-[0.2em] uppercase text-[#888] hover:text-[#C9A84C]">Close</button>
              {draft.id !== null && <Link href={`/news/${draft.id}`} target="_blank" className="text-[11px] tracking-[0.2em] uppercase text-[#C9A84C]">Preview ↗</Link>}
              {notice && <span className="text-sm text-green-700">{notice}</span>}
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-20 flex justify-center"><div className="w-8 h-8 border-2 border-[#C9A84C] border-t-transparent rounded-full animate-spin" /></div>
        ) : items.length === 0 ? (
          <p className="text-center py-20 font-serif text-2xl text-[#CCC]">No news items yet</p>
        ) : (
          <div className="space-y-3">
            {items.map(n => (
              <div key={n.id} className="bg-white border border-[#E8E2D9] rounded-xl p-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                <span className={`text-[10px] tracking-[0.2em] uppercase px-2 py-1 rounded ${n.published ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-600'}`}>{n.published ? 'Published' : 'Draft'}</span>
                <span className="text-[11px] text-[#AAA]">{new Date(n.published_at).toLocaleDateString('en-GB')}</span>
                <span className="font-serif text-lg flex-1 min-w-[10rem] break-words">{n.title}</span>
                <div className="flex gap-4">
                  <button onClick={() => edit(n)} className="text-[10px] tracking-[0.2em] uppercase text-[#C9A84C] hover:text-[#B8973B]">Edit</button>
                  <button onClick={() => remove(n)} className="text-[10px] tracking-[0.2em] uppercase text-[#888] hover:text-red-500">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
