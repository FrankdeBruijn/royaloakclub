"use client"
/* eslint-disable @next/next/no-img-element -- voorbeeldweergave van lokale bestanden (blob-URLs) */

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import type { Watch } from '@/lib/supabase'
import ImageUploader from '@/app/admin/watch/[id]/edit/ImageUploader'
import RichText from './RichText'
import WatchFiles, { uploadWatchFile, type PendingFile } from './WatchFiles'
import { useWatchLookups, type Kind, type Opt } from './watch-lookups'
import { NO_PHOTO_NOTICE } from './notices'

// Eén formulier voor Add én Edit van een horloge, met alle velden van de oude admin.

type F = {
  modelnaam: string; model_nummer: string; materiaal: string; afwerking_code: string
  model_polsband: string; materiaal_polsband_code: string; wijzerplaat: string
  type: string; geslacht: string; type_uurwerk: string; movement: string
  complications: string[]; stones: string[]; productie_status: string
  breedte_polsband: string; diameter_kast: string; limited_edition: string
  jaar_geintroduceerd: string; laatste_jaar_geproduceerd: string
  prijs_euro: string; prijs_dollar: string; youtube: string; description: string; image: string
}

const s = (v: unknown) => (v == null ? '' : String(v))

function init(w?: Watch): F {
  return {
    modelnaam: s(w?.modelnaam), model_nummer: s(w?.model_nummer), materiaal: s(w?.materiaal),
    afwerking_code: s(w?.afwerking_code), model_polsband: s(w?.model_polsband),
    materiaal_polsband_code: s(w?.materiaal_polsband_code), wijzerplaat: s(w?.wijzerplaat),
    type: s(w?.type), geslacht: s(w?.geslacht), type_uurwerk: s(w?.type_uurwerk), movement: s(w?.movement),
    complications: w?.complications ?? [], stones: w?.stones ?? [], productie_status: s(w?.productie_status),
    breedte_polsband: s(w?.breedte_polsband), diameter_kast: s(w?.diameter_kast), limited_edition: s(w?.limited_edition),
    jaar_geintroduceerd: s(w?.jaar_geintroduceerd), laatste_jaar_geproduceerd: s(w?.laatste_jaar_geproduceerd),
    prijs_euro: s(w?.prijs_euro), prijs_dollar: s(w?.prijs_dollar), youtube: s(w?.youtube),
    description: s(w?.description), image: s(w?.image),
  }
}

const REF_KEYS = ['model_nummer', 'materiaal', 'afwerking_code', 'model_polsband', 'materiaal_polsband_code', 'wijzerplaat'] as const
const REF_LABELS: Record<string, string> = {
  model_nummer: 'Model number', materiaal: 'Case material', afwerking_code: 'Finish', model_polsband: 'Strap model',
  materiaal_polsband_code: 'Strap material', wijzerplaat: 'Dial',
}
const NEW_REQUIRED = ['modelnaam', ...REF_KEYS, 'type', 'geslacht', 'productie_status', 'type_uurwerk'] as const
const FIELD_LABELS: Record<string, string> = {
  modelnaam: 'Model name', type: 'Type', geslacht: 'Gender', productie_status: 'Status', type_uurwerk: 'Caliber', ...REF_LABELS,
}

const INPUT = 'w-full px-4 py-3 border bg-[#FAFAF8] text-[#1A1A1A] outline-none transition-colors text-sm'
const ok = 'border-[#E8E2D9] focus:border-[#C9A84C]'
const bad = 'border-red-300 focus:border-red-400'
const GHOST = 'px-4 py-2 border border-[#E8E2D9] text-[#888] text-[10px] tracking-[0.2em] uppercase hover:border-[#C9A84C] hover:text-[#C9A84C] transition-colors disabled:opacity-40'

function youtubeId(v: string): string | null {
  const t = v.trim()
  if (!t) return ''
  if (/^[\w-]{11}$/.test(t)) return t
  const m = t.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)
  return m ? m[1] : null
}
const isInt = (v: string) => /^\d+$/.test(v.trim())
const isNum = (v: string) => /^\d+([.,]\d+)?$/.test(v.trim())

function Field({ label, error, hint, span, children }: { label: string; error?: string; hint?: string; span?: boolean; children: React.ReactNode }) {
  return (
    <div className={span ? 'md:col-span-2' : ''}>
      <label className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] block mb-2">{label}</label>
      {children}
      {error ? <p className="text-[11px] text-red-500 mt-1">{error}</p> : hint ? <p className="text-[10px] text-[#BBB] mt-1">{hint}</p> : null}
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-[#E8E2D9] overflow-hidden mb-6">
      <div className="px-6 md:px-8 py-4 border-b border-[#E8E2D9]"><h2 className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C]">{title}</h2></div>
      <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-5">{children}</div>
    </div>
  )
}

// Keuzelijst uit een lookup; een waarde die niet (meer) in de lijst staat blijft zichtbaar.
// Is de lijst leeg, dan valt hij terug op een tekstveld.
function Sel({ options, value, onChange, invalid, showCode, label, name }: {
  options: Opt[]; value: string; onChange: (v: string) => void; invalid?: boolean; showCode?: boolean; label?: string; name: string
}) {
  const cls = `${INPUT} ${invalid ? bad : ok}`
  if (!options.length) return <input name={name} value={value} onChange={e => onChange(e.target.value)} className={cls} aria-label={label} />
  const known = options.some(o => o.code === value)
  return (
    <select name={name} value={value} onChange={e => onChange(e.target.value)} className={cls} aria-label={label}>
      <option value="">—</option>
      {value && !known && <option value={value}>{value} (not in list)</option>}
      {options.map(o => <option key={o.code} value={o.code}>{showCode && o.code !== o.label ? `${o.code} — ${o.label}` : o.label}</option>)}
    </select>
  )
}

function AddValue({ onSubmit, movementOptions, placeholder }: {
  onSubmit: (value: string, movement: string) => Promise<string | null>; movementOptions?: Opt[]; placeholder: string
}) {
  const [open, setOpen] = useState(false)
  const [v, setV] = useState('')
  const [mv, setMv] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function go() {
    setBusy(true); setErr('')
    const e = await onSubmit(v, mv)
    setBusy(false)
    if (e) setErr(e)
    else { setOpen(false); setV(''); setMv('') }
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-[10px] tracking-[0.15em] uppercase text-[#C9A84C] mt-2">+ add value</button>
  return (
    <div className="mt-2 flex flex-wrap gap-2 items-center">
      <input value={v} onChange={e => setV(e.target.value)} placeholder={placeholder} autoFocus
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); go() } }}
        className="px-3 py-2 border border-[#E8E2D9] focus:border-[#C9A84C] outline-none bg-[#FAFAF8] text-sm" />
      {movementOptions && (
        <select value={mv} onChange={e => setMv(e.target.value)} className="px-3 py-2 border border-[#E8E2D9] bg-[#FAFAF8] text-sm">
          <option value="">Movement…</option>
          {movementOptions.map(o => <option key={o.code} value={o.code}>{o.label}</option>)}
        </select>
      )}
      <button type="button" onClick={go} disabled={busy} className={GHOST}>{busy ? 'Adding…' : 'Add'}</button>
      <button type="button" onClick={() => { setOpen(false); setErr('') }} className={GHOST}>Cancel</button>
      {err && <p className="w-full text-[11px] text-red-500">{err}</p>}
    </div>
  )
}

function Checks({ options, selected, onChange }: { options: string[]; selected: string[]; onChange: (v: string[]) => void }) {
  const all = Array.from(new Set([...options, ...selected]))
  if (!all.length) return <p className="text-[11px] text-[#BBB]">No options available.</p>
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {all.map(o => (
        <label key={o} className="flex items-center gap-2 text-sm text-[#555] cursor-pointer">
          <input type="checkbox" checked={selected.includes(o)} onChange={e => onChange(e.target.checked ? [...selected, o] : selected.filter(x => x !== o))} />
          {o}
        </label>
      ))}
    </div>
  )
}

export default function WatchForm({ watch }: { watch?: Watch }) {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const { lists, calibers, addLookup, addCaliber } = useWatchLookups()

  const [baseline, setBaseline] = useState<F>(() => init(watch))
  const [f, setF] = useState<F>(() => init(watch))
  const [currentId, setCurrentId] = useState<number | null>(watch?.id ?? null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [dup, setDup] = useState<number | null>(null)
  const [dupOk, setDupOk] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Nog niet geüploade bestanden (alleen bij een nieuw horloge)
  const [mainFile, setMainFile] = useState<File | null>(null)
  const [extraFiles, setExtraFiles] = useState<File[]>([])
  const [pendingFiles, setPendingFiles] = useState<PendingFile[]>([])
  const mainInput = useRef<HTMLInputElement>(null)
  const extraInput = useRef<HTMLInputElement>(null)
  const mainPreview = useMemo(() => (mainFile ? URL.createObjectURL(mainFile) : null), [mainFile])
  const extraPreviews = useMemo(() => extraFiles.map(x => URL.createObjectURL(x)), [extraFiles])
  useEffect(() => () => { if (mainPreview) URL.revokeObjectURL(mainPreview) }, [mainPreview])
  useEffect(() => () => { extraPreviews.forEach(u => URL.revokeObjectURL(u)) }, [extraPreviews])

  const isEdit = !!watch
  const set = <K extends keyof F>(k: K, v: F[K]) => { setF(p => ({ ...p, [k]: v })); setErrors(p => { if (!p[k]) return p; const n = { ...p }; delete n[k]; return n }) }

  // ---- referentie ------------------------------------------------------------
  const refDirty = REF_KEYS.some(k => f[k] !== baseline[k])
  const parts = REF_KEYS.map(k => f[k].trim())
  const complete = parts.every(Boolean)
  const composed = complete ? parts.join('.') : ''
  const modelId = !isEdit || refDirty ? composed : (watch?.model_id ?? composed)

  // Bestaat deze referentie al? (alleen controleren als de referentie nieuw of gewijzigd is)
  useEffect(() => {
    setDupOk(false)
    if (!modelId || (isEdit && !refDirty)) { setDup(null); return }
    let cancelled = false
    const t = setTimeout(async () => {
      let q = supabase.from('watches').select('id').eq('model_id', modelId).limit(1)
      if (currentId != null) q = q.neq('id', currentId)
      const { data } = await q
      if (!cancelled) setDup(data && data.length ? data[0].id : null)
    }, 400)
    return () => { cancelled = true; clearTimeout(t) }
  }, [modelId, refDirty, isEdit, currentId, supabase])

  // ---- uurwerk: kiezen vult movement en complicaties ----------------------------
  function pickCaliber(name: string) {
    const c = calibers.find(x => x.name === name)
    setF(p => ({
      ...p, type_uurwerk: name,
      movement: c?.movement || p.movement,
      complications: c?.complications ?? p.complications,
    }))
    setErrors(p => { const n = { ...p }; delete n.type_uurwerk; return n })
  }

  function codeLabel(kind: Kind, code: string) { return lists[kind].find(o => o.code === code)?.label }

  // ---- validatie --------------------------------------------------------------
  function validate(): Record<string, string> {
    const e: Record<string, string> = {}
    const required: readonly string[] = !isEdit ? NEW_REQUIRED : refDirty ? ['modelnaam', ...REF_KEYS] : ['modelnaam']
    for (const k of required) if (!f[k as keyof F] || !String(f[k as keyof F]).trim()) e[k] = `${FIELD_LABELS[k]} is required.`
    if (f.model_nummer && /[\s.]/.test(f.model_nummer)) e.model_nummer = 'No spaces or dots in the model number.'
    if (f.wijzerplaat && /[\s.]/.test(f.wijzerplaat)) e.wijzerplaat = 'No spaces or dots in the dial code.'
    for (const k of ['jaar_geintroduceerd', 'laatste_jaar_geproduceerd'] as const)
      if (f[k] && (!isInt(f[k]) || f[k].length !== 4)) e[k] = 'Enter a 4-digit year.'
    if (f.limited_edition && !isInt(f.limited_edition)) e.limited_edition = 'Enter a whole number.'
    for (const k of ['prijs_euro', 'prijs_dollar', 'diameter_kast', 'breedte_polsband'] as const)
      if (f[k] && !isNum(f[k])) e[k] = 'Enter a number.'
    if (f.jaar_geintroduceerd && f.laatste_jaar_geproduceerd && isInt(f.jaar_geintroduceerd) && isInt(f.laatste_jaar_geproduceerd) && +f.laatste_jaar_geproduceerd < +f.jaar_geintroduceerd)
      e.laatste_jaar_geproduceerd = 'Last year is before the year introduced.'
    if (youtubeId(f.youtube) === null) e.youtube = 'Not a valid YouTube link or ID.'
    return e
  }

  // Na "opslaan als nieuw" of een eerste opslag wordt doorgestuurd met ?nophoto=<id>: de melding blijft zichtbaar.
  // De melding wordt alleen getoond als het horloge nu echt nog geen foto heeft (anders blijft hij na een reload staan).
  useEffect(() => {
    if (!currentId || !new URLSearchParams(window.location.search).has('nophoto')) return
    hasPublicPhoto(currentId).then(ok => { if (!ok) setMessage({ kind: 'warn', text: NO_PHOTO_NOTICE }) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Heeft het horloge een hoofdfoto of een extra foto? Anders staat het niet in de publieke lijst.
  async function hasPublicPhoto(id: number): Promise<boolean> {
    const { data, error } = await supabase.from('watches').select('image, watch_images(id)').eq('id', id).maybeSingle()
    if (error || !data) return true // bij twijfel geen valse waarschuwing
    return !!data.image || (data.watch_images?.length ?? 0) > 0
  }

  // ---- opslaan ----------------------------------------------------------------
  async function save(mode: 'stay' | 'close' | 'copy') {
    setMessage(null)
    const errs = validate()
    setErrors(errs)
    if (Object.keys(errs).length) { setMessage({ kind: 'err', text: `Not saved: ${Object.keys(errs).length} field(s) need attention.` }); return }
    setSaving(true)
    try {
      const copy = mode === 'copy'
      // Dubbele referentie: nooit stil dubbel opslaan; alleen na expliciete bevestiging (niet bij 'Save as new watch')
      if (!copy && modelId && (!isEdit || refDirty)) {
        let q = supabase.from('watches').select('id').eq('model_id', modelId).limit(1)
        if (currentId != null) q = q.neq('id', currentId)
        const { data: d, error: de } = await q
        if (de) throw new Error(`Could not check for a duplicate reference: ${de.message}`)
        if (d && d.length) {
          setDup(d[0].id as number)
          if (!dupOk) throw new Error(`A watch with this reference already exists (ID ${d[0].id}). Tick "Save anyway" to save a duplicate.`)
        }
      }
      if (copy) {
        if (!modelId) throw new Error('A complete reference is needed to save a copy.')
        const { data } = await supabase.from('watches').select('id').eq('model_id', modelId).limit(1)
        if (data && data.length) throw new Error('Change the reference first: a watch with this reference already exists (ID ' + data[0].id + ').')
      }
      const afwOpt = codeLabel('afwerking', f.afwerking_code)
      const bandOpt = codeLabel('materiaal_polsband', f.materiaal_polsband_code)
      const afwerking = !f.afwerking_code ? null
        : f.afwerking_code === baseline.afwerking_code && watch?.afwerking ? watch.afwerking
        : afwOpt ? `${afwOpt} (${f.afwerking_code})` : f.afwerking_code
      const materiaal_polsband = !f.materiaal_polsband_code ? null
        : f.materiaal_polsband_code === baseline.materiaal_polsband_code && watch?.materiaal_polsband ? watch.materiaal_polsband
        : bandOpt ?? f.materiaal_polsband_code
      const n = (v: string) => (v.trim() ? v.trim() : null)
      const int = (v: string) => (v.trim() ? parseInt(v, 10) : null)
      const payload = {
        modelnaam: n(f.modelnaam), model_id: modelId || null, model_nummer: n(f.model_nummer),
        type: n(f.type), geslacht: n(f.geslacht), materiaal: n(f.materiaal),
        afwerking, afwerking_code: n(f.afwerking_code), model_polsband: n(f.model_polsband),
        materiaal_polsband, materiaal_polsband_code: n(f.materiaal_polsband_code), wijzerplaat: n(f.wijzerplaat),
        breedte_polsband: n(f.breedte_polsband), diameter_kast: n(f.diameter_kast),
        movement: n(f.movement), type_uurwerk: n(f.type_uurwerk),
        complications: f.complications.length ? f.complications : null, stones: f.stones.length ? f.stones : null,
        productie_status: n(f.productie_status), limited_edition: int(f.limited_edition),
        jaar_geintroduceerd: int(f.jaar_geintroduceerd), laatste_jaar_geproduceerd: int(f.laatste_jaar_geproduceerd),
        prijs_euro: n(f.prijs_euro), prijs_dollar: n(f.prijs_dollar),
        youtube: youtubeId(f.youtube) || null, description: f.description.trim() ? f.description : null,
        ...(isEdit && !copy ? { image: n(f.image) } : {}),
      }

      let id = copy ? null : currentId
      if (id == null) {
        const { data, error } = await supabase.from('watches').insert(payload).select('id').single()
        if (error) throw new Error(error.message)
        id = data.id as number
        setCurrentId(id)
      } else {
        const { data, error } = await supabase.from('watches').update(payload).eq('id', id).select('id')
        if (error) throw new Error(error.message)
        if (!data || !data.length) throw new Error('Nothing was updated. Are you signed in as an admin?')
      }

      // Nog niet geüploade foto's en downloads (nieuw horloge)
      const failures: string[] = []
      if (!isEdit && !copy) {
        if (mainFile) {
          const fd = new FormData(); fd.append('file', mainFile); fd.append('watchId', String(id))
          const r = await fetch('/api/upload', { method: 'POST', body: fd })
          if (r.ok) setMainFile(null); else failures.push(`Main photo: ${(await r.json().catch(() => ({}))).error || r.statusText}`)
        }
        const leftover: File[] = []
        for (const file of extraFiles) {
          const fd = new FormData(); fd.append('file', file); fd.append('watchId', String(id))
          const r = await fetch('/api/upload-extra', { method: 'POST', body: fd })
          if (!r.ok) { leftover.push(file); failures.push(`${file.name}: ${(await r.json().catch(() => ({}))).error || r.statusText}`) }
        }
        setExtraFiles(leftover)
        const leftoverFiles: PendingFile[] = []
        for (const p of pendingFiles) {
          const e = await uploadWatchFile(id, p.file, p.title)
          if (e) { failures.push(e); leftoverFiles.push(p) }
        }
        setPendingFiles(leftoverFiles)
      }

      if (failures.length) {
        setMessage({ kind: 'err', text: `Watch saved (ID ${id}), but some uploads failed: ${failures.join(' · ')}. Fix and save again to retry.` })
        return
      }
      // De publieke lijst verbergt horloges zonder foto (zelfde regel als de zoekmachine);
      // daarom na het opslaan de echte stand in de database nakijken.
      const visible = await hasPublicPhoto(id)
      const warn = visible ? '' : '?nophoto=' + id
      if (mode === 'close') { router.push('/admin' + warn); return }
      if (copy || !isEdit) { router.replace(`/admin/watch/${id}/edit${warn}`); return }
      setBaseline(f)
      setMessage(visible
        ? { kind: 'ok', text: 'Saved.' }
        : { kind: 'warn', text: NO_PHOTO_NOTICE })
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Saving failed.' })
    } finally {
      setSaving(false)
    }
  }

  // ---- verwijderen --------------------------------------------------------------
  async function remove() {
    if (!watch) return
    setDeleting(true); setMessage(null)
    try {
      // Eerst de watch zelf; lukt dat niet (fout of 0 rijen) dan stoppen we en blijft alles staan.
      const { data, error } = await supabase.from('watches').delete().eq('id', watch.id).select('id')
      if (error) throw new Error(error.message)
      if (!data || !data.length) throw new Error('Nothing was deleted. Are you signed in as an admin?')

      // De watch is weg; nu opruimen. Fouten worden gemeld, maar zijn niet meer terug te draaien.
      const left: string[] = []
      try {
        const imgs = await fetch(`/api/watch-images?watchId=${watch.id}`)
        if (imgs.ok) {
          const list = (await imgs.json()) as { id: number; filename: string }[]
          for (const im of list) {
            const r = await fetch(`/api/watch-images?id=${im.id}&filename=${encodeURIComponent(im.filename)}`, { method: 'DELETE' })
            if (!r.ok) left.push(`photo ${im.filename}`)
          }
        } else left.push('photo list could not be read')
      } catch { left.push('photos') }
      const { data: files, error: fe } = await supabase.from('watch_files').select('id, filename').eq('watch_id', watch.id)
      if (fe) left.push(`download list: ${fe.message}`)
      else if (files && files.length) {
        const rm = await supabase.storage.from('watch-files').remove(files.map(x => x.filename))
        if (rm.error) left.push(`download files in storage: ${rm.error.message}`)
        const d = await supabase.from('watch_files').delete().eq('watch_id', watch.id)
        if (d.error) left.push(`download records: ${d.error.message}`)
      }
      if (left.length) {
        setMessage({ kind: 'err', text: `Watch ${watch.id} was deleted, but not everything was cleaned up: ${left.join('; ')}.` })
        setDeleting(false); setConfirmDelete(false)
        return
      }
      router.push('/admin')
    } catch (err) {
      setMessage({ kind: 'err', text: err instanceof Error ? err.message : 'Delete failed.' })
      setDeleting(false); setConfirmDelete(false)
    }
  }

  const cls = (k: string) => `${INPUT} ${errors[k] ? bad : ok}`
  const textInput = (k: keyof F, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={f[k] as string} onChange={e => set(k, e.target.value as F[typeof k])} className={cls(k)} {...props} />
  )
  const caliberOpts: Opt[] = calibers.map(c => ({ code: c.name, label: c.name }))
  const complicationOpts = lists.complication.map(o => o.label)

  return (
    <div className="px-6 md:px-10 py-10 max-w-6xl">
      <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">Admin{isEdit ? ` — ID ${watch!.id}` : ''}</p>
      <h1 className="font-serif text-3xl md:text-4xl font-light mb-2">{isEdit ? (watch!.modelnaam || 'Edit Watch') : 'Add New Watch'}</h1>
      <p className="text-xs text-[#AAA] mb-8">
        Reference: <span className="font-mono text-[#C9A84C]">{modelId || '—'}</span>
        {!complete && !(isEdit && !refDirty) && <span className="ml-2">(fill in all six reference parts)</span>}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* FOTO'S EN DOWNLOADS */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          {isEdit ? (
            <ImageUploader watchId={String(watch!.id)} currentImage={watch!.image ? `https://tiinckbwtmwrmmpuhfsy.supabase.co/storage/v1/object/public/watch-images/${encodeURIComponent(watch!.image)}` : null} currentFilename={watch!.image} />
          ) : (
            <>
              <div className="bg-white rounded-xl border border-[#E8E2D9] p-6 flex flex-col items-center">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-4">Hoofdfoto</p>
                <div className="aspect-square w-full bg-[#F8F6F2] rounded-lg flex items-center justify-center overflow-hidden mb-4 cursor-pointer border-2 border-dashed border-transparent hover:border-[#C9A84C] transition-colors"
                  onClick={() => mainInput.current?.click()}
                  onDrop={e => { e.preventDefault(); const x = e.dataTransfer.files[0]; if (x?.type.startsWith('image/')) setMainFile(x) }}
                  onDragOver={e => e.preventDefault()}>
                  {mainPreview
                    ? <img src={mainPreview} alt="Preview" className="object-contain p-4 w-full h-full" />
                    : <p className="text-[10px] text-[#CCC]">Click or drag image</p>}
                </div>
                <input ref={mainInput} type="file" accept="image/*" className="hidden" onChange={e => { const x = e.target.files?.[0]; if (x) setMainFile(x) }} />
                <button type="button" onClick={() => mainInput.current?.click()} className="w-full py-2.5 border border-[#E8E2D9] text-[10px] tracking-[0.2em] uppercase text-[#888] hover:border-[#C9A84C] hover:text-[#C9A84C] transition-colors">
                  {mainFile ? '✓ ' + mainFile.name.substring(0, 22) : 'Choose Image'}
                </button>
              </div>
              <div className="bg-white rounded-xl border border-[#E8E2D9] p-6">
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-3">Extra fotos ({extraFiles.length})</p>
                {extraPreviews.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {extraPreviews.map((p, i) => (
                      <div key={p} className="relative aspect-square bg-[#F8F6F2] rounded overflow-hidden group">
                        <img src={p} alt="" className="object-contain p-1 w-full h-full" />
                        <button type="button" onClick={() => setExtraFiles(prev => prev.filter((_, j) => j !== i))}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity">x</button>
                      </div>
                    ))}
                  </div>
                )}
                <input ref={extraInput} type="file" accept="image/*" multiple className="hidden"
                  onChange={e => { if (e.target.files) setExtraFiles(prev => [...prev, ...Array.from(e.target.files!).filter(x => x.type.startsWith('image/'))]); e.target.value = '' }} />
                <button type="button" onClick={() => extraInput.current?.click()} className="w-full py-2.5 border border-dashed border-[#E8E2D9] text-[10px] tracking-[0.2em] uppercase text-[#AAA] hover:border-[#C9A84C] hover:text-[#C9A84C] transition-colors">
                  + Voeg extra foto toe
                </button>
              </div>
            </>
          )}
          <WatchFiles watchId={isEdit ? watch!.id : null} pending={pendingFiles} onPendingChange={setPendingFiles} />
        </div>

        {/* FORMULIER */}
        <div className="lg:col-span-2">
          <Card title="Model and reference">
            <Field label="Model name *" error={errors.modelnaam} span>
              <Sel name="modelnaam" options={lists.modelnaam} value={f.modelnaam} onChange={v => set('modelnaam', v)} invalid={!!errors.modelnaam} />
              <AddValue placeholder="New model name" onSubmit={async v => { const e = await addLookup('modelnaam', v); if (!e) set('modelnaam', v.trim()); return e }} />
            </Field>
            <div className="md:col-span-2 grid grid-cols-2 md:grid-cols-3 gap-5">
              <Field label="Model number *" error={errors.model_nummer}>{textInput('model_nummer', { placeholder: '15500' })}</Field>
              <Field label="Case material *" error={errors.materiaal}><Sel name="materiaal" options={lists.materiaal} value={f.materiaal} onChange={v => set('materiaal', v)} invalid={!!errors.materiaal} showCode /></Field>
              <Field label="Finish *" error={errors.afwerking_code}><Sel name="afwerking" options={lists.afwerking} value={f.afwerking_code} onChange={v => set('afwerking_code', v)} invalid={!!errors.afwerking_code} showCode /></Field>
              <Field label="Strap model *" error={errors.model_polsband}><Sel name="model_polsband" options={lists.model_polsband} value={f.model_polsband} onChange={v => set('model_polsband', v)} invalid={!!errors.model_polsband} /></Field>
              <Field label="Strap material *" error={errors.materiaal_polsband_code}><Sel name="materiaal_polsband" options={lists.materiaal_polsband} value={f.materiaal_polsband_code} onChange={v => set('materiaal_polsband_code', v)} invalid={!!errors.materiaal_polsband_code} showCode /></Field>
              <Field label="Dial *" error={errors.wijzerplaat}>{textInput('wijzerplaat', { placeholder: '01' })}</Field>
            </div>
            <div className="md:col-span-2 text-xs">
              <span className="text-[#AAA]">Full reference: </span>
              <span className="font-mono text-[#C9A84C]">{modelId || '—'}</span>
              {dup != null && (
                <p className="mt-2 px-3 py-2 bg-amber-50 border border-amber-200 text-amber-800">
                  A watch with this reference already exists. <Link href={`/admin/watch/${dup}/edit`} className="underline" target="_blank">Open ID {dup} →</Link>
                  <label className="flex items-center gap-2 mt-2 cursor-pointer">
                    <input type="checkbox" checked={dupOk} onChange={e => setDupOk(e.target.checked)} />
                    Save anyway (creates a duplicate reference; &quot;Save as new watch&quot; stays blocked)
                  </label>
                </p>
              )}
            </div>
          </Card>

          <Card title="Classification">
            <Field label="Type *" error={errors.type}><Sel name="type" options={lists.type} value={f.type} onChange={v => set('type', v)} invalid={!!errors.type} /></Field>
            <Field label="Gender *" error={errors.geslacht}><Sel name="geslacht" options={lists.geslacht} value={f.geslacht} onChange={v => set('geslacht', v)} invalid={!!errors.geslacht} /></Field>
            <Field label="Status *" error={errors.productie_status}><Sel name="productie_status" options={lists.productie_status} value={f.productie_status} onChange={v => set('productie_status', v)} invalid={!!errors.productie_status} /></Field>
            <Field label="Limited to (pieces produced)" error={errors.limited_edition} hint="Leave empty for regular production, 1 = piece unique.">{textInput('limited_edition', { inputMode: 'numeric' })}</Field>
          </Card>

          <Card title="Movement">
            <Field label="Caliber *" error={errors.type_uurwerk}>
              <Sel name="type_uurwerk" options={caliberOpts} value={f.type_uurwerk} onChange={pickCaliber} invalid={!!errors.type_uurwerk} />
              <AddValue placeholder="New caliber" movementOptions={lists.movement}
                onSubmit={async (v, mv) => { const e = await addCaliber(v, mv); if (!e) setF(p => ({ ...p, type_uurwerk: v.trim(), movement: mv || p.movement })); return e }} />
            </Field>
            <Field label="Movement" hint="Filled in automatically when you pick a caliber."><Sel name="movement" options={lists.movement} value={f.movement} onChange={v => set('movement', v)} /></Field>
            <div className="md:col-span-2">
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-2">Complications</p>
              <Checks options={complicationOpts} selected={f.complications} onChange={v => set('complications', v)} />
            </div>
            <div className="md:col-span-2">
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA] mb-2">Stones</p>
              <Checks options={lists.stone.map(o => o.label)} selected={f.stones} onChange={v => set('stones', v)} />
            </div>
          </Card>

          <Card title="Case, strap and production">
            <Field label="Case diameter (mm)" error={errors.diameter_kast}>{textInput('diameter_kast', { inputMode: 'decimal' })}</Field>
            <Field label="Strap width (mm)" error={errors.breedte_polsband}>{textInput('breedte_polsband', { inputMode: 'decimal' })}</Field>
            <Field label="Year introduced" error={errors.jaar_geintroduceerd}>{textInput('jaar_geintroduceerd', { inputMode: 'numeric', placeholder: '2021' })}</Field>
            <Field label="Last year produced" error={errors.laatste_jaar_geproduceerd}>{textInput('laatste_jaar_geproduceerd', { inputMode: 'numeric' })}</Field>
            <Field label="Price EU (€)" error={errors.prijs_euro}>{textInput('prijs_euro', { inputMode: 'decimal' })}</Field>
            <Field label="Price USA ($)" error={errors.prijs_dollar}>{textInput('prijs_dollar', { inputMode: 'decimal' })}</Field>
            <Field label="YouTube" error={errors.youtube} hint="Link or video ID; only the ID is stored." span>{textInput('youtube', { placeholder: 'https://www.youtube.com/watch?v=…' })}</Field>
            {isEdit && <Field label="Main image filename" span>{textInput('image', { className: `${cls('image')} font-mono`, placeholder: '15500ST.OO.1220ST.01.jpg' })}</Field>}
          </Card>

          <Card title="Description">
            <div className="md:col-span-2"><RichText value={f.description} onChange={v => set('description', v)} placeholder="Describe this watch…" minHeight={240} /></div>
          </Card>

          {/* OPSLAAN */}
          <div className="sticky bottom-0 z-40 -mx-2 px-2 py-4 bg-[#F8F6F2]/95 backdrop-blur border-t border-[#E8E2D9] flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => save('stay')} disabled={saving || deleting}
              className="px-8 py-3 bg-[#C9A84C] text-white text-[11px] tracking-[0.2em] uppercase hover:bg-[#B8973B] transition-colors disabled:opacity-50">
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button type="button" onClick={() => save('close')} disabled={saving || deleting} className={`${GHOST} py-3`}>Save &amp; close</button>
            {isEdit && <button type="button" onClick={() => save('copy')} disabled={saving || deleting} className={`${GHOST} py-3`}>Save as new watch</button>}
            <Link href="/admin" className={`${GHOST} py-3`}>Cancel</Link>
            {message && <span role="status" className={`text-xs ${message.kind === 'ok' ? 'text-green-600' : message.kind === 'warn' ? 'text-amber-700' : 'text-red-500'}`}>{message.text}</span>}
          </div>

          {isEdit && (
            <div className="bg-white rounded-xl border border-red-100 overflow-hidden mt-8">
              <div className="px-6 md:px-8 py-4 border-b border-red-100"><h2 className="text-[10px] tracking-[0.3em] uppercase text-red-400">Danger Zone</h2></div>
              <div className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-[#1A1A1A] mb-1">Delete this watch</p>
                  <p className="text-[11px] text-[#AAA]">Also removes its extra photos and downloads. This cannot be undone.</p>
                </div>
                {confirmDelete ? (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-red-500">Really delete ID {watch!.id}?</span>
                    <button type="button" onClick={remove} disabled={deleting} className="px-5 py-3 bg-red-500 text-white text-[11px] tracking-[0.2em] uppercase hover:bg-red-600 transition-colors rounded-sm disabled:opacity-50">{deleting ? 'Deleting…' : 'Yes, delete'}</button>
                    <button type="button" onClick={() => setConfirmDelete(false)} disabled={deleting} className={GHOST}>Cancel</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmDelete(true)} className="px-6 py-3 bg-red-500 text-white text-[11px] tracking-[0.2em] uppercase hover:bg-red-600 transition-colors rounded-sm">Delete Watch</button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
