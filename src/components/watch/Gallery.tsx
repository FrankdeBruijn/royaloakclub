"use client"

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'

const Placeholder = () => (
  <svg viewBox="0 0 200 200" fill="none" aria-hidden="true"><polygon points="70,5 130,5 195,70 195,130 130,195 70,195 5,130 5,70" stroke="#C9A84C" strokeWidth="2" fill="none" /></svg>
)

export default function Gallery({ images, modelName }: { images: string[]; modelName: string }) {
  const [broken, setBroken] = useState<Set<string>>(new Set())
  const [active, setActive] = useState(0)
  const [open, setOpen] = useState(false)
  const touchX = useRef<number | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  const valid = images.filter(u => !broken.has(u))
  const count = valid.length
  const idx = Math.min(active, Math.max(count - 1, 0))
  const markBroken = (u: string) => setBroken(prev => new Set(prev).add(u))

  const go = useCallback((d: number) => {
    if (count < 2) return
    setActive(i => (Math.min(i, count - 1) + d + count) % count)
  }, [count])

  const close = useCallback(() => {
    setOpen(false)
    openerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, go, close])

  const onTouchStart = (e: React.TouchEvent) => { touchX.current = e.touches[0].clientX }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return
    const dx = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
  }

  if (count === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg shadow-black/5 p-12 flex items-center justify-center aspect-square">
        <div className="text-center">
          <div className="w-24 h-24 mx-auto mb-4 opacity-10"><Placeholder /></div>
          <p className="text-[10px] tracking-[0.2em] uppercase text-[#AAA]">No image available</p>
        </div>
      </div>
    )
  }

  const current = valid[idx]

  return (
    <div>
      <div
        className="bg-white rounded-2xl shadow-lg shadow-black/5 aspect-square relative overflow-hidden mb-3"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#C9A84C]/5 to-transparent" aria-hidden />
        <button
          type="button"
          onClick={e => { openerRef.current = e.currentTarget; setOpen(true) }}
          aria-label={`Enlarge image of ${modelName}`}
          className="absolute inset-0 p-8 flex items-center justify-center cursor-zoom-in focus-visible:outline-2 focus-visible:outline-[#C9A84C]"
        >
          <Image src={current} alt={modelName} width={600} height={600} priority={idx === 0} unoptimized
            className="object-contain relative z-10 w-full h-full" onError={() => markBroken(current)} />
        </button>
        {count > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image"
              className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-[#E8E2D9] text-[#555] flex items-center justify-center">‹</button>
            <button type="button" onClick={() => go(1)} aria-label="Next image"
              className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/80 hover:bg-white border border-[#E8E2D9] text-[#555] flex items-center justify-center">›</button>
            <div className="absolute bottom-4 right-4 z-20 bg-black/30 text-white text-[10px] tracking-[0.1em] px-2 py-1 rounded" aria-live="polite">
              {idx + 1} / {count}
            </div>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="flex gap-2 flex-wrap">
          {valid.map((img, i) => (
            <li key={img}>
              <button type="button" onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-current={i === idx}
                className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all bg-white p-1 ${i === idx ? 'border-[#C9A84C]' : 'border-transparent hover:border-[#E8E2D9]'}`}>
                <Image src={img} alt="" width={64} height={64} unoptimized loading="lazy" className="object-contain w-full h-full" onError={() => markBroken(img)} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && (
        <div role="dialog" aria-modal="true" aria-label={`${modelName} images`}
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center"
          onClick={close} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <button ref={closeRef} type="button" onClick={close} aria-label="Close"
            className="absolute top-4 right-4 w-11 h-11 text-white text-2xl leading-none rounded-full hover:bg-white/10">×</button>
          {count > 1 && (
            <>
              <button type="button" onClick={e => { e.stopPropagation(); go(-1) }} aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-12 h-12 text-white text-3xl rounded-full hover:bg-white/10">‹</button>
              <button type="button" onClick={e => { e.stopPropagation(); go(1) }} aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 text-white text-3xl rounded-full hover:bg-white/10">›</button>
            </>
          )}
          <div className="w-[min(92vw,1100px)] h-[85vh] flex items-center justify-center" onClick={e => e.stopPropagation()}>
            <Image src={current} alt={modelName} width={1400} height={1400} unoptimized className="object-contain w-full h-full" onError={() => markBroken(current)} />
          </div>
          {count > 1 && <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/80 text-xs tracking-widest">{idx + 1} / {count}</div>}
        </div>
      )}
    </div>
  )
}
