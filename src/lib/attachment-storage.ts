import 'server-only'

import { randomUUID } from 'node:crypto'
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  MAX_ATTACHMENT_BYTES,
  MAX_TASK_ATTACHMENTS,
  resolveAttachmentType,
  validateAttachmentMeta,
  type ResolvedAttachmentType,
} from '@/office/attachments'
import type { TaskAttachment } from '@/office/types'

const ATTACHMENT_URL_PREFIX = '/api/office/attachments/'

export function getAttachmentsDirectory() {
  return path.join(process.cwd(), 'data', 'attachments')
}

export function getAttachmentFileName(url: string) {
  if (!url.startsWith(ATTACHMENT_URL_PREFIX)) return null
  const fileName = url.slice(ATTACHMENT_URL_PREFIX.length)
  if (!/^[a-zA-Z0-9._-]+$/.test(fileName) || fileName.includes('..')) {
    return null
  }
  return fileName
}

function sanitizeDisplayName(name: string) {
  return name
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)
}

function hasImageSignature(buffer: Buffer, extension: string) {
  if (extension === 'png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    )
  }

  if (extension === 'jpg' || extension === 'jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }

  if (extension === 'gif') {
    const header = buffer.subarray(0, 6).toString('ascii')
    return header === 'GIF87a' || header === 'GIF89a'
  }

  if (extension === 'webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    )
  }

  return false
}

/**
 * Memastikan isi file benar-benar gambar atau teks UTF-8, bukan file biner
 * yang disamarkan dengan ekstensi yang diizinkan.
 */
export function isAttachmentContentValid(
  meta: ResolvedAttachmentType,
  buffer: Buffer,
) {
  if (meta.kind === 'image') {
    return hasImageSignature(buffer, meta.extension)
  }

  if (buffer.includes(0)) return false
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(buffer)
    return true
  } catch {
    return false
  }
}

export async function storeAttachment(
  file: File,
): Promise<{ ok: true; attachment: TaskAttachment } | { ok: false; reason: string }> {
  const meta = validateAttachmentMeta({
    name: file.name,
    size: file.size,
    type: file.type,
  })
  if (!meta.ok) return { ok: false, reason: meta.reason }

  const buffer = Buffer.from(await file.arrayBuffer())
  if (buffer.byteLength > MAX_ATTACHMENT_BYTES) {
    return { ok: false, reason: 'Ukuran file maksimal 5 MB.' }
  }
  if (!isAttachmentContentValid(meta, buffer)) {
    return {
      ok: false,
      reason:
        'Isi file tidak cocok dengan tipe gambar/dokumen teks. Video dan file biner tidak diperbolehkan.',
    }
  }

  const id = randomUUID()
  const fileName = `${id}.${meta.extension}`
  const directory = getAttachmentsDirectory()
  await mkdir(directory, { recursive: true })
  await writeFile(path.join(directory, fileName), buffer)

  return {
    ok: true,
    attachment: {
      id,
      name: sanitizeDisplayName(file.name) || fileName,
      kind: meta.kind,
      mimeType: meta.mimeType,
      size: buffer.byteLength,
      url: `${ATTACHMENT_URL_PREFIX}${fileName}`,
      createdAt: Date.now(),
    },
  }
}

export async function deleteStoredAttachment(fileName: string) {
  if (!/^[a-zA-Z0-9._-]+$/.test(fileName) || fileName.includes('..')) {
    return false
  }
  try {
    await unlink(path.join(getAttachmentsDirectory(), fileName))
    return true
  } catch {
    return false
  }
}

export async function readAttachmentBuffer(
  attachment: Pick<TaskAttachment, 'url'>,
): Promise<Buffer | null> {
  const fileName = getAttachmentFileName(attachment.url)
  if (!fileName) return null

  try {
    const buffer = await readFile(path.join(getAttachmentsDirectory(), fileName))
    if (buffer.byteLength > MAX_ATTACHMENT_BYTES) return null
    return buffer
  } catch {
    return null
  }
}

export async function readTextAttachment(
  attachment: Pick<TaskAttachment, 'url'>,
): Promise<string | null> {
  const buffer = await readAttachmentBuffer(attachment)
  if (!buffer || buffer.includes(0)) return null
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer)
  } catch {
    return null
  }
}

const MAX_TEXT_PER_ATTACHMENT = 8000
const MAX_TEXT_TOTAL = 20000
const MAX_IMAGE_ATTACHMENTS = 2

export type AttachmentContext = {
  promptSuffix: string
  images: Array<{ mimeType: string; data: string }>
  imageNames: string[]
}

/**
 * Menyiapkan isi lampiran untuk prompt model: dokumen teks digabung ke prompt
 * (dipotong agar aman), gambar dikirim sebagai bagian multimodal bila model
 * mendukung.
 */
export async function buildAttachmentContext(
  attachments: TaskAttachment[],
): Promise<AttachmentContext> {
  if (attachments.length === 0) {
    return { promptSuffix: '', images: [], imageNames: [] }
  }

  const sections: string[] = []
  const images: Array<{ mimeType: string; data: string }> = []
  const imageNames: string[] = []
  let remaining = MAX_TEXT_TOTAL
  let skippedText = 0
  let imageTotal = 0

  for (const attachment of attachments) {
    if (attachment.kind === 'document') {
      if (remaining <= 0) {
        skippedText += 1
        continue
      }

      const text = await readTextAttachment(attachment)
      if (!text || !text.trim()) {
        sections.push(
          `Lampiran "${attachment.name}" tidak dapat dibaca sebagai teks.`,
        )
        continue
      }

      const trimmed = text.trim()
      const chunk = trimmed.slice(0, Math.min(MAX_TEXT_PER_ATTACHMENT, remaining))
      remaining -= chunk.length
      sections.push(
        `Isi lampiran "${attachment.name}":\n"""\n${chunk}${
          chunk.length < trimmed.length ? '\n[... isi lampiran dipotong]' : ''
        }\n"""`,
      )
      continue
    }

    imageTotal += 1
    if (images.length >= MAX_IMAGE_ATTACHMENTS) continue
    const buffer = await readAttachmentBuffer(attachment)
    if (!buffer) continue
    images.push({
      mimeType: attachment.mimeType || 'image/png',
      data: buffer.toString('base64'),
    })
    imageNames.push(attachment.name)
  }

  if (skippedText > 0) {
    sections.push(
      `${skippedText} lampiran dokumen lain tidak disertakan karena batas panjang konteks.`,
    )
  }
  if (imageTotal > images.length) {
    sections.push(
      `${imageTotal - images.length} lampiran gambar lain tidak dikirim ke model visual karena batas jumlah lampiran gambar.`,
    )
  }

  return {
    promptSuffix:
      sections.length > 0 ? `\n\nLampiran pendukung:\n${sections.join('\n\n')}` : '',
    images,
    imageNames,
  }
}

/** Normalisasi metadata lampiran yang datang dari body request. */
export function normalizeIncomingAttachments(value: unknown): TaskAttachment[] {
  if (!Array.isArray(value)) return []

  const result: TaskAttachment[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const url = typeof record.url === 'string' ? record.url : ''
    const name = typeof record.name === 'string' ? record.name : ''
    if (!getAttachmentFileName(url) || !name) continue

    const resolved = resolveAttachmentType(name, record.mimeType as string | undefined)
    const kind =
      resolved?.kind ??
      (record.kind === 'image' || record.kind === 'document'
        ? record.kind
        : null)
    if (!kind) continue

    result.push({
      id: typeof record.id === 'string' ? record.id : url,
      name: sanitizeDisplayName(name),
      kind,
      mimeType:
        typeof record.mimeType === 'string'
          ? record.mimeType
          : resolved?.mimeType ?? 'application/octet-stream',
      size: typeof record.size === 'number' ? record.size : 0,
      url,
      createdAt: typeof record.createdAt === 'number' ? record.createdAt : 0,
    })
  }
  return result.slice(0, MAX_TASK_ATTACHMENTS)
}
