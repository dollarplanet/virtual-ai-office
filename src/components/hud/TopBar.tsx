'use client'

import {
  Building2,
  ListTodo,
  Maximize2,
  MonitorPlay,
  Plus,
  Settings2,
  Sparkles,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/cn'

export function TopBar({
  employeesCount,
  activeSeats,
  capacity,
  openTasks,
  queuedTasks,  geminiLive,
  deepseekLive,
  onOpenStaff,
  onOpenTasks,
  onOpenScreen,
  onOpenHire,
  onOpenSettings,
  onResetCamera,
}: {
  employeesCount: number
  activeSeats: number
  capacity: number
  openTasks: number
  queuedTasks: number
  geminiLive: boolean
  deepseekLive: boolean
  onOpenStaff: () => void
  onOpenTasks: () => void
  onOpenScreen: () => void
  onOpenHire: () => void
  onOpenSettings: () => void
  onResetCamera: () => void
}) {
  const anyProvider = geminiLive || deepseekLive
  const providerLabel =
    geminiLive && deepseekLive
      ? 'Gemini + DeepSeek'
      : geminiLive
        ? 'Gemini Aktif'
        : deepseekLive
          ? 'DeepSeek Aktif'
          : 'Key Belum Diatur'

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-4 md:p-5">
      <div className="glass-panel pointer-events-auto flex max-w-[58vw] items-center gap-2.5 rounded-2xl px-3 py-2.5 md:max-w-none md:gap-3 md:px-4 md:py-3">
        <div className="flex size-9 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/10 text-sky-200 md:size-10">
          <Building2 size={19} strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <p className="hud-kicker">Virtual AI Office</p>
          <h1 className="truncate text-[13.5px] font-semibold tracking-tight text-white md:text-[15px]">
            Ruang Kerja Bersama
          </h1>
          <p className="mt-0.5 truncate text-[10px] text-slate-400">
            {employeesCount} karyawan · {activeSeats}/{capacity} bekerja
            {queuedTasks > 0 ? ` · ${queuedTasks} antri` : ''}
          </p>
        </div>
      </div>

      <div className="pointer-events-auto flex flex-nowrap items-center justify-end gap-1.5 md:gap-2">
        <div
          className={cn(
            'hidden items-center gap-1.5 rounded-full border px-2.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] xl:flex',
            anyProvider
              ? 'border-emerald-300/20 bg-emerald-300/10 text-emerald-200'
              : 'border-amber-300/20 bg-amber-300/10 text-amber-200',
          )}
        >
          <Sparkles size={11} />
          {providerLabel}
        </div>

        <button
          type="button"
          onClick={onOpenStaff}
          className="btn-ghost h-9 px-2.5"
          title="Daftar karyawan"
        >
          <Users size={14} />
          <span className="hidden md:inline">Karyawan</span>
          <span className="rounded-full bg-white/10 px-1.5 text-[9px] text-slate-300">
            {employeesCount}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenTasks}
          className="btn-ghost h-9 px-2.5"
          title="Papan task"
        >
          <ListTodo size={14} />
          <span className="hidden md:inline">Task</span>
          <span className="rounded-full bg-white/10 px-1.5 text-[9px] text-slate-300">
            {openTasks}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenScreen}
          className="btn-ghost h-9 px-2.5"
          title="Sumber layar monitor"
        >
          <MonitorPlay size={14} />
          <span className="hidden md:inline">Layar</span>
        </button>

        <button type="button" onClick={onOpenHire} className="btn-primary h-9 px-2.5 text-[11px] md:px-3">
          <Plus size={13} />
          <span className="hidden sm:inline">Rekrut</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="btn-ghost size-9 px-0"
          title="Pengaturan API key"
          aria-label="Pengaturan API key"
        >
          <Settings2 size={14} />
        </button>

        <button
          type="button"
          onClick={onResetCamera}
          className="btn-ghost hidden size-9 px-0 xl:inline-flex"
          title="Reset kamera"
        >
          <Maximize2 size={14} />
        </button>
      </div>
    </div>
  )
}
