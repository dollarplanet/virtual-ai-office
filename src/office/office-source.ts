import type {
  HireInput,
  HireResult,
  OfficeState,
  TaskActionResult,
  TaskAttachment,
  TaskInput,
} from './types'

export interface OfficeSource {
  getSnapshot(): OfficeState
  getServerSnapshot(): OfficeState
  subscribe(listener: () => void): () => void
  start(): void
  hire(input: HireInput): HireResult
  updateEmployeeSkill(
    employeeId: string,
    input: { skillName: string; skillInstructions: string },
  ): TaskActionResult
  updateEmployeeModel(employeeId: string, modelId: string): TaskActionResult
  fireEmployee(employeeId: string): void
  createTask(input: TaskInput): TaskActionResult
  assignTask(taskId: string, employeeId: string): TaskActionResult
  unassignTask(taskId: string): void
  cancelTask(taskId: string): void
  retryTask(taskId: string): void
  approveTask(taskId: string): TaskActionResult
  requestRevision(
    taskId: string,
    note: string,
    attachments?: TaskAttachment[],
  ): TaskActionResult
  moveEmployeeToSeat(employeeId: string, seatId: string): TaskActionResult
  flushPersistence(): void
  reset(): void
}

const EMPTY_STATE: OfficeState = {
  hydrated: false,
  employees: [],
  tasks: [],
}

export function createServerSnapshot(): OfficeState {
  return EMPTY_STATE
}
