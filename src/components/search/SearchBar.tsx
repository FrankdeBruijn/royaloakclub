export default function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div role="search" className="flex border border-[#D0C9BC] focus-within:border-[#C9A84C] transition-colors bg-white max-w-2xl">
      <span className="px-5 flex items-center text-[#CCC]" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
      </span>
      <label htmlFor="search-q" className="sr-only">Search by name, reference or caliber</label>
      <input id="search-q" type="search" value={value} onChange={e => onChange(e.target.value)}
        placeholder="Search name, reference, caliber..."
        className="flex-1 min-w-0 bg-transparent py-4 font-serif text-lg font-light placeholder-[#CCC] outline-none text-[#1A1A1A] [&::-webkit-search-cancel-button]:hidden" />
      {value && <button type="button" aria-label="Clear search" onClick={() => onChange('')} className="px-4 text-[#CCC] hover:text-[#1A1A1A] focus-visible:outline-2 focus-visible:outline-[#C9A84C]">✕</button>}
    </div>
  )
}
