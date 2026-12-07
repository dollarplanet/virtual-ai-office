import { NextResponse } from 'next/server'
import {
  buildAttachmentContext,
  normalizeIncomingAttachments,
} from '@/lib/attachment-storage'
import { GeminiGenerationError, generateGeminiAsset } from '@/lib/gemini'
import { isGeminiModelForTask } from '@/office/models'
import type { TaskType } from '@/office/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

type Body = {
  taskType?: TaskType
  modelId?: string
  prompt?: string
  sessionId?: string
  attachments?: unknown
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

  const taskType = body.taskType
  const modelId = body.modelId
  const prompt = body.prompt?.trim()

  if (taskType !== 'image' && taskType !== 'video') {
    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_TASK',
        message: 'Jenis tugas harus image atau video.',
      },
      { status: 400 },
    )
  }

  if (!modelId || !isGeminiModelForTask(modelId, taskType)) {
    return NextResponse.json(
      {
        ok: false,
        code: 'INVALID_MODEL',
        message: 'Model tidak mendukung tugas ini.',
      },
      { status: 400 },
    )
  }

  if (!prompt || prompt.length < 3) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_PROMPT', message: 'Prompt terlalu pendek.' },
      { status: 400 },
    )
  }

  if (prompt.length > 4000) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_PROMPT', message: 'Prompt maksimal 4000 karakter.' },
      { status: 400 },
    )
  }

  try {
    const attachments = normalizeIncomingAttachments(body.attachments)
    const attachmentContext = await buildAttachmentContext(attachments)

    const asset = await generateGeminiAsset({
      taskType,
      modelId,
      prompt: `${prompt}${attachmentContext.promptSuffix}`,
      sessionId: body.sessionId,
      images: attachmentContext.images,
    })
    return NextResponse.json(
      { ok: true, ...asset },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (error instanceof GeminiGenerationError) {
      return NextResponse.json(
        { ok: false, code: error.code, message: error.message },
        { status: error.status },
      )
    }

    const raw =
      error instanceof Error ? error.message : 'Terjadi kesalahan saat menghubungi Gemini.'
    console.error('[gemini] generation failed:', raw)

    const lower = raw.toLowerCase()
    let message = `Gemini gagal membuat hasil: ${raw}`

    if (
      lower.includes('api key') ||
      lower.includes('unauthenticated') ||
      lower.includes('permission') ||
      /\b(401|403)\b/.test(lower)
    ) {
      message =
        'API key Gemini tidak valid atau tidak memiliki akses. Periksa key di Pengaturan.'
    } else if (
      /\b402\b/.test(lower) ||
      lower.includes('prepayment credits') ||
      lower.includes('billing')
    ) {
      message =
        'Kredit atau billing Gemini habis. Isi ulang kredit di Google AI Studio, lalu coba lagi.'
    } else if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
      message = 'Kuota atau rate limit Gemini tercapai. Coba lagi beberapa saat lagi.'
    } else if (lower.includes('404') || lower.includes('not found')) {
      message = 'Model Gemini tidak tersedia untuk API key ini. Pilih model lain.'
    } else if (lower.includes('400') || lower.includes('invalid')) {
      message =
        'Permintaan ditolak Gemini. Periksa API key, akses model, dan prompt lalu coba lagi.'
    }

    return NextResponse.json(
      {
        ok: false,
        code: 'GEMINI_ERROR',
        message,
      },
      { status: 502 },
    )
  }
}
