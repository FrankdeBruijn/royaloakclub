"use client"

import { useState } from 'react'
import {
  TYPES, GESLACHT, MOVEMENTS, STATUSES, MATERIALS, MODEL_NAMES, CALIBERS, CALIBER_MOVEMENT,
} from '@/lib/watch-options'

// Keuzelijsten uit de oude site (zie src/lib/watch-options.ts).
// - SELECTS: vaste lijst, kies uit het menu.
// - SUGGEST: je kunt ook iets nieuws typen (nieuw model, nieuwe caliber), met suggesties.
const SELECTS: Record<string, readonly string[]> = {
  type: TYPES,
  geslacht: GESLACHT,
  movement: MOVEMENTS,
  productie_status: STATUSES,
}

const SUGGEST: Record<string, { value: string; label?: string }[]> = {
  modelnaam: MODEL_NAMES.map(value => ({ value })),
  materiaal: MATERIALS.map(m => ({ value: m.code, label: m.label })),
  type_uurwerk: CALIBERS.map(value => ({ value })),
}

export const FIELD_CLASS =
  'w-full px-4 py-3 border border-[#E8E2D9] focus:border-[#C9A84C] outline-none bg-[#FAFAF8] text-[#1A1A1A] transition-colors text-sm'

// Caliber gekozen en movement nog leeg? Dan geeft de oude site het movement vanzelf.
export function movementForCaliber(caliber: string): string | undefined {
  return CALIBER_MOVEMENT[caliber.trim()]
}

export default function WatchField({ name, value, onChange, placeholder, required }: {
  name: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
}) {
  const options = SELECTS[name]
  if (options) {
    // Een waarde die niet in de lijst staat (oude of eigen invoer) blijft zichtbaar en gaat niet verloren.
    const extra = value && !options.includes(value) ? [value] : []
    return (
      <select name={name} value={value} required={required} onChange={e => onChange(e.target.value)} className={FIELD_CLASS}>
        <option value="">—</option>
        {[...options, ...extra].map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    )
  }

  const suggestions = SUGGEST[name]
  return (
    <>
      <input
        name={name}
        value={value}
        required={required}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        list={suggestions ? `options-${name}` : undefined}
        autoComplete={suggestions ? 'off' : undefined}
        className={FIELD_CLASS}
      />
      {suggestions && (
        <datalist id={`options-${name}`}>
          {suggestions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </datalist>
      )}
    </>
  )
}

// Voor het bewerkformulier (serverpagina met een gewone <form action>): houdt de waarden zelf
// bij zodat de caliber-koppeling werkt, en rendert de velden in het bestaande raster.
export function EditFormFields({ fields }: {
  fields: { name: string; label: string; value: string | number | null; span?: boolean; textarea?: boolean }[]
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(fields.map(f => [f.name, f.value == null ? '' : String(f.value)]))
  )

  function set(name: string, value: string) {
    setValues(prev => {
      const next = { ...prev, [name]: value }
      if (name === 'type_uurwerk' && !prev.movement) {
        const mv = movementForCaliber(value)
        if (mv) next.movement = mv
      }
      return next
    })
  }

  return (
    <>
      {fields.map(f => (
        <div key={f.name} className={f.span ? 'col-span-2' : ''}>
          <label className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] block mb-2">{f.label}</label>
          {f.textarea ? (
            <textarea name={f.name} value={values[f.name]} onChange={e => set(f.name, e.target.value)} rows={4}
              className={`${FIELD_CLASS} resize-y`} />
          ) : (
            <WatchField name={f.name} value={values[f.name]} onChange={v => set(f.name, v)} />
          )}
        </div>
      ))}
    </>
  )
}
