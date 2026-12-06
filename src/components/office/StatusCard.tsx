'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { PROVIDER_META, SEAT_ICON, STATUS_META, TASK_META } from '@/office/task-meta'
import { SEAT_TYPE_META } from '@/office/seat-layout'
import type { VirtualEmployee } from '@/office/types'

export function StatusCard({
  employee,
  selected,
  onSelect,
}: {
  employee: VirtualEmployee
  selected: boolean
  onSelect: (sessionId: string) => void
}) {
  const [hovered, setHovered] = useState(false)
  const expanded = hovered || selected
  const status = STATUS_META[employee.status]
  const task = TASK_META[employee.taskType]
  const provider = PROVIDER_META[employee.provider]
  const SeatIcon = SEAT_ICON[employee.seatType]
  const TaskIcon = task.icon

  return (
    <div
      className="pointer-events-auto select-none whitespace-nowrap text-[11px] leading-none"
      style={{ pointerEvents: 'auto' }}
      onPointerOver={(event) => {
        event.stopPropagation()
        setHovered(true)
      }}
      onPointerOut={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          onSelect(employee.sessionId)
        }}
        className="scene-card group text-left"
        data-compact={!expanded}
        style={{
          width: expanded ? 226 : 106,
          borderRadius: 14,
          border: `1px solid ${selected ? 'rgba(125, 211, 252, 0.65)' : 'rgba(151, 173, 197, 0.18)'}`,
          background:
            'linear-gradient(180deg, rgba(13, 21, 29, 0.96), rgba(7, 12, 18, 0.96))',
          boxShadow: selected
            ? '0 18px 40px -18px rgba(0,0,0,0.9), 0 0 0 1px rgba(125,211,252,0.12)'
            : '0 14px 34px -18px rgba(0,0,0,0.9)',
          padding: expanded ? '10px 11px 11px' : '6px 8px',
          transition: 'width 160ms ease, border-color 160ms ease, background 160ms ease',
          cursor: 'pointer',
        }}
      >
        <div className="flex items-center gap-1.5">
          <span
            className="inline-block size-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: status.color, boxShadow: `0 0 10px ${status.color}` }}
          />
          <span className="truncate text-[10.5px] font-semibold text-white">{employee.name}</span>
          {expanded ? (
            <span
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold"
              style={{ backgroundColor: task.soft, color: task.color }}
            >
              <TaskIcon size={9} strokeWidth={2.4} />
              {task.short}
            </span>
          ) : (
            <>
              <span className="ml-auto shrink-0" style={{ color: task.color }}>
                <TaskIcon size={9} strokeWidth={2.4} />
              </span>
              {status.busy && <Loader2 size={8} className="shrink-0 animate-spin text-slate-400" />}
            </>
          )}
        </div>

        {!expanded && (
          <div className="mt-0.5 flex items-center gap-1.5 text-[8.5px] text-slate-400">
            <span className="font-medium" style={{ color: status.color }}>
              {status.short}
            </span>
            {employee.status === 'generating' && (
              <span className="ml-auto font-mono text-[8.5px] text-amber-300">
                {Math.round(employee.progress)}%
              </span>
            )}
            {employee.queueCount > 0 && (
              <span className="text-[8.5px] text-slate-500">+{employee.queueCount}</span>
            )}
          </div>
        )}

        {expanded && (
          <div className="mt-2 space-y-2 border-t border-white/10 pt-2">
            <div className="flex items-center gap-1.5 text-[9px] font-medium">
              <span style={{ color: status.color }}>{status.label}</span>
              {status.busy && <Loader2 size={9} className="animate-spin text-slate-400" />}
            </div>
            <p className="text-[10px] leading-relaxed text-slate-400">{employee.currentTask}</p>

            {employee.status === 'generating' && (
              <div className="h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{
                    width: `${Math.max(4, employee.progress)}%`,
                    background: `linear-gradient(90deg, ${task.color}, #7dd3fc)`,
                  }}
                />
              </div>
            )}

            <div className="flex flex-wrap gap-1">
              <span
                className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[8.5px] font-medium"
                style={{
                  borderColor: `${provider.color}44`,
                  color: provider.color,
                  backgroundColor: provider.soft,
                }}
              >
                {provider.short}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[8.5px] text-slate-300">
                <SeatIcon size={8} />
                {SEAT_TYPE_META[employee.seatType].short}
              </span>
              {employee.queueCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[8.5px] text-slate-400">
                  Antrian {employee.queueCount}
                </span>
              )}
            </div>

            <p className="truncate text-[9px] text-slate-500">{employee.role}</p>
          </div>
        )}
      </button>
    </div>
  )
}
