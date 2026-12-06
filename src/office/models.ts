import type { ProviderId, TaskType } from './types'

export type AiProvider = 'gemini' | 'deepseek'

export interface ModelOption {
  id: string
  label: string
  provider: AiProvider
  taskTypes: TaskType[]
  description: string
  badge?: string
}

/**
 * Katalog model yang boleh dipilih saat rekrut. Model Gemini menghasilkan
 * media (gambar/video) lewat Interactions API. DeepSeek disiapkan untuk
 * Koding dan belum dipanggil pada fase ini.
 */
export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: 'gemini-nano-banana-2.1',
    label: 'Nano Banana 2.1',
    provider: 'gemini',
    taskTypes: ['image'],
    description: 'Kualitas tinggi, 1K–4K, tipografi rapi. Pilihan utama untuk gambar.',
    badge: 'Rekomendasi',
  },
  {
    id: 'gemini-3-pro-image',
    label: 'Nano Banana Pro',
    provider: 'gemini',
    taskTypes: ['image'],
    description: 'Detail kompleks, brand consistency, dan teks presisi.',
    badge: 'Pro',
  },
  {
    id: 'gemini-3.1-flash-lite-image',
    label: 'Nano Banana 2 Lite',
    provider: 'gemini',
    taskTypes: ['image'],
    description: 'Paling cepat dan hemat untuk iterasi visual.',
    badge: 'Cepat',
  },
  {
    id: 'gemini-omni-1.2-flash',
    label: 'Gemini Omni Flash',
    provider: 'gemini',
    taskTypes: ['video'],
    description: 'Video 3–15 detik dengan audio, rasio 16:9, hingga 4K.',
    badge: 'Video',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    provider: 'gemini',
    taskTypes: ['text'],
    description: 'Cepat dan seimbang untuk naskah, cerita, dan artikel sehari-hari.',
    badge: 'Rekomendasi',
  },
  {
    id: 'gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    provider: 'gemini',
    taskTypes: ['text'],
    description: 'Reasoning terkuat untuk naskah panjang dan struktur kompleks.',
    badge: 'Pro',
  },
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    provider: 'gemini',
    taskTypes: ['text'],
    description: 'Model stabil generasi sebelumnya untuk penulisan umum.',
    badge: 'Stabil',
  },
  {
    id: 'deepseek-v4-pro',
    label: 'DeepSeek V4 Pro',
    provider: 'deepseek',
    taskTypes: ['coding', 'text'],
    description: 'Kualitas lebih tinggi untuk naskah panjang, cerita, dan reasoning.',
    badge: 'Pro',
  },
  {
    id: 'deepseek-flash',
    label: 'DeepSeek Flash',
    provider: 'deepseek',
    taskTypes: ['coding', 'text'],
    description: 'Cepat dan hemat untuk penulisan teks serta iterasi koding.',
    badge: 'Cepat',
  },
]

export const DEFAULT_MODEL_BY_TASK: Record<TaskType, string> = {
  image: 'gemini-nano-banana-2.1',
  video: 'gemini-omni-1.2-flash',
  text: 'gemini-4-hydrogen',
  coding: 'deepseek-v4-pro',
}

export const PROVIDER_LABEL: Record<AiProvider, string> = {
  gemini: 'Gemini',
  deepseek: 'DeepSeek',
}

export const PROVIDER_COLOR: Record<AiProvider, string> = {
  gemini: '#60a5fa',
  deepseek: '#34d399',
}

export function getModelOption(modelId: string | undefined): ModelOption | undefined {
  if (!modelId) return undefined
  return MODEL_OPTIONS.find((model) => model.id === modelId)
}

export function getModelsForTask(taskType: TaskType): ModelOption[] {
  return MODEL_OPTIONS.filter((model) => model.taskTypes.includes(taskType))
}

export function getDefaultModelId(taskType: TaskType): string {
  return DEFAULT_MODEL_BY_TASK[taskType]
}

export function getDefaultModel(taskType: TaskType): ModelOption {
  return getModelOption(getDefaultModelId(taskType)) ?? MODEL_OPTIONS[0]
}

export function providerForModelId(modelId: string | undefined): ProviderId {
  const model = getModelOption(modelId)
  if (model) return model.provider
  return 'pending'
}

export function isGeminiMediaModel(modelId: string | undefined): boolean {
  const model = getModelOption(modelId)
  return Boolean(
    model &&
      model.provider === 'gemini' &&
      model.taskTypes.some((task) => task === 'image' || task === 'video'),
  )
}

export function isTextModel(modelId: string | undefined): boolean {
  const model = getModelOption(modelId)
  return Boolean(
    model &&
      model.taskTypes.includes('text') &&
      (model.provider === 'gemini' || model.provider === 'deepseek'),
  )
}

export function isLiveModelForTask(
  modelId: string | undefined,
  taskType: TaskType,
): boolean {
  const model = getModelOption(modelId)
  if (!model || !model.taskTypes.includes(taskType)) return false

  if (taskType === 'image' || taskType === 'video') return model.provider === 'gemini'
  if (taskType === 'text') return model.provider === 'gemini' || model.provider === 'deepseek'
  return false
}


