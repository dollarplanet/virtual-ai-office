'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  Info,
  KeyRound,
  Loader2,
  Mars,
  Settings2,
  Shuffle,
  Sparkles,
  UserPlus,
  Venus,
  X,
} from 'lucide-react'
import { appearanceFromSeed, randomAppearanceSeed } from '@/office/appearance'
import {
  getDefaultModelId,
  getModelsForTask,
  type ModelOption,
} from '@/office/models'
import { TASK_META, TASK_ORDER } from '@/office/task-meta'
import type { Gender, HireInput, HireResult, SkillType } from '@/office/types'

const DEFAULT_SKILL_NAME: Record<SkillType, string> = {
  image: 'Desainer Visual',
  video: 'Editor Video',
  text: 'Penulis',
  coding: 'Software Engineer',
}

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

export function HirePanel({
  open,
  onClose,
  onHire,
  providers,
  geminiModels,
  modelsLoading,
  modelsError,
  onOpenSettings,
}: {
  open: boolean
  onClose: () => void
  onHire: (input: HireInput) => HireResult
  providers: { gemini: boolean; deepseek: boolean } | null
  geminiModels: ModelOption[] | null
  modelsLoading: boolean
  modelsError: string | null
  onOpenSettings: () => void
}) {
  const [name, setName] = useState('')
  const [skillType, setSkillType] = useState<SkillType>('image')
  const [modelId, setModelId] = useState(getDefaultModelId('image'))
  const [skillName, setSkillName] = useState(DEFAULT_SKILL_NAME.image)
  const [skillInstructions, setSkillInstructions] = useState(
    DEFAULT_SKILL_INSTRUCTIONS.image,
  )
  const [gender, setGender] = useState<Gender>('male')
  const [appearanceSeed, setAppearanceSeed] = useState(randomAppearanceSeed())
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setName('')
    setSkillType('image')
    setModelId(getDefaultModelId('image'))
    setSkillName(DEFAULT_SKILL_NAME.image)
    setSkillInstructions(DEFAULT_SKILL_INSTRUCTIONS.image)
    setGender('male')
    setAppearanceSeed(randomAppearanceSeed())
    setError(null)
    setSubmitting(false)
  }, [open])

  const appearance = useMemo(
    () => appearanceFromSeed(appearanceSeed, gender),
    [appearanceSeed, gender],
  )

  const models = useMemo(() => {
    const staticForTask = getModelsForTask(skillType)
    const deepseekModels = staticForTask.filter((model) => model.provider === 'deepseek')
    const staticGemini = staticForTask.filter((model) => model.provider === 'gemini')
    const dynamicGemini = geminiModels?.filter((model) =>
      model.taskTypes.includes(skillType),
    )
    const gemini = dynamicGemini !== undefined ? dynamicGemini : staticGemini
    return [...gemini, ...deepseekModels]
  }, [geminiModels, skillType])

  const availableModels = useMemo(
    () =>
      models.filter((model) => {
        if (model.provider === 'gemini') return providers?.gemini === true
        if (model.provider === 'deepseek') return providers?.deepseek === true
        return false
      }),
    [models, providers],
  )

  const selectedModel =
    availableModels.find((model) => model.id === modelId) ?? availableModels[0] ?? null
  const loadingProviders = providers === null
  const canSubmit = Boolean(selectedModel) && !submitting

  function selectSkill(next: SkillType) {
    setSkillType(next)
    setModelId(getDefaultModelId(next))
    const defaults = TASK_ORDER.map((item) => DEFAULT_SKILL_NAME[item])
    if (!skillName || defaults.includes(skillName)) {
      setSkillName(DEFAULT_SKILL_NAME[next])
    }
    if (
      !skillInstructions ||
      Object.values(DEFAULT_SKILL_INSTRUCTIONS).includes(skillInstructions)
    ) {
      setSkillInstructions(DEFAULT_SKILL_INSTRUCTIONS[next])
    }
  }

  function submit() {
    if (!canSubmit || !selectedModel) return
    setSubmitting(true)
    setError(null)
    const result = onHire({
      name,
      skillType,
      modelId: selectedModel.id,
      skillName,
      skillInstructions,
      gender,
      appearanceSeed,
    })
    if (!result.ok) {
      setError(result.reason ?? 'Gagal merekrut karyawan.')
      setSubmitting(false)
      return
    }
    setSubmitting(false)
    onClose()
  }

  if (!open) return null

  return (
    <div
      className="absolute inset-0 z-[55] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        className="glass-panel grain max-h-[calc(100dvh-2rem)] w-full max-w-lg animate-float-in overflow-y-auto rounded-2xl"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="hire-title"
      >
        <div className="flex items-start gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex size-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/10 text-sky-200">
            <UserPlus size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="hud-kicker">Rekrut Karyawan</p>
            <h2 id="hire-title" className="text-[16px] font-semibold text-white">
              Karyawan baru
            </h2>
            <p className="mt-0.5 text-[10.5px] text-slate-400">
              Skill type dan model dikunci setelah rekrut.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost size-8 shrink-0 px-0"
            aria-label="Tutup rekrut"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
            <div className="flex items-start gap-3">
              <div
                className="relative flex size-14 shrink-0 items-end justify-center overflow-hidden rounded-2xl border border-white/10"
                style={{ backgroundColor: appearance.shirt }}
              >
                {appearance.gender === 'female' && (
                  <span
                    className="absolute left-1/2 top-1 h-10 w-6 -translate-x-1/2 rounded-b-full"
                    style={{ backgroundColor: appearance.hair }}
                  />
                )}
                <span
                  className="absolute left-1/2 top-1.5 h-6 w-[22px] -translate-x-1/2 rounded-full"
                  style={{ backgroundColor: appearance.skin }}
                />
                <span
                  className="absolute left-1/2 top-0.5 h-4 w-6 -translate-x-1/2 rounded-t-full"
                  style={{ backgroundColor: appearance.hair }}
                />
                <span className="absolute left-[22px] top-[14px] size-[2px] rounded-full bg-[#17120e]" />
                <span className="absolute left-[31px] top-[14px] size-[2px] rounded-full bg-[#17120e]" />
                <span className="absolute left-[24px] top-[20px] h-[4px] w-[9px] rounded-b-full border-b-2 border-[#231a13]" />
                <span className="absolute bottom-1 right-1 z-10 rounded-full bg-black/45 px-1 text-[9px] font-bold text-white">
                  {name.trim().slice(0, 1).toUpperCase() || '?'}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-white">Visual karyawan</p>
                <p className="mt-0.5 text-[9.5px] text-slate-500">
                  Pilih gender untuk tampilan. Visual terkunci setelah rekrut.
                </p>
                <div className="mt-1.5 grid grid-cols-2 gap-1">
                  {(
                    [
                      { value: 'male', label: 'Laki-laki', Icon: Mars },
                      { value: 'female', label: 'Perempuan', Icon: Venus },
                    ] as const
                  ).map(({ value, label, Icon }) => {
                    const active = gender === value
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setGender(value)}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[9px] font-semibold transition-colors ${
                          active
                            ? 'border-sky-300/30 bg-sky-300/10 text-sky-100'
                            : 'border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200'
                        }`}
                      >
                        <Icon size={10} />
                        {label}
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => setAppearanceSeed(randomAppearanceSeed())}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[9px] font-semibold text-slate-300 hover:bg-white/10"
                >
                  <Shuffle size={10} />
                  Acak visual
                </button>
              </div>
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Nama
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama otomatis"
              className="input-field text-[12px]"
              maxLength={40}
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Tipe skill
            </span>
            <div className="grid grid-cols-4 gap-2">
              {TASK_ORDER.map((item) => {
                const meta = TASK_META[item]
                const Icon = meta.icon
                const active = skillType === item
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => selectSkill(item)}
                    className="relative flex flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-[10px] font-semibold"
                    style={{
                      borderColor: active ? meta.border : 'rgba(151,173,197,0.12)',
                      backgroundColor: active ? meta.soft : 'rgba(4,8,13,0.35)',
                      color: active ? meta.color : '#94a3b8',
                    }}
                  >
                    <Icon size={15} />
                    {meta.short}
                    {active && (
                      <Check size={10} className="absolute right-1.5 top-1.5" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {selectedModel ? (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Model
                </span>
                <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-sky-300">
                  {selectedModel.provider === 'gemini' ? 'Google Gemini' : 'DeepSeek'}
                  {modelsLoading && selectedModel.provider === 'gemini' && (
                    <Loader2 size={9} className="animate-spin" />
                  )}
                </span>
              </div>
              <div className="relative">
                <select
                  value={selectedModel.id}
                  onChange={(event) => setModelId(event.target.value)}
                  className="input-field appearance-none pr-9 text-[11.5px]"
                  aria-label="Model AI"
                >
                  {availableModels.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.label}
                      {model.badge ? ` · ${model.badge}` : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                />
              </div>
              <p className="mt-1 flex items-start gap-1.5 text-[9px] leading-relaxed text-slate-500">
                <Info size={10} className="mt-0.5 shrink-0" />
                <span>
                  {selectedModel.description}{' '}
                  <span className="font-semibold text-emerald-300">Live</span>
                </span>
              </p>
              <p className="mt-0.5 font-mono text-[8px] text-slate-600">
                ID: {selectedModel.id}
              </p>
              {modelsError && (
                <p className="mt-1 line-clamp-2 text-[8.5px] text-amber-300/80">
                  {modelsError}
                </p>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-3 py-2.5">
              {loadingProviders ? (
                <div className="flex items-center gap-2 text-[10px] text-slate-400">
                  <Loader2 size={12} className="animate-spin text-sky-300" />
                  Memeriksa API key...
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <KeyRound size={13} className="mt-0.5 shrink-0 text-amber-300" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-semibold text-amber-100">
                      Belum ada model aktif untuk skill ini
                    </p>
                    <p className="mt-0.5 text-[9.5px] leading-relaxed text-amber-200/70">
                      Atur API key Gemini atau DeepSeek yang sesuai.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-300/30 bg-amber-300/10 px-2.5 py-1.5 text-[10px] font-semibold text-amber-100 hover:bg-amber-300/20"
                    >
                      <Settings2 size={11} />
                      Atur API Key
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Nama skill
            </span>
            <input
              value={skillName}
              onChange={(event) => setSkillName(event.target.value)}
              className="input-field text-[11.5px]"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Instruksi skill
            </span>
            <textarea
              value={skillInstructions}
              onChange={(event) => setSkillInstructions(event.target.value)}
              rows={3}
              className="input-field resize-none text-[11px] leading-relaxed"
            />
          </label>

          {error && (
            <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-[10.5px] text-rose-200">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={submit}
              disabled={!canSubmit}
              className="btn-primary flex-1"
            >
              {submitting ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              Rekrut Karyawan
            </button>
            <button type="button" onClick={onClose} className="btn-ghost px-4">
              Batal
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
