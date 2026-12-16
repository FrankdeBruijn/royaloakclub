import WatchCard from './WatchCard'
import WatchRow from './WatchRow'
import type { SearchWatch, ViewMode } from './types'

export default function ResultsView({ items, view, loading, error }: { items: SearchWatch[]; view: ViewMode; loading: boolean; error: string | null }) {
  if (error) {
    return (
      <div role="alert" className="text-center py-24 text-[#AAA]">
        <p className="font-serif text-2xl mb-2">The archive could not be loaded</p>
        <p className="text-sm">{error}</p>
      </div>
    )
  }
  if (loading) {
    return (
      <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5" aria-busy="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="bg-white rounded-xl overflow-hidden animate-pulse">
            <div className="aspect-square bg-[#F0EDE8]" />
            <div className="p-5 space-y-2"><div className="h-3 bg-[#F0EDE8] rounded w-3/4" /><div className="h-2 bg-[#F0EDE8] rounded w-1/2" /></div>
          </div>
        ))}
      </div>
    )
  }
  if (items.length === 0) {
    return (
      <div className="text-center py-32 text-[#AAA]">
        <p className="font-serif text-2xl mb-2">No results found</p>
        <p className="text-sm">Try removing a filter or a different search term</p>
      </div>
    )
  }
  if (view === 'list') {
    return <div className="flex flex-col gap-3">{items.map(w => <WatchRow key={w.id} w={w} />)}</div>
  }
  return <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-5">{items.map(w => <WatchCard key={w.id} w={w} />)}</div>
}
