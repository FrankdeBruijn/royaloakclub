import { SORT_OPTIONS } from './filterState'
import type { SortKey, ViewMode } from './types'

const toggle = (on: boolean) => `text-[10px] tracking-[0.15em] uppercase px-3 py-2 border transition-all rounded-sm focus-visible:outline-2 focus-visible:outline-[#C9A84C] ${on ? 'border-[#C9A84C] text-[#C9A84C] bg-[#C9A84C]/5' : 'border-[#D0C9BC] text-[#888] hover:border-[#C9A84C] bg-white'}`

type Props = {
  searchedFor: string; found: number; loading: boolean
  sort: SortKey; onSort: (s: SortKey) => void
  view: ViewMode; onView: (v: ViewMode) => void
  showNoImage: boolean; onNoImage: (v: boolean) => void
}

export default function ResultsHeader({ searchedFor, found, loading, sort, onSort, view, onView, showNoImage, onNoImage }: Props) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-6">
      <div className="text-[11px] tracking-[0.2em] uppercase text-[#888] leading-relaxed" aria-live="polite">
        <p>You searched for: <strong className="text-[#1A1A1A] font-semibold normal-case tracking-normal text-sm">{searchedFor || '--'}</strong></p>
        <p>We found <strong className="text-[#1A1A1A] font-semibold">{loading ? '…' : found.toLocaleString()}</strong> {found === 1 ? 'model' : 'models'}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={showNoImage} onClick={() => onNoImage(!showNoImage)}
          title={showNoImage ? 'Also showing watches without a photo — click to hide them' : 'Only showing watches with a photo — click to include watches without one'}
          className={`${toggle(showNoImage)} flex items-center gap-2`}>
          <span aria-hidden="true">{showNoImage ? '●' : '○'}</span>Show no-image
        </button>
        <label className="flex items-center gap-2 text-[10px] tracking-[0.15em] uppercase text-[#888]">
          Sort
          <select value={sort} onChange={e => onSort(e.target.value as SortKey)}
            className="text-[11px] normal-case tracking-normal px-2 py-2 border border-[#D0C9BC] bg-white text-[#1A1A1A] rounded-sm focus-visible:outline-2 focus-visible:outline-[#C9A84C]">
            {SORT_OPTIONS.map(o => <option key={o.key} value={o.key}>{o.label}</option>)}
          </select>
        </label>
        <div role="group" aria-label="View" className="flex gap-1">
          <button type="button" aria-pressed={view === 'grid'} aria-label="Grid view" onClick={() => onView('grid')} className={toggle(view === 'grid')}>Grid</button>
          <button type="button" aria-pressed={view === 'list'} aria-label="List view" onClick={() => onView('list')} className={toggle(view === 'list')}>List</button>
        </div>
      </div>
    </div>
  )
}
