export type TaskType = 'image' | 'video' | 'text' | 'coding'

export type SkillType = TaskType

export type Gender = 'male' | 'female'

export type SeatType = 'desk' | 'bench' | 'sofa' | 'beanbag'

export type ProviderId = 'gemini' | 'deepseek' | 'pending'

/** Status yang dipakai avatar/status card di scene 3D. */
export type EmployeeStatus =
  | 'entering'
  | 'thinking'
  | 'using_tool'
  | 'generating'
  | 'review'
  | 'waiting_approval'
  | 'done'
  | 'error'
  | 'left'

export type TaskStatus =
  | 'backlog'
  | 'assigned'
  | 'waiting_seat'
  | 'entering'
  | 'running'
  | 'review'
  | 'waiting_approval'
  | 'done'
  | 'error'
  | 'needs_action'
  | 'cancelled'

export type TaskActivity =
  | 'thinking'
  | 'using_tool'
  | 'generating'
  | 'waiting_approval'
  | null

export interface Seat {
  id: string
  type: SeatType
  position: [number, number, number]
  rotation: number
  seatHeight: number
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

export interface BeanBagSpec {
  id: string
  position: [number, number, number]
  rotation: number
  seatId: string
  color: string
}

export interface AppearanceProfile {
  seed: number
  gender: Gender
  skin: string
  hair: string
  hairStyle: 'short' | 'long' | 'bob' | 'bun' | 'curl'
  shirt: string
  accent: string
}

export interface Employee {
  id: string
  name: string
  skillType: SkillType
  modelId: string
  provider: ProviderId
  skillName: string
  skillInstructions: string
  appearance: AppearanceProfile
  createdAt: number
  updatedAt: number
}

export interface ApprovalRequest {
  id: string
  prompt: string
  detail: string
  createdAt: number
}

export interface TaskRevision {
  id: string
  note: string
  createdAt: number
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

export interface TaskOutput {
  kind: MessageKind
  text: string
  assetUrl?: string
  mimeType?: string
  modelId?: string
  live?: boolean
}

export type AttachmentKind = 'image' | 'document'

export interface TaskAttachment {
  id: string
  name: string
  kind: AttachmentKind
  mimeType: string
  size: number
  url: string
  createdAt: number
}

export interface AttachmentUploadResult {
  ok: boolean
  attachment?: TaskAttachment
  reason?: string
}

export interface Task {
  id: string
  title: string
  instruction: string
  skillType: SkillType
  assignedEmployeeId?: string
  status: TaskStatus
  queueOrder: number
  seatId?: string
  activity: TaskActivity
  progress: number
  messages: ChatMessage[]
  output?: TaskOutput
  approval?: ApprovalRequest
  revisions?: TaskRevision[]
  attachments?: TaskAttachment[]
  error?: string
  createdAt: number
  assignedAt?: number
  startedAt?: number
  finishedAt?: number
}

/** Bentuk data yang dikonsumsi scene 3D. */
export interface VirtualEmployee {
  sessionId: string
  employeeId: string
  name: string
  role: string
  taskType: SkillType
  modelId: string
  provider: ProviderId
  seatId: string
  seatType: SeatType
  status: EmployeeStatus
  task: string
  currentTask: string
  progress: number
  queueCount: number
  appearance: AppearanceProfile
  approval?: ApprovalRequest
}

export interface HireInput {
  name: string
  skillType: SkillType
  modelId: string
  skillName: string
  skillInstructions: string
  gender: Gender
  appearanceSeed?: number
}

export interface HireResult {
  ok: boolean
  employeeId?: string
  reason?: string
}

export interface TaskInput {
  title: string
  instruction: string
  skillType: SkillType
  attachments?: TaskAttachment[]
}

export interface SprintTaskSummary {
  id: string
  title: string
  instruction: string
  skillType: SkillType
  status: TaskStatus
  progress: number
  employeeName?: string
}

export interface TaskActionResult {
  ok: boolean
  taskId?: string
  reason?: string
}

export interface OfficeState {
  hydrated: boolean
  employees: Employee[]
  tasks: Task[]
  lastError?: string
}
