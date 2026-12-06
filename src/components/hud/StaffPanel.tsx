'use client'

import { Plus, UserMinus } from 'lucide-react'
import { getModelOption } from '@/office/models'
import { employeeRuntime } from '@/office/selectors'
import { TASK_META } from '@/office/task-meta'
import type { Employee, Task } from '@/office/types'

const RUNTIME_COLOR: Record<string, string> = {
  idle: '#94a3b8',
  waiting_seat: '#fbbf24',
  entering: '#22d3ee',
  thinking: '#a78bfa',
  using_tool: '#38bdf8',
  generating: '#fbbf24',
  review: '#f59e0b',
  error: '#fb7185',
  waiting_approval: '#fb7185',
}

export function StaffPanel({
  employees,
  tasks,
  onHire,
  onSelect,
  onFire,
}: {
  employees: Employee[]
  tasks: Task[]
  onHire: () => void
  onSelect: (employeeId: string) => void
  onFire: (employeeId: string) => void
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="hud-kicker">Roster</p>
          <h2 className="text-[14px] font-semibold text-white">Karyawan</h2>
        </div>
        <button type="button" onClick={onHire} className="btn-primary h-8 px-3 text-[11px]">
          <Plus size={13} />
          Rekrut
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {employees.length === 0 && (
          <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center">
            <p className="text-[11px] text-slate-400">Belum ada karyawan.</p>
            <p className="mt-1 text-[9.5px] text-slate-500">
              Rekrut karyawan untuk mulai menerima task.
            </p>
          </div>
        )}

        {employees.map((employee) => {
          const runtime = employeeRuntime(employee, tasks)
          const meta = TASK_META[employee.skillType]
          const model = getModelOption(employee.modelId)
          const color = RUNTIME_COLOR[runtime.status] ?? '#94a3b8'

          return (
            <div
              key={employee.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(employee.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') onSelect(employee.id)
              }}
              className="group flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-2.5 py-2.5 transition-colors hover:border-white/15 hover:bg-white/[0.05]"
            >
              <div
                className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-[12px] font-bold text-white"
                style={{ backgroundColor: employee.appearance.shirt }}
              >
                <span
                  className="absolute -top-1 size-4 rounded-full border border-black/20"
                  style={{ backgroundColor: employee.appearance.skin }}
                />
                <span className="mt-2">{employee.name.slice(0, 1).toUpperCase()}</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[11.5px] font-semibold text-white">
                    {employee.name}
                  </span>
                  <span
                    className="shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold"
                    style={{ backgroundColor: meta.soft, color: meta.color }}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[9px] text-slate-500">
                  {model?.label ?? employee.modelId} · {employee.skillName}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="inline-block size-1.5 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-[9px]" style={{ color }}>
                    {runtime.label}
                  </span>
                  {runtime.queueCount > 0 && (
                    <span className="text-[8.5px] text-slate-500">
                      · antrian {runtime.queueCount}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onFire(employee.id)
                }}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-0 transition-opacity hover:bg-rose-400/10 hover:text-rose-300 group-hover:opacity-100"
                title="Pecat karyawan"
                aria-label={`Pecat ${employee.name}`}
              >
                <UserMinus size={13} />
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
