import 'server-only'

import { chmod, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

const DATA_DIR = path.join(process.cwd(), 'data')
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json')

export type ApiKeyProvider = 'gemini' | 'deepseek'

type StoredSettings = {
  geminiApiKey?: string
  deepseekApiKey?: string
  updatedAt?: number
}

export interface ApiKeySettingsStatus {
  configured: boolean
  masked?: string
}

function normalizeKey(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

async function readStoredSettings(): Promise<StoredSettings> {
  try {
    const raw = await readFile(SETTINGS_FILE, 'utf8')
    const parsed = JSON.parse(raw) as StoredSettings
    return {
      geminiApiKey: normalizeKey(parsed.geminiApiKey),
      deepseekApiKey: normalizeKey(parsed.deepseekApiKey),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
    }
  } catch {
    return {}
  }
}

async function writeStoredSettings(settings: StoredSettings): Promise<void> {
  if (!settings.geminiApiKey && !settings.deepseekApiKey) {
    await rm(SETTINGS_FILE, { force: true })
    return
  }

  await mkdir(DATA_DIR, { recursive: true, mode: 0o700 })
  try {
    await chmod(DATA_DIR, 0o700)
  } catch {
    // Beberapa filesystem tidak mengizinkan chmod; abaikan.
  }

  const temporary = `${SETTINGS_FILE}.${Date.now()}.tmp`
  await writeFile(
    temporary,
    JSON.stringify({ ...settings, updatedAt: Date.now() }, null, 2),
    {
      encoding: 'utf8',
      mode: 0o600,
    },
  )
  await rename(temporary, SETTINGS_FILE)
  try {
    await chmod(SETTINGS_FILE, 0o600)
  } catch {
    // Abaikan jika chmod tidak didukung.
  }
}

export function maskApiKey(key: string): string {
  const tail = key.slice(-4)
  return `••••••••${tail}`
}

export async function getGeminiApiKey(): Promise<string | undefined> {
  const settings = await readStoredSettings()
  return settings.geminiApiKey
}

export async function getDeepSeekApiKey(): Promise<string | undefined> {
  const settings = await readStoredSettings()
  return settings.deepseekApiKey
}

export async function isGeminiConfigured(): Promise<boolean> {
  return Boolean(await getGeminiApiKey())
}

export async function isDeepSeekConfigured(): Promise<boolean> {
  return Boolean(await getDeepSeekApiKey())
}

export async function getGeminiSettingsStatus(): Promise<ApiKeySettingsStatus> {
  const key = await getGeminiApiKey()
  if (!key) return { configured: false }
  return { configured: true, masked: maskApiKey(key) }
}

export async function getDeepSeekSettingsStatus(): Promise<ApiKeySettingsStatus> {
  const key = await getDeepSeekApiKey()
  if (!key) return { configured: false }
  return { configured: true, masked: maskApiKey(key) }
}

export async function getProviderSettingsStatus(
  provider: ApiKeyProvider,
): Promise<ApiKeySettingsStatus> {
  return provider === 'gemini'
    ? getGeminiSettingsStatus()
    : getDeepSeekSettingsStatus()
}

export async function saveProviderApiKey(
  provider: ApiKeyProvider,
  rawKey: string,
): Promise<ApiKeySettingsStatus> {
  const key = rawKey.trim()

  if (key.length < 10) {
    throw new Error('API key terlalu pendek.')
  }
  if (key.length > 500) {
    throw new Error('API key terlalu panjang.')
  }
  if (/\s/.test(key)) {
    throw new Error('API key tidak boleh mengandung spasi atau baris baru.')
  }

  const current = await readStoredSettings()
  await writeStoredSettings({
    ...current,
    [provider === 'gemini' ? 'geminiApiKey' : 'deepseekApiKey']: key,
  })

  return { configured: true, masked: maskApiKey(key) }
}

export async function clearProviderApiKey(
  provider: ApiKeyProvider,
): Promise<ApiKeySettingsStatus> {
  const current = await readStoredSettings()
  await writeStoredSettings({
    ...current,
    [provider === 'gemini' ? 'geminiApiKey' : 'deepseekApiKey']: undefined,
  })
  return { configured: false }
}

export async function saveGeminiApiKey(rawKey: string): Promise<ApiKeySettingsStatus> {
  return saveProviderApiKey('gemini', rawKey)
}

export async function clearGeminiApiKey(): Promise<ApiKeySettingsStatus> {
  return clearProviderApiKey('gemini')
}

export async function saveDeepSeekApiKey(rawKey: string): Promise<ApiKeySettingsStatus> {
  return saveProviderApiKey('deepseek', rawKey)
}

export async function clearDeepSeekApiKey(): Promise<ApiKeySettingsStatus> {
  return clearProviderApiKey('deepseek')
}
