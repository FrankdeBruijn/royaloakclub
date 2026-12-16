"use client"

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase-browser'

// Auth-check voor admin-pagina's: niet ingelogd -> /login.
export function useAdminUser() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) router.push('/login')
      else { setEmail(user.email ?? null); setReady(true) }
    })
  }, [supabase, router])
  return { supabase, email, ready }
}
