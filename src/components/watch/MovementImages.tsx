import Image from 'next/image'
import { fileUrl } from '@/lib/format'

export default function MovementImages({ files, caliber }: { files: { filename: string; title: string | null }[]; caliber: string }) {
  if (files.length === 0) return null
  return (
    <div className="grid grid-cols-2 gap-3 mb-8">
      {files.map(f => (
        <figure key={f.filename} className="bg-white rounded-xl border border-[#E8E2D9] p-3 m-0">
          <Image
            src={fileUrl(f.filename)}
            alt={f.title || `Movement ${caliber}`}
            width={400}
            height={400}
            unoptimized
            loading="lazy"
            className="w-full h-auto object-contain"
          />
          {f.title && <figcaption className="mt-2 text-[10px] tracking-[0.15em] uppercase text-[#AAA]">{f.title}</figcaption>}
        </figure>
      ))}
    </div>
  )
}
