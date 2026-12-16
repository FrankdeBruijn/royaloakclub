"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'
import AdminNav from '@/components/AdminNav'
import WatchForm from '@/components/admin/WatchForm'

export default function NewWatchPage() {
  const [email, setEmail] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const router = useRouter()

  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push('/login')
      else { setEmail(user.email ?? null); setReady(true) }
    })
  }, [router])

  return (
    <main className="min-h-screen bg-[#F8F6F2]">
      <AdminNav email={email} />
      {ready && <WatchForm />}
    </main>
  )
}
