import type { Metadata } from 'next'
import CmsPage from '@/components/content/CmsPage'
import { getPage } from '@/components/content/pages'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPage('history')
  return { title: `${p.title} — Royal Oak Club`, description: 'The history of the Audemars Piguet Royal Oak, from 1972 to today.' }
}

export default function HistoryPage() {
  return <CmsPage slug="history" label="Background" />
}
