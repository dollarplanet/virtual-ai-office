import 'server-only'

import { readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { getDb } from '@/lib/mongodb'
import {
  DEFAULT_WALL_THEME_ID,
  isWallThemeId,
  type WallThemeId,
} from '@/office/wall-themes'

const COLLECTION = 'settings'
const DOCUMENT_ID = 'api-keys'
const LEGACY_SETTINGS_FILE = path.join(process.cwd(), 'data', 'settings.json')

export type ApiKeyProvider = 'gemini' | 'deepseek'

type StoredSettings = {
  geminiApiKey?: string
  deepseekApiKey?: string
  wallTheme?: WallThemeId
  updatedAt?: number
}

type SettingsDocument = StoredSettings & {
  _id: string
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

async function readLegacySettings(): Promise<StoredSettings> {
  try {
    const raw = await readFile(LEGACY_SETTINGS_FILE, 'utf8')
    const parsed = JSON.parse(raw) as StoredSettings
    return {
      geminiApiKey: normalizeKey(parsed.geminiApiKey),
      deepseekApiKey: normalizeKey(parsed.deepseekApiKey),
      wallTheme: isWallThemeId(parsed.wallTheme) ? parsed.wallTheme : undefined,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
    }
  } catch {
    return {}
  }
}

async function readStoredSettings(): Promise<StoredSettings> {
  const db = await getDb()
  const document = await db
    .collection<SettingsDocument>(COLLECTION)
    .findOne({ _id: DOCUMENT_ID })

  if (document) {
    // MongoDB sudah menjadi sumber utama. Hapus file key lama bila masih ada
    // agar API key tidak tersimpan ganda di disk.
    await rm(LEGACY_SETTINGS_FILE, { force: true }).catch(() => {})
    return {
      geminiApiKey: normalizeKey(document.geminiApiKey),
      deepseekApiKey: normalizeKey(document.deepseekApiKey),
      wallTheme: isWallThemeId(document.wallTheme) ? document.wallTheme : undefined,
      updatedAt:
        typeof document.updatedAt === 'number' ? document.updatedAt : undefined,
    }
  }

  // Migrasi sekali dari penyimpanan file lama jika MongoDB belum punya data.
  const legacy = await readLegacySettings()
  if (legacy.geminiApiKey || legacy.deepseekApiKey) {
    try {
      await writeStoredSettings(legacy)
      await rm(LEGACY_SETTINGS_FILE, { force: true }).catch(() => {})
    } catch {
      // Jika MongoDB sedang tidak tersedia, tetap gunakan file lama.
    }
    return legacy
  }

  return {}
}

async function writeStoredSettings(settings: StoredSettings): Promise<void> {
  const db = await getDb()
  const set: Record<string, unknown> = { updatedAt: Date.now() }
  const unset: Record<string, ''> = {}

  const geminiApiKey = normalizeKey(settings.geminiApiKey)
  const deepseekApiKey = normalizeKey(settings.deepseekApiKey)

  if (geminiApiKey) set.geminiApiKey = geminiApiKey
  else unset.geminiApiKey = ''
  if (deepseekApiKey) set.deepseekApiKey = deepseekApiKey
  else unset.deepseekApiKey = ''
  if (settings.wallTheme) set.wallTheme = settings.wallTheme
  else unset.wallTheme = ''

  await db.collection<SettingsDocument>(COLLECTION).updateOne(
    { _id: DOCUMENT_ID },
    {
      $set: set,
      ...(Object.keys(unset).length > 0 ? { $unset: unset } : {}),
    },
    { upsert: true },
  )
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

export async function getWallTheme(): Promise<WallThemeId> {
  const settings = await readStoredSettings()
  return settings.wallTheme ?? DEFAULT_WALL_THEME_ID
}

export async function saveWallTheme(value: unknown): Promise<WallThemeId> {
  if (!isWallThemeId(value)) {
    throw new Error('Tema warna dinding tidak valid.')
  }
  const current = await readStoredSettings()
  await writeStoredSettings({ ...current, wallTheme: value })
  return value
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
