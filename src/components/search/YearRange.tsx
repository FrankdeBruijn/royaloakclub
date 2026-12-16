"use client"

import { useId } from 'react'

type Props = {
  from: string; to: string
  bounds: [number, number] | null
  onChange: (from: string, to: string) => void
}

const input = 'w-full text-[12px] px-2 py-2 border border-[#D0C9BC] bg-white text-[#1A1A1A] rounded-sm font-mono focus-visible:outline-2 focus-visible:outline-[#C9A84C]'

export default function YearRange({ from, to, bounds, onChange }: Props) {
  const uid = useId()
  const digits = (v: string) => v.replace(/\D/g, '').slice(0, 4)
  return (
    <section className="border-b border-[#E8E2D9] py-4">
      <h3 className="text-[10px] tracking-[0.25em] uppercase text-[#1A1A1A] mb-3">Year introduced</h3>
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label htmlFor={`${uid}-from`} className="block text-[9px] tracking-[0.2em] uppercase text-[#999] mb-1">From</label>
          <input id={`${uid}-from`} inputMode="numeric" value={from} placeholder={bounds ? String(bounds[0]) : 'YYYY'}
            onChange={e => onChange(digits(e.target.value), to)} className={input} />
        </div>
        <div className="flex-1">
          <label htmlFor={`${uid}-to`} className="block text-[9px] tracking-[0.2em] uppercase text-[#999] mb-1">To</label>
          <input id={`${uid}-to`} inputMode="numeric" value={to} placeholder={bounds ? String(bounds[1]) : 'YYYY'}
            onChange={e => onChange(from, digits(e.target.value))} className={input} />
        </div>
      </div>
    </section>
  )
}
