import { getSeat } from './seat-layout'
import type { Employee, Task, VirtualEmployee } from './types'

const ACTIVE_STATUSES = ['entering', 'running', 'review', 'needs_action'] as const

export function activeTaskForEmployee(tasks: Task[], employeeId: string): Task | undefined {
  return tasks
    .filter(
      (task) =>
        task.assignedEmployeeId === employeeId &&
        ACTIVE_STATUSES.includes(task.status as (typeof ACTIVE_STATUSES)[number]),
    )
    .sort((a, b) => a.queueOrder - b.queueOrder || a.createdAt - b.createdAt)[0]
}

export function queueForEmployee(tasks: Task[], employeeId: string): Task[] {
  return tasks
    .filter(
      (task) =>
        task.assignedEmployeeId === employeeId &&
        (task.status === 'assigned' || task.status === 'waiting_seat'),
    )
    .sort((a, b) => a.queueOrder - b.queueOrder || a.createdAt - b.createdAt)
}

export function historyForEmployee(tasks: Task[], employeeId: string): Task[] {
  return tasks
    .filter(
      (task) =>
        task.assignedEmployeeId === employeeId &&
        ['done', 'error', 'cancelled'].includes(task.status),
    )
    .sort((a, b) => (b.finishedAt ?? b.createdAt) - (a.finishedAt ?? a.createdAt))
}

export type RuntimeStatus =
  | 'idle'
  | 'waiting_seat'
  | 'entering'
  | 'thinking'
  | 'using_tool'
  | 'generating'
  | 'review'
  | 'error'
  | 'waiting_approval'

export function employeeRuntime(employee: Employee, tasks: Task[]) {
  const active = activeTaskForEmployee(tasks, employee.id)
  const queue = queueForEmployee(tasks, employee.id)

  if (active) {
    if (active.status === 'entering') {
      return {
        status: 'entering' as RuntimeStatus,
        label: 'Menuju tempat duduk',
        task: active,
        queueCount: queue.length,
        seatId: active.seatId,
      }
    }
    if (active.status === 'waiting_approval') {
      return {
        status: 'waiting_approval' as RuntimeStatus,
        label: 'Menunggu persetujuan',
        task: active,
        queueCount: queue.length,
        seatId: active.seatId,
      }
    }
    if (active.status === 'review') {
      return {
        status: 'review' as RuntimeStatus,
        label: 'Menunggu ACC',
        task: active,
        queueCount: queue.length,
        seatId: active.seatId,
      }
    }
    if (active.status === 'needs_action') {
      return {
        status: 'error' as RuntimeStatus,
        label: 'Task gagal · menunggu keputusan',
        task: active,
        queueCount: queue.length,
        seatId: active.seatId,
      }
    }
    const activity = active.activity ?? 'generating'
    return {
      status: activity as RuntimeStatus,
      label:
        activity === 'thinking'
          ? 'Berpikir'
          : activity === 'using_tool'
            ? 'Menggunakan tool'
            : 'Membuat hasil',
      task: active,
      queueCount: queue.length,
      seatId: active.seatId,
    }
  }

  if (queue.length > 0) {
    return {
      status: 'waiting_seat' as RuntimeStatus,
      label: 'Menunggu bangku kosong',
      task: queue[0],
      queueCount: queue.length,
      seatId: undefined,
    }
  }

  return {
    status: 'idle' as RuntimeStatus,
    label: 'Siap menerima task',
    task: undefined,
    queueCount: 0,
    seatId: undefined,
  }
}

export function buildEmployeeViews(
  employees: Employee[],
  tasks: Task[],
): VirtualEmployee[] {
  const views: VirtualEmployee[] = []

  for (const employee of employees) {
    const task = activeTaskForEmployee(tasks, employee.id)
    if (!task?.seatId) continue
    const seat = getSeat(task.seatId)
    if (!seat) continue

    const status =
      task.status === 'entering'
        ? 'entering'
        : task.status === 'review'
          ? 'review'
          : task.status === 'needs_action'
            ? 'error'
            : task.status === 'waiting_approval'
              ? 'waiting_approval'
              : task.activity === 'thinking'
                ? 'thinking'
                : task.activity === 'using_tool'
                  ? 'using_tool'
                  : 'generating'

    const currentTask =
      task.status === 'entering'
        ? `Menuju ${seat.label}`
        : task.status === 'review'
          ? 'Menunggu ACC pengguna'
          : task.status === 'needs_action'
            ? 'Task gagal · menunggu keputusan'
            : task.status === 'waiting_approval'
              ? 'Menunggu persetujuan'
              : task.activity === 'thinking'
                ? 'Berpikir dan menyusun rencana'
                : task.activity === 'using_tool'
                  ? 'Menggunakan tool'
                  : task.title

    views.push({
      sessionId: employee.id,
      employeeId: employee.id,
      name: employee.name,
      role: employee.skillName,
      taskType: employee.skillType,
      modelId: employee.modelId,
      provider: employee.provider,
      seatId: seat.id,
      seatType: seat.type,
      status,
      task: task.instruction,
      currentTask,
      progress: task.progress,
      queueCount: queueForEmployee(tasks, employee.id).length,
      appearance: employee.appearance,
      approval: task.approval,
    })
  }

  return views
}
