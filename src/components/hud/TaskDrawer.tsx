'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Ban,
  Check,
  ChevronDown,
  ListChecks,
  Paperclip,
  PenLine,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react'
import {
  MAX_TASK_ATTACHMENTS,
  deleteTaskAttachment,
  formatAttachmentSize,
} from '@/office/attachments'
import { getModelOption } from '@/office/models'
import { TASK_META, TASK_STATUS_META } from '@/office/task-meta'
import type {
  Employee,
  Task,
  TaskActionResult,
  TaskAttachment,
} from '@/office/types'
import { AttachmentPicker } from './AttachmentPicker'
import { AttachmentThumbnail } from './AttachmentThumbnail'
import { TaskMessages } from './TaskMessages'

export function TaskDrawer({
  task,
  employees,
  onClose,
  onAssign,
  onUnassign,
  onCancel,
  onRetry,
  onApprove,
  onRequestRevision,
  onSelectEmployee,
}: {
  task: Task | null
  employees: Employee[]
  onClose: () => void
  onAssign: (taskId: string, employeeId: string) => TaskActionResult
  onUnassign: (taskId: string) => void
  onCancel: (taskId: string) => void
  onRetry: (taskId: string) => void
  onApprove: (taskId: string) => TaskActionResult
  onRequestRevision: (
    taskId: string,
    note: string,
    attachments?: TaskAttachment[],
  ) => TaskActionResult
  onSelectEmployee: (employeeId: string) => void
}) {
  if (!task) {
    return <div className="pointer-events-none absolute inset-y-4 right-4 z-40 w-[420px]" />
  }

  const skill = TASK_META[task.skillType]
  const status = TASK_STATUS_META[task.status]
  const SkillIcon = skill.icon
  const employee = task.assignedEmployeeId
    ? employees.find((item) => item.id === task.assignedEmployeeId)
    : undefined
  const model = employee ? getModelOption(employee.modelId) : undefined
  const canAssign =
    task.status === 'backlog' ||
    task.status === 'error' ||
    task.status === 'needs_action' ||
    task.status === 'cancelled'
  const canUnassign =
    task.status === 'assigned' || task.status === 'waiting_seat'
  const isHistory =
    task.status === 'done' || task.status === 'error' || task.status === 'cancelled'

  return (
    <div className="absolute bottom-4 right-4 top-4 z-40 flex w-[420px] max-w-[calc(100vw-2rem)] animate-slide-in flex-col">
      <div className="glass-panel grain flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        <div className="border-b border-white/10 px-4 py-4">
          <div className="flex items-start gap-3">
            <div
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                borderColor: skill.border,
                backgroundColor: skill.soft,
                color: skill.color,
              }}
            >
              <SkillIcon size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                  style={{ backgroundColor: skill.soft, color: skill.color }}
                >
                  {skill.label}
                </span>
                <span
                  className="rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                  style={{ backgroundColor: status.soft, color: status.color }}
                >
                  {status.label}
                </span>
              </div>
              <h2 className="mt-1 text-[15px] font-semibold leading-snug text-white">
                {task.title}
              </h2>
              <p className="mt-0.5 text-[10px] text-slate-500">
                {employee ? (
                  <button
                    type="button"
                    onClick={() => onSelectEmployee(employee.id)}
                    className="font-semibold text-slate-300 hover:text-sky-300"
                  >
                    {employee.name}
                  </button>
                ) : task.assignedEmployeeId ? (
                  'Karyawan dipecat'
                ) : (
                  'Belum di-assign'
                )}
                {model ? ` · ${model.label}` : ''}
                {!isHistory && task.seatId
                  ? ` · ${task.seatId.replace('seat-', 'slot ')}`
                  : ''}
                {!isHistory &&
                task.queueOrder > 0 &&
                (task.status === 'assigned' || task.status === 'waiting_seat')
                  ? ` · antrian #${task.queueOrder}`
                  : ''}
                {!isHistory && task.revisions?.length
                  ? ` · revisi ${task.revisions.length}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost size-8 shrink-0 px-0"
              aria-label="Tutup detail task"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <div className="border-b border-white/10 px-4 py-3">
          <p className="hud-kicker mb-1.5">Instruksi</p>
          <p className="max-h-32 overflow-y-auto whitespace-pre-wrap text-[11px] leading-relaxed text-slate-300">
            {task.instruction}
          </p>
        </div>

        {task.attachments && task.attachments.length > 0 && (
          <div className="border-b border-white/10 px-4 py-3">
            <p className="hud-kicker mb-1.5 flex items-center gap-1.5">
              <Paperclip size={10} />
              Lampiran ({task.attachments.length})
            </p>
            <div className="grid grid-cols-3 gap-2">
              {task.attachments.map((attachment) => (
                <a
                  key={attachment.id}
                  href={attachment.url}
                  target="_blank"
                  rel="noreferrer"
                  download={attachment.kind === 'image' ? undefined : attachment.name}
                  className="group min-w-0 rounded-lg border border-white/[0.08] bg-black/20 p-1 transition-colors hover:border-white/15 hover:bg-white/[0.05]"
                >
                  <AttachmentThumbnail
                    attachment={attachment}
                    className="aspect-[4/3] w-full"
                  />
                  <div className="min-w-0 px-0.5 pt-1">
                    <p className="truncate text-[9.5px] font-semibold text-slate-200">
                      {attachment.name}
                    </p>
                    <p className="text-[8px] text-slate-500">
                      {attachment.kind === 'image' ? 'Gambar' : 'Dokumen'} ·{' '}
                      {formatAttachmentSize(attachment.size)}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {task.status === 'running' && (
          <div className="border-b border-white/10 px-4 py-3">
            <div className="mb-1 flex items-center justify-between text-[10px] text-slate-400">
              <span>{task.title}</span>
              <span className="font-mono text-amber-300">{Math.round(task.progress)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{
                  width: `${Math.max(4, task.progress)}%`,
                  background: `linear-gradient(90deg, ${skill.color}, #7dd3fc)`,
                }}
              />
            </div>
          </div>
        )}

        {task.status === 'review' && (
          <ReviewPanel
            key={task.id}
            taskId={task.id}
            existingAttachmentCount={task.attachments?.length ?? 0}
            onApprove={onApprove}
            onRequestRevision={onRequestRevision}
          />
        )}

        {task.status === 'needs_action' && (
          <div className="border-b border-rose-300/20 bg-rose-300/[0.07] px-4 py-3">
            <p className="text-[11.5px] font-semibold text-rose-100">
              Task gagal
            </p>
            <p className="mt-0.5 whitespace-pre-line text-[10px] leading-relaxed text-rose-200/75">
              {task.error ?? 'Terjadi kesalahan saat mengerjakan task.'}
            </p>
            <p className="mt-1 text-[9.5px] leading-relaxed text-amber-200/70">
              Karyawan tetap di bangku. Coba lagi dengan model saat ini, atau
              assign task ini ke karyawan lain lewat pilihan di bawah.
            </p>
            <button
              type="button"
              onClick={() => onRetry(task.id)}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-rose-300/30 bg-rose-300/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-rose-100 hover:bg-rose-300/20"
            >
              <RefreshCw size={12} />
              Coba lagi
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <TaskMessages messages={task.messages} />
        </div>

        <div className="border-t border-white/10 px-4 py-3">
          {canAssign && (
            <AssignTaskControl
              task={task}
              employees={employees}
              onAssign={onAssign}
            />
          )}

          <div className="mt-2 flex flex-wrap items-center gap-2">
            {canUnassign && (
              <button
                type="button"
                onClick={() => onUnassign(task.id)}
                className="btn-ghost text-[10px]"
              >
                <Ban size={12} />
                Lepas
              </button>
            )}
            {(task.status === 'running' ||
              task.status === 'entering' ||
              task.status === 'review' ||
              task.status === 'assigned' ||
              task.status === 'waiting_seat' ||
              task.status === 'backlog') && (
              <button
                type="button"
                onClick={() => onCancel(task.id)}
                className="btn-ghost text-[10px] text-rose-200 hover:text-rose-100"
              >
                <Ban size={12} />
                Batalkan
              </button>
            )}
            {(task.status === 'error' ||
              task.status === 'needs_action' ||
              task.status === 'cancelled') && (
              <button
                type="button"
                onClick={() => onRetry(task.id)}
                className="btn-ghost text-[10px]"
              >
                <RefreshCw size={12} />
                Retry
              </button>
            )}
            {task.status === 'done' && (
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300">
                <ListChecks size={12} />
                Task selesai
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function AssignTaskControl({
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
      <p className="text-[9px] text-amber-300/80">
        Belum ada karyawan dengan skill {TASK_META[task.skillType].label}.
      </p>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <div className="relative min-w-0 flex-1">
          <select
            value={selected}
            onChange={(event) => setSelected(event.target.value)}
            className="input-field appearance-none py-2 pr-8 text-[10.5px]"
          >
            {compatible.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={12}
            className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            const result = onAssign(task.id, selected)
            setError(result.ok ? null : result.reason ?? 'Gagal assign task.')
          }}
          className="btn-primary h-9 shrink-0 px-3 text-[10.5px]"
        >
          <UserPlus size={13} />
          Assign
        </button>
      </div>
      {error && <p className="mt-1 text-[8.5px] text-rose-300">{error}</p>}
    </div>
  )
}

function ReviewPanel({
  taskId,
  existingAttachmentCount,
  onApprove,
  onRequestRevision,
}: {
  taskId: string
  existingAttachmentCount: number
  onApprove: (taskId: string) => TaskActionResult
  onRequestRevision: (
    taskId: string,
    note: string,
    attachments?: TaskAttachment[],
  ) => TaskActionResult
}) {
  const [revising, setRevising] = useState(false)
  const [note, setNote] = useState('')
  const [attachments, setAttachments] = useState<TaskAttachment[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const remainingAttachmentSlots = Math.max(
    0,
    MAX_TASK_ATTACHMENTS - existingAttachmentCount,
  )

  function submitRevision() {
    if (uploading) {
      setError('Tunggu lampiran selesai diunggah.')
      return
    }
    const result = onRequestRevision(taskId, note, attachments)
    if (!result.ok) {
      setError(result.reason ?? 'Gagal meminta revisi.')
      return
    }
    setNote('')
    setAttachments([])
    setRevising(false)
    setError(null)
  }

  function cancelRevision() {
    if (uploading) return
    for (const attachment of attachments) {
      void deleteTaskAttachment(attachment)
    }
    setAttachments([])
    setNote('')
    setRevising(false)
    setError(null)
  }

  return (
    <div className="border-b border-amber-300/20 bg-amber-300/[0.06] px-4 py-3">
      <div className="flex items-center gap-1.5">
        <Check size={12} className="text-amber-200" />
        <p className="text-[11.5px] font-semibold text-amber-100">Hasil siap ditinjau</p>
      </div>
      <p className="mt-0.5 text-[10px] leading-relaxed text-amber-200/65">
        Karyawan tetap di bangku sampai kamu memberi ACC atau meminta revisi.
      </p>

      {!revising ? (
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={() => onApprove(taskId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/30 bg-emerald-300/15 px-2.5 py-1.5 text-[10.5px] font-semibold text-emerald-100 hover:bg-emerald-300/25"
          >
            <Check size={12} />
            Setujui (ACC)
          </button>
          <button
            type="button"
            onClick={() => setRevising(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/25 bg-amber-300/10 px-2.5 py-1.5 text-[10.5px] font-semibold text-amber-100 hover:bg-amber-300/20"
          >
            <PenLine size={12} />
            Minta revisi
          </button>
        </div>
      ) : (
        <div className="mt-2.5">
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Tulis bagian yang perlu diperbaiki..."
            className="input-field resize-none text-[10.5px] leading-relaxed"
          />
          <div className="mt-2">
            <AttachmentPicker
              attachments={attachments}
              onChange={setAttachments}
              onUploadingChange={setUploading}
              maxFiles={remainingAttachmentSlots}
              label="Lampirkan referensi"
            />
          </div>
          {error && <p className="mt-1 text-[8.5px] text-rose-300">{error}</p>}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={submitRevision}
              disabled={uploading}
              className="btn-primary py-2 text-[10px] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={12} />
              Kirim revisi
            </button>
            <button
              type="button"
              onClick={cancelRevision}
              disabled={uploading}
              className="btn-ghost py-2 text-[10px] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
