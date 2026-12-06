import 'server-only'

import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { GoogleGenAI } from '@google/genai'
import { getModelOption } from '@/office/models'
import { getGeminiApiKey } from '@/lib/settings-store'
import type { TaskType } from '@/office/types'

export class GeminiGenerationError extends Error {
  code: string
  status: number

  constructor(message: string, code: string, status: number) {
    super(message)
    this.name = 'GeminiGenerationError'
    this.code = code
    this.status = status
  }
}

export interface GeneratedAsset {
  url: string
  mimeType: string
  modelId: string
  modelLabel: string
  provider: 'gemini'
}

function extensionForMime(mimeType: string, taskType: TaskType) {
  if (mimeType.includes('jpeg')) return 'jpg'
  if (mimeType.includes('webp')) return 'webp'
  if (mimeType.includes('webm')) return 'webm'
  if (mimeType.includes('quicktime')) return 'mov'
  if (mimeType.includes('png')) return 'png'
  return taskType === 'video' ? 'mp4' : 'png'
}

export async function generateGeminiAsset({
  taskType,
  modelId,
  prompt,
  sessionId,
}: {
  taskType: TaskType
  modelId: string
  prompt: string
  sessionId?: string
}): Promise<GeneratedAsset> {
  const model = getModelOption(modelId)
  if (!model || model.provider !== 'gemini' || !model.taskTypes.includes(taskType)) {
    throw new GeminiGenerationError(
      'Model tidak mendukung jenis tugas ini.',
      'INVALID_MODEL',
      400,
    )
  }

  if (taskType !== 'image' && taskType !== 'video') {
    throw new GeminiGenerationError(
      'Hanya tugas Gambar dan Video yang memakai Gemini.',
      'INVALID_TASK',
      400,
    )
  }

  const apiKey = await getGeminiApiKey()
  if (!apiKey) {
    throw new GeminiGenerationError(
      'API key Gemini belum diatur. Buka menu Pengaturan untuk menambahkannya.',
      'MISSING_KEY',
      503,
    )
  }

  const ai = new GoogleGenAI({ apiKey })

  const interaction = await ai.interactions.create({
    model: model.id,
    input: prompt,
    stream: false,
    response_format:
      taskType === 'image'
        ? {
            type: 'image',
            aspect_ratio: '4:3',
            image_size: '1K',
            delivery: 'inline',
          }
        : {
            type: 'video',
            aspect_ratio: '16:9',
            duration: '10s',
            resolution: '720p',
            delivery: 'inline',
          },
  })

  const media = taskType === 'image' ? interaction.output_image : interaction.output_video

  if (!media) {
    const text = interaction.output_text?.trim()
    throw new GeminiGenerationError(
      text ||
        'Gemini tidak mengembalikan media. Coba prompt lain atau periksa akses model di project Anda.',
      'NO_OUTPUT',
      502,
    )
  }

  let buffer: Buffer
  if (media.data) {
    buffer = Buffer.from(media.data, 'base64')
  } else if (media.uri) {
    const download = await fetch(media.uri)
    if (!download.ok) {
      throw new GeminiGenerationError(
        `Gagal mengunduh hasil dari Gemini (${download.status}).`,
        'DOWNLOAD_FAILED',
        502,
      )
    }
    buffer = Buffer.from(await download.arrayBuffer())
  } else {
    throw new GeminiGenerationError(
      'Gemini tidak mengembalikan data atau URI media.',
      'NO_MEDIA_DATA',
      502,
    )
  }

  const mimeType =
    media.mime_type ?? (taskType === 'image' ? 'image/png' : 'video/mp4')
  const extension = extensionForMime(mimeType, taskType)
  const safeSession =
    (sessionId ?? 'asset').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 48) || 'asset'
  const fileName = `${safeSession}-${Date.now()}-${randomUUID().slice(0, 8)}.${extension}`
  const directory = path.join(process.cwd(), 'data', 'generated')

  await mkdir(directory, { recursive: true })
  await writeFile(path.join(directory, fileName), buffer)

  return {
    url: `/api/office/assets/${fileName}`,
    mimeType,
    modelId: model.id,
    modelLabel: model.label,
    provider: 'gemini',
  }
}

const TEXT_SYSTEM_PROMPT = `Anda adalah penulis profesional di Virtual AI Office.
Tulis dalam Bahasa Indonesia yang jelas, hidup, dan terstruktur.
Ikuti brief pengguna dengan setia. Untuk naskah atau cerita, gunakan format yang mudah dibaca.
Jangan menambahkan catatan meta, penjelasan proses, atau disclaimer kecuali diminta.`

export async function generateGeminiText({
  modelId,
  prompt,
}: {
  modelId: string
  prompt: string
}) {
  const model = getModelOption(modelId)
  if (
    !model ||
    model.provider !== 'gemini' ||
    !model.taskTypes.includes('text')
  ) {
    throw new GeminiGenerationError(
      'Model tidak mendukung tugas Teks.',
      'INVALID_MODEL',
      400,
    )
  }

  const apiKey = await getGeminiApiKey()
  if (!apiKey) {
    throw new GeminiGenerationError(
      'API key Gemini belum diatur. Buka menu Pengaturan untuk menambahkannya.',
      'MISSING_KEY',
      503,
    )
  }

  const ai = new GoogleGenAI({ apiKey })

  try {
    const interaction = await ai.interactions.create({
      model: model.id,
      input: prompt,
      stream: false,
      system_instruction: TEXT_SYSTEM_PROMPT,
    })

    const text = interaction.output_text?.trim()
    if (!text) {
      throw new GeminiGenerationError(
        'Gemini tidak mengembalikan teks. Coba prompt lain.',
        'NO_OUTPUT',
        502,
      )
    }

    return {
      text,
      modelId: model.id,
      modelLabel: model.label,
      provider: 'gemini' as const,
    }
  } catch (error) {
    if (error instanceof GeminiGenerationError) throw error
    throw new GeminiGenerationError(
      `Gemini gagal membuat teks: ${
        error instanceof Error ? error.message : 'unknown error'
      }`,
      'GEMINI_ERROR',
      502,
    )
  }
}
