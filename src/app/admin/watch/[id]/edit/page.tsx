import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import AdminNav from '@/components/AdminNav'
import WatchForm from '@/components/admin/WatchForm'
import type { Watch } from '@/lib/supabase'

export default async function EditWatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  const { data: isAdmin } = await supabase.from('admins').select('email').eq('email', user.email!).single()
  if (!isAdmin) redirect('/')

  const { data: watch } = await supabase.from('watches').select('*').eq('id', id).single()
  if (!watch) redirect('/admin')

  return (
    <main className="min-h-screen bg-[#F8F6F2]">
      <AdminNav email={user.email} />
      <WatchForm key={watch.id} watch={watch as Watch} />
    </main>
  )
}
