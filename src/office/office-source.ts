import type { HireInput, HireResult, OfficeState } from './types'

export interface OfficeSource {
  getSnapshot(): OfficeState
  getServerSnapshot(): OfficeState
  subscribe(listener: () => void): () => void
  start(): void
  hire(input: HireInput): HireResult
  sendMessage(sessionId: string, text: string): void
  resolveApproval(sessionId: string, approved: boolean): void
  endSession(sessionId: string): void
  reset(): void
}

const EMPTY_STATE: OfficeState = {
  hydrated: false,
  employees: [],
  messages: {},
}

export function createServerSnapshot(): OfficeState {
  return EMPTY_STATE
}
