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
    id: 'gemini-3.1-flash-image',
    label: 'Nano Banana 3.1 Flash Image',
    provider: 'gemini',
    taskTypes: ['image'],
    description: 'Model image Flash generasi 3.1, cepat untuk produksi visual.',
    badge: 'Flash',
  },
  {
    id: 'gemini-3.1-flash-lite-image',
    label: 'Nano Banana 3.1 Flash Lite',
    provider: 'gemini',
    taskTypes: ['image'],
    description: 'Paling cepat dan hemat untuk iterasi visual.',
    badge: 'Flash Lite',
  },
  {
    id: 'gemini-2.5-flash-image',
    label: 'Nano Banana 2.5 Flash Image',
    provider: 'gemini',
    taskTypes: ['image'],
    description:
      'Model ID gemini-2.5-flash-image. Model Flash lama yang masih tersedia untuk kompatibilitas.',
    badge: 'Flash Legacy',
  },
  {
    id: 'gemini-omni-flash-preview',
    label: 'Gemini Omni Flash',
    provider: 'gemini',
    taskTypes: ['video'],
    description: 'Video Flash 3–15 detik dengan audio, rasio 16:9.',
    badge: 'Flash Video',
  },
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    provider: 'gemini',
    taskTypes: ['text', 'coding'],
    description: 'Cepat dan seimbang untuk naskah, cerita, artikel, dan kode.',
    badge: 'Rekomendasi',
  },
  {
    id: 'gemini-4-carbon',
    label: 'Gemini 4 Carbon',
    provider: 'gemini',
    taskTypes: ['text', 'coding'],
    description: 'Reasoning terkuat untuk naskah panjang dan kode kompleks.',
    badge: 'Pro',
  },
  {
    id: 'gemini-3.8-flash',
    label: 'Gemini 3.8 Flash',
    provider: 'gemini',
    taskTypes: ['text', 'coding'],
    description: 'Model stabil generasi sebelumnya untuk penulisan dan kode.',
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
  video: 'gemini-omni-flash-preview',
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

const dynamicModelRegistry = new Map<string, ModelOption>()

export function registerDynamicModels(models: ModelOption[]): void {
  dynamicModelRegistry.clear()
  for (const model of models) {
    dynamicModelRegistry.set(model.id, model)
  }
}

export function getModelOption(modelId: string | undefined): ModelOption | undefined {
  if (!modelId) return undefined
  return (
    dynamicModelRegistry.get(modelId) ??
    MODEL_OPTIONS.find((model) => model.id === modelId)
  )
}

const EXCLUDED_GEMINI_PATTERNS = [
  'embedding',
  'tts',
  'transcribe',
  'live',
  'computer-use',
  'robotics',
  'lyria',
  'genie',
  'decision',
  'deep-research',
  'antigravity',
  'aqa',
]

/**
 * Klasifikasi berbasis ID model. Dipakai untuk model dinamis yang belum ada
 * di katalog statis.
 */
export function classifyGeminiModelId(modelId: string): TaskType[] {
  const id = modelId.replace(/^models\//, '').toLowerCase()

  if (EXCLUDED_GEMINI_PATTERNS.some((pattern) => id.includes(pattern))) {
    return []
  }

  if (id.includes('image') || id.includes('banana') || id.includes('imagen')) {
    return ['image']
  }

  if (id.includes('omni') || id.includes('veo') || id.includes('video')) {
    return ['video']
  }

  if (!id.startsWith('gemini-')) return []

  return ['text', 'coding']
}

export function isGeminiModelForTask(
  modelId: string,
  taskType: TaskType,
): boolean {
  return classifyGeminiModelId(modelId).includes(taskType)
}

export function formatGeminiLabel(modelId: string): string {
  return modelId
    .replace(/^models\//, '')
    .split('-')
    .map((part) =>
      part === 'gemini'
        ? 'Gemini'
        : part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join(' ')
}

export function deriveGeminiBadge(
  modelId: string,
  taskTypes: TaskType[],
): string | undefined {
  const id = modelId.toLowerCase()
  const task = taskTypes[0]

  if (task === 'image') {
    if (id.includes('flash-lite')) return 'Flash Lite'
    if (id.includes('flash')) return 'Flash'
    if (id.includes('pro')) return 'Pro'
    if (id.includes('banana')) return 'Banana'
    return 'Gambar'
  }

  if (task === 'video') {
    return id.includes('flash') ? 'Flash Video' : 'Video'
  }

  if (task === 'text') {
    if (id.includes('carbon') || id.includes('pro')) return 'Pro'
    if (id.includes('flash-lite') || id.includes('lite')) return 'Lite'
    if (id.includes('flash')) return 'Flash'
    if (id.includes('neon') || id.includes('hydrogen')) return 'Gemini 4'
    return 'Teks'
  }

  return undefined
}

export function getModelsForTask(taskType: TaskType): ModelOption[] {
  return MODEL_OPTIONS.filter((model) => model.taskTypes.includes(taskType))
}

export function getAvailableModelsForSkill(
  skillType: TaskType,
  geminiModels: ModelOption[] | null,
  providers: { gemini: boolean; deepseek: boolean } | null,
): ModelOption[] {
  const staticForTask = getModelsForTask(skillType)
  const deepseekModels = staticForTask.filter((model) => model.provider === 'deepseek')
  const staticGemini = staticForTask.filter((model) => model.provider === 'gemini')
  const dynamicGemini = geminiModels?.filter((model) =>
    model.taskTypes.includes(skillType),
  )
  const gemini = dynamicGemini !== undefined ? dynamicGemini : staticGemini

  return [...gemini, ...deepseekModels].filter((model) => {
    if (model.provider === 'gemini') return providers?.gemini === true
    if (model.provider === 'deepseek') return providers?.deepseek === true
    return false
  })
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
  if (!modelId) return false
  const model = getModelOption(modelId)
  if (!model) return isGeminiModelForTask(modelId, taskType)
  if (!model.taskTypes.includes(taskType)) return false

  if (taskType === 'image' || taskType === 'video') return model.provider === 'gemini'
  if (taskType === 'text' || taskType === 'coding') {
    return model.provider === 'gemini' || model.provider === 'deepseek'
  }
  return false
}


