import { DEFAULT_ROLE, FALLBACK_NAMES } from './defaults'
import {
  getDefaultModel,
  getModelOption,
  isLiveModelForTask,
  type ModelOption,
} from './models'
import type { OfficeSource } from './office-source'
import { createServerSnapshot } from './office-source'
import { getNextFreeSeat, getSeat } from './seat-layout'
import type {
  ApprovalRequest,
  ChatMessage,
  EmployeeStatus,
  HireInput,
  HireResult,
  OfficeState,
  TaskResult,
  TaskType,
  VirtualEmployee,
} from './types'

const STORAGE_KEY = 'virtual-ai-office:v3'

const BUSY_STATUSES: EmployeeStatus[] = [
  'entering',
  'thinking',
  'using_tool',
  'generating',
]

const APPROVAL_PATTERN = /(kirim|email|publikasi|publish|unggah|posting|bagikan)/i

const THINKING_TASK: Record<TaskType, string> = {
  image: 'Membaca brief dan menyusun arah visual',
  video: 'Membaca brief dan menyusun alur cerita',
  text: 'Membaca brief dan menyusun kerangka tulisan',
  coding: 'Membaca brief dan memetakan kode',
}

const TOOL_DONE: Record<TaskType, string> = {
  image: 'generate_image selesai · hasil siap ditinjau.',
  video: 'generate_video selesai · preview video siap.',
  text: 'write_text selesai · naskah siap ditinjau.',
  coding: 'write_code selesai · 4 file diperbarui.',
}

type GenerateResponse = {
  ok?: boolean
  code?: string
  message?: string
  url?: string
  mimeType?: string
  modelId?: string
  modelLabel?: string
}

type TextResponse = {
  ok?: boolean
  code?: string
  message?: string
  text?: string
  modelId?: string
  modelLabel?: string
}

type StoredOffice = {
  employees: VirtualEmployee[]
  messages: Record<string, ChatMessage[]>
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

function needsApproval(task: string) {
  return APPROVAL_PATTERN.test(task)
}

function toolNameForTask(taskType: TaskType) {
  if (taskType === 'image') return 'generate_image'
  if (taskType === 'video') return 'generate_video'
  if (taskType === 'text') return 'write_text'
  return 'write_code'
}

function toolStartText(taskType: TaskType, model: ModelOption) {
  if (taskType === 'image') {
    return `Mengirim prompt ke ${model.label} · Gemini sedang membuat gambar...`
  }
  if (taskType === 'text') {
    return `Menulis naskah dengan ${model.label}...`
  }
  return `Merender video dengan ${model.label} · proses ini bisa memakan waktu...`
}

function buildLiveText(taskType: TaskType, modelLabel: string) {
  if (taskType === 'image') {
    return `Gambar dihasilkan dengan ${modelLabel} melalui Gemini. Pratinjau di bawah bisa dibuka atau diunduh.`
  }
  return `Video dihasilkan dengan ${modelLabel} melalui Gemini. Gunakan kontrol pemutar di bawah untuk melihat hasilnya.`
}

export class OfficeClientSource implements OfficeSource {
  private state: OfficeState = {
    hydrated: false,
    employees: [],
    messages: {},
  }

  private listeners = new Set<() => void>()
  private timeoutGroups = new Map<string, Set<number>>()
  private progressIntervals = new Map<string, number>()
  private saveTimer: number | null = null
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

    let restored: StoredOffice | null = null

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) restored = this.restore(JSON.parse(raw) as StoredOffice)
    } catch {
      restored = null
    }

    this.state = {
      hydrated: true,
      employees: restored?.employees ?? [],
      messages: restored?.messages ?? {},
    }
    this.notify()
  }

  hire(input: HireInput): HireResult {
    const task = input.task.trim()
    if (!task) {
      return { ok: false, reason: 'Instruksi awal belum diisi.' }
    }
    if (input.taskType === 'coding') {
      return {
        ok: false,
        reason: 'Integrasi DeepSeek belum aktif. Pilih tugas Gambar atau Video.',
      }
    }

    // Slot yang sedang ditinggalkan tetap direservasi sampai avatar keluar.
    const occupied = new Set(this.state.employees.map((employee) => employee.seatId))
    const seat = getNextFreeSeat(occupied)

    if (!seat) {
      return {
        ok: false,
        reason: 'Semua 9 slot sudah terisi. Akhiri salah satu sesi untuk membuka slot.',
      }
    }

    const now = Date.now()
    const sessionId = makeId('session')
    const name = input.name.trim() || this.nextName()
    const role = input.role.trim() || DEFAULT_ROLE[input.taskType]
    const selectedModel = getModelOption(input.modelId)
    const model =
      selectedModel && selectedModel.taskTypes.includes(input.taskType)
        ? selectedModel
        : getDefaultModel(input.taskType)

    const employee: VirtualEmployee = {
      sessionId,
      name,
      role,
      taskType: input.taskType,
      modelId: model.id,
      provider: model.provider,
      seatId: seat.id,
      seatType: seat.type,
      status: 'entering',
      task,
      currentTask: `Menuju ${seat.label}`,
      progress: 0,
      createdAt: now,
      updatedAt: now,
    }

    const firstMessage: ChatMessage = {
      id: makeId('msg'),
      role: 'user',
      kind: 'text',
      text: task,
      createdAt: now,
    }

    this.setState({
      employees: [...this.state.employees, employee],
      messages: { ...this.state.messages, [sessionId]: [firstMessage] },
      lastError: undefined,
    })

    this.runTask(sessionId, task, input.taskType, model.id)

    return { ok: true, sessionId }
  }

  sendMessage(sessionId: string, rawText: string) {
    const text = rawText.trim()
    const employee = this.findEmployee(sessionId)
    if (!employee || !text || employee.status === 'left') return
    if (employee.status === 'waiting_approval') return
    if (BUSY_STATUSES.includes(employee.status)) return

    this.appendMessage(sessionId, { role: 'user', kind: 'text', text })
    this.patchEmployee(sessionId, {
      status: 'thinking',
      currentTask: 'Membaca instruksi lanjutan',
      progress: 12,
      approval: undefined,
    })

    const model = getModelOption(employee.modelId) ?? getDefaultModel(employee.taskType)

    if (!isLiveModelForTask(model.id, employee.taskType)) {
      this.failTask(
        sessionId,
        employee.taskType === 'coding'
          ? 'Integrasi DeepSeek untuk Koding belum aktif.'
          : 'Tidak ada model aktif untuk tugas ini. Periksa pengaturan API key.',
      )
      return
    }

    const isText = employee.taskType === 'text'

    this.schedule(sessionId, () => {
      if (!this.isActive(sessionId)) return
      this.patchEmployee(sessionId, {
        status: 'generating',
        currentTask: isText
          ? `Memperbarui naskah dengan ${model.label}`
          : `Memperbarui hasil dengan ${model.label}`,
        progress: 48,
      })
      this.appendMessage(sessionId, {
        role: 'tool',
        kind: 'tool',
        toolName: isText
          ? 'write_text'
          : employee.taskType === 'image'
            ? 'generate_image'
            : 'generate_video',
        text: toolStartText(employee.taskType, model),
      })
      this.startProgress(sessionId, 92, 7)

      const prompt = `${employee.task}\n\nInstruksi lanjutan: ${text}`
      if (isText) {
        void this.generateTextLive(sessionId, prompt, model, text)
      } else {
        void this.generateLive(sessionId, employee.taskType, prompt, model, text)
      }
    }, 800)
  }

  resolveApproval(sessionId: string, approved: boolean) {
    const employee = this.findEmployee(sessionId)
    if (!employee?.approval) return

    this.patchEmployee(sessionId, {
      status: 'thinking',
      currentTask: approved ? 'Mengirim hasil kerja' : 'Membatalkan pengiriman',
      approval: undefined,
      progress: approved ? 96 : 100,
    })

    this.appendMessage(sessionId, {
      role: 'tool',
      kind: 'tool',
      toolName: 'send_email',
      text: approved
        ? 'Pengiriman disetujui. Mengirim hasil ke tim marketing.'
        : 'Pengiriman ditolak oleh pengguna.',
    })

    this.schedule(sessionId, () => {
      if (!this.isActive(sessionId)) return
      this.clearProgress(sessionId)
      this.patchEmployee(sessionId, {
        status: 'done',
        currentTask: 'Selesai',
        progress: 100,
        error: undefined,
      })
      this.appendMessage(sessionId, {
        role: 'assistant',
        kind: approved ? 'text' : 'note',
        text: approved
          ? 'Hasil sudah dikirim ke tim marketing. Saya juga menyimpan salinan ringkasan di dokumen sesi ini.'
          : 'Pengiriman dibatalkan. Hasil tetap tersimpan di sesi ini dan bisa ditinjau kembali kapan saja.',
      })
    }, 1600)
  }

  endSession(sessionId: string) {
    const employee = this.findEmployee(sessionId)
    if (!employee) return

    this.clearSessionTimers(sessionId)
    this.patchEmployee(sessionId, {
      status: 'left',
      currentTask: 'Keluar kantor',
      approval: undefined,
    })

    this.schedule(sessionId, () => {
      const employees = this.state.employees.filter((item) => item.sessionId !== sessionId)
      const messages = { ...this.state.messages }
      delete messages[sessionId]
      this.setState({ employees, messages })
    }, 1500)
  }

  reset() {
    this.clearAllTimers()
    this.state = { hydrated: true, employees: [], messages: {} }
    this.notify()
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  }

  private runTask(
    sessionId: string,
    task: string,
    taskType: TaskType,
    modelId: string,
  ) {
    const model = getModelOption(modelId) ?? getDefaultModel(taskType)
    const live = isLiveModelForTask(model.id, taskType)

    if (!live) {
      this.schedule(sessionId, () => {
        this.failTask(
          sessionId,
          taskType === 'coding'
            ? 'Integrasi DeepSeek untuk Koding belum aktif.'
            : 'Tidak ada model aktif untuk tugas ini. Periksa pengaturan API key.',
        )
      }, 1200)
      return
    }

    const isText = taskType === 'text'

    this.schedule(sessionId, () => {
      if (!this.isActive(sessionId)) return
      this.patchEmployee(sessionId, {
        status: 'thinking',
        currentTask: THINKING_TASK[taskType],
        progress: 4,
      })
    }, 1300)

    this.schedule(sessionId, () => {
      if (!this.isActive(sessionId)) return
      this.patchEmployee(sessionId, {
        status: 'generating',
        currentTask: isText
          ? `Menulis naskah dengan ${model.label}`
          : taskType === 'image'
            ? `Menghubungi ${model.label}`
            : `Merender video dengan ${model.label}`,
        progress: 12,
      })
      this.appendMessage(sessionId, {
        role: 'tool',
        kind: 'tool',
        toolName: isText
          ? 'write_text'
          : taskType === 'image'
            ? 'generate_image'
            : 'generate_video',
        text: toolStartText(taskType, model),
      })
      this.startProgress(sessionId, 92, 6)

      this.schedule(sessionId, () => {
        if (!this.isActive(sessionId)) return
        if (isText) {
          void this.generateTextLive(sessionId, task, model, task)
        } else {
          void this.generateLive(sessionId, taskType, task, model, task)
        }
      }, 600)
    }, 2500)
  }

  private async generateLive(
    sessionId: string,
    taskType: TaskType,
    prompt: string,
    model: ModelOption,
    approvalSource: string,
  ) {
    const employee = this.findEmployee(sessionId)
    if (!employee || !this.isActive(sessionId)) return

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 4 * 60 * 1000)

    try {
      const response = await fetch('/api/office/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          taskType,
          modelId: model.id,
          prompt,
        }),
        signal: controller.signal,
      })
      const payload = (await response.json().catch(() => ({}))) as GenerateResponse

      if (!this.isActive(sessionId)) return

      if (!response.ok || !payload.ok) {
        throw new Error(payload.message || 'Gemini gagal membuat hasil.')
      }

      if (!payload.url) {
        throw new Error('Gemini tidak mengembalikan file hasil.')
      }

      const result: TaskResult = {
        kind: taskType === 'image' ? 'image' : 'video',
        text: buildLiveText(taskType, payload.modelLabel || model.label),
        assetUrl: payload.url,
        mimeType: payload.mimeType,
        modelId: model.id,
        live: true,
      }

      if (needsApproval(approvalSource)) {
        this.requestApproval(sessionId, taskType, result)
      } else {
        this.finishTask(sessionId, taskType, result)
      }
    } catch (error) {
      if (!this.isActive(sessionId)) return
      const message =
        error instanceof DOMException && error.name === 'AbortError'
          ? 'Waktu generate habis (4 menit). Coba lagi dengan prompt yang lebih singkat.'
          : error instanceof Error
            ? error.message
            : 'Terjadi kesalahan saat menghubungi Gemini.'
      this.failTask(sessionId, message)
    } finally {
      window.clearTimeout(timeout)
    }
  }

  private async generateTextLive(
    sessionId: string,
    prompt: string,
    model: ModelOption,
    approvalSource: string,
  ) {
    const employee = this.findEmployee(sessionId)
    if (!employee || !this.isActive(sessionId)) return

    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 4 * 60 * 1000)

    try {
      const response = await fetch('/api/office/generate-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: 'text',
          modelId: model.id,
          prompt,
          sessionId,
        }),
        signal: controller.signal,
      })
      const payload = (await response.json().catch(() => ({}))) as TextResponse

      if (!this.isActive(sessionId)) return

      if (!response.ok || !payload.ok) {
        throw new Error(payload.message || 'Gagal membuat teks.')
      }

      const text = typeof payload.text === 'string' ? payload.text.trim() : ''
      if (!text) {
        throw new Error('Model tidak mengembalikan teks.')
      }

      const result: TaskResult = {
        kind: 'document',
        text,
        modelId: model.id,
        live: true,
      }

      if (needsApproval(approvalSource)) {
        this.requestApproval(sessionId, 'text', result)
      } else {
        this.finishTask(sessionId, 'text', result)
      }
    } catch (error) {
      if (!this.isActive(sessionId)) return
      const message =
        error instanceof DOMException && error.name === 'AbortError'
          ? 'Waktu generate teks habis (4 menit). Coba prompt yang lebih singkat.'
          : error instanceof Error
            ? error.message
            : 'Terjadi kesalahan saat membuat teks.'
      this.failTask(sessionId, message)
    } finally {
      window.clearTimeout(timeout)
    }
  }

  private failTask(sessionId: string, message: string) {
    this.clearProgress(sessionId)
    this.patchEmployee(sessionId, {
      status: 'error',
      currentTask: 'Gagal membuat hasil',
      progress: 100,
      approval: undefined,
      error: message,
    })
    this.appendMessage(sessionId, {
      role: 'assistant',
      kind: 'note',
      text: `Gagal membuat hasil: ${message}`,
    })
  }

  private finishTask(sessionId: string, taskType: TaskType, result: TaskResult) {
    this.clearProgress(sessionId)
    this.patchEmployee(sessionId, {
      status: 'done',
      currentTask: 'Selesai',
      progress: 100,
      approval: undefined,
      error: undefined,
    })
    this.appendMessage(sessionId, {
      role: 'tool',
      kind: 'tool',
      toolName: toolNameForTask(taskType),
      text: TOOL_DONE[taskType],
    })
    this.appendMessage(sessionId, {
      role: 'assistant',
      kind: result.kind,
      text: result.text,
      assetUrl: result.assetUrl,
      mimeType: result.mimeType,
      modelId: result.modelId,
      live: result.live,
    })
  }

  private requestApproval(sessionId: string, taskType: TaskType, result: TaskResult) {
    this.clearProgress(sessionId)
    this.appendMessage(sessionId, {
      role: 'tool',
      kind: 'tool',
      toolName: toolNameForTask(taskType),
      text: TOOL_DONE[taskType],
    })
    this.appendMessage(sessionId, {
      role: 'assistant',
      kind: result.kind,
      text: result.text,
      assetUrl: result.assetUrl,
      mimeType: result.mimeType,
      modelId: result.modelId,
      live: result.live,
    })
    const approval: ApprovalRequest = {
      id: makeId('approval'),
      prompt: 'Izinkan pengiriman hasil?',
      detail: 'Tool send_email akan mengirim hasil kerja ke email tim marketing.',
      createdAt: Date.now(),
    }
    this.patchEmployee(sessionId, {
      status: 'waiting_approval',
      currentTask: 'Menunggu persetujuan pengiriman',
      progress: 100,
      approval,
    })
    this.appendMessage(sessionId, {
      role: 'tool',
      kind: 'tool',
      toolName: 'send_email',
      text: 'Menunggu persetujuan sebelum mengirim hasil.',
    })
  }

  private startProgress(sessionId: string, max: number, step: number) {
    this.clearProgress(sessionId)
    const interval = window.setInterval(() => {
      const employee = this.findEmployee(sessionId)
      if (
        !employee ||
        !['generating', 'using_tool'].includes(employee.status) ||
        employee.progress >= max
      ) {
        this.clearProgress(sessionId)
        return
      }
      this.patchEmployee(sessionId, {
        progress: Math.min(max, employee.progress + step + Math.round(Math.random() * 3)),
      })
    }, 340)
    this.progressIntervals.set(sessionId, interval)
  }

  private patchEmployee(sessionId: string, patch: Partial<VirtualEmployee>) {
    let changed = false
    const employees = this.state.employees.map((employee) => {
      if (employee.sessionId !== sessionId) return employee
      changed = true
      return { ...employee, ...patch, updatedAt: Date.now() }
    })
    if (changed) this.setState({ employees })
  }

  private appendMessage(sessionId: string, input: MessageInput) {
    const message: ChatMessage = {
      id: makeId('msg'),
      createdAt: Date.now(),
      ...input,
    }
    this.setState({
      messages: {
        ...this.state.messages,
        [sessionId]: [...(this.state.messages[sessionId] ?? []), message],
      },
    })
  }

  private findEmployee(sessionId: string) {
    return this.state.employees.find((employee) => employee.sessionId === sessionId)
  }

  private isActive(sessionId: string) {
    const employee = this.findEmployee(sessionId)
    if (!employee) return false
    return employee.status !== 'left'
  }

  private nextName() {
    const used = new Set(this.state.employees.map((employee) => employee.name))
    const available = FALLBACK_NAMES.find((name) => !used.has(name))
    if (available) return available
    return `Karyawan ${this.state.employees.length + 1}`
  }

  private schedule(sessionId: string, callback: () => void, delay: number) {
    const timeout = window.setTimeout(() => {
      this.timeoutGroups.get(sessionId)?.delete(timeout)
      callback()
    }, delay)
    const group = this.timeoutGroups.get(sessionId) ?? new Set<number>()
    group.add(timeout)
    this.timeoutGroups.set(sessionId, group)
  }

  private clearProgress(sessionId: string) {
    const interval = this.progressIntervals.get(sessionId)
    if (interval) {
      window.clearInterval(interval)
      this.progressIntervals.delete(sessionId)
    }
  }

  private clearSessionTimers(sessionId: string) {
    this.clearProgress(sessionId)
    const group = this.timeoutGroups.get(sessionId)
    if (group) {
      group.forEach((timeout) => window.clearTimeout(timeout))
      this.timeoutGroups.delete(sessionId)
    }
  }

  private clearAllTimers() {
    this.timeoutGroups.forEach((group) => {
      group.forEach((timeout) => window.clearTimeout(timeout))
    })
    this.timeoutGroups.clear()
    this.progressIntervals.forEach((interval) => window.clearInterval(interval))
    this.progressIntervals.clear()
    if (this.saveTimer) {
      window.clearTimeout(this.saveTimer)
      this.saveTimer = null
    }
  }

  private restore(raw: StoredOffice): StoredOffice {
    const employees = Array.isArray(raw.employees)
      ? raw.employees
          .filter((employee) => employee && typeof employee.sessionId === 'string')
          .map((employee) => {
            if (employee.status === 'left') return null
            const selected = getModelOption(employee.modelId)
            const model =
              selected && selected.taskTypes.includes(employee.taskType)
                ? selected
                : getDefaultModel(employee.taskType)
            const normalized: VirtualEmployee = {
              ...employee,
              modelId: model.id,
              provider: model.provider,
            }
            if (
              ['entering', 'thinking', 'using_tool', 'generating'].includes(normalized.status)
            ) {
              return {
                ...normalized,
                status: 'done' as const,
                currentTask: 'Dipulihkan setelah reload',
                progress: 100,
                error: undefined,
                updatedAt: Date.now(),
              }
            }
            const seat = getSeat(normalized.seatId)
            if (!seat) return null
            return normalized
          })
          .filter((employee): employee is VirtualEmployee => employee !== null)
      : []

    const messages =
      raw.messages && typeof raw.messages === 'object' ? raw.messages : {}

    return { employees, messages }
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
      try {
        const payload: StoredOffice = {
          employees: this.state.employees,
          messages: this.state.messages,
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      } catch {
        // localStorage bisa penuh atau diblokir; UI tetap berjalan.
      }
    }, 140)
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
