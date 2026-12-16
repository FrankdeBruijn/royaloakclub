import { sanitizeHtml } from '@/lib/format'
import SectionTitle from './SectionTitle'
import styles from './Description.module.css'

export default function Description({ html }: { html: string }) {
  return (
    <section className="mb-8 p-6 bg-white rounded-xl border border-[#E8E2D9]">
      <SectionTitle>About</SectionTitle>
      <div className={styles.prose} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />
    </section>
  )
}
