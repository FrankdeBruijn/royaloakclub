import { DASH } from './watch-utils'

export type Spec = { label: string; value: string | string[] | number | null | undefined }

export default function SpecTable({ specs }: { specs: Spec[] }) {
  return (
    <div className="bg-white rounded-xl border border-[#E8E2D9] overflow-hidden">
      <div className="px-6 py-4 border-b border-[#E8E2D9] flex items-center gap-3">
        <span className="block w-4 h-px bg-[#C9A84C]" aria-hidden />
        <h2 className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C]">Specifications</h2>
      </div>
      <dl>
        {specs.map((spec, i) => {
          const list = Array.isArray(spec.value) ? spec.value.filter(Boolean) : null
          const empty = list ? list.length === 0 : spec.value === null || spec.value === undefined || spec.value === ''
          return (
            <div
              key={spec.label}
              className={`flex flex-col sm:flex-row gap-1 sm:gap-0 px-6 py-3.5 ${i % 2 === 0 ? 'bg-white' : 'bg-[#FAFAF8]'} border-b border-[#F0EDE8] last:border-0`}
            >
              <dt className="text-[10px] tracking-[0.15em] uppercase text-[#AAA] sm:w-44 flex-shrink-0 sm:pt-0.5">{spec.label}</dt>
              <dd className="text-sm text-[#1A1A1A] font-medium min-w-0 break-words">
                {empty ? (
                  <span className="text-[#CCC]">{DASH}</span>
                ) : list ? (
                  <ul className="space-y-0.5">{list.map(v => <li key={v}>{v}</li>)}</ul>
                ) : (
                  String(spec.value)
                )}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
