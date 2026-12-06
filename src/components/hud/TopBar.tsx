'use client'

import {
  Building2,
  Maximize2,
  RotateCcw,
  Settings2,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { TASK_META } from '@/office/task-meta'
import type { VirtualEmployee } from '@/office/types'

export function TopBar({
  employees,
  capacity,
  geminiLive,
  deepseekLive,
  onReset,
  onResetCamera,
  onOpenHire,
  onOpenSettings,
}: {
  employees: VirtualEmployee[]
  capacity: number
  geminiLive: boolean
  deepseekLive: boolean
  onReset: () => void
  onResetCamera: () => void
  onOpenHire: () => void
  onOpenSettings: () => void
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
      <div className="glass-panel pointer-events-auto flex max-w-[62vw] items-center gap-2.5 rounded-2xl px-3 py-2.5 md:max-w-none md:gap-3 md:px-4 md:py-3">
        <div className="flex size-9 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/10 text-sky-200 md:size-10">
          <Building2 size={19} strokeWidth={1.8} />
        </div>
        <div className="min-w-0">
          <p className="hud-kicker">Virtual AI Office</p>
          <h1 className="truncate text-[13.5px] font-semibold tracking-tight text-white md:text-[15px]">
            Ruang Kerja Bersama
          </h1>
          <p className="mt-0.5 truncate text-[10px] text-slate-400">
            {employees.length}/{capacity} terisi · meja, bangku, sofa
          </p>
        </div>
        <div className="ml-3 hidden items-center gap-2 border-l border-white/10 pl-3 lg:flex">
          <SeatDots employees={employees} capacity={capacity} />
        </div>
      </div>

      <div className="pointer-events-auto flex flex-nowrap items-center justify-end gap-2">
        <div
          className={cn(
            'hidden items-center gap-1.5 rounded-full border px-2.5 py-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] md:flex',
            anyProvider
              ? 'border-emerald-300/20 bg-emerald-300/10 text-emerald-200'
              : 'border-amber-300/20 bg-amber-300/10 text-amber-200',
          )}
        >
          <Sparkles size={11} />
          {providerLabel}
        </div>

        <button type="button" onClick={onOpenHire} className="btn-primary h-9 px-3 text-[12px]">
          + Rekrut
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

        <button
          type="button"
          onClick={onReset}
          className="btn-ghost hidden size-9 px-0 text-rose-200 hover:text-rose-100 xl:inline-flex"
          title="Reset kantor"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  )
}

function SeatDots({
  employees,
  capacity,
}: {
  employees: VirtualEmployee[]
  capacity: number
}) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: capacity }).map((_, index) => {
        const employee = employees[index]
        const color = employee ? TASK_META[employee.taskType].color : undefined
        return (
          <span
            key={index}
            className="inline-block size-2 rounded-full border transition-colors"
            style={{
              borderColor: color ? `${color}88` : 'rgba(138, 160, 182, 0.28)',
              backgroundColor: color ?? 'transparent',
              boxShadow: color ? `0 0 8px ${color}66` : undefined,
            }}
            title={employee ? `${employee.name} · ${TASK_META[employee.taskType].label}` : 'Kosong'}
          />
        )
      })}
    </div>
  )
}
