'use client'

import { useState } from 'react'
import { Loader2, Paperclip, X } from 'lucide-react'

import {
  ATTACHMENT_ACCEPT,
  MAX_ATTACHMENT_LABEL,
  MAX_TASK_ATTACHMENTS,
  deleteTaskAttachment,
  formatAttachmentSize,
  uploadTaskAttachment,
} from '@/office/attachments'
import type { TaskAttachment } from '@/office/types'
import { AttachmentThumbnail } from './AttachmentThumbnail'

export function AttachmentPicker({
  attachments,
  onChange,
  onUploadingChange,
  disabled = false,
  maxFiles = MAX_TASK_ATTACHMENTS,
  label = 'Lampirkan file',
  hint = `Gambar / teks · maks ${MAX_ATTACHMENT_LABEL}`,
}: {
  attachments: TaskAttachment[]
  onChange: (attachments: TaskAttachment[]) => void
  onUploadingChange?: (uploading: boolean) => void
  disabled?: boolean
  maxFiles?: number
  label?: string
  hint?: string
}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const remaining = Math.max(0, maxFiles - attachments.length)
  const locked = disabled || uploading || remaining === 0

  function setBusy(value: boolean) {
    setUploading(value)
    onUploadingChange?.(value)
  }

  async function addFiles(files: File[]) {
    if (files.length === 0) return

    const selected = files
    const accepted = selected.slice(0, remaining)
    const messages: string[] = []

    if (selected.length > remaining) {
      messages.push(
        `Maksimal ${maxFiles} file lampiran. ${selected.length - remaining} file tidak diunggah.`,
      )
    }
    if (accepted.length === 0) {
      setError(messages.join(' '))
      return
    }

    setError(null)
    setBusy(true)
    try {
      const next = [...attachments]
      for (const file of accepted) {
        const result = await uploadTaskAttachment(file)
        if (!result.ok || !result.attachment) {
          messages.push(result.reason ?? 'Gagal mengunggah lampiran.')
          continue
        }
        if (!next.some((item) => item.id === result.attachment?.id)) {
          next.push(result.attachment)
        }
      }
      onChange(next)
    } finally {
      setBusy(false)
      if (messages.length > 0) setError(messages.join(' '))
    }
  }

  function removeAttachment(attachment: TaskAttachment) {
    setError(null)
    onChange(attachments.filter((item) => item.id !== attachment.id))
    void deleteTaskAttachment(attachment)
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label
          className={`inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[10px] font-semibold text-slate-300 hover:border-white/20 hover:bg-white/[0.07] ${
            locked ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
          }`}
        >
          {uploading ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <Paperclip size={12} />
          )}
          {uploading ? 'Mengunggah...' : label}
          <input
            type="file"
            multiple
            accept={ATTACHMENT_ACCEPT}
            disabled={locked}
            className="sr-only"
            onChange={(event) => {
              const input = event.currentTarget
              // FileList bersifat live: salin dulu sebelum input dikosongkan,
              // kalau tidak daftar file ikut kosong dan upload tidak berjalan.
              const files = Array.from(input.files ?? [])
              input.value = ''
              void addFiles(files)
            }}
          />
        </label>
        <span className="text-[8.5px] text-slate-500">
          {remaining === 0 ? `Batas ${maxFiles} lampiran tercapai` : hint} ·{' '}
          {attachments.length}/{maxFiles}
        </span>
      </div>

      {attachments.length > 0 && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="group relative min-w-0 rounded-lg border border-white/[0.08] bg-black/20 p-1"
            >
              <AttachmentThumbnail
                attachment={attachment}
                className="aspect-[4/3] w-full"
              />
              <div className="min-w-0 px-0.5 pt-1">
                <p className="truncate text-[9px] font-semibold text-slate-200">
                  {attachment.name}
                </p>
                <p className="text-[8px] text-slate-500">
                  {formatAttachmentSize(attachment.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeAttachment(attachment)}
                disabled={disabled}
                className="absolute right-1.5 top-1.5 flex size-5 shrink-0 items-center justify-center rounded-md border border-white/15 bg-black/65 text-slate-300 backdrop-blur hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={`Hapus lampiran ${attachment.name}`}
              >
                <X size={11} />
              </button>
            </div>
          ))}
        </div>
      )}

      {error && <p className="mt-1 text-[9px] text-rose-300">{error}</p>}
    </div>
  )
}
