"use client"

import { useId, useState } from 'react'
import type { FacetDef } from './facets'
import type { FacetOption } from './types'

type Props = {
  def: FacetDef
  options: FacetOption[]
  selected: string[]
  onChange: (values: string[]) => void
  defaultOpen?: boolean
}

const row = 'flex items-start gap-2 py-1 text-[12px] text-[#555] cursor-pointer hover:text-[#1A1A1A] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#C9A84C]'

// Eén zijbalkfacet: radio-lijst met "Reset" (één waarde) of checkboxes (meerdere, alle moeten kloppen).
export default function FacetGroup({ def, options, selected, onChange, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen || selected.length > 0)
  const uid = useId()
  if (options.length === 0 && selected.length === 0) return null
  const single = def.mode === 'one'

  return (
    <section className="border-b border-[#E8E2D9] py-4">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`${uid}-body`} onClick={() => setOpen(o => !o)}
          className="w-full flex items-center justify-between text-[10px] tracking-[0.25em] uppercase text-[#1A1A1A] focus-visible:outline-2 focus-visible:outline-[#C9A84C]">
          <span>{def.title}{selected.length > 0 && <span className="ml-2 text-[#C9A84C] font-mono">({selected.length})</span>}</span>
          <span aria-hidden="true" className="text-[#C9A84C] text-sm leading-none">{open ? '−' : '+'}</span>
        </button>
      </h3>
      {open && (
        <div id={`${uid}-body`} role={single ? 'radiogroup' : 'group'} aria-label={def.title} className="mt-3 max-h-64 overflow-y-auto pr-1">
          {single && (
            <label className={row}>
              <input type="radio" name={uid} checked={selected.length === 0} onChange={() => onChange([])} className="mt-0.5 accent-[#C9A84C]" />
              <span className="text-[#999]">Reset</span>
            </label>
          )}
          {options.map(o => {
            const checked = selected.includes(o.value)
            return (
              <label key={o.value} className={row}>
                <input
                  type={single ? 'radio' : 'checkbox'} name={single ? uid : undefined} checked={checked}
                  onChange={() => onChange(single ? [o.value] : checked ? selected.filter(s => s !== o.value) : [...selected, o.value])}
                  className="mt-0.5 accent-[#C9A84C]" />
                <span className="flex-1 min-w-0">
                  {o.code && <span className="font-mono text-[10px] text-[#C9A84C] mr-1.5">[{o.code}]</span>}{o.label}
                </span>
                <span className="font-mono text-[10px] text-[#BBB]">{o.count}</span>
              </label>
            )
          })}
        </div>
      )}
    </section>
  )
}
