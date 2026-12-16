import { fileUrl } from '@/lib/format'
import SectionTitle from './SectionTitle'
import { fileKind, type FileKind } from './watch-utils'

export type FileItem = { filename: string; title: string | null }

function FileIcon({ kind }: { kind: FileKind }) {
  const color = kind === 'pdf' ? '#B3402E' : kind === 'doc' ? '#3F6BA8' : kind === 'zip' ? '#8A6D1F' : '#888'
  const tag = kind === 'other' ? '' : kind.toUpperCase()
  return (
    <svg viewBox="0 0 24 28" width="22" height="26" aria-hidden="true" className="flex-shrink-0">
      <path d="M3 1h12l6 6v19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z" fill="#fff" stroke={color} strokeWidth="1.5" />
      <path d="M15 1v6h6" fill="none" stroke={color} strokeWidth="1.5" />
      {tag && <text x="11.5" y="21" textAnchor="middle" fontSize="6" fontWeight="700" fill={color} fontFamily="sans-serif">{tag}</text>}
    </svg>
  )
}

export default function FileList({ title, files }: { title: string; files: FileItem[] }) {
  if (files.length === 0) return null
  return (
    <section className="mb-8 p-6 bg-white rounded-xl border border-[#E8E2D9]">
      <SectionTitle as="h3">{title}</SectionTitle>
      <ul className="space-y-2">
        {files.map(f => (
          <li key={f.filename}>
            <a
              href={fileUrl(f.filename)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-sm text-[#1A1A1A] hover:text-[#C9A84C] transition-colors break-words"
            >
              <FileIcon kind={fileKind(f.filename)} />
              <span className="min-w-0">{f.title || f.filename}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
