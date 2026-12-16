import { sanitizeHtml } from '@/lib/format'

// Rendert (CMS-)HTML in de stijl van de site. Altijd eerst gesanitized.
export default function Prose({ html, className = '' }: { html: string; className?: string }) {
  return (
    <div
      className={`text-[#444] leading-relaxed break-words
        [&_p]:mb-4 [&_div]:mb-1 [&_h1]:font-serif [&_h1]:text-3xl [&_h1]:mb-4 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:text-[#1A1A1A] [&_h2]:mt-8 [&_h2]:mb-3
        [&_h3]:font-serif [&_h3]:text-xl [&_h3]:text-[#1A1A1A] [&_h3]:mt-6 [&_h3]:mb-2 [&_strong]:text-[#1A1A1A]
        [&_a]:text-[#C9A84C] [&_a]:underline hover:[&_a]:text-[#B8973B]
        [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
        [&_blockquote]:border-l-2 [&_blockquote]:border-[#C9A84C] [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:mb-4
        [&_img]:max-w-full [&_img]:h-auto [&_img]:my-4 [&_table]:max-w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
    />
  )
}
