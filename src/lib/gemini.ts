import 'server-only'

import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { GoogleGenAI } from '@google/genai'
import {
  formatGeminiLabel,
  getModelOption,
  isGeminiModelForTask,
} from '@/office/models'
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

export type InlineImage = {
  mimeType: string
  data: string
}

/** Input multimodal (gambar) pada Interactions API baru tersedia di v1beta. */
const GEMINI_API_VERSION = 'v1beta'

function buildInteractionInput(prompt: string, images?: InlineImage[]) {
  if (!images || images.length === 0) return prompt

  return [
    { type: 'text' as const, text: prompt },
    ...images.map((image) => ({
      type: 'image' as const,
      data: image.data,
      mime_type: image.mimeType,
    })),
  ]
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
  images,
}: {
  taskType: TaskType
  modelId: string
  prompt: string
  sessionId?: string
  images?: InlineImage[]
}): Promise<GeneratedAsset> {
  const model = getModelOption(modelId)
  const supported = model
    ? model.provider === 'gemini' && model.taskTypes.includes(taskType)
    : isGeminiModelForTask(modelId, taskType)
  if (!supported) {
    throw new GeminiGenerationError(
      'Model tidak mendukung jenis tugas ini.',
      'INVALID_MODEL',
      400,
    )
  }
  const modelLabel = model?.label ?? formatGeminiLabel(modelId)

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

  const ai = new GoogleGenAI({ apiKey, apiVersion: GEMINI_API_VERSION })

  const interaction = await ai.interactions.create({
    model: modelId,
    input: buildInteractionInput(prompt, images),
    stream: false,
    response_format:
      taskType === 'image'
        ? {
            type: 'image',
            aspect_ratio: '4:3',
            image_size: '1K',
          }
        : {
            type: 'video',
            aspect_ratio: '16:9',
            duration: '10s',
            resolution: '720p',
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
    modelId,
    modelLabel,
    provider: 'gemini',
  }
}

const TEXT_SYSTEM_PROMPT = `Anda adalah penulis profesional di Virtual AI Office.
Tulis dalam Bahasa Indonesia yang jelas, hidup, dan terstruktur.
Ikuti brief pengguna dengan setia. Untuk naskah atau cerita, gunakan format yang mudah dibaca.
Jangan menambahkan catatan meta, penjelasan proses, atau disclaimer kecuali diminta.`

const CODING_SYSTEM_PROMPT = `Anda adalah software engineer senior di Virtual AI Office.
Tulis kode yang bersih, aman, dan siap dipakai. Ikuti brief pengguna.
Sertakan struktur file, dependency penting, dan contoh penggunaan bila relevan.
Gunakan Bahasa Indonesia untuk penjelasan singkat, tetapi kode dan identifier tetap dalam bahasa Inggris.
Jangan menambahkan catatan meta atau disclaimer kecuali diminta.`

export async function generateGeminiText({
  modelId,
  prompt,
  taskType,
  instructions,
  images,
}: {
  modelId: string
  prompt: string
  taskType: 'text' | 'coding'
  instructions?: string
  images?: InlineImage[]
}) {
  const model = getModelOption(modelId)
  const supported = model
    ? model.provider === 'gemini' && model.taskTypes.includes(taskType)
    : isGeminiModelForTask(modelId, taskType)
  if (!supported) {
    throw new GeminiGenerationError(
      'Model tidak mendukung tugas ini.',
      'INVALID_MODEL',
      400,
    )
  }
  const modelLabel = model?.label ?? formatGeminiLabel(modelId)
  const basePrompt =
    taskType === 'coding' ? CODING_SYSTEM_PROMPT : TEXT_SYSTEM_PROMPT
  const systemPrompt = instructions?.trim()
    ? `${basePrompt}\n\nSpesialisasi karyawan:\n${instructions.trim()}`
    : basePrompt

  const apiKey = await getGeminiApiKey()
  if (!apiKey) {
    throw new GeminiGenerationError(
      'API key Gemini belum diatur. Buka menu Pengaturan untuk menambahkannya.',
      'MISSING_KEY',
      503,
    )
  }

  const ai = new GoogleGenAI({ apiKey, apiVersion: GEMINI_API_VERSION })

  try {
    const interaction = await ai.interactions.create({
      model: modelId,
      input: buildInteractionInput(prompt, images),
      stream: false,
      system_instruction: systemPrompt,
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
      modelId,
      modelLabel,
      provider: 'gemini' as const,
    }
  } catch (error) {
    if (error instanceof GeminiGenerationError) throw error
    const detail = error instanceof Error ? error.message : 'unknown error'
    const lower = detail.toLowerCase()
    if (
      /\b402\b/.test(lower) ||
      lower.includes('prepayment credits') ||
      lower.includes('billing')
    ) {
      throw new GeminiGenerationError(
        'Kredit atau billing Gemini habis. Isi ulang kredit di Google AI Studio, lalu coba lagi.',
        'BILLING_ERROR',
        502,
      )
    }
    throw new GeminiGenerationError(
      `Gemini gagal membuat teks: ${detail}`,
      'GEMINI_ERROR',
      502,
    )
  }
}
