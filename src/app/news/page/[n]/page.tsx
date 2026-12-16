import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import NewsList from '@/components/content/NewsList'

export const revalidate = 60

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }): Promise<Metadata> {
  const { n } = await params
  return { title: `News, page ${n} — Royal Oak Club` }
}

export default async function NewsPageN({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params
  const page = Number(n)
  if (!Number.isInteger(page) || page < 1) notFound()
  if (page === 1) redirect('/news')
  return <NewsList page={page} />
}
