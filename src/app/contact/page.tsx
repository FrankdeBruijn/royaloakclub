import type { Metadata } from 'next'
import Link from 'next/link'
import Nav from '@/components/Nav'
import Prose from '@/components/content/Prose'
import SiteFooter from '@/components/content/SiteFooter'
import ContactForm from '@/components/content/ContactForm'
import { getPage } from '@/components/content/pages'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPage('contact')
  return { title: `${p.title} — Royal Oak Club`, description: 'Contact the Royal Oak Club: feedback, corrections and additions to the database.' }
}

export default async function ContactPage() {
  const page = await getPage('contact')
  return (
    <main className="min-h-screen bg-[#F8F6F2] text-[#1A1A1A]">
      <Nav sticky />

      <div className="px-6 md:px-10 py-16 max-w-3xl mx-auto">
        <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">Get in Touch</p>
        <h1 className="font-serif text-3xl md:text-5xl font-light mb-12">{page.title}</h1>

        <div className="bg-white rounded-xl border border-[#E8E2D9] p-6 md:p-10 space-y-8">
          <div>
            <Prose html={page.body} />
            <a href="mailto:info@royaloakclub.com" className="font-serif text-2xl text-[#C9A84C] hover:text-[#B8973B] transition-colors break-all">
              info@royaloakclub.com
            </a>
          </div>

          <div className="pt-6 border-t border-[#E8E2D9]">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-4">Or send us a message</p>
            <ContactForm />
          </div>

          <div className="pt-6 border-t border-[#E8E2D9]">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-4">Or submit a watch directly</p>
            <Link href="/submit" className="inline-flex items-center gap-3 px-6 py-3 border border-[#C9A84C] text-[#C9A84C] text-[11px] tracking-[0.2em] uppercase hover:bg-[#C9A84C] hover:text-white transition-colors">
              Submit a Watch →
            </Link>
          </div>
        </div>
      </div>

      <SiteFooter />
    </main>
  )
}
