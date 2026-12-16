import Link from 'next/link'
import Image from 'next/image'
import { imageUrl } from '@/lib/format'

export type RelatedWatch = { id: number; model_id: string | null; image: string | null }

export function WatchPager({ prev, next, modelName }: { prev: RelatedWatch | null; next: RelatedWatch | null; modelName: string }) {
  if (!prev && !next) return null
  const cls = 'text-[11px] tracking-[0.15em] uppercase text-[#888] hover:text-[#C9A84C] transition-colors min-w-0'
  return (
    <nav aria-label={`More ${modelName}`} className="mt-8 flex justify-between gap-4 border-t border-[#E8E2D9] pt-6">
      {prev ? (
        <Link href={`/watch/${prev.id}`} className={cls} rel="prev">
          <span aria-hidden>← </span>Previous
          <span className="block font-mono normal-case tracking-wide text-[#C9A84C] break-all mt-1">{prev.model_id}</span>
        </Link>
      ) : <span />}
      {next ? (
        <Link href={`/watch/${next.id}`} className={`${cls} text-right`} rel="next">
          Next<span aria-hidden> →</span>
          <span className="block font-mono normal-case tracking-wide text-[#C9A84C] break-all mt-1">{next.model_id}</span>
        </Link>
      ) : <span />}
    </nav>
  )
}

export default function RelatedWatches({ watches, modelName }: { watches: RelatedWatch[]; modelName: string }) {
  if (watches.length === 0) return null
  return (
    <section aria-labelledby="related-heading" className="px-6 md:px-10 pb-8 max-w-6xl">
      <div className="flex items-center gap-3 mb-6">
        <span className="block w-4 h-px bg-[#C9A84C]" aria-hidden />
        <h2 id="related-heading" className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C]">More {modelName}</h2>
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {watches.map(w => (
          <li key={w.id}>
            <Link href={`/watch/${w.id}`} className="block bg-white rounded-xl border border-[#E8E2D9] hover:border-[#C9A84C] transition-colors p-3 h-full">
              <div className="aspect-square flex items-center justify-center">
                {w.image && (
                  <Image src={imageUrl(w.image)} alt={`${modelName} ${w.model_id ?? ''}`} width={240} height={240} unoptimized loading="lazy" className="object-contain w-full h-full" />
                )}
              </div>
              <p className="mt-2 font-mono text-[10px] text-[#C9A84C] break-all">{w.model_id}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
