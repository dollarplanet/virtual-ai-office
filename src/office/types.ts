export type TaskType = 'image' | 'video' | 'text' | 'coding'

export type SeatType = 'desk' | 'bench' | 'sofa'

export type ProviderId = 'gemini' | 'deepseek' | 'pending'

export type EmployeeStatus =
  | 'entering'
  | 'thinking'
  | 'using_tool'
  | 'generating'
  | 'waiting_approval'
  | 'done'
  | 'error'
  | 'left'

export interface Seat {
  id: string
  type: SeatType
  /** Posisi duduk avatar di lantai. */
  position: [number, number, number]
  /** Rotasi avatar (menghadap furnitur). */
  rotation: number
  /** Tinggi dudukan, dipakai untuk animasi duduk. */
  seatHeight: number
  /** Furnitur induk, mis. desk-1 / bench-1 / sofa-1. */
  groupId: string
  label: string
}

export interface ChairSpec {
  id: string
  position: [number, number, number]
  rotation: number
  seatId: string
}

export interface DeskSpec {
  id: string
  position: [number, number, number]
  rotation: number
  seatId: string
}

export interface BenchSpec {
  id: string
  position: [number, number, number]
  rotation: number
  seatIds: string[]
}

export interface SofaSpec {
  id: string
  position: [number, number, number]
  rotation: number
  seatIds: string[]
}

export interface ApprovalRequest {
  id: string
  prompt: string
  detail: string
  createdAt: number
}

export interface VirtualEmployee {
  sessionId: string
  name: string
  role: string
  taskType: TaskType
  modelId: string
  provider: ProviderId
  seatId: string
  seatType: SeatType
  status: EmployeeStatus
  task: string
  currentTask: string
  progress: number
  error?: string
  approval?: ApprovalRequest
  createdAt: number
  updatedAt: number
}

export type MessageKind = 'text' | 'tool' | 'image' | 'video' | 'code' | 'document' | 'note'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'tool' | 'system'
  kind: MessageKind
  text: string
  toolName?: string
  assetUrl?: string
  mimeType?: string
  modelId?: string
  live?: boolean
  createdAt: number
}

export interface HireInput {
  name: string
  role: string
  taskType: TaskType
  modelId: string
  task: string
}

export interface TaskResult {
  kind: MessageKind
  text: string
  assetUrl?: string
  mimeType?: string
  modelId?: string
  live?: boolean
}

export interface OfficeState {
  hydrated: boolean
  employees: VirtualEmployee[]
  messages: Record<string, ChatMessage[]>
  lastError?: string
}

export interface HireResult {
  ok: boolean
  sessionId?: string
  reason?: string
}
