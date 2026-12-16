import Link from 'next/link'
import Nav from '@/components/Nav'
import Prose from './Prose'
import SiteFooter from './SiteFooter'
import { getPage } from './pages'

// Gedeelde weergave van een gewone tekstpagina uit de `pages`-tabel.
export default async function CmsPage({ slug, label, children }: { slug: string; label: string; children?: React.ReactNode }) {
  const page = await getPage(slug)
  return (
    <main className="min-h-screen bg-[#F8F6F2] text-[#1A1A1A]">
      <Nav sticky />
      <div className="px-6 md:px-10 py-16 max-w-3xl mx-auto">
        <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">{label}</p>
        <h1 className="font-serif text-3xl md:text-5xl font-light mb-12">{page.title}</h1>
        <Prose html={page.body} />
        {children}
        <div className="mt-16 pt-8 border-t border-[#E8E2D9]">
          <Link href="/database" className="inline-flex items-center gap-3 text-[11px] tracking-[0.2em] uppercase text-[#C9A84C] hover:text-[#B8973B] transition-colors">
            Browse the Archive →
          </Link>
        </div>
      </div>
      <SiteFooter />
    </main>
  )
}
