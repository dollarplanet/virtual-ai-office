import { NextResponse } from 'next/server'
import {
  buildAttachmentContext,
  normalizeIncomingAttachments,
} from '@/lib/attachment-storage'
import { DeepSeekGenerationError, generateDeepSeekText } from '@/lib/deepseek'
import { GeminiGenerationError, generateGeminiText } from '@/lib/gemini'
import { getModelOption, isGeminiModelForTask } from '@/office/models'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

type Body = {
  taskType?: 'text' | 'coding'
  modelId?: string
  prompt?: string
  instructions?: string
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

  if (body.taskType !== 'text' && body.taskType !== 'coding') {
    return NextResponse.json(
      { ok: false, code: 'INVALID_TASK', message: 'Jenis tugas harus text atau coding.' },
      { status: 400 },
    )
  }

  const taskType = body.taskType
  const modelId = body.modelId
  const knownModel = getModelOption(modelId)
  const isGemini = Boolean(modelId && isGeminiModelForTask(modelId, taskType))
  const isDeepSeek = Boolean(
    knownModel?.provider === 'deepseek' &&
      knownModel.taskTypes.includes(taskType),
  )

  if (!modelId || (!isGemini && !isDeepSeek)) {
    return NextResponse.json(
      { ok: false, code: 'INVALID_MODEL', message: 'Model tidak mendukung tugas ini.' },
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

  const instructions = body.instructions?.trim() || undefined
  const attachments = normalizeIncomingAttachments(body.attachments)
  const attachmentContext = await buildAttachmentContext(attachments)
  const promptWithAttachments = `${prompt}${attachmentContext.promptSuffix}`
  const imageNote =
    !isGemini && attachmentContext.images.length > 0
      ? `\n\nCatatan: ${attachmentContext.imageNames.length} lampiran gambar tidak dapat dibaca oleh model teks ini. Gunakan nama dan konteks lampiran sebagai rujukan.`
      : ''

  try {
    const result = isGemini
      ? await generateGeminiText({
          modelId,
          prompt: promptWithAttachments,
          taskType,
          instructions,
          images: attachmentContext.images,
        })
      : await generateDeepSeekText({
          modelId,
          prompt: `${promptWithAttachments}${imageNote}`,
          taskType,
          instructions,
        })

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
