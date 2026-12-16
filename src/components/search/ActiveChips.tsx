export type Chip = { id: string; label: string; onRemove: () => void }

export default function ActiveChips({ chips, onClearAll }: { chips: Chip[]; onClearAll: () => void }) {
  if (chips.length === 0) return null
  return (
    <ul className="flex flex-wrap items-center gap-2 mb-6" aria-label="Active filters">
      {chips.map(c => (
        <li key={c.id}>
          <button type="button" onClick={c.onRemove} aria-label={`Remove filter ${c.label}`}
            className="flex items-center gap-2 text-[10px] tracking-[0.1em] uppercase pl-3 pr-2 py-1.5 border border-[#C9A84C] text-[#8A6F1F] bg-[#C9A84C]/5 rounded-sm hover:bg-[#C9A84C]/15 transition-colors focus-visible:outline-2 focus-visible:outline-[#C9A84C]">
            <span>{c.label}</span><span aria-hidden="true" className="text-[#C9A84C]">✕</span>
          </button>
        </li>
      ))}
      <li>
        <button type="button" onClick={onClearAll} className="text-[10px] tracking-[0.15em] uppercase px-2 py-1.5 text-[#888] underline underline-offset-4 hover:text-[#C9A84C] focus-visible:outline-2 focus-visible:outline-[#C9A84C]">Clear all</button>
      </li>
    </ul>
  )
}
