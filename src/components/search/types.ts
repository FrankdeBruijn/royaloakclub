// Gedeelde types voor de zoekpagina (/database).

export type FacetKey =
  | 'type' | 'gender' | 'material' | 'finish' | 'strap' | 'movement' | 'status' | 'limited'
  | 'complications' | 'stones'
  | 'rname' | 'rnr' | 'rmat' | 'rfin' | 'rband' | 'rbmat' | 'rdial'

export type SortKey = 'name' | 'ref' | 'year' | 'year_desc' | 'price' | 'price_desc'
export type ViewMode = 'grid' | 'list'

// Kolommen zoals ze uit Supabase komen (alleen wat de zoekpagina nodig heeft).
export type SearchRow = {
  id: number; model_id: string | null; image: string | null; type: string | null
  geslacht: string | null; modelnaam: string | null; materiaal: string | null
  movement: string | null; productie_status: string | null; type_uurwerk: string | null
  prijs_euro: string | null; jaar_geintroduceerd: number | null; diameter_kast: string | null
  limited_edition: number | null; model_nummer: string | null
  afwerking: string | null; afwerking_code: string | null
  model_polsband: string | null; materiaal_polsband: string | null
  materiaal_polsband_code: string | null; wijzerplaat: string | null
  complications: string[] | null; stones: string[] | null
}

// Rij + vooraf berekende velden, zodat filteren/sorteren goedkoop blijft.
export type SearchWatch = SearchRow & {
  name: string                       // modelnaam zonder HTML-entities
  photos: string[]                   // hoofdfoto + eerste extra foto (fallback)
  price: number | null
  fv: Record<FacetKey, string[]>     // waarden per facet
}

export type FacetOption = { value: string; label: string; code?: string; count: number }

export type Filters = {
  sel: Record<FacetKey, string[]>
  q: string
  yearFrom: string
  yearTo: string
  showNoImage: boolean
  sort: SortKey
  view: ViewMode
  page: number                       // 0-gebaseerd
}
