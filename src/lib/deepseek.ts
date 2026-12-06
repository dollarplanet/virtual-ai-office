import 'server-only'

import { getModelOption } from '@/office/models'
import { getDeepSeekApiKey } from '@/lib/settings-store'

export class DeepSeekGenerationError extends Error {
  code: string
  status: number

  constructor(message: string, code: string, status: number) {
    super(message)
    this.name = 'DeepSeekGenerationError'
    this.code = code
    this.status = status
  }
}

const DEEPSEEK_URL = 'https://api.deepseek.com/chat/completions'

const SYSTEM_PROMPT = `Anda adalah penulis profesional di Virtual AI Office.
Tulis dalam Bahasa Indonesia yang jelas, hidup, dan terstruktur.
Ikuti brief pengguna dengan setia. Untuk naskah atau cerita, gunakan format yang mudah dibaca.
Jangan menambahkan catatan meta, penjelasan proses, atau disclaimer kecuali diminta.`

function mapHttpError(status: number, detail: string): DeepSeekGenerationError {
  if (status === 401 || status === 403) {
    return new DeepSeekGenerationError(
      'API key DeepSeek tidak valid atau tidak memiliki akses. Periksa key di Pengaturan.',
      'AUTH_ERROR',
      502,
    )
  }
  if (status === 402) {
    return new DeepSeekGenerationError(
      'Saldo atau kuota DeepSeek tidak mencukupi.',
      'INSUFFICIENT_BALANCE',
      502,
    )
  }
  if (status === 429) {
    return new DeepSeekGenerationError(
      'Rate limit DeepSeek tercapai. Coba lagi beberapa saat lagi.',
      'RATE_LIMIT',
      502,
    )
  }
  if (status === 400 || status === 404) {
    return new DeepSeekGenerationError(
      `Permintaan teks ditolak DeepSeek. Periksa model dan prompt. ${detail}`.trim(),
      'BAD_REQUEST',
      502,
    )
  }
  return new DeepSeekGenerationError(
    `DeepSeek gagal membuat teks (${status}). ${detail}`.trim(),
    'DEEPSEEK_ERROR',
    502,
  )
}

export async function generateDeepSeekText({
  modelId,
  prompt,
}: {
  modelId: string
  prompt: string
}) {
  const model = getModelOption(modelId)
  if (
    !model ||
    model.provider !== 'deepseek' ||
    !model.taskTypes.includes('text')
  ) {
    throw new DeepSeekGenerationError(
      'Model tidak mendukung tugas Teks.',
      'INVALID_MODEL',
      400,
    )
  }

  const apiKey = await getDeepSeekApiKey()
  if (!apiKey) {
    throw new DeepSeekGenerationError(
      'API key DeepSeek belum diatur. Buka menu Pengaturan untuk menambahkannya.',
      'MISSING_KEY',
      503,
    )
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 4 * 60 * 1000)

  try {
    const response = await fetch(DEEPSEEK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model.id,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        stream: false,
        temperature: 0.7,
        max_tokens: 8192,
      }),
      signal: controller.signal,
    })

    const raw = await response.text()
    type DeepSeekResponse = {
      choices?: Array<{ message?: { content?: string } }>
      error?: { message?: string }
    }
    let payload: DeepSeekResponse | null = null

    try {
      payload = JSON.parse(raw) as DeepSeekResponse
    } catch {
      payload = null
    }

    if (!response.ok) {
      const detail = payload?.error?.message || raw.slice(0, 300)
      throw mapHttpError(response.status, detail)
    }

    const text = payload?.choices?.[0]?.message?.content?.trim()
    if (!text) {
      throw new DeepSeekGenerationError(
        'DeepSeek tidak mengembalikan teks. Coba prompt lain.',
        'NO_OUTPUT',
        502,
      )
    }

    return {
      text,
      modelId: model.id,
      modelLabel: model.label,
      provider: 'deepseek' as const,
    }
  } catch (error) {
    if (error instanceof DeepSeekGenerationError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new DeepSeekGenerationError(
        'Waktu generate teks habis (4 menit). Coba prompt yang lebih singkat.',
        'TIMEOUT',
        504,
      )
    }
    throw new DeepSeekGenerationError(
      `Tidak dapat menghubungi DeepSeek: ${
        error instanceof Error ? error.message : 'unknown error'
      }`,
      'NETWORK_ERROR',
      502,
    )
  } finally {
    clearTimeout(timeout)
  }
}
