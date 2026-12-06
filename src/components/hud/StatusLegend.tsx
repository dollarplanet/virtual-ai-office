'use client'

import { STATUS_META } from '@/office/task-meta'
import { SEAT_COUNTS, SEAT_TYPE_ORDER, SEAT_TYPE_META } from '@/office/seat-layout'
import { SEAT_ICON } from '@/office/task-meta'

const LEGEND_STATUSES = [
  'thinking',
  'using_tool',
  'generating',
  'review',
  'done',
] as const

export function StatusLegend() {
  return (
    <div className="glass-panel-soft pointer-events-auto absolute bottom-4 left-1/2 z-10 hidden -translate-x-1/2 items-center gap-4 rounded-full px-4 py-2.5 md:flex">
      <div className="flex items-center gap-3">
        {LEGEND_STATUSES.map((status) => {
          const meta = STATUS_META[status]
          return (
            <span key={status} className="flex items-center gap-1.5 text-[9.5px] text-slate-400">
              <span
                className="inline-block size-1.5 rounded-full"
                style={{ backgroundColor: meta.color, boxShadow: `0 0 6px ${meta.color}` }}
              />
              {meta.short}
            </span>
          )
        })}
      </div>
      <span className="h-3 w-px bg-white/10" />
      <div className="flex items-center gap-2.5">
        {SEAT_TYPE_ORDER.map((type) => {
          const meta = SEAT_TYPE_META[type]
          const Icon = SEAT_ICON[type]
          return (
            <span key={type} className="flex items-center gap-1 whitespace-nowrap text-[9.5px] text-slate-500">
              <Icon size={10} />
              {SEAT_COUNTS[type]} {meta.short}
            </span>
          )
        })}
      </div>
    </div>
  )
}
