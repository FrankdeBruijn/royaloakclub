const btn = 'text-[10px] tracking-[0.2em] uppercase px-6 py-3 border border-[#D0C9BC] text-[#888] hover:border-[#C9A84C] hover:text-[#C9A84C] disabled:opacity-30 disabled:hover:border-[#D0C9BC] disabled:hover:text-[#888] transition-all bg-white rounded-sm focus-visible:outline-2 focus-visible:outline-[#C9A84C]'

export default function Pagination({ page, total, pageSize, onPage }: { page: number; total: number; pageSize: number; onPage: (p: number) => void }) {
  if (total <= pageSize) return null
  const pages = Math.ceil(total / pageSize)
  return (
    <nav aria-label="Pagination" className="flex justify-center gap-3 mt-12">
      <button onClick={() => onPage(Math.max(0, page - 1))} disabled={page === 0} className={btn}>← Prev</button>
      <span className="text-[10px] px-6 py-3 text-[#AAA] font-mono bg-white border border-[#E8E2D9] rounded-sm" aria-current="page">{page + 1} / {pages}</span>
      <button onClick={() => onPage(page + 1)} disabled={page + 1 >= pages} className={btn}>Next →</button>
    </nav>
  )
}
