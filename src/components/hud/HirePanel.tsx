'use client'

import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Info,
  KeyRound,
  Loader2,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { getDefaultModelId, getModelsForTask } from '@/office/models'
import { SEAT_COUNTS } from '@/office/seat-layout'
import { TASK_META, TASK_ORDER } from '@/office/task-meta'
import type { HireInput, HireResult, TaskType } from '@/office/types'

const SUGGESTIONS: Record<TaskType, string> = {
  image:
    'Buat 3 konsep poster promosi kopi spesial akhir pekan. Tentukan palet warna, tipografi, dan arahan visualnya.',
  video:
    'Buat video 10 detik sinematik untuk peluncuran fitur baru, lengkap dengan gerakan kamera, pencahayaan, dan arahan musik.',
  text:
    'Tulis naskah cerita pendek 800 kata tentang tim kecil yang membangun kantor virtual. Gunakan sudut pandang orang ketiga, dialog yang hidup, dan ending yang hangat.',
  coding:
    'Buat endpoint REST untuk manajemen tugas. Sertakan validasi input dan test dasar untuk create, update, dan delete.',
}

export function HirePanel({
  open,
  onClose,
  emptyCount,
  onHire,
  providers,
  onOpenSettings,
}: {
  open: boolean
  onClose: () => void
  emptyCount: number
  onHire: (input: HireInput) => HireResult
  providers: { gemini: boolean; deepseek: boolean } | null
  onOpenSettings: () => void
}) {
  const [name, setName] = useState('')
  const [role, setRole] = useState(TASK_META.image.defaultRole)
  const [taskType, setTaskType] = useState<TaskType>('image')
  const [modelId, setModelId] = useState(getDefaultModelId('image'))
  const [task, setTask] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const taskMeta = TASK_META[taskType]
  const models = useMemo(() => getModelsForTask(taskType), [taskType])
  const availableModels = useMemo(() => {
    if (taskType === 'coding') return []
    return models.filter((model) => {
      if (model.provider === 'gemini') return providers?.gemini === true
      if (model.provider === 'deepseek') return providers?.deepseek === true
      return false
    })
  }, [models, providers, taskType])
  const selectedModel =
    availableModels.find((model) => model.id === modelId) ?? availableModels[0] ?? null
  const isCoding = taskType === 'coding'
  const loadingProviders = providers === null
  const providerAvailable = Boolean(selectedModel)
  const full = emptyCount === 0
  const canSubmit =
    task.trim().length >= 8 &&
    emptyCount > 0 &&
    !submitting &&
    providerAvailable &&
    selectedModel !== null

  const seatSummary = useMemo(
    () =>
      `${SEAT_COUNTS.desk} meja · ${SEAT_COUNTS.bench} bangku · ${SEAT_COUNTS.sofa} sofa`,
    [],
  )

  function selectTask(next: TaskType) {
    setTaskType(next)
    setModelId(getDefaultModelId(next))
    const defaults = TASK_ORDER.map((item) => TASK_META[item].defaultRole)
    if (!role || defaults.includes(role)) {
      setRole(TASK_META[next].defaultRole)
    }
  }

  function handleSubmit() {
    if (!canSubmit || !selectedModel) return
    setSubmitting(true)
    setError(null)
    const result = onHire({
      name: name.trim(),
      role: role.trim(),
      taskType,
      modelId: selectedModel.id,
      task: task.trim(),
    })
    if (!result.ok) {
      setError(result.reason ?? 'Gagal merekrut karyawan.')
      setSubmitting(false)
      return
    }
    setSubmitting(false)
    setName('')
    setTask('')
    onClose()
  }

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={cn(
        'glass-panel grain absolute left-4 top-[88px] z-30 flex max-h-[calc(100dvh-104px)] w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl transition-all duration-300',
        open
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none -translate-y-2 opacity-0',
      )}
    >
      <div className="flex items-start gap-3 border-b border-white/10 px-4 py-3.5">
        <div className="flex size-9 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/10 text-sky-200">
          <Sparkles size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="hud-kicker">Rekrut Karyawan</p>
          <h2 className="text-[15px] font-semibold text-white">Tambahkan satu karyawan</h2>
          <p className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
            Slot kosong dialokasikan otomatis.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="btn-ghost size-8 shrink-0 px-0"
          aria-label="Tutup panel rekrut"
        >
          <X size={14} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="mb-3 grid grid-cols-2 gap-2">
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Nama
            </span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nama otomatis"
              className="input-field"
              maxLength={40}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
              Peran
            </span>
            <input
              value={role}
              onChange={(event) => setRole(event.target.value)}
              placeholder="Peran"
              className="input-field"
              maxLength={50}
            />
          </label>
        </div>

        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            Jenis tugas
          </span>
          <span className="text-[10px] text-slate-500">{seatSummary}</span>
        </div>

        <div className="mb-3 grid grid-cols-4 gap-2">
          {TASK_ORDER.map((item) => {
            const meta = TASK_META[item]
            const Icon = meta.icon
            const active = item === taskType
            return (
              <button
                key={item}
                type="button"
                onClick={() => selectTask(item)}
                className="group relative flex flex-col items-start gap-1.5 rounded-xl border p-2 text-left transition-all"
                style={{
                  borderColor: active ? meta.border : 'rgba(151, 173, 197, 0.12)',
                  backgroundColor: active ? meta.soft : 'rgba(4, 8, 13, 0.35)',
                  boxShadow: active ? `0 0 0 1px ${meta.border}` : undefined,
                }}
              >
                <span
                  className="flex size-7 items-center justify-center rounded-lg"
                  style={{ backgroundColor: meta.soft, color: meta.color }}
                >
                  <Icon size={14} />
                </span>
                <span className="text-[11.5px] font-semibold text-white">{meta.label}</span>
                {active && (
                  <Check size={11} className="absolute right-2 top-2" style={{ color: meta.color }} />
                )}
              </button>
            )
          })}
        </div>

        {selectedModel ? (
          <div className="mb-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                Model AI
              </span>
              <span className="text-[9px] font-semibold text-sky-300">
                {selectedModel.provider === 'gemini' ? 'Google Gemini' : 'DeepSeek'}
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
            <div className="mt-1.5 flex items-start gap-1.5">
              <Info size={10} className="mt-0.5 shrink-0 text-slate-500" />
              <p className="text-[9px] leading-relaxed text-slate-500">
                {selectedModel.description}{' '}
                <span className="font-semibold text-emerald-300">Live · siap generate</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="mb-3 rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-3 py-2.5">
            {loadingProviders ? (
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <Loader2 size={12} className="animate-spin text-sky-300" />
                Memeriksa API key...
              </div>
            ) : isCoding ? (
              <div className="flex items-start gap-2">
                <Info size={13} className="mt-0.5 shrink-0 text-amber-300" />
                <div>
                  <p className="text-[10.5px] font-semibold text-amber-100">
                    Integrasi DeepSeek untuk Koding belum aktif
                  </p>
                  <p className="mt-0.5 text-[9.5px] leading-relaxed text-amber-200/70">
                    Pilih tugas Gambar, Video, atau Teks.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <KeyRound size={13} className="mt-0.5 shrink-0 text-amber-300" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-semibold text-amber-100">
                    {taskType === 'text'
                      ? 'Belum ada model Teks yang aktif'
                      : 'API key Gemini belum diatur'}
                  </p>
                  <p className="mt-0.5 text-[9.5px] leading-relaxed text-amber-200/70">
                    {taskType === 'text'
                      ? 'Atur API key Gemini atau DeepSeek untuk menulis naskah dan cerita.'
                      : 'Gemini diperlukan untuk gambar dan video. DeepSeek hanya untuk Teks.'}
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

        <div className="block">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
            <span>
              Instruksi awal <span className="normal-case tracking-normal text-slate-600">· min 8</span>
            </span>
            <button
              type="button"
              onClick={() => setTask(SUGGESTIONS[taskType])}
              className="inline-flex items-center gap-1 normal-case tracking-normal text-sky-300 hover:text-sky-200"
            >
              <Sparkles size={10} />
              Pakai contoh
            </button>
          </div>
          <textarea
            value={task}
            onChange={(event) => setTask(event.target.value)}
            placeholder="Tulis tugas yang harus diselesaikan karyawan ini..."
            rows={3}
            aria-label="Instruksi awal"
            className="input-field resize-none leading-relaxed"
            maxLength={1200}
          />
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-[11px] text-rose-200">
            {error}
          </div>
        )}

        {full && (
          <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-[11px] text-amber-200">
            Semua {SEAT_COUNTS.desk + SEAT_COUNTS.bench + SEAT_COUNTS.sofa} slot sudah terisi.
            Akhiri salah satu sesi untuk membuka slot baru.
          </div>
        )}
      </div>

      <div className="border-t border-white/10 px-4 py-3">
        <div className="mb-2 flex items-center justify-between text-[10px] text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Info size={11} />
            Slot tersedia: <span className="font-semibold text-slate-300">{emptyCount}</span>
          </span>
          <span>
            {providerAvailable
              ? 'Auto-assign'
              : loadingProviders
                ? 'Memeriksa API key...'
                : isCoding
                  ? 'Koding menyusul'
                  : 'Atur API key dulu'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit}
          className="btn-primary w-full"
        >
          {submitting ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
          Mulai & tempatkan karyawan
        </button>
      </div>
    </div>
  )
}
