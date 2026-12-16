import SectionTitle from './SectionTitle'

export default function YouTubeEmbed({ id, title }: { id: string; title: string }) {
  return (
    <section className="mb-8 p-6 bg-white rounded-xl border border-[#E8E2D9]">
      <SectionTitle as="h3">Media</SectionTitle>
      <div className="relative w-full aspect-video bg-black/5">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title={`${title} video`}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 w-full h-full border-0"
        />
      </div>
    </section>
  )
}
