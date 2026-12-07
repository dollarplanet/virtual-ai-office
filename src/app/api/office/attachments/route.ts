import { NextResponse } from 'next/server'
import { storeAttachment } from '@/lib/attachment-storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

export async function POST(request: Request) {
  let form: FormData

  try {
    form = await request.formData()
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Body upload tidak valid.' },
      { status: 400, headers: NO_STORE },
    )
  }

  const file = form.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json(
      { ok: false, message: 'File lampiran tidak ditemukan.' },
      { status: 400, headers: NO_STORE },
    )
  }

  try {
    const result = await storeAttachment(file)
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, message: result.reason },
        { status: 400, headers: NO_STORE },
      )
    }

    return NextResponse.json(
      { ok: true, attachment: result.attachment },
      { headers: NO_STORE },
    )
  } catch (error) {
    console.error(
      '[attachments] gagal menyimpan file:',
      error instanceof Error ? error.message : error,
    )
    return NextResponse.json(
      { ok: false, message: 'Gagal menyimpan lampiran ke server.' },
      { status: 500, headers: NO_STORE },
    )
  }
}
