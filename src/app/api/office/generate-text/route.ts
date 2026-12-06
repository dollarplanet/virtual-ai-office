import { NextResponse } from 'next/server'
import { DeepSeekGenerationError, generateDeepSeekText } from '@/lib/deepseek'
import { GeminiGenerationError, generateGeminiText } from '@/lib/gemini'
import { getModelOption } from '@/office/models'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

type Body = {
  taskType?: string
  modelId?: string
  prompt?: string
  sessionId?: string
}

export async function POST(request: Request) {
  let body: Body

  try {
    body = (await request.json()) as Body
  } catch {
    return NextResponse.json(
      { ok: false, code: 'BAD_REQUEST', message: 'Body JSON tidak valid.' },
      { status: 400 },
    )
  }

  if (body.taskType !== 'text') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_TASK', message: 'Jenis tugas harus text.' },
      { status: 400 },
    )
  }

  const model = getModelOption(body.modelId)
  if (!model || !model.taskTypes.includes('text')) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_MODEL', message: 'Model tidak mendukung tugas Teks.' },
      { status: 400 },
    )
  }

  const prompt = body.prompt?.trim()
  if (!prompt || prompt.length < 3) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_PROMPT', message: 'Prompt terlalu pendek.' },
      { status: 400 },
    )
  }
  if (prompt.length > 12000) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_PROMPT', message: 'Prompt maksimal 12000 karakter.' },
      { status: 400 },
    )
  }

  try {
    const result =
      model.provider === 'gemini'
        ? await generateGeminiText({ modelId: model.id, prompt })
        : model.provider === 'deepseek'
          ? await generateDeepSeekText({ modelId: model.id, prompt })
          : null

    if (!result) {
      return NextResponse.json(
        { ok: false, code: 'INVALID_PROVIDER', message: 'Provider tidak didukung.' },
        { status: 400 },
      )
    }

    return NextResponse.json(
      { ok: true, ...result },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (
      error instanceof GeminiGenerationError ||
      error instanceof DeepSeekGenerationError
    ) {
      return NextResponse.json(
        { ok: false, code: error.code, message: error.message },
        { status: error.status },
      )
    }

    const message =
      error instanceof Error ? error.message : 'Terjadi kesalahan saat membuat teks.'
    console.error('[text-generation] failed:', message)
    return NextResponse.json(
      { ok: false, code: 'TEXT_ERROR', message: `Gagal membuat teks: ${message}` },
      { status: 502 },
    )
  }
}
