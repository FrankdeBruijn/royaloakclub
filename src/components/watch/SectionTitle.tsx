export default function SectionTitle({ children, as: Tag = 'h2' }: { children: React.ReactNode; as?: 'h2' | 'h3' }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="block w-4 h-px bg-[#C9A84C]" aria-hidden />
      <Tag className="text-[10px] tracking-[0.3em] uppercase text-[#C9A84C]">{children}</Tag>
    </div>
  )
}
