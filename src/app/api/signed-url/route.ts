import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

const SUPABASE_URL = "https://tiinckbwtmwrmmpuhfsy.supabase.co"
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!

export async function GET(request: NextRequest) {
  // Alleen admins mogen foto's van inzendingen zien.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { data: isAdmin } = await supabase.from('admins').select('email').eq('email', user.email!).single()
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const filename = request.nextUrl.searchParams.get('filename')
  if (!filename) return NextResponse.json({ error: 'Missing filename' }, { status: 400 })

  const path = filename.split('/').map(encodeURIComponent).join('/')
  try {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/submissions/${path}`, {
      method: 'POST',
      headers: {
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ expiresIn: 3600 })
    })

    const data = await res.json()
    if (!data.signedURL) {
      return NextResponse.json({ error: data.message || data.error || 'Bestand niet gevonden in opslag' }, { status: 404 })
    }
    return NextResponse.json({ url: `${SUPABASE_URL}/storage/v1${data.signedURL}` })
  } catch {
    return NextResponse.json({ error: 'Opslag niet bereikbaar' }, { status: 502 })
  }
}
