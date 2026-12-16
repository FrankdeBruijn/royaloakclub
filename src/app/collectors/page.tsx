import type { Metadata } from 'next'
import CmsPage from '@/components/content/CmsPage'
import { getPage } from '@/components/content/pages'

export const revalidate = 60

export async function generateMetadata(): Promise<Metadata> {
  const p = await getPage('collectors')
  return { title: `${p.title} — Royal Oak Club`, description: 'Royal Oak collectables and related items.' }
}

export default function CollectorsPage() {
  return <CmsPage slug="collectors" label="Collectables" />
}
