"use client"

import type { ReactNode } from 'react'

export const btnGold = 'text-[10px] tracking-[0.2em] uppercase px-4 py-2 bg-[#C9A84C] text-white rounded hover:bg-[#B8973B] transition-colors disabled:opacity-50'
export const btnGhost = 'text-[10px] tracking-[0.2em] uppercase px-3 py-2 text-[#888] hover:text-[#C9A84C] transition-colors disabled:opacity-40'
export const btnDanger = 'text-[10px] tracking-[0.2em] uppercase px-3 py-2 text-red-500 hover:text-red-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed'
export const inputCls = 'border border-[#E8E2D9] rounded px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#C9A84C] min-w-0'

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-2 border-[#C9A84C] border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

export function Banner({ kind, children, onClose }: { kind: 'error' | 'ok'; children: ReactNode; onClose?: () => void }) {
  const cls = kind === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-green-50 text-green-700 border-green-200'
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`border rounded px-4 py-3 text-sm mb-4 flex justify-between gap-4 ${cls}`}>
      <span>{children}</span>
      {onClose && <button onClick={onClose} className="text-xs opacity-60 hover:opacity-100" aria-label="Dismiss">✕</button>}
    </div>
  )
}

// Bevestigingsvenster (voor hernoemen met verhuizen, verwijderen, enz.)
export function ConfirmDialog({ title, children, confirmLabel, cancelLabel = 'Cancel', busy, onConfirm, onCancel, extra }: {
  title: string; children: ReactNode; confirmLabel: string; cancelLabel?: string; busy?: boolean
  onConfirm: () => void; onCancel: () => void; extra?: ReactNode
}) {
  return (
    <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-xl">
        <h3 className="font-serif text-xl mb-3">{title}</h3>
        <div className="text-sm text-[#555] leading-relaxed mb-5">{children}</div>
        <div className="flex flex-wrap gap-2 justify-end">
          <button onClick={onCancel} disabled={busy} className={btnGhost}>{cancelLabel}</button>
          {extra}
          <button onClick={onConfirm} disabled={busy} className={btnGold}>{busy ? '...' : confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function PageShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="px-4 md:px-10 py-8 md:py-12 max-w-5xl">
      <p className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C] mb-2">Admin</p>
      <h1 className="font-serif text-3xl md:text-4xl font-light mb-2">{title}</h1>
      {subtitle && <p className="text-[11px] text-[#AAA] mb-8">{subtitle}</p>}
      {children}
    </div>
  )
}
