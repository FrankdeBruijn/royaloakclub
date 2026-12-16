"use client"

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import AdminNav from '@/components/AdminNav'
import RichText from '@/components/admin/RichText'
import { DEFAULT_PAGES, PAGE_SLUGS } from '@/components/content/pages'
import type { Page } from '@/lib/supabase'

const PUBLIC_PATH: Record<string, string> = { home: '/', contact: '/contact', history: '/history', collectors: '/collectors' }

export default function AdminPagesPage() {
  const supabase = createClient()
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [authed, setAuthed] = useState(false)
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('pages').select('*').order('slug')
    if (error) setError(error.message)
    setPages((data || []) as Page[])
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

  function select(p: Page) {
    setSelected(p.slug); setTitle(p.title); setBody(p.body); setError(''); setNotice('')
  }

  async function save() {
    if (!selected) return
    if (!title.trim()) { setError('Title is required.'); return }
    setSaving(true); setError(''); setNotice('')
    // .select() zodat een door RLS geweigerde update niet stil als "gelukt" oogt
    const { data, error } = await supabase.from('pages')
      .update({ title: title.trim(), body, updated_at: new Date().toISOString() })
      .eq('slug', selected).select('slug')
    setSaving(false)
    if (error) { setError(error.message); return }
    if (!data?.length) { setError('Not saved — are you logged in as an admin? (or the page no longer exists)'); return }
    setNotice('Saved.')
    load()
  }

  async function createDefault(slug: string) {
    setError(''); setNotice('')
    const d = DEFAULT_PAGES[slug]
    const { data, error } = await supabase.from('pages').insert({ slug, title: d.title, body: d.body }).select('*')
    if (error) { setError(error.message); return }
    if (!data?.length) { setError('Not saved — are you logged in as an admin?'); return }
    await load()
    if (data?.[0]) select(data[0] as Page)
  }

  const missing = PAGE_SLUGS.filter(s => !pages.some(p => p.slug === s))
  const current = pages.find(p => p.slug === selected)

  if (!authed) return <main className="min-h-screen bg-[#F8F6F2]" />

  return (
    <main className="min-h-screen bg-[#F8F6F2]">
      <AdminNav email={email} />
      <div className="px-6 md:px-10 py-10 max-w-5xl">
        <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">Admin</p>
        <h1 className="font-serif text-4xl font-light mb-8">Pages</h1>

        {error && <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 px-4 py-3">{error}</p>}

        {loading ? (
          <div className="py-20 flex justify-center"><div className="w-8 h-8 border-2 border-[#C9A84C] border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="grid md:grid-cols-[220px_1fr] gap-8">
            <div className="space-y-2">
              {pages.map(p => (
                <button key={p.slug} onClick={() => select(p)}
                  className={`w-full text-left px-4 py-3 border bg-white transition-colors ${selected === p.slug ? 'border-[#C9A84C]' : 'border-[#E8E2D9] hover:border-[#C9A84C]'}`}>
                  <span className="block font-serif text-lg">{p.title}</span>
                  <span className="block text-[10px] tracking-[0.15em] uppercase text-[#AAA]">{p.slug}</span>
                </button>
              ))}
              {missing.map(slug => (
                <div key={slug} className="px-4 py-3 border border-dashed border-[#D0C9BC] bg-white/50">
                  <span className="block text-[10px] tracking-[0.15em] uppercase text-[#AAA] mb-2">{slug} — missing</span>
                  <button onClick={() => createDefault(slug)} className="text-[10px] tracking-[0.2em] uppercase text-[#C9A84C] hover:text-[#B8973B]">+ Create default page</button>
                </div>
              ))}
            </div>

            <div>
              {!current ? (
                <p className="text-[#AAA] py-10">Select a page to edit.</p>
              ) : (
                <div className="bg-white border border-[#E8E2D9] rounded-xl p-5 md:p-8 space-y-5">
                  <div>
                    <label className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] block mb-1">Slug</label>
                    <input value={current.slug} disabled className="w-full border border-[#E8E2D9] bg-[#F8F6F2] px-4 py-3 text-sm text-[#888]" />
                  </div>
                  <div>
                    <label className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] block mb-1">Title</label>
                    <input value={title} onChange={e => setTitle(e.target.value)} className="w-full border border-[#E8E2D9] px-4 py-3 text-sm focus:outline-none focus:border-[#C9A84C]" />
                  </div>
                  <div>
                    <label className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] block mb-1">Text</label>
                    <RichText key={current.slug} value={body} onChange={setBody} placeholder="Page text…" />
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <button onClick={save} disabled={saving}
                      className="px-8 py-3 bg-[#1A1A1A] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#C9A84C] transition-colors disabled:opacity-50">
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    {PUBLIC_PATH[current.slug] && (
                      <Link href={PUBLIC_PATH[current.slug]} target="_blank" className="text-[11px] tracking-[0.2em] uppercase text-[#C9A84C] hover:text-[#B8973B]">Preview ↗</Link>
                    )}
                    {notice && <span className="text-sm text-green-700">{notice}</span>}
                  </div>
                  <p className="text-[11px] text-[#AAA]">The public site refreshes within a minute after saving.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
