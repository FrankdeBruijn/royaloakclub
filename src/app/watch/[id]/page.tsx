import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { supabase, type Watch, type Caliber, type CaliberFile, type WatchFile } from '@/lib/supabase'
import { decodeHtml, hasText, imageUrl, IMAGES_URL } from '@/lib/format'
import Nav from '@/components/Nav'
import Gallery from '@/components/watch/Gallery'
import SpecTable, { type Spec } from '@/components/watch/SpecTable'
import ReferenceBreakdown from '@/components/watch/ReferenceBreakdown'
import Description from '@/components/watch/Description'
import FileList from '@/components/watch/FileList'
import MovementImages from '@/components/watch/MovementImages'
import YouTubeEmbed from '@/components/watch/YouTubeEmbed'
import RelatedWatches, { WatchPager, type RelatedWatch } from '@/components/watch/RelatedWatches'
import SectionTitle from '@/components/watch/SectionTitle'
import { braceletMaterial, caseMetal, clean, money, positive, youtubeId } from '@/components/watch/watch-utils'
import BackButton from './BackButton'

export const revalidate = 300

type WatchImage = { id: number; watch_id: number; filename: string; sort_order: number | null }

const getWatch = cache(async (rawId: string): Promise<Watch | null> => {
  if (!/^\d+$/.test(rawId)) return null
  const { data } = await supabase.from('watches').select('*').eq('id', Number(rawId)).maybeSingle()
  return (data as Watch | null) ?? null
})

const isImage = (f: string) => /\.(jpe?g|png|webp|gif|avif)$/i.test(f)

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const w = await getWatch(id)
  if (!w) return { title: 'Watch not found — Royal Oak Club' }
  const name = clean(w.modelnaam) || 'Royal Oak'
  const title = `${name} ${w.model_id ?? ''}`.trim()
  const bits = [clean(w.type), clean(w.materiaal), w.jaar_geintroduceerd ? `introduced ${w.jaar_geintroduceerd}` : null].filter(Boolean)
  const description = `${title}${bits.length ? ` — ${bits.join(', ')}` : ''}. Specifications, caliber and downloads in the Royal Oak Club database.`
  const img = w.image ? imageUrl(w.image) : undefined
  return {
    title: `${title} — Royal Oak Club`,
    description,
    openGraph: { title, description, type: 'website', images: img ? [{ url: img }] : undefined },
    twitter: { card: img ? 'summary_large_image' : 'summary', title, description, images: img ? [img] : undefined },
  }
}

export default async function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const watch = await getWatch(id)
  if (!watch) notFound()

  const wid = watch.id
  const caliberName = clean(watch.type_uurwerk)
  const modelName = clean(watch.modelnaam)

  const [imgRes, wfRes, calRes, cfRes, sibRes] = await Promise.all([
    supabase.from('watch_images').select('*').eq('watch_id', wid).order('sort_order', { ascending: true }),
    supabase.from('watch_files').select('*').eq('watch_id', wid).order('id'),
    caliberName ? supabase.from('calibers').select('*').eq('name', watch.type_uurwerk!).maybeSingle() : Promise.resolve({ data: null }),
    caliberName ? supabase.from('caliber_files').select('*').eq('caliber', watch.type_uurwerk!).order('id') : Promise.resolve({ data: null }),
    watch.modelnaam ? supabase.from('watches').select('id, model_id, image').eq('modelnaam', watch.modelnaam).order('model_id').limit(500) : Promise.resolve({ data: null }),
  ])

  const extraImages = (imgRes.data || []) as WatchImage[]
  const watchFiles = (wfRes.data || []) as WatchFile[]
  const caliber = (calRes.data || null) as Caliber | null
  const caliberFiles = (cfRes.data || []) as CaliberFile[]
  const siblings = (sibRes.data || []) as RelatedWatch[]

  // Galerij: hoofdfoto eerst, dan AP-referentiefoto's, dan de rest (ontdubbeld op bestandsnaam)
  const mainUrl = watch.image ? imageUrl(watch.image) : null
  const extraUrls = extraImages.map(i => `${IMAGES_URL}/${encodeURIComponent(i.filename)}`)
  const isApRef = (url: string) => /\/\d{4,6}[A-Za-z]/.test(url)
  const seen = new Set<string>()
  const unique = [...(mainUrl ? [mainUrl] : []), ...extraUrls].filter(u => {
    const k = u.split('/').pop()!.toLowerCase()
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
  const [first, ...rest] = unique
  const gallery = mainUrl && first === mainUrl
    ? [first, ...rest.filter(isApRef), ...rest.filter(u => !isApRef(u))]
    : [...unique.filter(isApRef), ...unique.filter(u => !isApRef(u))]

  const reference = clean(watch.model_id)
  const complications = (watch.complications?.length ? watch.complications : caliber?.complications) || []
  const movement = clean(watch.movement) || clean(caliber?.movement)
  const caseSize = positive(watch.diameter_kast)
  const braceletSize = positive(watch.breedte_polsband)
  const units = positive(watch.limited_edition)
  const priceEu = money(watch.prijs_euro, '€')
  const priceUs = money(watch.prijs_dollar, '$')
  const type = clean(watch.type)

  const refParts = [
    { label: 'Model', value: clean(watch.model_nummer) || reference },
    { label: 'Material', value: caseMetal(watch.materiaal)?.match(/\(([^)]+)\)$/)?.[1] || clean(watch.materiaal) },
    { label: 'Finish', value: clean(watch.afwerking_code) },
    { label: 'Bracelet', value: clean(watch.model_polsband) },
    { label: 'Bracelet material', value: clean(watch.materiaal_polsband_code) },
    { label: 'Dial', value: clean(watch.wijzerplaat) },
  ]
  const composed = refParts.every(p => p.value) ? refParts.map(p => p.value).join('.') : reference

  const specs: Spec[] = [
    { label: 'Model', value: reference },
    { label: 'Name', value: modelName },
    { label: 'Type', value: type },
    { label: 'Gender', value: clean(watch.geslacht) },
    { label: 'Case metal', value: caseMetal(watch.materiaal) },
    { label: 'Surface finish', value: (() => { const a = clean(watch.afwerking), c = clean(watch.afwerking_code); return a && c && !a.endsWith(`(${c})`) ? `${a} (${c})` : a || c || null })() },
    { label: 'Bracelet material', value: braceletMaterial(watch.materiaal_polsband, watch.materiaal_polsband_code) },
    { label: 'Bracelet size', value: braceletSize ? `${braceletSize}mm` : null },
    { label: 'Case size', value: caseSize ? `${caseSize}mm` : null },
    { label: 'Caliber', value: caliberName },
    { label: 'Movement', value: movement },
    { label: 'Complications', value: complications.map(c => decodeHtml(c)) },
    { label: 'Stones', value: (watch.stones || []).map(s => decodeHtml(s)) },
    { label: 'Units', value: units ? units.toLocaleString('en-US') : null },
    { label: 'Status', value: clean(watch.productie_status) },
    { label: 'Year introduced', value: positive(watch.jaar_geintroduceerd) },
    { label: 'Year last made', value: positive(watch.laatste_jaar_geproduceerd) },
  ]

  const movementImages = caliberFiles.filter(f => f.kind === 'image' && isImage(f.filename))
  const movementDownloads = caliberFiles.filter(f => f.kind === 'download')
  const ytId = youtubeId(watch.youtube)

  // Vorige/volgende en gerelateerd binnen dezelfde modelnaam
  const pos = siblings.findIndex(s => s.id === wid)
  const prev = pos > 0 ? siblings[pos - 1] : null
  const next = pos >= 0 && pos < siblings.length - 1 ? siblings[pos + 1] : null
  const ordered = pos >= 0 ? [...siblings.slice(pos + 1), ...siblings.slice(0, pos)] : siblings
  const related = ordered.filter(s => s.id !== wid && s.image).slice(0, 8)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${modelName ?? 'Royal Oak'} ${reference ?? ''}`.trim(),
    sku: reference ?? undefined,
    mpn: clean(watch.model_nummer) ?? undefined,
    brand: { '@type': 'Brand', name: 'Audemars Piguet' },
    category: type ?? undefined,
    image: gallery.length ? gallery : undefined,
    description: hasText(watch.description) ? decodeHtml(watch.description!.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 500) : undefined,
    offers: positive(watch.prijs_euro) ? { '@type': 'Offer', price: positive(watch.prijs_euro), priceCurrency: 'EUR' } : undefined,
  }

  return (
    <main className="min-h-screen bg-[#F8F6F2] text-[#1A1A1A] overflow-x-hidden">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Nav sticky />

      <nav aria-label="Breadcrumb" className="px-6 md:px-10 py-4 flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[#AAA] border-b border-[#E8E2D9] bg-white">
        <Link href="/" className="hover:text-[#C9A84C] transition-colors">Home</Link>
        <span aria-hidden>/</span>
        <Link href="/database" className="hover:text-[#C9A84C] transition-colors">Database</Link>
        <span aria-hidden>/</span>
        <span className="text-[#C9A84C]" aria-current="page">{modelName}</span>
      </nav>

      <div className="px-6 md:px-10 py-12 md:py-16 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-start">
          <div className="min-w-0 md:sticky md:top-28">
            <Gallery images={gallery} modelName={modelName || 'Royal Oak'} />
            {(movementImages.length > 0 || movementDownloads.length > 0) && (
              <div className="mt-8">
                {movementImages.length > 0 && (
                  <>
                    <SectionTitle>Movement{caliberName ? ` ${caliberName}` : ''}</SectionTitle>
                    <MovementImages files={movementImages} caliber={caliberName || ''} />
                  </>
                )}
                <FileList title="Movement downloads" files={movementDownloads} />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="mb-8">
              {type && <span className="text-[10px] tracking-[0.2em] uppercase px-3 py-1.5 bg-[#C9A84C]/10 text-[#C9A84C] rounded-sm inline-block mb-4">{type}</span>}
              <h1 className="font-serif text-3xl md:text-5xl font-light leading-tight mb-3 break-words">{modelName}</h1>
              {reference && <p className="font-mono text-sm md:text-base text-[#C9A84C] tracking-wide break-all">{reference}</p>}
            </div>

            {(priceEu || priceUs) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 p-6 bg-white rounded-xl border border-[#E8E2D9]">
                {priceEu && (
                  <div>
                    <span className="text-[9px] tracking-[0.2em] uppercase text-[#AAA] block mb-1">Price EU</span>
                    <span className="font-serif text-2xl">{priceEu}</span>
                  </div>
                )}
                {priceUs && (
                  <div>
                    <span className="text-[9px] tracking-[0.2em] uppercase text-[#AAA] block mb-1">Price USA</span>
                    <span className="font-serif text-2xl">{priceUs}</span>
                  </div>
                )}
              </div>
            )}

            <ReferenceBreakdown parts={refParts} composed={composed} />

            {hasText(watch.description) && <Description html={watch.description!} />}

            <div className="mb-8"><SpecTable specs={specs} /></div>

            <FileList title="Downloads" files={watchFiles} />
            {ytId && <YouTubeEmbed id={ytId} title={`${modelName ?? ''} ${reference ?? ''}`.trim()} />}

            <div className="mt-8">
              <BackButton className="inline-flex items-center gap-3 text-[11px] tracking-[0.2em] uppercase text-[#888] hover:text-[#C9A84C] transition-colors cursor-pointer">
                <span aria-hidden>←</span> Back to Archive
              </BackButton>
            </div>
            {modelName && <WatchPager prev={prev} next={next} modelName={modelName} />}
          </div>
        </div>
      </div>

      {modelName && <RelatedWatches watches={related} modelName={modelName} />}

      <footer className="px-6 md:px-10 py-8 bg-white border-t border-[#E8E2D9] flex justify-between items-center mt-16">
        <span className="font-serif text-sm tracking-[0.2em] text-[#1A1A1A]">ROYAL OAK CLUB</span>
        <span className="text-[10px] text-[#AAA]">© Royal Oak Club — Independent since 2012</span>
      </footer>
    </main>
  )
}
