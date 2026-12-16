import type { Metadata } from 'next'
import NewsList from '@/components/content/NewsList'

export const revalidate = 60
export const metadata: Metadata = { title: 'News — Royal Oak Club', description: 'The latest news from the Royal Oak Club.' }

export default function NewsPage() {
  return <NewsList page={1} />
}
