import Link from 'next/link'
import WatchImage, { NoImagePlaceholder } from './WatchImage'
import type { SearchWatch } from './types'

export default function WatchRow({ w }: { w: SearchWatch }) {
  return (
    <Link href={`/watch/${w.id}`} className="group flex items-center gap-4 bg-white rounded-xl p-3 pr-5 hover:shadow-lg hover:shadow-black/8 transition-all focus-visible:outline-2 focus-visible:outline-[#C9A84C]">
      <div className="w-20 h-20 flex-shrink-0 bg-[#F8F6F2] rounded-lg flex items-center justify-center p-2 overflow-hidden">
        {w.photos.length > 0 ? <WatchImage srcs={w.photos} alt={w.name || 'Royal Oak'} size={80} className="max-h-full w-auto" /> : <NoImagePlaceholder className="w-10 h-10" />}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-serif text-base leading-tight text-[#1A1A1A] truncate">{w.name || '—'}</h3>
        <p className="font-mono text-[10px] text-[#C9A84C] break-all">{w.model_id || '—'}</p>
        <p className="text-[10px] text-[#AAA] mt-1 sm:hidden">{[w.type, w.jaar_geintroduceerd].filter(Boolean).join(' · ')}</p>
      </div>
      <dl className="hidden sm:grid grid-cols-4 gap-x-6 text-[11px] text-[#888] flex-shrink-0 text-right">
        <div><dt className="sr-only">Type</dt><dd className="text-[10px] tracking-[0.1em] uppercase">{w.type?.replace('RoyalOak ', '') || '—'}</dd></div>
        <div><dt className="sr-only">Year</dt><dd>{w.jaar_geintroduceerd || '—'}</dd></div>
        <div><dt className="sr-only">Diameter</dt><dd>{w.diameter_kast ? `${w.diameter_kast}mm` : ''}</dd></div>
        <div><dt className="sr-only">Price</dt><dd className="font-mono">{w.prijs_euro || ''}</dd></div>
      </dl>
    </Link>
  )
}
