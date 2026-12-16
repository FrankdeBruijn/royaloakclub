import SectionTitle from './SectionTitle'
import { DASH } from './watch-utils'

type Part = { label: string; value: string | null }

export default function ReferenceBreakdown({ parts, composed }: { parts: Part[]; composed: string | null }) {
  return (
    <section aria-labelledby="ref-heading" className="mb-8 p-6 bg-white rounded-xl border border-[#E8E2D9]">
      <SectionTitle>Full reference</SectionTitle>
      <span id="ref-heading" className="sr-only">Full reference</span>
      <ol className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {parts.map((p, i) => (
          <li key={p.label} className="border border-[#E8E2D9] bg-[#FAFAF8] px-3 py-2.5 min-w-0">
            <span className="text-[9px] tracking-[0.15em] uppercase text-[#AAA] block mb-1">{i + 1}. {p.label}</span>
            <span className="font-mono text-sm text-[#1A1A1A] break-all">{p.value || DASH}</span>
          </li>
        ))}
      </ol>
      {composed && (
        <p className="mt-4 text-[10px] tracking-[0.15em] uppercase text-[#AAA]">
          Composed: <span className="font-mono text-sm normal-case tracking-wide text-[#C9A84C] break-all">{composed}</span>
        </p>
      )}
    </section>
  )
}
