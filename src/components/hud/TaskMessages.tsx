'use client'

import { useState } from 'react'
import {
  Check,
  CircleAlert,
  Code2,
  Copy,
  FileText,
  Image as ImageIcon,
  Play,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { getModelOption } from '@/office/models'
import type { ChatMessage } from '@/office/types'

function formatTime(value: number) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function TaskMessages({ messages }: { messages: ChatMessage[] }) {
  if (messages.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/10 px-3 py-5 text-center text-[10px] text-slate-500">
        Belum ada aktivitas untuk task ini.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
    </div>
  )
}

function DocumentBubble({ message }: { message: ChatMessage }) {
  const [copied, setCopied] = useState(false)
  const model = getModelOption(message.modelId)

  async function copyText() {
    try {
      await navigator.clipboard.writeText(message.text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard bisa diblokir browser; teks tetap bisa diseleksi manual.
    }
  }

  return (
    <div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.025] p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[9.5px] font-semibold text-cyan-300">
          <FileText size={11} />
          Teks
          {model && <span className="font-normal text-slate-500">· {model.label}</span>}
        </div>
        <button
          type="button"
          onClick={() => void copyText()}
          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[9px] font-semibold text-slate-400 hover:bg-white/10 hover:text-slate-200"
        >
          {copied ? <Check size={10} /> : <Copy size={10} />}
          {copied ? 'Tersalin' : 'Salin'}
        </button>
      </div>
      <div className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-slate-200">
        {message.text}
      </div>
      <p className="mt-2 text-[8.5px] text-slate-500">{formatTime(message.createdAt)}</p>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === 'tool') {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2">
        <Wrench size={12} className="mt-0.5 shrink-0 text-sky-300" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9.5px] font-semibold text-sky-200">
              {message.toolName ?? 'tool'}
            </span>
            <span className="text-[9px] text-slate-600">{formatTime(message.createdAt)}</span>
          </div>
          <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">{message.text}</p>
        </div>
      </div>
    )
  }

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[86%] rounded-2xl rounded-br-md border border-sky-300/20 bg-sky-300/[0.08] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-sky-300/70">
            Instruksi
          </p>
          <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-slate-100">
            {message.text}
          </p>
          <p className="mt-1 text-right text-[8.5px] text-slate-500">{formatTime(message.createdAt)}</p>
        </div>
      </div>
    )
  }

  if (message.kind === 'image') {
    const mediaModel = getModelOption(message.modelId)
    return (
      <div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.025] p-2">
        {message.assetUrl ? (
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black">
            <img
              src={message.assetUrl}
              alt="Hasil gambar"
              loading="lazy"
              className="max-h-[420px] w-full object-cover"
            />
            <div className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur">
              <ImageIcon size={10} />
              Gemini · {mediaModel?.label ?? 'Live'}
            </div>
            <a
              href={message.assetUrl}
              target="_blank"
              rel="noreferrer"
              className="absolute right-2 top-2 rounded-full border border-white/15 bg-black/55 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur hover:bg-black/75"
            >
              Buka
            </a>
          </div>
        ) : (
          <div className="image-preview relative flex aspect-[4/3] items-end overflow-hidden rounded-xl border border-white/10 p-3">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(255,255,255,0.18),transparent_55%)]" />
            <div className="relative flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur">
              <ImageIcon size={10} />
              Media tidak tersedia
            </div>
          </div>
        )}
        <p className="mt-2 whitespace-pre-line px-1 text-[11px] leading-relaxed text-slate-300">
          {message.text}
        </p>
        <p className="mt-1 px-1 text-[8.5px] text-slate-500">{formatTime(message.createdAt)}</p>
      </div>
    )
  }

  if (message.kind === 'video') {
    const mediaModel = getModelOption(message.modelId)
    return (
      <div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.025] p-2">
        {message.assetUrl ? (
          <div className="relative overflow-hidden rounded-xl border border-white/10 bg-black">
            <video
              src={message.assetUrl}
              controls
              playsInline
              preload="metadata"
              className="w-full bg-black"
            />
            <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/55 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur">
              <Play size={10} fill="currentColor" />
              Gemini · {mediaModel?.label ?? 'Live'}
            </div>
          </div>
        ) : (
          <div className="video-preview relative flex aspect-video items-center justify-center overflow-hidden rounded-xl border border-white/10">
            <div className="flex size-12 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white backdrop-blur">
              <Play size={18} fill="currentColor" />
            </div>
            <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/35 px-2 py-0.5 text-[8.5px] font-semibold text-white/80 backdrop-blur">
              Media tidak tersedia
            </span>
          </div>
        )}
        <p className="mt-2 whitespace-pre-line px-1 text-[11px] leading-relaxed text-slate-300">
          {message.text}
        </p>
        <p className="mt-1 px-1 text-[8.5px] text-slate-500">{formatTime(message.createdAt)}</p>
      </div>
    )
  }

  if (message.kind === 'document') {
    return <DocumentBubble message={message} />
  }

  if (message.kind === 'code') {
    return (
      <div className="rounded-2xl rounded-bl-md border border-white/[0.08] bg-white/[0.025] p-2">
        <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[9.5px] font-semibold text-emerald-300">
          <Code2 size={11} />
          Kode
        </div>
        <pre className="code-block max-h-72 overflow-auto whitespace-pre">{message.text}</pre>
        <p className="mt-1 px-1 text-[8.5px] text-slate-500">{formatTime(message.createdAt)}</p>
      </div>
    )
  }

  if (message.kind === 'note') {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-3 py-2">
        <CircleAlert size={12} className="mt-0.5 shrink-0 text-amber-300" />
        <p className="whitespace-pre-line text-[10.5px] leading-relaxed text-amber-100/80">
          {message.text}
        </p>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400">
        <Sparkles size={11} />
      </div>
      <div className="min-w-0 max-w-[86%] rounded-2xl rounded-tl-md border border-white/[0.08] bg-white/[0.025] px-3 py-2">
        <p className="whitespace-pre-line text-[11.5px] leading-relaxed text-slate-200">
          {message.text}
        </p>
        <p className="mt-1 text-[8.5px] text-slate-500">{formatTime(message.createdAt)}</p>
      </div>
    </div>
  )
}
