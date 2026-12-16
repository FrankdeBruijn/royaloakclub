"use client"

import { useState } from 'react'
import Image from 'next/image'

export const NoImagePlaceholder = ({ className = 'w-16 h-16' }: { className?: string }) => (
  <div className={`${className} opacity-10`} aria-hidden="true">
    <svg viewBox="0 0 200 200" fill="none"><polygon points="70,5 130,5 195,70 195,130 130,195 70,195 5,130 5,70" stroke="#C9A84C" strokeWidth="2" fill="none" /></svg>
  </div>
)

// Probeert `srcs` op volgorde; als de hoofdfoto ontbreekt of niet laadt valt hij terug
// op de volgende foto in plaats van meteen "geen foto" te tonen.
export default function WatchImage({ srcs, alt, size = 200, className = '' }: { srcs: string[]; alt: string; size?: number; className?: string }) {
  const [index, setIndex] = useState(0)
  if (index >= srcs.length) return <NoImagePlaceholder />
  return (
    <Image src={srcs[index]} alt={alt} width={size} height={size} unoptimized
      className={`object-contain ${className}`} onError={() => setIndex(i => i + 1)} />
  )
}
