import 'server-only'

import { readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { getDb } from '@/lib/mongodb'
import {
  DEFAULT_WALL_THEME_ID,
  isWallThemeId,
  type WallThemeId,
} from '@/office/wall-themes'

const META_COLLECTION = 'office_meta'
const META_DOCUMENT_ID = 'workflow'
const LEGACY_SETTINGS_COLLECTION = 'settings'
const LEGACY_SETTINGS_DOCUMENT_ID = 'api-keys'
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
  initialized?: boolean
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

function mapSettings(document: SettingsDocument | null): StoredSettings {
  return {
    geminiApiKey: normalizeKey(document?.geminiApiKey),
    deepseekApiKey: normalizeKey(document?.deepseekApiKey),
    wallTheme: isWallThemeId(document?.wallTheme) ? document.wallTheme : undefined,
    updatedAt:
      typeof document?.updatedAt === 'number' ? document.updatedAt : undefined,
  }
}

async function readStoredSettings(): Promise<StoredSettings> {
  const db = await getDb()
  const metaCollection = db.collection<SettingsDocument>(META_COLLECTION)
  const legacyCollection = db.collection<SettingsDocument>(
    LEGACY_SETTINGS_COLLECTION,
  )
  const metaDocument = await metaCollection.findOne({ _id: META_DOCUMENT_ID })
  const legacyDocument = await legacyCollection
    .findOne({ _id: LEGACY_SETTINGS_DOCUMENT_ID })
    .catch(() => null)

  let settings = mapSettings(metaDocument)
  let migrate = false

  if (legacyDocument) {
    const legacy = mapSettings(legacyDocument)
    settings = {
      geminiApiKey: settings.geminiApiKey ?? legacy.geminiApiKey,
      deepseekApiKey: settings.deepseekApiKey ?? legacy.deepseekApiKey,
      wallTheme: settings.wallTheme ?? legacy.wallTheme,
    }
    migrate = true
  }

  const legacyFile = await readLegacySettings()
  if (legacyFile.geminiApiKey || legacyFile.deepseekApiKey) {
    settings = {
      geminiApiKey: settings.geminiApiKey ?? legacyFile.geminiApiKey,
      deepseekApiKey: settings.deepseekApiKey ?? legacyFile.deepseekApiKey,
      wallTheme: settings.wallTheme ?? legacyFile.wallTheme,
    }
    migrate = true
  }

  if (migrate) {
    try {
      await writeStoredSettings(settings)
      if (legacyDocument) {
        await legacyCollection.drop().catch(() => {})
      }
      await rm(LEGACY_SETTINGS_FILE, { force: true }).catch(() => {})
    } catch {
      // Jika MongoDB sedang tidak tersedia, tetap gunakan data lama.
    }
  } else if (metaDocument?.geminiApiKey || metaDocument?.deepseekApiKey) {
    await rm(LEGACY_SETTINGS_FILE, { force: true }).catch(() => {})
  }

  return settings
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

  await db.collection<SettingsDocument>(META_COLLECTION).updateOne(
    { _id: META_DOCUMENT_ID },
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
