import { NextResponse } from 'next/server'
import { isDeepSeekConfigured, isGeminiConfigured } from '@/lib/settings-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const [gemini, deepseek] = await Promise.all([
    isGeminiConfigured(),
    isDeepSeekConfigured(),
  ])
  return NextResponse.json(
    { gemini, deepseek },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
