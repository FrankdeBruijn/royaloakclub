// Gedeelde hulpfuncties voor weergave en bestandslocaties.
const BASE = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tiinckbwtmwrmmpuhfsy.supabase.co'

export const IMAGES_URL = `${BASE}/storage/v1/object/public/watch-images`
export const FILES_URL = `${BASE}/storage/v1/object/public/watch-files`

const enc = (p: string) => p.split('/').map(encodeURIComponent).join('/')
export const imageUrl = (path: string) => `${IMAGES_URL}/${enc(path)}`
export const fileUrl = (path: string) => `${FILES_URL}/${enc(path)}`

export const decodeHtml = (str: string | null | undefined): string => {
  if (!str) return ''
  return str.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#40;/g, '(').replace(/&#41;/g, ')').replace(/&nbsp;/g, ' ')
}

// Tekst uit het oude CMS bevat HTML. Voor weergave met dangerouslySetInnerHTML eerst opschonen.
export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return ''
  return html
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"')
}
export const hasText = (html: string | null | undefined) => !!html && html.replace(/<[^>]*>|&nbsp;|\s/g, '').length > 0

// "Limited to"-klassen uit de oude filter (aantal geproduceerd)
export const LIMITED_CLASSES: { key: string; label: string; min: number; max: number }[] = [
  { key: '1', label: 'Piece unique', min: 1, max: 1 },
  { key: '5', label: '5 and less', min: 2, max: 5 },
  { key: '10', label: '10 and less', min: 2, max: 10 },
  { key: '50', label: '50 and less', min: 2, max: 50 },
  { key: '100', label: '100 and less', min: 2, max: 100 },
  { key: '250', label: '250 and less', min: 2, max: 250 },
  { key: '500', label: '500 and less', min: 2, max: 500 },
  { key: '1000', label: '1000 and less', min: 2, max: 1000 },
  { key: '2000', label: '2000 and less', min: 2, max: 2000 },
  { key: 'regular', label: 'Regular production', min: 0, max: 0 },
]
