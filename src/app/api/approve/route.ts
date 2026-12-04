import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'

const SUPABASE_URL = "https://tiinckbwtmwrmmpuhfsy.supabase.co"
const SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!

async function copyImage(sourceFilename: string, newFilename: string): Promise<boolean> {
  try {
    const signedRes = await fetch(
      `${SUPABASE_URL}/storage/v1/object/sign/submissions/${sourceFilename.split('/').map(encodeURIComponent).join('/')}`,
      {
        method: 'POST',
        headers: {
          'apikey': SERVICE_KEY,
          'Authorization': `Bearer ${SERVICE_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ expiresIn: 60 })
      }
    )
    const signedData = await signedRes.json()
    if (!signedData.signedURL) return false

    const signedUrl = `${SUPABASE_URL}/storage/v1${signedData.signedURL}`
    const imgRes = await fetch(signedUrl)
    if (!imgRes.ok) return false
    const blob = await imgRes.arrayBuffer()

    const uploadRes = await fetch(`${SUPABASE_URL}/storage/v1/object/watch-images/${newFilename}`, {
      method: 'POST',
      headers: {
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'image/jpeg',
        'x-upsert': 'true'
      },
      body: new Uint8Array(blob)
    })
    return uploadRes.ok
  } catch {
    return false
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: isAdmin } = await supabase.from('admins').select('email').eq('email', user.email!).single()
  if (!isAdmin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { submission } = await request.json()
  const timestamp = Date.now()

  const fail = (error: string) => NextResponse.json({ error }, { status: 500 })

  // Eerst alle foto's kopiëren. Lukt er één niet, dan stoppen we vóór er iets
  // is aangemaakt en blijft de inzending gewoon in de wachtrij staan.
  let watchImage: string | null = null
  if (submission.image) {
    const newFilename = `approved_${submission.id}_${timestamp}.jpg`
    if (!(await copyImage(submission.image, newFilename))) {
      return fail(`Hoofdfoto kopiëren mislukt (${submission.image}). Er is niets toegevoegd.`)
    }
    watchImage = newFilename
  }

  const extraFiles: string[] = []
  const extras: string[] = submission.extra_images || []
  for (let i = 0; i < extras.length; i++) {
    const extraFilename = `approved_extra_${submission.id}_${timestamp}_${i}.jpg`
    if (!(await copyImage(extras[i], extraFilename))) {
      return fail(`Extra foto ${i + 1} kopiëren mislukt (${extras[i]}). Er is niets toegevoegd.`)
    }
    extraFiles.push(extraFilename)
  }

  // Voeg toe aan watches
  const { data: newWatch, error: insertError } = await supabase.from('watches').insert({
    modelnaam: submission.modelnaam,
    model_id: submission.model_id,
    type: submission.type,
    geslacht: submission.geslacht,
    materiaal: submission.materiaal,
    movement: submission.movement,
    type_uurwerk: submission.type_uurwerk,
    productie_status: submission.productie_status,
    diameter_kast: submission.diameter_kast,
    jaar_geintroduceerd: submission.jaar_geintroduceerd,
    prijs_euro: submission.prijs_euro,
    prijs_dollar: submission.prijs_dollar,
    description: submission.description,
    image: watchImage
  }).select('id').single()

  if (insertError || !newWatch) {
    return fail(`Horloge toevoegen mislukt: ${insertError?.message ?? 'geen resultaat terug'}. De inzending blijft in de wachtrij.`)
  }

  // Extra foto's koppelen. Het horloge bestaat nu al; bij een fout ruimen we het
  // weer op, anders maakt opnieuw goedkeuren een dubbel horloge.
  if (extraFiles.length > 0) {
    const { error: imgError } = await supabase.from('watch_images').insert(
      extraFiles.map((filename, i) => ({ watch_id: newWatch.id, filename, sort_order: i + 1 }))
    )
    if (imgError) {
      await supabase.from('watches').delete().eq('id', newWatch.id)
      return fail(`Extra foto's koppelen mislukt: ${imgError.message}. Er is niets toegevoegd.`)
    }
  }

  // Update status
  const { error: statusError } = await supabase.from('submissions').update({ status: 'approved' }).eq('id', submission.id)
  if (statusError) {
    return NextResponse.json({
      success: true,
      warning: `Horloge staat erin (id ${newWatch.id}), maar de status van de inzending bijwerken mislukte: ${statusError.message}. Niet nogmaals goedkeuren.`
    })
  }

  return NextResponse.json({ success: true })
}
