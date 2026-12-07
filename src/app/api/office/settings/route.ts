import { NextResponse } from 'next/server'
import {
  clearProviderApiKey,
  getDeepSeekSettingsStatus,
  getGeminiSettingsStatus,
  getWallTheme,
  saveProviderApiKey,
  saveWallTheme,
  type ApiKeyProvider,
} from '@/lib/settings-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function parseProvider(value: unknown): ApiKeyProvider | null {
  if (value === 'gemini' || value === 'deepseek') return value
  return null
}

export async function GET() {
  const [gemini, deepseek, wallTheme] = await Promise.all([
    getGeminiSettingsStatus(),
    getDeepSeekSettingsStatus(),
    getWallTheme(),
  ])
  return NextResponse.json(
    { gemini, deepseek, wallTheme },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(request: Request) {
  let body: { provider?: unknown; apiKey?: unknown; wallTheme?: unknown }

  try {
    body = (await request.json()) as {
      provider?: unknown
      apiKey?: unknown
      wallTheme?: unknown
    }
  } catch {
    return NextResponse.json(
      { ok: false, message: 'Body JSON tidak valid.' },
      { status: 400 },
    )
  }

  if (body.wallTheme !== undefined) {
    try {
      const wallTheme = await saveWallTheme(body.wallTheme)
      return NextResponse.json(
        { ok: true, wallTheme },
        { headers: { 'Cache-Control': 'no-store' } },
      )
    } catch (error) {
      return NextResponse.json(
        {
          ok: false,
          message:
            error instanceof Error ? error.message : 'Gagal menyimpan tema dinding.',
        },
        { status: 400 },
      )
    }
  }

  const provider = parseProvider(body.provider ?? 'gemini')
  if (!provider) {
    return NextResponse.json(
      { ok: false, message: 'Provider harus gemini atau deepseek.' },
      { status: 400 },
    )
  }

  if (typeof body.apiKey !== 'string') {
    return NextResponse.json(
      { ok: false, message: 'API key wajib berupa teks.' },
      { status: 400 },
    )
  }

  try {
    const status = await saveProviderApiKey(provider, body.apiKey)
    return NextResponse.json(
      { ok: true, provider, status },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: error instanceof Error ? error.message : 'Gagal menyimpan API key.',
      },
      { status: 400 },
    )
  }
}

export async function DELETE(request: Request) {
  const url = new URL(request.url)
  const provider = parseProvider(url.searchParams.get('provider') ?? 'gemini')
  if (!provider) {
    return NextResponse.json(
      { ok: false, message: 'Provider harus gemini atau deepseek.' },
      { status: 400 },
    )
  }

  const status = await clearProviderApiKey(provider)
  return NextResponse.json(
    { ok: true, provider, status },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
