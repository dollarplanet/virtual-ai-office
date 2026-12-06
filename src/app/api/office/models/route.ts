import { NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import {
  classifyGeminiModelId,
  deriveGeminiBadge,
  formatGeminiLabel,
  getModelOption,
  type ModelOption,
} from '@/office/models'
import { getGeminiApiKey } from '@/lib/settings-store'
import type { TaskType } from '@/office/types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const CATEGORY_ORDER: Record<TaskType, number> = {
  image: 0,
  video: 1,
  text: 2,
  coding: 3,
}

const PREFERRED_ORDER: Record<TaskType, string[]> = {
  image: [
    'gemini-nano-banana-2.1',
    'gemini-3.1-flash-image',
    'gemini-3-pro-image',
    'gemini-3.1-flash-lite-image',
    'gemini-2.5-flash-image',
  ],
  video: ['gemini-omni-flash-preview', 'gemini-omni-1.2-flash'],
  text: [
    'gemini-4-hydrogen',
    'gemini-4-carbon',
    'gemini-4-neon',
    'gemini-4-argon',
    'gemini-3.8-flash',
    'gemini-3.7-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.1-pro-preview',
  ],
  coding: [],
}

function rankModel(option: ModelOption): number {
  const task = option.taskTypes[0]
  const category = CATEGORY_ORDER[task] ?? 9
  const preferred = PREFERRED_ORDER[task] ?? []
  const preferredIndex = preferred.indexOf(option.id)
  const secondary = preferredIndex >= 0 ? preferredIndex : 100
  return category * 1000 + secondary
}

function errorMessage(error: unknown): { message: string; status: number } {
  const raw = error instanceof Error ? error.message : 'unknown error'
  const lower = raw.toLowerCase()

  if (/\b(401|403)\b/.test(lower) || lower.includes('api key') || lower.includes('permission')) {
    return {
      message: 'API key Gemini tidak valid atau tidak memiliki akses. Periksa key di Pengaturan.',
      status: 502,
    }
  }
  if (lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      message: 'Kuota atau rate limit Gemini tercapai saat memuat daftar model.',
      status: 502,
    }
  }
  return {
    message: `Gagal memuat daftar model Gemini: ${raw}`,
    status: 502,
  }
}

export async function GET() {
  const apiKey = await getGeminiApiKey()
  if (!apiKey) {
    return NextResponse.json(
      { ok: true, models: [], configured: false },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  }

  const ai = new GoogleGenAI({ apiKey })
  const models: ModelOption[] = []
  const seen = new Set<string>()

  try {
    const pager = await ai.models.list({ config: { pageSize: 1000 } })

    for await (const model of pager) {
      const id = model.name?.replace(/^models\//, '')
      if (!id || seen.has(id)) continue
      if (!model.supportedActions?.includes('generateContent')) continue

      const taskTypes = classifyGeminiModelId(id)
      if (taskTypes.length === 0) continue

      const curated = getModelOption(id)
      const description =
        curated?.description ??
        model.description?.trim().slice(0, 180) ??
        'Model Gemini yang tersedia untuk API key ini.'

      models.push({
        id,
        label: curated?.label ?? model.displayName ?? formatGeminiLabel(id),
        provider: 'gemini',
        taskTypes,
        description:
          description || 'Model Gemini yang tersedia untuk API key ini.',
        badge: curated?.badge ?? deriveGeminiBadge(id, taskTypes),
      })
      seen.add(id)
    }

    models.sort(
      (a, b) => rankModel(a) - rankModel(b) || a.label.localeCompare(b.label),
    )

    return NextResponse.json(
      { ok: true, models, configured: true, fetchedAt: Date.now() },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    const mapped = errorMessage(error)
    console.error('[gemini-models] failed:', error instanceof Error ? error.message : error)
    return NextResponse.json(
      { ok: false, models: [], message: mapped.message },
      { status: mapped.status },
    )
  }
}
