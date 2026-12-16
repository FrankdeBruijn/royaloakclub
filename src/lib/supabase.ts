import { createClient } from '@supabase/supabase-js'
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
export const supabase = createClient(supabaseUrl, supabaseKey)
export type Watch = {
  id: number; model_id: string | null; image: string | null; type: string | null
  geslacht: string | null; modelnaam: string | null; materiaal: string | null
  movement: string | null; productie_status: string | null; type_uurwerk: string | null
  prijs_euro: string | null; prijs_dollar: string | null
  jaar_geintroduceerd: number | null; diameter_kast: string | null
  limited_edition: number | null
  description?: string | null
  complications?: string[] | null
  // Uitbreiding voor pariteit met de oude site (supabase/001_schema.sql)
  model_nummer?: string | null
  afwerking?: string | null; afwerking_code?: string | null
  model_polsband?: string | null
  materiaal_polsband?: string | null; materiaal_polsband_code?: string | null
  breedte_polsband?: string | null; wijzerplaat?: string | null
  laatste_jaar_geproduceerd?: number | null
  stones?: string[] | null
  youtube?: string | null
}
export type Caliber = { id: number; name: string; movement: string | null; complications: string[] | null }
export type CaliberFile = { id: number; caliber: string; kind: 'image' | 'download'; filename: string; title: string | null }
export type WatchFile = { id: number; watch_id: number; filename: string; title: string | null }
export type Lookup = { id: number; kind: string; code: string; label: string; sort: number }
export type Page = { slug: string; title: string; body: string; updated_at: string }
export type NewsItem = { id: number; title: string; body: string; image: string | null; published: boolean; published_at: string }
