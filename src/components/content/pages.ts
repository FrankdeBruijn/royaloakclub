import { supabase } from '@/lib/supabase'
import type { Page } from '@/lib/supabase'
import { hasText } from '@/lib/format'

// Standaardteksten: dienen als terugval als de rij in `pages` ontbreekt of leeg is,
// en als sjabloon voor "standaardpagina aanmaken" in de admin.
export const DEFAULT_PAGES: Record<string, { title: string; body: string }> = {
  home: {
    title: 'Home',
    body: '<p>The most comprehensive independent archive of Audemars Piguet Royal Oak references. Every model, every caliber, every edition — documented since 2012.</p>',
  },
  contact: {
    title: 'Contact',
    body: '<p>We appreciate any feedback you may have about our website so please feel free to contact us. If you have information about a Royal Oak watch that is not yet in our database, or have pictures you want to share with us, please e-mail your information to info@royaloakclub.com</p><p>If there is any information in our database that you think is inaccurate, please help us improve the website and let us know.</p>',
  },
  collectors: {
    title: 'Collectors',
    body: '<p>We are working hard to finish all the functionality in this website. Later on, this section will be used to list all items that are related to the Royal Oak but are not a watch. There are many Royal Oak collectables that we want to share with you so please check this section again in the future.</p>',
  },
  history: {
    title: 'History of the Royal Oak',
    body: `<h2>1972</h2>
<p>A "vintage year" for Audemars Piguet and an historic one for the craft of watchmaking with the launch of the world's first luxury sports watch, the Royal Oak. Its octagonal shape, steel edges and the use of prominent hexagonal screws as a design feature strike a perfect balance between power and elegance. Worthy of its name, the Royal Oak has since become a legend.</p>
<h2>Audemars Piguet's Success Story</h2>
<p>Audemars Piguet watchmakers found themselves confronted with a new challenge: to reinterpret the classical watch for a new age. The solution they came up with is the refined heir to an aristocratic lineage: the peerless Royal Oak. Its octagonal design, originally produced only in high-grade steel, took the breath away even of many professionals. When the initial shock abated, some in the industry hinted that Audemars Piguet had taken a wrong turning. However, when the Royal Oak was unveiled at the 1972 European watchmaking fair in Basel with a price tag of just Sfr. 3,300 — unheard of for a watch bearing the Audemars Piguet name — its success was beyond even its creators' expectations!</p>
<h2>The Legend of the Royal Oak</h2>
<p>The legend of the oak stretches back to the dawn of history, when man discovered the virtues of wood as a toolmaking material. The oak's structural strength was prefigured in the majesty of the tree itself. The oak has another, more recent association with majesty. In 1651 after the Battle of Worcester, King Charles II of England, Scotland and Wales found refuge from pursuers in the hollow of an ancient oak. A "royal oak" indeed.</p>
<p>The name Royal Oak was adopted by the Royal Navy for a series of vessels of the line, in the days at the height of imperial glory when Britain "ruled the waves". The ships naturally distinguished themselves in the Napoleonic wars and in the great wars of this century. It is this ancient, royal and naval heritage of the name Royal Oak that inspired Audemars Piguet in the creation of a legendary watch.</p>
<p>The porthole, that symbol of the high seas, was the starting point for this virile design. The choice of an octagonal form, with a bezel secured by hexagonal screws in white gold, followed naturally. The "rugged" look of this luxury sports watch is emphasized by the use of steel, satin-finished to highlight the quality of the Royal Oak's design. The Royal Oak is also distinctive as the first successful use of integrated design, for watch and bracelet. The octagonal porthole motif is echoed in the bracelet, with its hand-made links of progressively diminishing size.</p>
<h2>1993</h2>
<p>The Royal Oak Offshore was introduced in 1993, water-resistant to a depth of 100 metres and designed for extreme sports. Crafting Royal Oak and Royal Oak Offshore cases calls for more than 250 successive operations including all types of hand-made finish: bevelling, lapping, polishing, brushing, sandblasting and circular-graining.</p>
<p>Initially introduced in steel, representing a revolution in the world of luxury watches, the cases of the Royal Oak and Royal Oak Offshore are currently made from a wide variety of metals, some of which originate from the latest research in the aeronautical and spatial industries. Around its legendary octagonal dial, eight visible white gold screws hold together the bezel, the exclusive water-resistance gasket and the case-back and middle.</p>`,
  },
}

export const PAGE_SLUGS = Object.keys(DEFAULT_PAGES)

// Haalt een pagina uit de database; valt terug op de standaardtekst als de rij
// ontbreekt, de body leeg is of de query faalt.
export async function getPage(slug: string): Promise<{ title: string; body: string; fromDb: boolean }> {
  const fallback = DEFAULT_PAGES[slug] ?? { title: slug, body: '' }
  try {
    const { data } = await supabase.from('pages').select('slug,title,body,updated_at').eq('slug', slug).maybeSingle()
    const row = data as Page | null
    if (row && hasText(row.body)) return { title: row.title?.trim() || fallback.title, body: row.body, fromDb: true }
  } catch {}
  return { ...fallback, fromDb: false }
}

export function excerpt(html: string, max = 180): string {
  const text = html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()
  return text.length > max ? text.slice(0, max).replace(/\s+\S*$/, '') + '…' : text
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}
