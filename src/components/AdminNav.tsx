"use client"

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'

const items = [
  { href: '/admin', label: 'Watches' },
  { href: '/admin/submissions', label: 'Submissions' },
  { href: '/admin/duplicates', label: 'Duplicates' },
  { href: '/admin/lookups', label: 'Lists' },
  { href: '/admin/calibers', label: 'Calibers' },
  { href: '/admin/pages', label: 'Pages' },
  { href: '/admin/news', label: 'News' },
  { href: '/admin/feedback', label: 'Feedback' },
]

// Gedeelde admin-balk: één plek voor alle beheerschermen.
export default function AdminNav({ email }: { email?: string | null }) {
  const path = usePathname()
  const router = useRouter()
  async function signOut() {
    await createClient().auth.signOut()
    router.push('/login')
  }
  const active = (href: string) => href === '/admin' ? path === '/admin' || path.startsWith('/admin/watch') : path.startsWith(href)
  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#E8E2D9]">
      <div className="px-6 md:px-10 py-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/" className="font-serif text-xl tracking-[0.15em] text-[#1A1A1A]">ROYAL OAK CLUB</Link>
        <span className="text-[10px] tracking-[0.2em] uppercase px-3 py-1 bg-[#C9A84C]/10 text-[#C9A84C] rounded-sm">Admin</span>
        <div className="flex flex-wrap gap-x-5 gap-y-1 md:ml-4">
          {items.map(i => (
            <Link key={i.href} href={i.href}
              className={`text-[11px] tracking-[0.18em] uppercase transition-colors ${active(i.href) ? 'text-[#C9A84C]' : 'text-[#888] hover:text-[#C9A84C]'}`}>{i.label}</Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-5">
          {email && <span className="text-[11px] text-[#AAA] hidden md:inline">{email}</span>}
          <button onClick={signOut} className="text-[10px] tracking-[0.2em] uppercase text-[#888] hover:text-red-500 transition-colors">Sign out</button>
        </div>
      </div>
    </nav>
  )
}
