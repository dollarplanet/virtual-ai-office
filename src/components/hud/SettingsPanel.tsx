'use client'

import { useEffect, useState } from 'react'
import {
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Loader2,
  Palette,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { WALL_THEMES, type WallThemeId } from '@/office/wall-themes'

type Provider = 'gemini' | 'deepseek'

type SettingsStatus = {
  configured: boolean
  masked?: string
}

const PROVIDER_INFO: Record<
  Provider,
  {
    name: string
    hint: string
    placeholder: string
    link: string
    linkLabel: string
    color: string
  }
> = {
  gemini: {
    name: 'Gemini',
    hint: 'Untuk gambar, video, teks, dan koding.',
    placeholder: 'AIza...',
    link: 'https://aistudio.google.com/apikey',
    linkLabel: 'Buka Google AI Studio',
    color: '#60a5fa',
  },
  deepseek: {
    name: 'DeepSeek',
    hint: 'Untuk tugas Teks dan Koding.',
    placeholder: 'sk-...',
    link: 'https://platform.deepseek.com/api_keys',
    linkLabel: 'Buka DeepSeek Platform',
    color: '#34d399',
  },
}

export function SettingsPanel({
  open,
  onClose,
  onSaved,
  wallTheme,
}: {
  open: boolean
  onClose: () => void
  onSaved: () => void
  wallTheme: WallThemeId
}) {
  const [provider, setProvider] = useState<Provider>('gemini')
  const [statuses, setStatuses] = useState<Record<Provider, SettingsStatus | null>>({
    gemini: null,
    deepseek: null,
  })
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [selectedTheme, setSelectedTheme] = useState<WallThemeId>(wallTheme)
  const [themeSaving, setThemeSaving] = useState(false)
  const [themeError, setThemeError] = useState<string | null>(null)
  const [themeMessage, setThemeMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setProvider('gemini')
    setApiKey('')
    setStatuses({ gemini: null, deepseek: null })
    setShowKey(false)
    setError(null)
    setMessage(null)
    setThemeSaving(false)
    setThemeError(null)
    setThemeMessage(null)
    setLoading(true)

    fetch('/api/office/settings', { cache: 'no-store' })
      .then(async (response) => {
        const data = (await response.json()) as {
          gemini?: SettingsStatus
          deepseek?: SettingsStatus
        }
        if (!cancelled) {
          setStatuses({
            gemini: data.gemini ?? { configured: false },
            deepseek: data.deepseek ?? { configured: false },
          })
        }
      })
      .catch(() => {
        if (!cancelled) setError('Gagal memuat status API key.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [open])

  useEffect(() => {
    if (open) setSelectedTheme(wallTheme)
  }, [open, wallTheme])

  if (!open) return null

  const info = PROVIDER_INFO[provider]
  const status = statuses[provider]

  function switchProvider(next: Provider) {
    setProvider(next)
    setApiKey('')
    setShowKey(false)
    setError(null)
    setMessage(null)
  }

  async function save() {
    const key = apiKey.trim()
    if (key.length < 10) {
      setError('API key terlalu pendek.')
      return
    }

    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      const response = await fetch('/api/office/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider, apiKey: key }),
      })
      const data = (await response.json()) as {
        ok?: boolean
        message?: string
        status?: SettingsStatus
      }
      if (!response.ok || !data.ok || !data.status) {
        throw new Error(data.message || 'Gagal menyimpan API key.')
      }
      setStatuses((previous) => ({ ...previous, [provider]: data.status! }))
      setApiKey('')
      setMessage(`API key ${info.name} tersimpan.`)
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan API key.')
    } finally {
      setSaving(false)
    }
  }

  async function clearKey() {
    if (!window.confirm(`Hapus API key ${info.name} dari server?`)) return
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      const response = await fetch(
        `/api/office/settings?provider=${encodeURIComponent(provider)}`,
        { method: 'DELETE' },
      )
      const data = (await response.json()) as {
        ok?: boolean
        message?: string
        status?: SettingsStatus
      }
      if (!response.ok || !data.ok) {
        throw new Error(data.message || 'Gagal menghapus API key.')
      }
      setStatuses((previous) => ({
        ...previous,
        [provider]: data.status ?? { configured: false },
      }))
      setApiKey('')
      setMessage(`API key ${info.name} dihapus.`)
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus API key.')
    } finally {
      setSaving(false)
    }
  }

  async function chooseTheme(nextTheme: WallThemeId) {
    if (themeSaving || nextTheme === selectedTheme) return
    setThemeSaving(true)
    setThemeError(null)
    setThemeMessage(null)
    try {
      const response = await fetch('/api/office/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallTheme: nextTheme }),
      })
      const data = (await response.json()) as {
        ok?: boolean
        message?: string
        wallTheme?: WallThemeId
      }
      if (!response.ok || !data.ok) {
        throw new Error(data.message || 'Gagal menyimpan warna dinding.')
      }
      setSelectedTheme(data.wallTheme ?? nextTheme)
      setThemeMessage('Warna dinding disimpan ke MongoDB.')
      onSaved()
    } catch (err) {
      setThemeError(
        err instanceof Error ? err.message : 'Gagal menyimpan warna dinding.',
      )
    } finally {
      setThemeSaving(false)
    }
  }

  return (
    <div
      className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
      role="presentation"
    >
      <div
        className="glass-panel grain max-h-[calc(100dvh-2rem)] w-full max-w-md animate-float-in overflow-y-auto rounded-2xl"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="flex items-start gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex size-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/10 text-sky-200">
            <KeyRound size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="hud-kicker">Pengaturan</p>
            <h2 id="settings-title" className="text-[16px] font-semibold text-white">
              API Key &amp; Tampilan
            </h2>
            <p className="mt-0.5 text-[10.5px] text-slate-400">
              Kelola API key dan warna dinding kantor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost size-8 shrink-0 px-0"
            aria-label="Tutup pengaturan"
          >
            <X size={14} />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/25 p-1">
            {(['gemini', 'deepseek'] as const).map((item) => {
              const itemStatus = statuses[item]
              const active = provider === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => switchProvider(item)}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors',
                    active
                      ? 'bg-white/10 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200',
                  )}
                >
                  <span
                    className="inline-block size-1.5 rounded-full"
                    style={{
                      backgroundColor: itemStatus?.configured ? '#34d399' : '#475569',
                    }}
                  />
                  {PROVIDER_INFO[item].name}
                </button>
              )
            })}
          </div>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck
                size={14}
                className={status?.configured ? 'text-emerald-300' : 'text-slate-500'}
              />
              <span className="text-[11px] text-slate-300">
                {loading
                  ? 'Memeriksa API key...'
                  : status?.configured
                    ? `${info.name} aktif`
                    : `${info.name} belum diatur`}
              </span>
            </div>
            {status?.configured && (
              <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2 py-0.5 font-mono text-[9.5px] text-emerald-200">
                {status.masked}
              </span>
            )}
          </div>

          <div>
            <label
              htmlFor="api-key"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500"
            >
              {status?.configured ? 'Ganti API key' : 'Tempel API key'}
            </label>
            <div className="relative">
              <input
                id="api-key"
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void save()
                }}
                placeholder={info.placeholder}
                autoComplete="off"
                spellCheck={false}
                className="input-field pr-11 font-mono text-[11.5px]"
              />
              <button
                type="button"
                onClick={() => setShowKey((value) => !value)}
                className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-slate-300"
                aria-label={showKey ? 'Sembunyikan API key' : 'Tampilkan API key'}
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="mt-1.5 text-[9px] leading-relaxed text-slate-500">
              Key disimpan di server pada MongoDB dan tidak pernah dikirim kembali ke browser.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-[10.5px] text-rose-200">
              {error}
            </div>
          )}
          {message && (
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-[10.5px] text-emerald-200">
              <Check size={12} />
              {message}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || apiKey.trim().length < 10}
              className="btn-primary flex-1"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              Simpan API key
            </button>
            {status?.configured && (
              <button
                type="button"
                onClick={() => void clearKey()}
                disabled={saving}
                className="btn-ghost text-rose-200 hover:text-rose-100"
              >
                <Trash2 size={13} />
                Hapus
              </button>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-3">
            <p className="text-[9.5px] text-slate-500">
              {provider === 'gemini'
                ? 'Gemini mendukung gambar, video, teks, dan koding.'
                : 'DeepSeek mendukung teks dan koding.'}
            </p>
            <a
              href={info.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-sky-300 hover:text-sky-200"
            >
              {info.linkLabel}
              <ExternalLink size={10} />
            </a>
          </div>
        </div>

        <div className="border-t border-white/10 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="hud-kicker">Tampilan</p>
              <p className="mt-0.5 text-[11px] font-semibold text-white">
                Warna dinding kantor
              </p>
              <p className="mt-0.5 text-[9px] leading-relaxed text-slate-500">
                Disimpan di MongoDB dan dipakai di semua sesi browser.
              </p>
            </div>
            {themeSaving ? (
              <Loader2 size={15} className="animate-spin text-sky-300" />
            ) : (
              <Palette size={16} className="text-sky-300" />
            )}
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {WALL_THEMES.map((theme) => {
              const active = selectedTheme === theme.id
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => void chooseTheme(theme.id)}
                  disabled={themeSaving}
                  aria-label={`Warna dinding ${theme.label}`}
                  className={cn(
                    'rounded-xl border p-1.5 text-left transition-colors disabled:opacity-60',
                    active
                      ? 'border-sky-300/60 bg-sky-300/10'
                      : 'border-white/10 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]',
                  )}
                >
                  <span className="flex h-7 overflow-hidden rounded-md border border-black/25">
                    <span
                      className="flex-1"
                      style={{ backgroundColor: theme.upper }}
                    />
                    <span
                      className="flex-1"
                      style={{ backgroundColor: theme.lower }}
                    />
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-1 px-0.5">
                    <span className="truncate text-[9px] font-semibold text-slate-300">
                      {theme.label}
                    </span>
                    {active && <Check size={9} className="shrink-0 text-sky-300" />}
                  </span>
                </button>
              )
            })}
          </div>

          {themeError && (
            <p className="mt-2 text-[9px] text-rose-300">{themeError}</p>
          )}
          {themeMessage && (
            <p className="mt-2 text-[9px] text-emerald-300">{themeMessage}</p>
          )}
        </div>
      </div>
    </div>
  )
}
