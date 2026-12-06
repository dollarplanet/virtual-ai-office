'use client'

import { useEffect, useRef, useState } from 'react'
import {
  Check,
  CircleAlert,
  Code2,
  Copy,
  FileText,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { getModelOption } from '@/office/models'
import { PROVIDER_META, SEAT_ICON, STATUS_META, TASK_META } from '@/office/task-meta'
import type { ChatMessage, VirtualEmployee } from '@/office/types'

function formatTime(value: number) {
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function EmployeeDrawer({
  employee,
  messages,
  onClose,
  onSendMessage,
  onResolveApproval,
  onEndSession,
}: {
  employee: VirtualEmployee | null
  messages: ChatMessage[]
  onClose: () => void
  onSendMessage: (sessionId: string, text: string) => void
  onResolveApproval: (sessionId: string, approved: boolean) => void
  onEndSession: (sessionId: string) => void
}) {
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const open = Boolean(employee)

  useEffect(() => {
    setInput('')
  }, [employee?.sessionId])

  useEffect(() => {
    const element = scrollRef.current
    if (!element) return
    element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' })
  }, [messages, employee?.status, employee?.approval])

  if (!employee) {
    return (
      <div className="pointer-events-none absolute bottom-4 right-4 top-4 z-40 w-[420px] max-w-[calc(100vw-2rem)] translate-x-[calc(100%+2rem)] opacity-0">
        <div className="glass-panel h-full rounded-2xl" />
      </div>
    )
  }

  const status = STATUS_META[employee.status]
  const task = TASK_META[employee.taskType]
  const provider = PROVIDER_META[employee.provider]
  const model = getModelOption(employee.modelId)
  const SeatIcon = SEAT_ICON[employee.seatType]
  const TaskIcon = task.icon
  const busy = status.busy
  const blocked = busy || employee.status === 'waiting_approval' || employee.status === 'left'
  const approval = employee.approval

  function submit() {
    const text = input.trim()
    if (!text || !employee || blocked) return
    onSendMessage(employee.sessionId, text)
    setInput('')
  }

  return (
    <div
      className={cn(
        'absolute bottom-4 right-4 top-4 z-40 flex w-[420px] max-w-[calc(100vw-2rem)] flex-col transition-all duration-300',
        open ? 'pointer-events-auto translate-x-0 opacity-100' : 'pointer-events-none translate-x-[calc(100%+2rem)] opacity-0',
      )}
    >
      <div className="glass-panel grain flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 px-4 py-4">
          <div className="flex items-start gap-3">
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-2xl border text-[17px] font-bold"
              style={{
                borderColor: task.border,
                backgroundColor: task.soft,
                color: task.color,
              }}
            >
              {employee.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[16px] font-semibold text-white">{employee.name}</h2>
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                  style={{ backgroundColor: task.soft, color: task.color }}
                >
                  <TaskIcon size={9} />
                  {task.label}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">{employee.role}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span
                  className="status-pill"
                  style={{ borderColor: status.border, color: status.color, backgroundColor: status.soft }}
                >
                  <span
                    className="inline-block size-1.5 rounded-full"
                    style={{ backgroundColor: status.color }}
                  />
                  {status.label}
                  {busy && <Loader2 size={9} className="animate-spin" />}
                </span>
                <span
                  className="status-pill"
                  style={{ borderColor: `${provider.color}44`, color: provider.color }}
                  title={provider.label}
                >
                  {model?.label ?? provider.short}
                </span>
                <span className="status-pill text-slate-300">
                  <SeatIcon size={9} />
                  {employee.seatType === 'desk'
                    ? 'Meja'
                    : employee.seatType === 'bench'
                      ? 'Bangku'
                      : 'Sofa'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost size-8 shrink-0 px-0"
              aria-label="Tutup detail karyawan"
            >
              <X size={14} />
            </button>
          </div>

          {employee.status === 'generating' && (
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[10px]">
                <span className="text-slate-400">{employee.currentTask}</span>
                <span className="font-mono text-amber-300">{Math.round(employee.progress)}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{
                    width: `${Math.max(4, employee.progress)}%`,
                    background: `linear-gradient(90deg, ${task.color}, #7dd3fc)`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {approval && (
          <div className="border-b border-rose-300/15 bg-rose-300/[0.06] px-4 py-3">
            <div className="flex items-start gap-2">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-rose-200" />
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] font-semibold text-rose-100">{approval.prompt}</p>
                <p className="mt-0.5 text-[10px] leading-relaxed text-rose-200/65">
                  {approval.detail}
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveApproval(employee.sessionId, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/30 bg-emerald-300/15 px-2.5 py-1.5 text-[10.5px] font-semibold text-emerald-100 hover:bg-emerald-300/25"
                  >
                    <Check size={12} />
                    Setujui
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveApproval(employee.sessionId, false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-300 hover:bg-white/10"
                  >
                    <X size={12} />
                    Tolak
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}

          {busy && (
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] text-slate-400">
              <Loader2 size={12} className="animate-spin text-sky-300" />
              {employee.currentTask}
            </div>
          )}

          {messages.length === 0 && (
            <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-[10px] text-slate-500">
              Belum ada percakapan. Kirim instruksi untuk memulai.
            </div>
          )}
        </div>

        <div className="border-t border-white/10 px-4 py-3">
          {employee.status === 'left' ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-center text-[10.5px] text-slate-400">
              Karyawan sedang keluar dari kantor...
            </div>
          ) : (
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    submit()
                  }
                }}
                placeholder={
                  blocked
                    ? employee.status === 'waiting_approval'
                      ? 'Selesaikan persetujuan di atas...'
                      : 'Tunggu karyawan menyelesaikan tugas...'
                    : 'Kirim instruksi lanjutan...'
                }
                rows={2}
                disabled={blocked}
                className="input-field max-h-28 min-h-[54px] resize-none py-2.5 text-[11.5px] leading-relaxed disabled:opacity-50"
              />
              <button
                type="button"
                onClick={submit}
                disabled={blocked || input.trim().length === 0}
                className="btn-primary size-11 shrink-0 rounded-xl px-0"
                aria-label="Kirim instruksi"
              >
                <Send size={15} />
              </button>
            </div>
          )}

          <div className="mt-2 flex items-center justify-between">
            <span className="text-[9.5px] text-slate-500">
              Enter kirim · Shift+Enter baris baru
            </span>
            <button
              type="button"
              onClick={() => onEndSession(employee.sessionId)}
              disabled={employee.status === 'left'}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold text-rose-300/80 hover:bg-rose-300/10 hover:text-rose-200 disabled:opacity-40"
            >
              <LogOut size={11} />
              Akhiri sesi
            </button>
          </div>
        </div>
      </div>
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
              alt="Hasil gambar dari Gemini"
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
            <div className="absolute inset-x-3 bottom-3 flex gap-1">
              {Array.from({ length: 7 }).map((_, index) => (
                <span
                  key={index}
                  className="h-5 flex-1 rounded-sm bg-white/10"
                  style={{ opacity: 0.35 + index * 0.06 }}
                />
              ))}
            </div>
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
