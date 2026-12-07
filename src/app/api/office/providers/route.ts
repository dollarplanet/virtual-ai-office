import { NextResponse } from 'next/server'
import {
  getWallTheme,
  isDeepSeekConfigured,
  isGeminiConfigured,
} from '@/lib/settings-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const [gemini, deepseek, wallTheme] = await Promise.all([
    isGeminiConfigured(),
    isDeepSeekConfigured(),
    getWallTheme(),
  ])
  return NextResponse.json(
    { gemini, deepseek, wallTheme },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
