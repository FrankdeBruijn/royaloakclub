import Link from 'next/link'
import WatchImage, { NoImagePlaceholder } from './WatchImage'
import type { SearchWatch } from './types'

const typeLabel = (t: string | null) => t?.replace('RoyalOak ', '') || '—'

export default function WatchCard({ w }: { w: SearchWatch }) {
  return (
    <Link href={`/watch/${w.id}`} className="group bg-white rounded-xl overflow-hidden hover:shadow-lg hover:shadow-black/8 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#C9A84C]">
      <div className="aspect-square bg-[#F8F6F2] flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#C9A84C]/0 group-hover:bg-[#C9A84C]/3 transition-colors" />
        {w.photos.length > 0
          ? <WatchImage srcs={w.photos} alt={w.name || 'Royal Oak'} className="group-hover:scale-105 transition-transform duration-500" />
          : <NoImagePlaceholder />}
      </div>
      <div className="p-5">
        <div className="flex justify-between items-start mb-1">
          <h3 className="font-serif text-sm leading-tight text-[#1A1A1A] min-w-0 line-clamp-2">{w.name || '—'}</h3>
          <span className="text-[8px] tracking-[0.1em] uppercase px-1.5 py-0.5 bg-[#F0EDE8] text-[#999] rounded-sm ml-2 flex-shrink-0">{typeLabel(w.type)}</span>
        </div>
        <p className="font-mono text-[10px] text-[#C9A84C] mb-3 break-all">{w.model_id || '—'}</p>
        <div className="flex flex-col gap-0.5 text-[10px] text-[#BBB] border-t border-[#F0EDE8] pt-3 md:flex-row md:justify-between">
          <span>{w.jaar_geintroduceerd ? `Year: ${w.jaar_geintroduceerd}` : '—'}</span>
          <span>{w.diameter_kast ? `${w.diameter_kast}mm` : ''}</span>
        </div>
        {w.limited_edition ? (
          <div className="mt-2">
            <span className="text-[9px] tracking-[0.15em] uppercase px-2 py-1 bg-[#1A1A1A] text-[#C9A84C] rounded-sm">Limited — {w.limited_edition.toLocaleString()} pieces</span>
          </div>
        ) : null}
      </div>
    </Link>
  )
}
