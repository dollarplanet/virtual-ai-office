import type {
  AttachmentKind,
  AttachmentUploadResult,
  TaskAttachment,
} from './types'

/** Batas ukuran satu lampiran task. */
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024
export const MAX_ATTACHMENT_LABEL = '5 MB'

/** Jumlah maksimal lampiran per task, termasuk lampiran revisi. */
export const MAX_TASK_ATTACHMENTS = 3

/**
 * Nilai untuk atribut `accept` pada input file. Hanya gambar dan dokumen teks
 * yang boleh dilampirkan; video dan file biner lain ditolak.
 */
export const ATTACHMENT_ACCEPT = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.txt',
  '.md',
  '.markdown',
  '.csv',
  '.tsv',
  '.json',
  '.log',
  '.yaml',
  '.yml',
].join(',')

const IMAGE_EXTENSIONS: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
}

const DOCUMENT_EXTENSIONS: Record<string, string> = {
  txt: 'text/plain',
  md: 'text/markdown',
  markdown: 'text/markdown',
  csv: 'text/csv',
  tsv: 'text/tab-separated-values',
  json: 'application/json',
  log: 'text/plain',
  yaml: 'text/yaml',
  yml: 'text/yaml',
}

/** MIME biner/dokumen kantor yang tetap ditolak meski ekstensinya teks. */
const BLOCKED_DOCUMENT_MIME = new Set([
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-rar-compressed',
  'application/x-7z-compressed',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
])

function isBlockedDocumentMime(mime: string) {
  return (
    mime.startsWith('video/') ||
    mime.startsWith('audio/') ||
    mime.startsWith('image/') ||
    BLOCKED_DOCUMENT_MIME.has(mime)
  )
}

export type ResolvedAttachmentType = {
  kind: AttachmentKind
  extension: string
  mimeType: string
}

export type AttachmentValidation =
  | ({ ok: true; name: string; size: number } & ResolvedAttachmentType)
  | { ok: false; reason: string }

export function getAttachmentExtension(name: string) {
  const match = /\.([a-zA-Z0-9]+)$/.exec(name.trim())
  return match ? match[1].toLowerCase() : ''
}

function normalizeMimeType(mimeType: string | undefined) {
  return (mimeType ?? '').split(';')[0].trim().toLowerCase()
}

/**
 * Menentukan jenis lampiran dari nama file (dan mencocokkan MIME bila ada).
 * Mengembalikan `null` untuk video, file biner, atau ekstensi tak dikenal.
 */
export function resolveAttachmentType(
  name: string,
  mimeType?: string,
): ResolvedAttachmentType | null {
  const extension = getAttachmentExtension(name)
  if (!extension) return null
  const mime = normalizeMimeType(mimeType)

  if (mime.startsWith('video/')) return null

  const imageMime = IMAGE_EXTENSIONS[extension]
  if (imageMime) {
    if (mime && !mime.startsWith('image/') && mime !== 'application/octet-stream') {
      return null
    }
    return { kind: 'image', extension, mimeType: imageMime }
  }

  const documentMime = DOCUMENT_EXTENSIONS[extension]
  if (documentMime) {
    if (mime && isBlockedDocumentMime(mime)) {
      return null
    }
    return { kind: 'document', extension, mimeType: documentMime }
  }

  return null
}

export function validateAttachmentMeta(input: {
  name: string
  size: number
  type?: string
}): AttachmentValidation {
  const name = input.name.trim()
  if (!name) {
    return { ok: false, reason: 'Nama file tidak valid.' }
  }

  const resolved = resolveAttachmentType(name, input.type)
  if (!resolved) {
    return {
      ok: false,
      reason:
        'Hanya gambar (PNG, JPG, WEBP, GIF) dan dokumen teks (TXT, MD, CSV, JSON, dll.) yang diperbolehkan.',
    }
  }

  if (input.size <= 0) {
    return { ok: false, reason: 'File kosong.' }
  }
  if (input.size > MAX_ATTACHMENT_BYTES) {
    return {
      ok: false,
      reason: `Ukuran file maksimal ${MAX_ATTACHMENT_LABEL}.`,
    }
  }

  return { ok: true, name, size: input.size, ...resolved }
}

export function isTextDocumentMime(mimeType: string | undefined) {
  const mime = normalizeMimeType(mimeType)
  return (
    mime.startsWith('text/') ||
    mime === 'application/json' ||
    mime === 'application/xml'
  )
}

export function formatAttachmentSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Mengunggah satu file lampiran ke server. Validasi ukuran/tipe dilakukan dua
 * kali: di klien (cepat) dan di server (otoritatif).
 */
export async function uploadTaskAttachment(
  file: File,
): Promise<AttachmentUploadResult> {
  const meta = validateAttachmentMeta({
    name: file.name,
    size: file.size,
    type: file.type,
  })
  if (!meta.ok) {
    return { ok: false, reason: meta.reason }
  }

  try {
    const body = new FormData()
    body.append('file', file)
    const response = await fetch('/api/office/attachments', {
      method: 'POST',
      body,
    })
    const payload = (await response.json().catch(() => null)) as
      | {
          ok?: boolean
          attachment?: TaskAttachment
          message?: string
        }
      | null

    if (!response.ok || !payload?.ok || !payload.attachment) {
      return {
        ok: false,
        reason: payload?.message ?? 'Gagal mengunggah lampiran.',
      }
    }

    return { ok: true, attachment: payload.attachment }
  } catch (error) {
    return {
      ok: false,
      reason:
        error instanceof Error
          ? `Gagal mengunggah lampiran: ${error.message}`
          : 'Gagal mengunggah lampiran.',
    }
  }
}

/** Menghapus file lampiran yang sudah terunggah tetapi batal dipakai. */
export async function deleteTaskAttachment(attachment: TaskAttachment) {
  try {
    await fetch(attachment.url, { method: 'DELETE' })
  } catch {
    // File yatim tidak berbahaya; pembersihan bersifat best-effort.
  }
}
