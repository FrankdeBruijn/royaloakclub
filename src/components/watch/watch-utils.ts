import { MATERIALS } from '@/lib/watch-options'
import { decodeHtml } from '@/lib/format'

export const DASH = '—'

/** Tekst uit het CMS kan HTML-entiteiten bevatten; leeg wordt null. */
export const clean = (v: string | null | undefined): string | null => {
  const s = decodeHtml(v).trim()
  return s ? s : null
}

/** Case metal: 'ST' -> 'Steel (ST)'; onbekende waarde blijft staan zoals opgeslagen. */
export function caseMetal(raw: string | null | undefined): string | null {
  const v = clean(raw)
  if (!v) return null
  const m = MATERIALS.find(x => x.code.toLowerCase() === v.toLowerCase())
  if (!m) return v
  const metal = m.label.split('/')[0].trim()
  return `${metal} (${m.code})`
}

export function braceletMaterial(label: string | null | undefined, code: string | null | undefined): string | null {
  const l = clean(label)
  const c = clean(code)
  if (l && c) return `${l} (${c})`
  return l || c
}

export function positive(n: string | number | null | undefined): number | null {
  if (n === null || n === undefined || n === '') return null
  const x = typeof n === 'number' ? n : parseFloat(String(n).replace(',', '.'))
  return Number.isFinite(x) && x > 0 ? x : null
}

export const money = (v: string | null | undefined, symbol: string): string | null => {
  const n = positive(v)
  return n ? `${symbol}${Math.round(n).toLocaleString('en-US')}` : null
}

/** Accepteert een id of een volledige YouTube-URL en geeft het video-id (of null). */
export function youtubeId(input: string | null | undefined): string | null {
  const s = (input || '').trim()
  if (!s) return null
  if (/^[\w-]{11}$/.test(s)) return s
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/)
  return m ? m[1] : null
}

export type FileKind = 'pdf' | 'doc' | 'zip' | 'other'
export function fileKind(name: string): FileKind {
  const ext = name.split('.').pop()?.toLowerCase() || ''
  if (ext === 'pdf') return 'pdf'
  if (['doc', 'docx', 'rtf', 'txt', 'odt'].includes(ext)) return 'doc'
  if (['zip', 'rar', '7z', 'gz', 'tar'].includes(ext)) return 'zip'
  return 'other'
}
