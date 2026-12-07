import { createAppearance, randomAppearanceSeed } from './appearance'
import { MAX_TASK_ATTACHMENTS } from './attachments'
import { DEFAULT_ROLE, FALLBACK_NAMES } from './defaults'
import {
  formatGeminiLabel,
  getDefaultModel,
  getModelOption,
  isLiveModelForTask,
  type ModelOption,
} from './models'
import type { OfficeSource } from './office-source'
import { createServerSnapshot } from './office-source'
import { getRandomFreeSeat, getSeat } from './seat-layout'
import type {
  ChatMessage,
  Employee,
  Gender,
  HireInput,
  HireResult,
  OfficeState,
  SkillType,
  Task,
  TaskActionResult,
  TaskActivity,
  TaskAttachment,
  TaskInput,
  TaskOutput,
  TaskStatus,
} from './types'

const STORAGE_KEY = 'virtual-ai-office:workflow:v1'
const STATE_API = '/api/office/state'

const SKILL_TYPES: SkillType[] = ['image', 'video', 'text', 'coding']
const ACTIVE_TASK_STATUSES: TaskStatus[] = ['entering', 'running', 'review', 'needs_action']
const QUEUE_TASK_STATUSES: TaskStatus[] = ['assigned', 'waiting_seat']

const DEFAULT_SKILL_INSTRUCTIONS: Record<SkillType, string> = {
  image:
    'Buat aset visual yang rapi, relevan dengan brief, dan mudah dipakai. Utamakan komposisi yang jelas.',
  video:
    'Buat video pendek yang sinematik, sesuai brief, dengan arahan gerakan kamera dan suasana yang konsisten.',
  text:
    'Tulis teks yang jelas, hidup, dan terstruktur. Ikuti brief dan gunakan Bahasa Indonesia yang baik.',
  coding:
    'Tulis kode yang bersih, aman, dan lengkap. Sertakan penjelasan singkat serta contoh penggunaan bila perlu.',
}

type StoredState = {
  employees: Employee[]
  tasks: Task[]
}

type MessageInput = {
  role: ChatMessage['role']
  kind: ChatMessage['kind']
  text: string
  toolName?: string
  assetUrl?: string
  mimeType?: string
  modelId?: string
  live?: boolean
}

function makeId(prefix: string) {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2)
  return `${prefix}-${random}`
}

function now() {
  return Date.now()
}

function resolveModel(modelId: string, skillType: SkillType): ModelOption {
  const known = getModelOption(modelId)
  if (known) return known

  return {
    id: modelId,
    label: formatGeminiLabel(modelId),
    provider: modelId.startsWith('deepseek-') ? 'deepseek' : 'gemini',
    taskTypes: [skillType],
    description: '',
  }
}

function buildPrompt(employee: Employee, task: Task) {
  const parts: string[] = []
  if (employee.skillName.trim()) parts.push(`Peran: ${employee.skillName.trim()}`)
  if (employee.skillInstructions.trim()) {
    parts.push(`Instruksi skill: ${employee.skillInstructions.trim()}`)
  }
  parts.push(`Tugas: ${task.instruction.trim()}`)

  if (task.attachments?.length) {
    const list = task.attachments
      .map(
        (attachment) =>
          `- ${attachment.name} (${attachment.kind === 'image' ? 'gambar' : 'dokumen teks'}, ${attachment.mimeType})`,
      )
      .join('\n')
    parts.push(`Lampiran task:\n${list}`)
  }

  if (task.revisions?.length) {
    if (task.output?.text?.trim()) {
      parts.push(`Hasil sebelumnya:\n${task.output.text.trim()}`)
    }
    const notes = task.revisions
      .map((revision, index) => `${index + 1}. ${revision.note.trim()}`)
      .join('\n')
    parts.push(`Revisi yang diminta pengguna:\n${notes}`)
    parts.push('Perbaiki hasil sebelumnya sesuai catatan revisi tersebut.')
  }

  return parts.join('\n\n')
}

function toolNameForSkill(skillType: SkillType) {
  if (skillType === 'image') return 'generate_image'
  if (skillType === 'video') return 'generate_video'
  if (skillType === 'coding') return 'write_code'
  return 'write_text'
}

function toolStartText(skillType: SkillType, model: ModelOption) {
  if (skillType === 'image') {
    return `Mengirim prompt ke ${model.label} · Gemini sedang membuat gambar...`
  }
  if (skillType === 'video') {
    return `Merender video dengan ${model.label} · proses ini bisa memakan waktu...`
  }
  if (skillType === 'coding') {
    return `Menulis kode dengan ${model.label}...`
  }
  return `Menulis teks dengan ${model.label}...`
}

function toolDoneText(skillType: SkillType) {
  if (skillType === 'image') return 'generate_image selesai · hasil siap ditinjau.'
  if (skillType === 'video') return 'generate_video selesai · preview video siap.'
  if (skillType === 'coding') return 'write_code selesai · kode siap ditinjau.'
  return 'write_text selesai · naskah siap ditinjau.'
}

function buildMediaText(skillType: SkillType, modelLabel: string) {
  if (skillType === 'image') {
    return `Gambar dihasilkan dengan ${modelLabel} melalui Gemini. Pratinjau di bawah bisa dibuka atau diunduh.`
  }
  return `Video dihasilkan dengan ${modelLabel} melalui Gemini. Gunakan kontrol pemutar di bawah untuk melihat hasilnya.`
}

function activityLabel(activity: TaskActivity, task: Task) {
  if (activity === 'thinking') return 'Berpikir dan menyusun rencana'
  if (activity === 'using_tool') return 'Menggunakan tool'
  if (activity === 'generating') return task.title || 'Membuat hasil'
  if (activity === 'waiting_approval') return 'Menunggu persetujuan'
  return task.title || 'Bekerja'
}

export class OfficeClientSource implements OfficeSource {
  private state: OfficeState = {
    hydrated: false,
    employees: [],
    tasks: [],
  }

  private listeners = new Set<() => void>()
  private taskTimeouts = new Map<string, Set<number>>()
  private progressIntervals = new Map<string, number>()
  private saveTimer: number | null = null
  private mongoSaveTimer: number | null = null
  private mongoSaving = false
  private mongoPending = false
  private started = false

  getSnapshot = () => this.state

  getServerSnapshot = () => createServerSnapshot()

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  start() {
    if (this.started) return
    this.started = true
    if (typeof window === 'undefined') return

    window.addEventListener('pagehide', () => this.flushSave())
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.flushSave()
    })

    void this.hydrate()
  }

  private readLegacyState(): StoredState | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      const parsed = JSON.parse(raw) as Partial<StoredState>
      if (!Array.isArray(parsed.employees) || !Array.isArray(parsed.tasks)) {
        return null
      }
      return { employees: parsed.employees, tasks: parsed.tasks }
    } catch {
      return null
    }
  }

  private clearLocalCache() {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // localStorage bisa diblokir; tidak masalah karena MongoDB sumber utama.
    }
  }

  private async hydrate() {
    let stored: StoredState | null = null
    let serverAvailable = false
    let migrateLegacy = false

    try {
      const response = await fetch(STATE_API, { cache: 'no-store' })
      const data = (await response.json().catch(() => null)) as
        | {
            ok?: boolean
            initialized?: boolean
            employees?: unknown
            tasks?: unknown
          }
        | null

      if (response.ok && data?.ok) {
        serverAvailable = true
        if (data.initialized) {
          stored = {
            employees: Array.isArray(data.employees) ? (data.employees as Employee[]) : [],
            tasks: Array.isArray(data.tasks) ? (data.tasks as Task[]) : [],
          }
        } else {
          const legacy = this.readLegacyState()
          if (legacy) {
            stored = legacy
          }
          migrateLegacy = true
        }
      }
    } catch {
      // MongoDB/API tidak tersedia; pakai cache lokal sebagai fallback.
    }

    if (!serverAvailable) {
      stored = this.readLegacyState()
    }

    const restored = stored ? this.restore(stored) : null
    this.state = {
      hydrated: true,
      employees: restored?.employees ?? [],
      tasks: restored?.tasks ?? [],
    }
    this.notify()
    window.setTimeout(() => this.scheduleSeats(), 50)

    if (serverAvailable) {
      this.clearLocalCache()
      if (migrateLegacy) {
        void this.saveStateToMongo({
          employees: this.state.employees,
          tasks: this.state.tasks,
        })
      }
    }
  }

  hire(input: HireInput): HireResult {
    const name = input.name.trim() || this.nextName()
    if (!SKILL_TYPES.includes(input.skillType)) {
      return { ok: false, reason: 'Tipe skill tidak valid.' }
    }

    const fallback = getDefaultModel(input.skillType)
    const requested = input.modelId?.trim()
    const modelId =
      requested && isLiveModelForTask(requested, input.skillType)
        ? requested
        : fallback.id
    const model = getModelOption(modelId) ?? fallback
    const provider =
      model.provider ?? (modelId.startsWith('deepseek-') ? 'deepseek' : 'gemini')

    const time = now()
    const gender = input.gender === 'female' ? 'female' : 'male'
    const employee: Employee = {
      id: makeId('employee'),
      name,
      skillType: input.skillType,
      modelId,
      provider,
      skillName: input.skillName.trim() || DEFAULT_ROLE[input.skillType],
      skillInstructions:
        input.skillInstructions.trim() || DEFAULT_SKILL_INSTRUCTIONS[input.skillType],
      appearance: createAppearance(
        input.appearanceSeed ?? randomAppearanceSeed(),
        gender,
      ),
      createdAt: time,
      updatedAt: time,
    }

    this.setState({ employees: [...this.state.employees, employee] })
    return { ok: true, employeeId: employee.id }
  }

  updateEmployeeSkill(
    employeeId: string,
    input: { skillName: string; skillInstructions: string },
  ): TaskActionResult {
    const employee = this.findEmployee(employeeId)
    if (!employee) return { ok: false, reason: 'Karyawan tidak ditemukan.' }

    this.patchEmployee(employeeId, {
      skillName: input.skillName.trim() || employee.skillName,
      skillInstructions:
        input.skillInstructions.trim() || DEFAULT_SKILL_INSTRUCTIONS[employee.skillType],
    })
    return { ok: true }
  }

  updateEmployeeModel(employeeId: string, modelId: string): TaskActionResult {
    const employee = this.findEmployee(employeeId)
    if (!employee) return { ok: false, reason: 'Karyawan tidak ditemukan.' }
    if (!isLiveModelForTask(modelId, employee.skillType)) {
      return {
        ok: false,
        reason: 'Model tidak mendukung tipe skill karyawan ini.',
      }
    }

    const model = getModelOption(modelId)
    const provider =
      model?.provider ?? (modelId.startsWith('deepseek-') ? 'deepseek' : 'gemini')
    this.patchEmployee(employeeId, { modelId, provider, updatedAt: now() })
    return { ok: true }
  }

  fireEmployee(employeeId: string) {
    const employee = this.findEmployee(employeeId)
    if (!employee) return

    for (const task of this.state.tasks) {
      if (task.assignedEmployeeId !== employeeId) continue
      this.clearTaskTimers(task.id)

      if (
        ACTIVE_TASK_STATUSES.includes(task.status) ||
        QUEUE_TASK_STATUSES.includes(task.status)
      ) {
        this.patchTask(task.id, {
          assignedEmployeeId: undefined,
          status: 'backlog',
          queueOrder: 0,
          seatId: undefined,
          activity: null,
          progress: 0,
          approval: undefined,
          error: undefined,
          output: undefined,
          revisions: [],
          messages: [
            {
              id: makeId('msg'),
              role: 'system',
              kind: 'note',
              text: 'Task dikembalikan ke backlog karena karyawan dipecat.',
              createdAt: now(),
            },
          ],
        })
      }
    }

    this.setState({
      employees: this.state.employees.filter((item) => item.id !== employeeId),
    })
    this.scheduleSeats()
  }

  createTask(input: TaskInput): TaskActionResult {
    const instruction = input.instruction.trim()
    if (instruction.length < 5) {
      return { ok: false, reason: 'Instruksi task minimal 5 karakter.' }
    }
    if (!SKILL_TYPES.includes(input.skillType)) {
      return { ok: false, reason: 'Tipe skill tidak valid.' }
    }
    if ((input.attachments?.length ?? 0) > MAX_TASK_ATTACHMENTS) {
      return {
        ok: false,
        reason: `Maksimal ${MAX_TASK_ATTACHMENTS} file lampiran per task.`,
      }
    }

    const time = now()
    const task: Task = {
      id: makeId('task'),
      title:
        input.title.trim() ||
        instruction.replace(/\s+/g, ' ').slice(0, 60).trim() ||
        'Task baru',
      instruction,
      skillType: input.skillType,
      status: 'backlog',
      queueOrder: 0,
      activity: null,
      progress: 0,
      messages: [],
      attachments:
        input.attachments && input.attachments.length > 0
          ? [...input.attachments]
          : undefined,
      createdAt: time,
    }

    this.setState({ tasks: [...this.state.tasks, task] })
    return { ok: true, taskId: task.id }
  }

  assignTask(taskId: string, employeeId: string): TaskActionResult {
    const task = this.findTask(taskId)
    const employee = this.findEmployee(employeeId)
    if (!task) return { ok: false, reason: 'Task tidak ditemukan.' }
    if (!employee) return { ok: false, reason: 'Karyawan tidak ditemukan.' }
    if (task.skillType !== employee.skillType) {
      return {
        ok: false,
        reason: 'Tipe skill task dan karyawan harus sama.',
      }
    }
    if (task.status === 'running' || task.status === 'entering') {
      return { ok: false, reason: 'Task sedang berjalan.' }
    }
    if (task.status === 'done') {
      return { ok: false, reason: 'Task sudah selesai.' }
    }

    this.clearTaskTimers(taskId)
    const queueOrder = this.nextQueueOrder(employeeId)
    this.patchTask(taskId, {
      assignedEmployeeId: employeeId,
      status: 'assigned',
      queueOrder,
      assignedAt: now(),
      seatId: undefined,
      activity: null,
      progress: 0,
      approval: undefined,
      error: undefined,
      output: undefined,
      revisions: [],
      messages: [],
      finishedAt: undefined,
    })
    this.scheduleSeats()
    return { ok: true, taskId }
  }

  unassignTask(taskId: string) {
    const task = this.findTask(taskId)
    if (!task) return
    this.clearTaskTimers(taskId)
    this.patchTask(taskId, {
      assignedEmployeeId: undefined,
      status: 'backlog',
      queueOrder: 0,
      seatId: undefined,
      activity: null,
      progress: 0,
      approval: undefined,
      error: undefined,
      output: undefined,
      revisions: [],
      messages: [
        {
          id: makeId('msg'),
          role: 'system',
          kind: 'note',
          text: 'Task dilepas dari karyawan dan kembali ke backlog.',
          createdAt: now(),
        },
      ],
    })
    this.scheduleSeats()
  }

  cancelTask(taskId: string) {
    const task = this.findTask(taskId)
    if (!task) return
    const employeeId = task.assignedEmployeeId
    const seatId = task.seatId
    this.clearTaskTimers(taskId)
    this.patchTask(taskId, {
      status: 'cancelled',
      assignedEmployeeId: undefined,
      queueOrder: 0,
      seatId: undefined,
      activity: null,
      progress: 0,
      approval: undefined,
      error: undefined,
      finishedAt: now(),
    })
    if (seatId) {
      this.startNextForEmployee(employeeId, seatId, taskId)
    } else {
      this.scheduleSeats()
    }
  }

  retryTask(taskId: string) {
    const task = this.findTask(taskId)
    if (
      !task ||
      (task.status !== 'error' &&
        task.status !== 'needs_action' &&
        task.status !== 'cancelled')
    ) {
      return
    }

    const employee = task.assignedEmployeeId
      ? this.findEmployee(task.assignedEmployeeId)
      : undefined

    if (
      task.status === 'needs_action' &&
      task.seatId &&
      employee &&
      employee.skillType === task.skillType
    ) {
      this.clearTaskTimers(taskId)
      this.patchTask(taskId, {
        status: 'running',
        assignedEmployeeId: employee.id,
        seatId: task.seatId,
        activity: 'thinking',
        progress: 4,
        startedAt: now(),
        error: undefined,
        approval: undefined,
        output: undefined,
        messages: [],
        finishedAt: undefined,
      })
      this.scheduleTask(
        taskId,
        () => {
          const current = this.findTask(taskId)
          if (!current || current.status !== 'running') return
          void this.runTaskGeneration(taskId)
        },
        650,
      )
      return
    }

    if (employee && employee.skillType === task.skillType) {
      this.clearTaskTimers(taskId)
      this.patchTask(taskId, {
        status: 'assigned',
        queueOrder: this.nextQueueOrder(employee.id),
        assignedEmployeeId: employee.id,
        assignedAt: now(),
        seatId: undefined,
        activity: null,
        progress: 0,
        error: undefined,
        approval: undefined,
        output: undefined,
        messages: [],
        finishedAt: undefined,
      })
    } else {
      this.patchTask(taskId, {
        status: 'backlog',
        assignedEmployeeId: undefined,
        queueOrder: 0,
        seatId: undefined,
        activity: null,
        progress: 0,
        error: undefined,
        approval: undefined,
        output: undefined,
        messages: [],
        finishedAt: undefined,
      })
    }
    this.scheduleSeats()
  }

  approveTask(taskId: string): TaskActionResult {
    const task = this.findTask(taskId)
    if (!task) return { ok: false, reason: 'Task tidak ditemukan.' }
    if (task.status !== 'review') {
      return { ok: false, reason: 'Task belum menunggu ACC.' }
    }

    this.appendMessage(taskId, {
      role: 'system',
      kind: 'note',
      text: 'Hasil disetujui pengguna (ACC).',
    })
    this.finishTask(taskId)
    return { ok: true, taskId }
  }

  requestRevision(
    taskId: string,
    note: string,
    attachments: TaskAttachment[] = [],
  ): TaskActionResult {
    const task = this.findTask(taskId)
    if (!task) return { ok: false, reason: 'Task tidak ditemukan.' }
    if (task.status !== 'review') {
      return { ok: false, reason: 'Task belum menunggu ACC.' }
    }

    const trimmed = note.trim()
    if (trimmed.length < 3 && attachments.length === 0) {
      return {
        ok: false,
        reason: 'Tulis catatan revisi minimal 3 karakter atau lampirkan file.',
      }
    }

    const employee = task.assignedEmployeeId
      ? this.findEmployee(task.assignedEmployeeId)
      : undefined
    if (!employee) {
      return { ok: false, reason: 'Karyawan untuk task ini tidak tersedia.' }
    }

    const existing = task.attachments ?? []
    const mergedAttachments = [...existing]
    for (const attachment of attachments) {
      if (!mergedAttachments.some((item) => item.id === attachment.id)) {
        mergedAttachments.push(attachment)
      }
    }
    if (mergedAttachments.length > MAX_TASK_ATTACHMENTS) {
      return {
        ok: false,
        reason: `Maksimal ${MAX_TASK_ATTACHMENTS} file lampiran per task.`,
      }
    }

    const revisionNote =
      trimmed || 'Periksa lampiran revisi yang baru diunggah.'
    const revision = {
      id: makeId('revision'),
      note: revisionNote,
      createdAt: now(),
    }

    const attachmentNames = attachments
      .map((attachment) => attachment.name)
      .join(', ')
    this.appendMessage(taskId, {
      role: 'user',
      kind: 'note',
      text: trimmed
        ? `Revisi: ${trimmed}${
            attachmentNames ? `\nLampiran revisi: ${attachmentNames}` : ''
          }`
        : `Revisi dengan lampiran baru: ${attachmentNames}`,
    })

    this.patchTask(taskId, {
      status: task.seatId ? 'running' : 'assigned',
      activity: task.seatId ? 'thinking' : null,
      progress: task.seatId ? 4 : 0,
      startedAt: task.seatId ? now() : undefined,
      assignedAt: task.seatId ? task.assignedAt : now(),
      finishedAt: undefined,
      error: undefined,
      approval: undefined,
      revisions: [...(task.revisions ?? []), revision],
      attachments:
        mergedAttachments.length > 0 ? mergedAttachments : undefined,
      ...(task.seatId ? {} : { queueOrder: this.nextQueueOrder(employee.id) }),
    })

    if (task.seatId) {
      this.scheduleTask(
        taskId,
        () => {
          const current = this.findTask(taskId)
          if (!current || current.status !== 'running') return
          void this.runTaskGeneration(taskId)
        },
        700,
      )
    } else {
      this.scheduleSeats()
    }

    return { ok: true, taskId }
  }

  moveEmployeeToSeat(employeeId: string, seatId: string): TaskActionResult {
    const employee = this.findEmployee(employeeId)
    if (!employee) return { ok: false, reason: 'Karyawan tidak ditemukan.' }

    const seat = getSeat(seatId)
    if (!seat) return { ok: false, reason: 'Bangku tidak ditemukan.' }

    const current = this.state.tasks.find(
      (task) =>
        task.assignedEmployeeId === employeeId &&
        ACTIVE_TASK_STATUSES.includes(task.status),
    )
    if (!current || !current.seatId) {
      return { ok: false, reason: 'Karyawan sedang tidak duduk di bangku.' }
    }
    if (current.seatId === seatId) {
      return { ok: false, reason: 'Karyawan sudah berada di bangku ini.' }
    }

    const occupied = this.state.tasks.some(
      (task) =>
        task.id !== current.id &&
        ACTIVE_TASK_STATUSES.includes(task.status) &&
        task.seatId === seatId,
    )
    if (occupied) {
      return { ok: false, reason: 'Bangku sudah dipakai karyawan lain.' }
    }

    this.patchTask(current.id, { seatId })
    return { ok: true, taskId: current.id }
  }

  flushPersistence() {
    if (typeof window === 'undefined' || !this.state.hydrated) return
    if (this.mongoSaveTimer) {
      window.clearTimeout(this.mongoSaveTimer)
      this.mongoSaveTimer = null
    }
    this.persistLocal()
    void this.flushMongo()
  }

  reset() {
    this.clearAllTimers()
    this.state = { hydrated: true, employees: [], tasks: [] }
    this.notify()
    if (typeof window !== 'undefined') {
      this.clearLocalCache()
      void this.saveStateToMongo({ employees: [], tasks: [] })
    }
  }

  private scheduleSeats() {
    const active = new Set(
      this.state.tasks
        .filter(
          (task) => ACTIVE_TASK_STATUSES.includes(task.status) && Boolean(task.seatId),
        )
        .map((task) => task.seatId as string),
    )

    // Task yang menunggu ACC atau keputusan setelah gagal tetap memegang
    // bangku. Setelah reload, kembalikan mereka ke bangku sebelum mengisi
    // task baru.
    for (const task of this.state.tasks) {
      if (
        (task.status !== 'review' && task.status !== 'needs_action') ||
        task.seatId ||
        !task.assignedEmployeeId
      ) {
        continue
      }
      const seat = getRandomFreeSeat(active)
      if (!seat) break
      active.add(seat.id)
      this.patchTask(task.id, { seatId: seat.id })
    }

    const candidates: Array<{ employee: Employee; task: Task }> = []

    for (const employee of this.state.employees) {
      const tasks = this.employeeTasks(employee.id)
      if (tasks.some((task) => ACTIVE_TASK_STATUSES.includes(task.status))) continue

      const first = tasks
        .filter((task) => QUEUE_TASK_STATUSES.includes(task.status))
        .sort((a, b) => a.queueOrder - b.queueOrder || a.createdAt - b.createdAt)[0]

      if (!first) continue
      candidates.push({ employee, task: first })
    }

    candidates.sort(
      (a, b) =>
        (a.task.assignedAt ?? a.task.createdAt) -
          (b.task.assignedAt ?? b.task.createdAt) ||
        a.employee.createdAt - b.employee.createdAt,
    )

    for (const { task } of candidates) {
      if (task.seatId) {
        this.patchTask(task.id, { seatId: undefined })
      }

      const freeSeat = getRandomFreeSeat(active)
      if (!freeSeat) {
        if (task.status !== 'waiting_seat') {
          this.patchTask(task.id, { status: 'waiting_seat' })
        }
        continue
      }

      active.add(freeSeat.id)
      this.patchTask(task.id, {
        status: 'entering',
        seatId: freeSeat.id,
        activity: 'thinking',
        progress: 2,
        startedAt: now(),
      })
      this.scheduleTask(
        task.id,
        () => {
          const current = this.findTask(task.id)
          if (!current || current.status !== 'entering') return
          this.patchTask(task.id, {
            status: 'running',
            activity: 'thinking',
            progress: 4,
          })
          void this.runTaskGeneration(task.id)
        },
        1200,
      )
    }
  }

  private async runTaskGeneration(taskId: string) {
    const task = this.findTask(taskId)
    if (!task || task.status !== 'running') return
    const employee = task.assignedEmployeeId
      ? this.findEmployee(task.assignedEmployeeId)
      : undefined
    if (!employee) {
      this.failTask(taskId, 'Karyawan tidak ditemukan.')
      return
    }

    const model = resolveModel(employee.modelId, employee.skillType)
    if (!isLiveModelForTask(model.id, employee.skillType)) {
      this.failTask(
        taskId,
        'Model karyawan tidak mendukung tipe skill ini. Periksa model atau API key.',
      )
      return
    }

    if (employee.skillType === 'image' || employee.skillType === 'video') {
      await this.runMediaTask(task, employee, model)
    } else {
      await this.runTextTask(task, employee, model)
    }
  }

  private async runMediaTask(task: Task, employee: Employee, model: ModelOption) {
    const prompt = buildPrompt(employee, task)
    this.patchTask(task.id, {
      activity: 'generating',
      progress: 12,
    })
    this.appendMessage(task.id, {
      role: 'tool',
      kind: 'tool',
      toolName: toolNameForSkill(employee.skillType),
      text: toolStartText(employee.skillType, model),
    })
    this.startProgress(task.id, 92, 6)

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 4 * 60 * 1000)

    try {
      const response = await fetch('/api/office/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: employee.skillType,
          modelId: model.id,
          prompt,
          sessionId: task.id,
          attachments: task.attachments ?? [],
        }),
        signal: controller.signal,
      })
      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean
        message?: string
        url?: string
        mimeType?: string
        modelLabel?: string
      }

      const current = this.findTask(task.id)
      if (!current || current.status !== 'running') return

      if (!response.ok || !payload.ok || !payload.url) {
        throw new Error(payload.message || 'Gagal membuat media.')
      }

      const output: TaskOutput = {
        kind: employee.skillType === 'image' ? 'image' : 'video',
        text: buildMediaText(employee.skillType, payload.modelLabel || model.label),
        assetUrl: payload.url,
        mimeType: payload.mimeType,
        modelId: model.id,
        live: true,
      }

      this.appendMessage(task.id, {
        role: 'tool',
        kind: 'tool',
        toolName: toolNameForSkill(employee.skillType),
        text: toolDoneText(employee.skillType),
      })
      this.appendMessage(task.id, {
        role: 'assistant',
        kind: output.kind,
        text: output.text,
        assetUrl: output.assetUrl,
        mimeType: output.mimeType,
        modelId: output.modelId,
        live: output.live,
      })
      this.patchTask(task.id, { output })

      this.requestReview(task.id)
    } catch (error) {
      const current = this.findTask(task.id)
      if (!current || current.status !== 'running') return
      const message =
        error instanceof DOMException && error.name === 'AbortError'
          ? 'Waktu generate habis (4 menit). Coba lagi.'
          : error instanceof Error
            ? error.message
            : 'Terjadi kesalahan saat membuat media.'
      this.failTask(task.id, message)
    } finally {
      window.clearTimeout(timeout)
    }
  }

  private async runTextTask(task: Task, employee: Employee, model: ModelOption) {
    const prompt = buildPrompt(employee, task)
    this.patchTask(task.id, {
      activity: 'generating',
      progress: 12,
    })
    this.appendMessage(task.id, {
      role: 'tool',
      kind: 'tool',
      toolName: toolNameForSkill(employee.skillType),
      text: toolStartText(employee.skillType, model),
    })
    this.startProgress(task.id, 92, 7)

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 4 * 60 * 1000)

    try {
      const response = await fetch('/api/office/generate-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: employee.skillType,
          modelId: model.id,
          prompt,
          instructions: employee.skillInstructions,
          sessionId: task.id,
          attachments: task.attachments ?? [],
        }),
        signal: controller.signal,
      })
      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean
        message?: string
        text?: string
        modelLabel?: string
      }

      const current = this.findTask(task.id)
      if (!current || current.status !== 'running') return

      if (!response.ok || !payload.ok) {
        throw new Error(payload.message || 'Gagal membuat teks.')
      }
      const text = typeof payload.text === 'string' ? payload.text.trim() : ''
      if (!text) throw new Error('Model tidak mengembalikan teks.')

      const output: TaskOutput = {
        kind: employee.skillType === 'coding' ? 'code' : 'document',
        text,
        modelId: model.id,
        live: true,
      }

      this.appendMessage(task.id, {
        role: 'tool',
        kind: 'tool',
        toolName: toolNameForSkill(employee.skillType),
        text: toolDoneText(employee.skillType),
      })
      this.appendMessage(task.id, {
        role: 'assistant',
        kind: output.kind,
        text: output.text,
        modelId: output.modelId,
        live: output.live,
      })
      this.patchTask(task.id, { output })

      this.requestReview(task.id)
    } catch (error) {
      const current = this.findTask(task.id)
      if (!current || current.status !== 'running') return
      const message =
        error instanceof DOMException && error.name === 'AbortError'
          ? 'Waktu generate teks habis (4 menit). Coba lagi.'
          : error instanceof Error
            ? error.message
            : 'Terjadi kesalahan saat membuat teks.'
      this.failTask(task.id, message)
    } finally {
      window.clearTimeout(timeout)
    }
  }

  private requestReview(taskId: string) {
    this.clearProgress(taskId)
    this.patchTask(taskId, {
      status: 'review',
      activity: null,
      progress: 100,
      approval: undefined,
      error: undefined,
    })
    this.appendMessage(taskId, {
      role: 'system',
      kind: 'note',
      text: 'Hasil siap ditinjau. Karyawan menunggu ACC atau catatan revisi dari pengguna.',
    })
  }

  private finishTask(taskId: string) {
    this.clearProgress(taskId)
    this.patchTask(taskId, {
      status: 'done',
      activity: null,
      progress: 100,
      approval: undefined,
      error: undefined,
      finishedAt: now(),
    })
    this.continueAfterTask(taskId)
  }

  private failTask(taskId: string, message: string) {
    this.clearProgress(taskId)
    const task = this.findTask(taskId)
    const employee = task?.assignedEmployeeId
      ? this.findEmployee(task.assignedEmployeeId)
      : undefined
    const canWait = Boolean(task?.seatId && employee)

    this.patchTask(taskId, {
      status: canWait ? 'needs_action' : 'error',
      activity: null,
      progress: 100,
      approval: undefined,
      error: message,
      finishedAt: canWait ? undefined : now(),
    })
    this.appendMessage(taskId, {
      role: 'assistant',
      kind: 'note',
      text: `Task gagal: ${message}`,
    })

    if (canWait) {
      this.appendMessage(taskId, {
        role: 'system',
        kind: 'note',
        text: 'Karyawan tetap di bangku. Pilih coba lagi atau assign task ke karyawan lain.',
      })
      return
    }

    this.continueAfterTask(taskId)
  }

  private continueAfterTask(taskId: string) {
    const current = this.findTask(taskId)
    if (!current) {
      this.scheduleSeats()
      return
    }
    this.startNextForEmployee(
      current.assignedEmployeeId,
      current.seatId,
      current.id,
    )
  }

  private startNextForEmployee(
    employeeId: string | undefined,
    seatId: string | undefined,
    finishedTaskId?: string,
  ) {
    if (!employeeId) {
      if (finishedTaskId && seatId) {
        this.patchTask(finishedTaskId, { seatId: undefined })
      }
      this.scheduleSeats()
      return
    }

    const next = this.employeeTasks(employeeId)
      .filter((task) => QUEUE_TASK_STATUSES.includes(task.status))
      .sort((a, b) => a.queueOrder - b.queueOrder || a.createdAt - b.createdAt)[0]

    if (next && seatId) {
      if (finishedTaskId) this.patchTask(finishedTaskId, { seatId: undefined })
      this.patchTask(next.id, {
        status: 'running',
        seatId,
        activity: 'thinking',
        progress: 4,
        startedAt: now(),
      })
      this.scheduleTask(
        next.id,
        () => {
          const task = this.findTask(next.id)
          if (!task || task.status !== 'running') return
          void this.runTaskGeneration(next.id)
        },
        500,
      )
      return
    }

    if (finishedTaskId && seatId) {
      this.patchTask(finishedTaskId, { seatId: undefined })
    }
    this.scheduleSeats()
  }

  private startProgress(taskId: string, max: number, step: number) {
    this.clearProgress(taskId)
    const interval = window.setInterval(() => {
      const task = this.findTask(taskId)
      if (
        !task ||
        task.status !== 'running' ||
        !['thinking', 'using_tool', 'generating'].includes(task.activity ?? '') ||
        task.progress >= max
      ) {
        this.clearProgress(taskId)
        return
      }
      this.patchTask(taskId, {
        progress: Math.min(max, task.progress + step + Math.round(Math.random() * 3)),
      })
    }, 340)
    this.progressIntervals.set(taskId, interval)
  }

  private appendMessage(taskId: string, input: MessageInput) {
    const message: ChatMessage = {
      id: makeId('msg'),
      createdAt: now(),
      ...input,
    }
    this.setState({
      tasks: this.state.tasks.map((task) =>
        task.id === taskId
          ? { ...task, messages: [...task.messages, message] }
          : task,
      ),
    })
  }

  private patchTask(taskId: string, patch: Partial<Task>) {
    let changed = false
    const tasks = this.state.tasks.map((task) => {
      if (task.id !== taskId) return task
      changed = true
      return { ...task, ...patch }
    })
    if (changed) this.setState({ tasks })
  }

  private patchEmployee(employeeId: string, patch: Partial<Employee>) {
    let changed = false
    const employees = this.state.employees.map((employee) => {
      if (employee.id !== employeeId) return employee
      changed = true
      return { ...employee, ...patch, updatedAt: now() }
    })
    if (changed) this.setState({ employees })
  }

  private findEmployee(employeeId: string) {
    return this.state.employees.find((employee) => employee.id === employeeId)
  }

  private findTask(taskId: string) {
    return this.state.tasks.find((task) => task.id === taskId)
  }

  private employeeTasks(employeeId: string) {
    return this.state.tasks
      .filter((task) => task.assignedEmployeeId === employeeId)
      .sort((a, b) => a.queueOrder - b.queueOrder || a.createdAt - b.createdAt)
  }

  private nextQueueOrder(employeeId: string) {
    const orders = this.employeeTasks(employeeId).map((task) => task.queueOrder)
    return orders.length > 0 ? Math.max(...orders) + 1 : 1
  }

  private nextName() {
    const used = new Set(this.state.employees.map((employee) => employee.name))
    const available = FALLBACK_NAMES.find((name) => !used.has(name))
    if (available) return available
    return `Karyawan ${this.state.employees.length + 1}`
  }

  private scheduleTask(taskId: string, callback: () => void, delay: number) {
    const timeout = window.setTimeout(() => {
      this.taskTimeouts.get(taskId)?.delete(timeout)
      callback()
    }, delay)
    const group = this.taskTimeouts.get(taskId) ?? new Set<number>()
    group.add(timeout)
    this.taskTimeouts.set(taskId, group)
  }

  private clearProgress(taskId: string) {
    const interval = this.progressIntervals.get(taskId)
    if (interval) {
      window.clearInterval(interval)
      this.progressIntervals.delete(taskId)
    }
  }

  private clearTaskTimers(taskId: string) {
    this.clearProgress(taskId)
    const group = this.taskTimeouts.get(taskId)
    if (group) {
      group.forEach((timeout) => window.clearTimeout(timeout))
      this.taskTimeouts.delete(taskId)
    }
  }

  private clearAllTimers() {
    this.taskTimeouts.forEach((group) => {
      group.forEach((timeout) => window.clearTimeout(timeout))
    })
    this.taskTimeouts.clear()
    this.progressIntervals.forEach((interval) => window.clearInterval(interval))
    this.progressIntervals.clear()
    if (this.saveTimer) {
      window.clearTimeout(this.saveTimer)
      this.saveTimer = null
    }
    if (this.mongoSaveTimer) {
      window.clearTimeout(this.mongoSaveTimer)
      this.mongoSaveTimer = null
    }
  }

  private restore(raw: StoredState): StoredState {
    const employees = Array.isArray(raw.employees)
      ? raw.employees
          .filter(
            (employee) =>
              employee &&
              typeof employee.id === 'string' &&
              SKILL_TYPES.includes(employee.skillType),
          )
          .map((employee) => {
            const stored = employee.appearance
            const gender: Gender =
              stored?.gender ?? (stored?.hairStyle === 'short' ? 'male' : 'female')
            const seed = stored?.seed ?? randomAppearanceSeed()
            return {
              ...employee,
              appearance: createAppearance(seed, gender),
              skillInstructions:
                employee.skillInstructions ||
                DEFAULT_SKILL_INSTRUCTIONS[employee.skillType],
              skillName: employee.skillName || DEFAULT_ROLE[employee.skillType],
            }
          })
      : []

    const employeeIds = new Set(employees.map((employee) => employee.id))
    const usedSeatIds = new Set<string>()

    const resolveSeat = (seatId: unknown) => {
      if (typeof seatId !== 'string') return undefined
      if (!getSeat(seatId) || usedSeatIds.has(seatId)) return undefined
      usedSeatIds.add(seatId)
      return seatId
    }

    const tasks = Array.isArray(raw.tasks)
      ? raw.tasks
          .filter((task) => task && typeof task.id === 'string')
          .map((task): Task => {
            const assigned = task.assignedEmployeeId
            const assignedExists = assigned ? employeeIds.has(assigned) : false

            const isTerminal =
              task.status === 'done' ||
              task.status === 'error' ||
              task.status === 'cancelled'

            if (!assignedExists && assigned && !isTerminal) {
              return {
                ...task,
                status: 'backlog',
                assignedEmployeeId: undefined,
                queueOrder: 0,
                seatId: undefined,
                activity: null,
                progress: 0,
                approval: undefined,
                finishedAt: undefined,
              }
            }

            if (task.status === 'waiting_approval') {
              return {
                ...task,
                status: 'review',
                seatId: resolveSeat(task.seatId),
                activity: null,
                progress: 100,
                approval: undefined,
                assignedEmployeeId: assignedExists ? assigned : undefined,
                finishedAt: undefined,
              }
            }

            if (task.status === 'entering' || task.status === 'running') {
              const canWait = assignedExists
              return {
                ...task,
                status: canWait ? 'needs_action' : 'error',
                error: 'Task terputus karena halaman dimuat ulang. Silakan retry.',
                seatId: canWait ? resolveSeat(task.seatId) : undefined,
                activity: null,
                progress: 100,
                approval: undefined,
                assignedEmployeeId: canWait ? assigned : undefined,
                finishedAt: canWait ? undefined : now(),
              }
            }

            if (task.status === 'review' || task.status === 'needs_action') {
              return {
                ...task,
                seatId: resolveSeat(task.seatId),
                activity: null,
                approval: undefined,
                finishedAt: undefined,
              }
            }

            return {
              ...task,
              seatId: undefined,
              activity: null,
            }
          })
          .map((task) => ({
            ...task,
            attachments: task.attachments?.slice(0, MAX_TASK_ATTACHMENTS),
          }))
      : []

    return { employees, tasks }
  }

  private setState(patch: Partial<OfficeState>) {
    this.state = { ...this.state, ...patch }
    this.notify()
    this.queueSave()
  }

  private notify() {
    this.listeners.forEach((listener) => listener())
  }

  private queueSave() {
    if (typeof window === 'undefined' || !this.state.hydrated) return

    if (this.saveTimer) window.clearTimeout(this.saveTimer)
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null
      this.persistLocal()
    }, 140)

    if (this.mongoSaveTimer) window.clearTimeout(this.mongoSaveTimer)
    this.mongoSaveTimer = window.setTimeout(() => {
      this.mongoSaveTimer = null
      void this.flushMongo()
    }, 900)
  }

  private flushSave() {
    if (typeof window === 'undefined') return
    if (this.saveTimer) {
      window.clearTimeout(this.saveTimer)
      this.saveTimer = null
    }
    if (this.mongoSaveTimer) {
      window.clearTimeout(this.mongoSaveTimer)
      this.mongoSaveTimer = null
    }

    this.persistLocal()
    if (this.state.hydrated) {
      this.sendStateBeacon(this.snapshotState())
    }
  }

  private snapshotState(): StoredState {
    return {
      employees: this.state.employees,
      tasks: this.state.tasks,
    }
  }

  private persistLocal() {
    if (typeof window === 'undefined' || !this.state.hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.snapshotState()))
    } catch {
      // localStorage bisa penuh/diblokir; MongoDB tetap menjadi sumber utama.
    }
  }

  private async flushMongo() {
    if (typeof window === 'undefined' || !this.state.hydrated) return
    if (this.mongoSaving) {
      this.mongoPending = true
      return
    }

    this.mongoSaving = true
    try {
      do {
        this.mongoPending = false
        await this.saveStateToMongo(this.snapshotState())
      } while (this.mongoPending)
    } finally {
      this.mongoSaving = false
    }
  }

  private async saveStateToMongo(payload: StoredState) {
    try {
      await fetch(STATE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    } catch {
      // MongoDB bisa sementara tidak tersedia; cache lokal tetap diperbarui
      // dan penyimpanan berikutnya akan mencoba lagi.
    }
  }

  private sendStateBeacon(payload: StoredState) {
    const body = JSON.stringify(payload)
    try {
      if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
        const sent = navigator.sendBeacon(
          STATE_API,
          new Blob([body], { type: 'application/json' }),
        )
        if (sent) return
      }
      void fetch(STATE_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {})
    } catch {
      // Abaikan kegagalan flush terakhir.
    }
  }
}

const globalForOffice = globalThis as unknown as {
  __virtualOfficeSource?: OfficeClientSource
}

export function getOfficeSource(): OfficeClientSource {
  if (!globalForOffice.__virtualOfficeSource) {
    globalForOffice.__virtualOfficeSource = new OfficeClientSource()
  }
  return globalForOffice.__virtualOfficeSource
}
