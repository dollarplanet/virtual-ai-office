'use client'

import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'

import { cn } from '@/lib/cn'
import { getAttachmentExtension } from '@/office/attachments'
import type { TaskAttachment } from '@/office/types'

export function AttachmentThumbnail({
  attachment,
  className,
}: {
  attachment: TaskAttachment
  className?: string
}) {
  if (attachment.kind === 'image') {
    return (
      <div
        className={cn(
          'overflow-hidden rounded-lg border border-white/10 bg-black',
          className,
        )}
      >
        <img
          src={attachment.url}
          alt={attachment.name}
          className="h-full w-full object-cover"
        />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-lg border border-cyan-300/15 bg-gradient-to-br from-cyan-300/[0.09] via-office-900 to-black/40',
        className,
      )}
    >
      <div className="flex h-full flex-col p-1.5">
        <div className="flex items-center justify-between text-cyan-300/80">
          <span className="text-[7px] font-bold uppercase tracking-[0.14em]">
            {getAttachmentExtension(attachment.name) || 'TXT'}
          </span>
          <FileText size={9} />
        </div>
        <DocumentThumbnailText attachment={attachment} />
      </div>
    </div>
  )
}

function DocumentThumbnailText({ attachment }: { attachment: TaskAttachment }) {
  const [preview, setPreview] = useState('')

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    fetch(attachment.url, {
      headers: { Range: 'bytes=0-700' },
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.text() : ''))
      .then((text) => {
        if (cancelled) return
        setPreview(text.replace(/\s+/g, ' ').trim().slice(0, 260))
      })
      .catch(() => {
        // Preview hanya dekoratif; thumbnail tetap tampil dengan ikon.
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [attachment.url])

  return (
    <p className="mt-1 flex-1 overflow-hidden break-words text-[6.5px] leading-[1.35] text-slate-400/85">
      {preview || 'Dokumen teks'}
    </p>
  )
}
