'use client'

import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ListPlus, Paperclip, Plus, UserPlus } from 'lucide-react'

import { deleteTaskAttachment } from '@/office/attachments'
import { TASK_META, TASK_STATUS_META } from '@/office/task-meta'
import type {
  Employee,
  SkillType,
  Task,
  TaskActionResult,
  TaskAttachment,
  TaskInput,
} from '@/office/types'
import { AttachmentPicker } from './AttachmentPicker'

const SKILL_ORDER: SkillType[] = ['image', 'video', 'text', 'coding']

export function TaskBoard({
  tasks,
  employees,
  onCreateTask,
  onAssign,
  onOpenTask,
}: {
  tasks: Task[]
  employees: Employee[]
  onCreateTask: (input: TaskInput) => TaskActionResult
  onAssign: (taskId: string, employeeId: string) => TaskActionResult
  onOpenTask: (taskId: string) => void
}) {
  const [creating, setCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [instruction, setInstruction] = useState('')
  const [skillType, setSkillType] = useState<SkillType>('text')
  const [attachments, setAttachments] = useState<TaskAttachment[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const backlog = tasks.filter((task) => task.status === 'backlog')
  const active = tasks.filter((task) =>
    ['assigned', 'waiting_seat', 'entering', 'running', 'review', 'needs_action'].includes(
      task.status,
    ),
  )
  const history = tasks
    .filter((task) => ['done', 'error', 'cancelled'].includes(task.status))
    .sort((a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt))

  function create() {
    setError(null)
    if (uploading) {
      setError('Tunggu lampiran selesai diunggah.')
      return
    }
    const result = onCreateTask({ title, instruction, skillType, attachments })
    if (!result.ok) {
      setError(result.reason ?? 'Gagal membuat task.')
      return
    }
    setTitle('')
    setInstruction('')
    setAttachments([])
    setCreating(false)
  }

  function cancelCreate() {
    if (uploading) return
    for (const attachment of attachments) {
      void deleteTaskAttachment(attachment)
    }
    setTitle('')
    setInstruction('')
    setAttachments([])
    setError(null)
    setCreating(false)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="hud-kicker">Papan Kerja</p>
          <h2 className="text-[14px] font-semibold text-white">Task</h2>
        </div>
        <button
          type="button"
          onClick={() => setCreating((value) => !value)}
          className="btn-primary h-8 px-3 text-[11px]"
        >
          <Plus size={13} />
          Buat Task
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
        {creating && (
          <div className="rounded-xl border border-sky-300/20 bg-sky-300/[0.04] p-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-sky-200">
              Task baru
            </p>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Judul singkat (opsional)"
              className="input-field mb-2 text-[11px]"
              maxLength={80}
            />
            <textarea
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              placeholder="Tulis instruksi task..."
              rows={4}
              className="input-field resize-none text-[11px] leading-relaxed"
              maxLength={4000}
            />

            <div className="mt-2">
              <AttachmentPicker
                attachments={attachments}
                onChange={setAttachments}
                onUploadingChange={setUploading}
              />
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {SKILL_ORDER.map((item) => {
                const meta = TASK_META[item]
                const Icon = meta.icon
                const activeSkill = skillType === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setSkillType(item)}
                    className="flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[9px] font-semibold"
                    style={{
                      borderColor: activeSkill ? meta.border : 'rgba(151,173,197,0.12)',
                      backgroundColor: activeSkill ? meta.soft : 'rgba(4,8,13,0.35)',
                      color: activeSkill ? meta.color : '#94a3b8',
                    }}
                  >
                    <Icon size={13} />
                    {meta.short}
                  </button>
                )
              })}
            </div>
            {error && (
              <p className="mt-2 text-[9.5px] text-rose-300">{error}</p>
            )}
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={create}
                disabled={uploading}
                className="btn-primary flex-1 py-2 text-[11px] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ListPlus size={13} />
                Tambah ke Backlog
              </button>
              <button
                type="button"
                onClick={cancelCreate}
                disabled={uploading}
                className="btn-ghost py-2 text-[10px] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        <TaskSection
          title="Backlog"
          tasks={backlog}
          employees={employees}
          onAssign={onAssign}
          onOpenTask={onOpenTask}
          empty="Belum ada task di backlog."
        />

        <TaskSection
          title="Berjalan & Perlu Aksi"
          tasks={active}
          employees={employees}
          onAssign={onAssign}
          onOpenTask={onOpenTask}
          empty="Belum ada task yang di-assign."
        />

        <TaskSection
          title="Riwayat"
          tasks={history.slice(0, 12)}
          employees={employees}
          onAssign={onAssign}
          onOpenTask={onOpenTask}
          empty="Belum ada riwayat task."
          history
        />
      </div>
    </div>
  )
}

function TaskSection({
  title,
  tasks,
  employees,
  onAssign,
  onOpenTask,
  empty,
  history = false,
}: {
  title: string
  tasks: Task[]
  employees: Employee[]
  onAssign: (taskId: string, employeeId: string) => TaskActionResult
  onOpenTask: (taskId: string) => void
  empty: string
  history?: boolean
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between px-1">
        <span className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          {title}
        </span>
        <span className="text-[9px] text-slate-600">{tasks.length}</span>
      </div>
      <div className="space-y-1.5">
        {tasks.length === 0 && (
          <p className="rounded-lg border border-dashed border-white/[0.07] px-3 py-3 text-center text-[9.5px] text-slate-600">
            {empty}
          </p>
        )}
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            employees={employees}
            onAssign={onAssign}
            onOpenTask={onOpenTask}
            history={history}
          />
        ))}
      </div>
    </div>
  )
}

function TaskCard({
  task,
  employees,
  onAssign,
  onOpenTask,
  history,
}: {
  task: Task
  employees: Employee[]
  onAssign: (taskId: string, employeeId: string) => TaskActionResult
  onOpenTask: (taskId: string) => void
  history: boolean
}) {
  const skill = TASK_META[task.skillType]
  const status = TASK_STATUS_META[task.status]
  const assigned = task.assignedEmployeeId
    ? employees.find((employee) => employee.id === task.assignedEmployeeId)
    : undefined
  const SkillIcon = skill.icon
  const canAssign =
    task.status === 'backlog' ||
    task.status === 'error' ||
    task.status === 'needs_action' ||
    task.status === 'cancelled'

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpenTask(task.id)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onOpenTask(task.id)
      }}
      className="cursor-pointer rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 transition-colors hover:border-white/15 hover:bg-white/[0.05]"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold"
              style={{ backgroundColor: skill.soft, color: skill.color }}
            >
              <SkillIcon size={9} />
              {skill.short}
            </span>
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold"
              style={{ backgroundColor: status.soft, color: status.color }}
            >
              {status.label}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] font-semibold text-slate-100">{task.title}</p>
          <p className="mt-0.5 line-clamp-2 text-[9.5px] leading-relaxed text-slate-500">
            {task.instruction}
          </p>
          {task.attachments && task.attachments.length > 0 && (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[8.5px] text-slate-400">
              <Paperclip size={9} />
              {task.attachments.length} lampiran
            </p>
          )}
          <div className="mt-1 flex items-center gap-1.5 text-[8.5px] text-slate-500">
            {assigned ? (
              <>
                <span className="text-slate-400">{assigned.name}</span>
                {!history && task.queueOrder > 0 && (task.status === 'assigned' || task.status === 'waiting_seat') && (
                  <span>· antrian #{task.queueOrder}</span>
                )}
                {task.seatId && <span>· {task.seatId.replace('seat-', 'slot ')}</span>}
              </>
            ) : task.assignedEmployeeId ? (
              <span>Karyawan dipecat</span>
            ) : (
              <span>Belum di-assign</span>
            )}
          </div>
        </div>
        {(task.status === 'error' || task.status === 'needs_action') && task.error && (
          <span className="shrink-0 text-[8.5px] text-rose-300/80">
            {task.status === 'needs_action' ? 'perlu aksi' : 'error'}
          </span>
        )}
      </div>

      {canAssign && (
        <AssignControl task={task} employees={employees} onAssign={onAssign} />
      )}
    </div>
  )
}

function AssignControl({
  task,
  employees,
  onAssign,
}: {
  task: Task
  employees: Employee[]
  onAssign: (taskId: string, employeeId: string) => TaskActionResult
}) {
  const compatible = useMemo(
    () =>
      employees.filter(
        (employee) =>
          employee.skillType === task.skillType &&
          employee.id !== task.assignedEmployeeId,
      ),
    [employees, task.assignedEmployeeId, task.skillType],
  )
  const [selected, setSelected] = useState(compatible[0]?.id ?? '')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!compatible.some((employee) => employee.id === selected)) {
      setSelected(compatible[0]?.id ?? '')
    }
  }, [compatible, selected])

  if (compatible.length === 0) {
    return (
      <p className="mt-2 text-[8.5px] text-amber-300/80">
        Belum ada karyawan dengan skill {TASK_META[task.skillType].label}.
      </p>
    )
  }

  return (
    <div className="mt-2 border-t border-white/[0.06] pt-2" onClick={(event) => event.stopPropagation()}>
      <div className="flex items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <select
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            className="input-field appearance-none py-1.5 pr-7 text-[10px]"
          >
            {compatible.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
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
            const result = onAssign(task.id, selected)
            if (!result.ok) setError(result.reason ?? 'Gagal assign task.')
            else setError(null)
          }}
          className="btn-ghost h-8 shrink-0 px-2 text-[10px]"
        >
          <UserPlus size={12} />
          Assign
        </button>
      </div>
      {error && <p className="mt-1 text-[8.5px] text-rose-300">{error}</p>}
    </div>
  )
}
