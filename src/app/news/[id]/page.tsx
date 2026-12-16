import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import Nav from '@/components/Nav'
import Prose from '@/components/content/Prose'
import SiteFooter from '@/components/content/SiteFooter'
import { excerpt, formatDate } from '@/components/content/pages'
import { supabase } from '@/lib/supabase'
import type { NewsItem } from '@/lib/supabase'
import { fileUrl } from '@/lib/format'

export const revalidate = 60

async function getItem(idParam: string): Promise<NewsItem | null> {
  const id = Number(idParam)
  if (!Number.isInteger(id) || id < 1) return null
  const { data } = await supabase.from('news').select('*').eq('id', id).eq('published', true).maybeSingle()
  return (data as NewsItem | null)
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const item = await getItem((await params).id)
  if (!item) return { title: 'News — Royal Oak Club' }
  return {
    title: `${item.title} — Royal Oak Club`,
    description: excerpt(item.body, 160),
    openGraph: item.image ? { images: [fileUrl(item.image)] } : undefined,
  }
}

export default async function NewsDetail({ params }: { params: Promise<{ id: string }> }) {
  const item = await getItem((await params).id)
  if (!item) notFound()

  const [{ data: older }, { data: newer }] = await Promise.all([
    supabase.from('news').select('id,title').eq('published', true).lt('published_at', item.published_at).order('published_at', { ascending: false }).limit(1),
    supabase.from('news').select('id,title').eq('published', true).gt('published_at', item.published_at).order('published_at', { ascending: true }).limit(1),
  ])
  const prev = older?.[0], next = newer?.[0]

  return (
    <main className="min-h-screen bg-[#F8F6F2] text-[#1A1A1A]">
      <Nav sticky />
      <article className="px-6 md:px-10 py-16 max-w-3xl mx-auto">
        <Link href="/news" className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] hover:text-[#B8973B] transition-colors">← News</Link>
        <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mt-8 mb-2">{formatDate(item.published_at)}</p>
        <h1 className="font-serif text-3xl md:text-5xl font-light mb-10 break-words">{item.title}</h1>
        {item.image && (
          <div className="relative aspect-[16/10] mb-10 bg-[#F0EDE8] rounded-xl overflow-hidden">
            <Image src={fileUrl(item.image)} alt={item.title} fill sizes="768px" unoptimized className="object-cover" priority />
          </div>
        )}
        <Prose html={item.body} />

        <div className="mt-16 pt-8 border-t border-[#E8E2D9] grid grid-cols-2 gap-6 text-sm">
          <div>
            {prev && (
              <Link href={`/news/${prev.id}`} className="group block">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#AAA]">← Older</span>
                <span className="block font-serif text-lg text-[#1A1A1A] group-hover:text-[#C9A84C] transition-colors break-words">{prev.title}</span>
              </Link>
            )}
          </div>
          <div className="text-right">
            {next && (
              <Link href={`/news/${next.id}`} className="group block">
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#AAA]">Newer →</span>
                <span className="block font-serif text-lg text-[#1A1A1A] group-hover:text-[#C9A84C] transition-colors break-words">{next.title}</span>
              </Link>
            )}
          </div>
        </div>
      </article>
      <SiteFooter />
    </main>
  )
}
