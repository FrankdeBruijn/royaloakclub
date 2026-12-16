import Link from 'next/link'
import Image from 'next/image'
import Nav from '@/components/Nav'
import SiteFooter from './SiteFooter'
import { supabase } from '@/lib/supabase'
import type { NewsItem } from '@/lib/supabase'
import { fileUrl } from '@/lib/format'
import { excerpt, formatDate } from './pages'

export const NEWS_PAGE_SIZE = 12

export async function getNewsPage(page: number) {
  const from = (page - 1) * NEWS_PAGE_SIZE
  const { data, count } = await supabase
    .from('news')
    .select('id,title,body,image,published,published_at', { count: 'exact' })
    .eq('published', true)
    .order('published_at', { ascending: false })
    .range(from, from + NEWS_PAGE_SIZE - 1)
  return { items: (data || []) as NewsItem[], total: count || 0 }
}

export function NewsCard({ n }: { n: NewsItem }) {
  return (
    <Link href={`/news/${n.id}`} className="group bg-white rounded-xl overflow-hidden border border-[#E8E2D9] hover:shadow-xl hover:shadow-black/8 transition-all duration-300 flex flex-col">
      {n.image && (
        <div className="relative aspect-[16/10] bg-[#F0EDE8] overflow-hidden">
          <Image src={fileUrl(n.image)} alt={n.title} fill sizes="(min-width: 768px) 33vw, 100vw" unoptimized
            className="object-cover group-hover:scale-105 transition-transform duration-500" />
        </div>
      )}
      <div className="p-6 flex flex-col flex-1">
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#C9A84C] mb-2">{formatDate(n.published_at)}</p>
        <h3 className="font-serif text-xl text-[#1A1A1A] mb-3 break-words">{n.title}</h3>
        <p className="text-sm text-[#666] leading-relaxed mb-4">{excerpt(n.body)}</p>
        <span className="mt-auto text-[10px] tracking-[0.2em] uppercase text-[#C9A84C]">Read more →</span>
      </div>
    </Link>
  )
}

export default async function NewsList({ page }: { page: number }) {
  const { items, total } = await getNewsPage(page)
  const pages = Math.max(1, Math.ceil(total / NEWS_PAGE_SIZE))
  const href = (p: number) => (p <= 1 ? '/news' : `/news/page/${p}`)
  const btn = 'text-[11px] tracking-[0.2em] uppercase px-5 py-3 border border-[#D0C9BC] text-[#666] hover:border-[#C9A84C] hover:text-[#C9A84C] transition-colors'
  return (
    <main className="min-h-screen bg-[#F8F6F2] text-[#1A1A1A]">
      <Nav sticky />
      <div className="px-6 md:px-10 py-16 max-w-6xl mx-auto">
        <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">Latest</p>
        <h1 className="font-serif text-3xl md:text-5xl font-light mb-12">News</h1>
        {items.length === 0 ? (
          <p className="text-[#888]">No news yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map(n => <NewsCard key={n.id} n={n} />)}
          </div>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between gap-4 mt-12">
            {page > 1 ? <Link href={href(page - 1)} className={btn}>← Newer</Link> : <span />}
            <span className="text-[11px] text-[#AAA]">Page {page} of {pages}</span>
            {page < pages ? <Link href={href(page + 1)} className={btn}>Older →</Link> : <span />}
          </div>
        )}
      </div>
      <SiteFooter />
    </main>
  )
}
