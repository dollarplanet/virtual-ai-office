'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ChevronDown,
  ListTodo,
  LogOut,
  PenLine,
  UserPlus,
  X,
} from 'lucide-react'
import { getAvailableModelsForSkill, getModelOption, type ModelOption } from '@/office/models'
import { SEATS, SEAT_TYPE_META, getSeat } from '@/office/seat-layout'
import {
  activeTaskForEmployee,
  employeeRuntime,
  historyForEmployee,
  queueForEmployee,
} from '@/office/selectors'
import { TASK_META, TASK_STATUS_META } from '@/office/task-meta'
import type { Employee, Task, TaskActionResult } from '@/office/types'

export function EmployeeDrawer({
  employee,
  tasks,
  onClose,
  onSelectTask,
  onAssign,
  onFire,
  onUpdateSkill,
  onUpdateModel,
  onMoveSeat,
  providers,
  geminiModels,
}: {
  employee: Employee | null
  tasks: Task[]
  onClose: () => void
  onSelectTask: (taskId: string) => void
  onAssign: (taskId: string, employeeId: string) => TaskActionResult
  onFire: (employeeId: string) => void
  onUpdateSkill: (
    employeeId: string,
    input: { skillName: string; skillInstructions: string },
  ) => TaskActionResult
  onUpdateModel: (employeeId: string, modelId: string) => TaskActionResult
  onMoveSeat: (employeeId: string, seatId: string) => TaskActionResult
  providers: { gemini: boolean; deepseek: boolean } | null
  geminiModels: ModelOption[] | null
}) {
  if (!employee) {
    return <div className="pointer-events-none absolute inset-y-4 right-4 z-40 w-[420px]" />
  }

  const runtime = employeeRuntime(employee, tasks)
  const current = activeTaskForEmployee(tasks, employee.id)
  const queue = queueForEmployee(tasks, employee.id)
  const history = historyForEmployee(tasks, employee.id)
  const skill = TASK_META[employee.skillType]
  const model = getModelOption(employee.modelId)
  const SkillIcon = skill.icon

  return (
    <div className="absolute bottom-4 right-4 top-4 z-40 flex w-[420px] max-w-[calc(100vw-2rem)] animate-slide-in flex-col">
      <div className="glass-panel grain flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 px-4 py-4">
          <div className="flex items-start gap-3">
            <div
              className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 text-[16px] font-bold text-white"
              style={{ backgroundColor: employee.appearance.shirt }}
            >
              <span
                className="absolute -top-1.5 size-5 rounded-full border border-black/20"
                style={{ backgroundColor: employee.appearance.skin }}
              />
              <span className="mt-3">{employee.name.slice(0, 1).toUpperCase()}</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-[16px] font-semibold text-white">{employee.name}</h2>
                <span
                  className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                  style={{ backgroundColor: skill.soft, color: skill.color }}
                >
                  <SkillIcon size={9} />
                  {skill.label}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10.5px] text-slate-400">
                {employee.skillName}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className="status-pill"
                  style={{
                    color:
                      runtime.status === 'error'
                        ? '#fb7185'
                        : runtime.status === 'review'
                          ? '#fbbf24'
                          : runtime.status === 'waiting_approval'
                            ? '#fb7185'
                            : runtime.status === 'idle'
                              ? '#94a3b8'
                              : '#7dd3fc',
                  }}
                >
                  {runtime.label}
                </span>
                <span className="status-pill text-slate-300">
                  {model?.label ?? employee.modelId}
                </span>
                {runtime.seatId && (
                  <span className="status-pill text-slate-300">
                    {runtime.seatId.replace('seat-', 'slot ')}
                  </span>
                )}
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
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <SkillEditor employee={employee} onSave={onUpdateSkill} />

          <ModelEditor
            employee={employee}
            providers={providers}
            geminiModels={geminiModels}
            onSave={onUpdateModel}
          />

          <MoveSeatControl employee={employee} tasks={tasks} onMoveSeat={onMoveSeat} />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="hud-kicker">Task saat ini</span>
              {current && <TaskStatusBadge task={current} />}
            </div>
            {current ? (
              <TaskRow task={current} onClick={() => onSelectTask(current.id)} current />
            ) : (
              <div className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-[10px] text-slate-500">
                Tidak ada task yang sedang dikerjakan.
              </div>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="hud-kicker">Antrian</span>
              <span className="text-[9px] text-slate-500">{queue.length} task</span>
            </div>
            <div className="space-y-1.5">
              {queue.length === 0 && (
                <p className="rounded-lg border border-dashed border-white/[0.07] px-3 py-3 text-center text-[9.5px] text-slate-600">
                  Antrian kosong.
                </p>
              )}
              {queue.map((task) => (
                <TaskRow key={task.id} task={task} onClick={() => onSelectTask(task.id)} />
              ))}
            </div>
          </div>

          <AssignBacklogControl employee={employee} tasks={tasks} onAssign={onAssign} />

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="hud-kicker">Riwayat</span>
              <span className="text-[9px] text-slate-500">{history.length} task</span>
            </div>
            <div className="space-y-1.5">
              {history.length === 0 && (
                <p className="rounded-lg border border-dashed border-white/[0.07] px-3 py-3 text-center text-[9.5px] text-slate-600">
                  Belum ada riwayat.
                </p>
              )}
              {history.slice(0, 8).map((task) => (
                <TaskRow key={task.id} task={task} onClick={() => onSelectTask(task.id)} history />
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-3">
          <button
            type="button"
            onClick={() => onFire(employee.id)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[10px] font-semibold text-rose-300/80 hover:bg-rose-300/10 hover:text-rose-200"
          >
            <LogOut size={12} />
            Pecat karyawan
          </button>
        </div>
      </div>
    </div>
  )
}

function SkillEditor({
  employee,
  onSave,
}: {
  employee: Employee
  onSave: (
    employeeId: string,
    input: { skillName: string; skillInstructions: string },
  ) => TaskActionResult
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(employee.skillName)
  const [instructions, setInstructions] = useState(employee.skillInstructions)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    setName(employee.skillName)
    setInstructions(employee.skillInstructions)
    setEditing(false)
    setMessage(null)
  }, [employee.id, employee.skillName, employee.skillInstructions])

  if (!editing) {
    return (
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
        <div className="flex items-center justify-between">
          <span className="hud-kicker">Skill</span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1 text-[9px] font-semibold text-sky-300 hover:text-sky-200"
          >
            <PenLine size={10} />
            Edit
          </button>
        </div>
        <p className="mt-1 text-[11px] font-semibold text-slate-200">{employee.skillName}</p>
        <p className="mt-0.5 line-clamp-3 whitespace-pre-line text-[9.5px] leading-relaxed text-slate-500">
          {employee.skillInstructions}
        </p>
        <p className="mt-1 text-[8.5px] text-slate-600">
          Tipe skill terkunci. Model bisa diganti di bawah.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-sky-300/20 bg-sky-300/[0.04] p-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-sky-200">
        Edit skill
      </p>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="input-field mb-2 text-[11px]"
        placeholder="Nama skill"
      />
      <textarea
        value={instructions}
        onChange={(event) => setInstructions(event.target.value)}
        rows={3}
        className="input-field resize-none text-[10.5px] leading-relaxed"
        placeholder="Instruksi skill"
      />
      {message && <p className="mt-1 text-[9px] text-emerald-300">{message}</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => {
            const result = onSave(employee.id, { skillName: name, skillInstructions: instructions })
            if (result.ok) {
              setEditing(false)
              setMessage(null)
            } else {
              setMessage(result.reason ?? 'Gagal menyimpan skill.')
            }
          }}
          className="btn-primary flex-1 py-2 text-[10px]"
        >
          Simpan skill
        </button>
        <button
          type="button"
          onClick={() => {
            setEditing(false)
            setMessage(null)
          }}
          className="btn-ghost py-2 text-[10px]"
        >
          Batal
        </button>
      </div>
    </div>
  )
}

function ModelEditor({
  employee,
  providers,
  geminiModels,
  onSave,
}: {
  employee: Employee
  providers: { gemini: boolean; deepseek: boolean } | null
  geminiModels: ModelOption[] | null
  onSave: (employeeId: string, modelId: string) => TaskActionResult
}) {
  const available = useMemo(
    () =>
      getAvailableModelsForSkill(
        employee.skillType,
        geminiModels,
        providers,
      ),
    [employee.skillType, geminiModels, providers],
  )
  const currentModel = getModelOption(employee.modelId)
  const currentOption: ModelOption =
    currentModel ?? {
      id: employee.modelId,
      label: employee.modelId,
      provider: employee.provider === 'deepseek' ? 'deepseek' : 'gemini',
      taskTypes: [employee.skillType],
      description: '',
    }
  const options = useMemo(
    () =>
      available.some((model) => model.id === currentOption.id)
        ? available
        : [currentOption, ...available],
    [available, currentOption],
  )

  const [selected, setSelected] = useState(employee.modelId)
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(
    null,
  )

  useEffect(() => {
    setSelected(employee.modelId)
    setFeedback(null)
  }, [employee.id, employee.modelId])

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="flex items-center justify-between">
        <span className="hud-kicker">Model AI</span>
        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[8.5px] text-slate-300">
          {currentOption.label}
        </span>
      </div>
      <p className="mt-0.5 text-[9px] text-slate-500">
        Model baru dipakai untuk task berikutnya atau saat retry.
      </p>

      {options.length > 0 ? (
        <div className="mt-2 flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <select
              value={selected}
              onChange={(event) => {
                setSelected(event.target.value)
                setFeedback(null)
              }}
              className="input-field appearance-none py-1.5 pr-7 text-[10px]"
            >
              {options.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.label}
                  {model.provider === 'deepseek' ? ' · DeepSeek' : ' · Gemini'}
                </option>
              ))}
            </select>
            <ChevronDown
              size={11}
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500"
            />
          </div>
          <button
            type="button"
            disabled={!selected || selected === employee.modelId}
            onClick={() => {
              const result = onSave(employee.id, selected)
              setFeedback({
                text: result.ok
                  ? 'Model karyawan diperbarui.'
                  : result.reason ?? 'Gagal mengganti model.',
                ok: result.ok,
              })
            }}
            className="btn-primary h-8 shrink-0 px-2.5 text-[10px] disabled:opacity-40"
          >
            Ganti
          </button>
        </div>
      ) : (
        <p className="mt-2 text-[9px] text-amber-300/80">
          Tidak ada model aktif untuk tipe skill ini. Atur API key di Pengaturan.
        </p>
      )}

      {options.length > 0 && available.length === 0 && (
        <p className="mt-1 text-[8.5px] text-amber-300/80">
          Tidak ada model aktif lain. Atur API key di Pengaturan untuk menambah pilihan.
        </p>
      )}

      {feedback && (
        <p
          className={`mt-1 text-[8.5px] ${
            feedback.ok ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  )
}

function MoveSeatControl({
  employee,
  tasks,
  onMoveSeat,
}: {
  employee: Employee
  tasks: Task[]
  onMoveSeat: (employeeId: string, seatId: string) => TaskActionResult
}) {
  const currentTask = tasks.find(
    (task) =>
      task.assignedEmployeeId === employee.id &&
      ['entering', 'running', 'review'].includes(task.status),
  )
  const currentSeatId = currentTask?.seatId

  const occupiedSeats = useMemo(() => {
    const occupied = new Map<string, string>()
    for (const task of tasks) {
      if (!task.seatId || task.id === currentTask?.id) continue
      if (!['entering', 'running', 'review'].includes(task.status)) continue
      occupied.set(task.seatId, task.id)
    }
    return occupied
  }, [currentTask?.id, tasks])

  const freeSeats = useMemo(
    () =>
      SEATS.filter(
        (seat) => seat.id !== currentSeatId && !occupiedSeats.has(seat.id),
      ),
    [currentSeatId, occupiedSeats],
  )

  const [selected, setSelected] = useState('')
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(
    null,
  )

  useEffect(() => {
    if (selected && !freeSeats.some((seat) => seat.id === selected)) {
      setSelected('')
      setFeedback(null)
    }
  }, [freeSeats, selected])

  if (!currentSeatId) return null

  const currentSeat = getSeat(currentSeatId)

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="flex items-center justify-between">
        <span className="hud-kicker">Pindah bangku</span>
        <span className="text-[8.5px] text-slate-500">
          Sekarang: {currentSeat?.label ?? 'Bangku'}
        </span>
      </div>
      <p className="mt-0.5 text-[9px] text-slate-500">
        Karyawan tetap bekerja saat dipindah ke bangku kosong.
      </p>

      {freeSeats.length === 0 ? (
        <p className="mt-2 text-[9px] text-amber-300/80">
          Tidak ada bangku kosong untuk dipindah.
        </p>
      ) : (
        <div className="mt-2 flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <select
              value={selected}
              onChange={(event) => {
                setSelected(event.target.value)
                setFeedback(null)
              }}
              className="input-field appearance-none py-1.5 pr-7 text-[10px]"
            >
              <option value="">Pilih bangku kosong...</option>
              {SEATS.map((seat) => {
                const isCurrent = seat.id === currentSeatId
                const isOccupied = occupiedSeats.has(seat.id)
                return (
                  <option key={seat.id} value={seat.id} disabled={isCurrent || isOccupied}>
                    {seat.label} · {SEAT_TYPE_META[seat.type].short}
                    {isCurrent ? ' (sekarang)' : isOccupied ? ' (dipakai)' : ''}
                  </option>
                )
              })}
            </select>
            <ChevronDown
              size={11}
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500"
            />
          </div>
          <button
            type="button"
            disabled={!selected}
            onClick={() => {
              if (!selected) return
              const result = onMoveSeat(employee.id, selected)
              setFeedback({
                text: result.ok
                  ? 'Karyawan dipindah ke bangku baru.'
                  : result.reason ?? 'Gagal memindahkan karyawan.',
                ok: result.ok,
              })
              if (result.ok) setSelected('')
            }}
            className="btn-primary h-8 shrink-0 px-2.5 text-[10px] disabled:opacity-40"
          >
            Pindah
          </button>
        </div>
      )}

      {feedback && (
        <p
          className={`mt-1 text-[8.5px] ${
            feedback.ok ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </div>
  )
}

function AssignBacklogControl({
  employee,
  tasks,
  onAssign,
}: {
  employee: Employee
  tasks: Task[]
  onAssign: (taskId: string, employeeId: string) => TaskActionResult
}) {
  const backlog = useMemo(
    () =>
      tasks.filter(
        (task) => task.status === 'backlog' && task.skillType === employee.skillType,
      ),
    [employee.skillType, tasks],
  )
  const [selected, setSelected] = useState(backlog[0]?.id ?? '')
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!backlog.some((task) => task.id === selected)) {
      setSelected(backlog[0]?.id ?? '')
    }
  }, [backlog, selected])

  if (backlog.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/[0.07] px-3 py-3 text-center text-[9.5px] text-slate-600">
        Tidak ada task backlog dengan skill ini.
      </p>
    )
  }

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <div className="mb-1.5 flex items-center gap-1.5">
        <ListTodo size={11} className="text-sky-300" />
        <span className="hud-kicker">Assign task dari backlog</span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <select
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            className="input-field appearance-none py-1.5 pr-7 text-[10px]"
          >
            {backlog.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
          <ChevronDown
            size={11}
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            const result = onAssign(selected, employee.id)
            setMessage(result.ok ? 'Task masuk antrian.' : result.reason ?? 'Gagal assign.')
          }}
          className="btn-primary h-8 shrink-0 px-2.5 text-[10px]"
        >
          <UserPlus size={12} />
          Assign
        </button>
      </div>
      {message && <p className="mt-1 text-[8.5px] text-slate-400">{message}</p>}
    </div>
  )
}

function TaskStatusBadge({ task }: { task: Task }) {
  const meta = TASK_STATUS_META[task.status]
  return (
    <span
      className="rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold"
      style={{ backgroundColor: meta.soft, color: meta.color }}
    >
      {meta.label}
    </span>
  )
}

function TaskRow({
  task,
  onClick,
  current = false,
  history = false,
}: {
  task: Task
  onClick: () => void
  current?: boolean
  history?: boolean
}) {
  const skill = TASK_META[task.skillType]
  const status = TASK_STATUS_META[task.status]
  const SkillIcon = skill.icon

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-left transition-colors hover:border-white/15 hover:bg-white/[0.05]"
    >
      <div
        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: skill.soft, color: skill.color }}
      >
        <SkillIcon size={11} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10.5px] font-semibold text-slate-200">{task.title}</p>
        <div className="mt-0.5 flex items-center gap-1.5 text-[8.5px]">
          <span style={{ color: status.color }}>{status.label}</span>
          {current && task.status === 'running' && (
            <span className="font-mono text-amber-300">{Math.round(task.progress)}%</span>
          )}
          {history && task.finishedAt && (
            <span className="text-slate-600">
              {new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(
                new Date(task.finishedAt),
              )}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
