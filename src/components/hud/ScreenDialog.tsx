'use client'

import { useEffect, useState } from 'react'
import { ListChecks, MonitorPlay, Play, Repeat, Video, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import {
  parseYouTubeId,
  type ScreenPlayback,
  type ScreenSource,
} from '@/office/screen'

export function ScreenDialog({
  open,
  current,
  onClose,
  onApply,
}: {
  open: boolean
  current: ScreenSource
  onClose: () => void
  onApply: (source: ScreenSource) => void
}) {
  const [choice, setChoice] = useState<'tasks' | 'youtube'>('tasks')
  const [url, setUrl] = useState('')
  const [playback, setPlayback] = useState<ScreenPlayback>('loop')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setChoice(current.mode)
    setUrl(
      current.mode === 'youtube'
        ? `https://www.youtube.com/watch?v=${current.videoId}`
        : '',
    )
    setPlayback(current.mode === 'youtube' ? current.playback : 'loop')
    setError(null)
  }, [current, open])

  if (!open) return null

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (choice === 'tasks') {
      onApply({ mode: 'tasks' })
      onClose()
      return
    }

    const videoId = parseYouTubeId(url)
    if (!videoId) {
      setError('Tempel URL video YouTube yang valid.')
      return
    }

    onApply({ mode: 'youtube', videoId, playback })
    onClose()
  }

  return (
    <div
      className="absolute inset-0 z-[58] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={onClose}
      role="presentation"
    >
      <form
        onSubmit={submit}
        className="glass-panel grain max-h-[calc(100dvh-2rem)] w-full max-w-lg animate-float-in overflow-y-auto rounded-2xl"
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="screen-title"
      >
        <div className="flex items-start gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex size-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-300/10 text-sky-200">
            <MonitorPlay size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="hud-kicker">Layar Monitor</p>
            <h2 id="screen-title" className="text-[16px] font-semibold text-white">
              Sumber tampilan
            </h2>
            <p className="mt-0.5 text-[10.5px] text-slate-400">
              Pilih apa yang tampil di layar kantor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost size-8 shrink-0 px-0"
            aria-label="Tutup sumber layar"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setChoice('tasks')
                setError(null)
              }}
              aria-pressed={choice === 'tasks'}
              className={cn(
                'rounded-xl border p-3 text-left transition-colors',
                choice === 'tasks'
                  ? 'border-sky-300/35 bg-sky-300/10'
                  : 'border-white/10 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]',
              )}
            >
              <span
                className={cn(
                  'flex size-8 items-center justify-center rounded-lg border',
                  choice === 'tasks'
                    ? 'border-sky-300/25 bg-sky-300/10 text-sky-200'
                    : 'border-white/10 bg-white/5 text-slate-400',
                )}
              >
                <ListChecks size={15} />
              </span>
              <span className="mt-2 block text-[11.5px] font-semibold text-white">
                Task Ongoing
              </span>
              <span className="mt-0.5 block text-[9.5px] leading-relaxed text-slate-400">
                Ringkasan task berjalan, berganti otomatis tiap 5 detik.
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setChoice('youtube')
                setError(null)
              }}
              aria-pressed={choice === 'youtube'}
              className={cn(
                'rounded-xl border p-3 text-left transition-colors',
                choice === 'youtube'
                  ? 'border-sky-300/35 bg-sky-300/10'
                  : 'border-white/10 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]',
              )}
            >
              <span
                className={cn(
                  'flex size-8 items-center justify-center rounded-lg border',
                  choice === 'youtube'
                    ? 'border-sky-300/25 bg-sky-300/10 text-sky-200'
                    : 'border-white/10 bg-white/5 text-slate-400',
                )}
              >
                <Video size={15} />
              </span>
              <span className="mt-2 block text-[11.5px] font-semibold text-white">
                Video YouTube
              </span>
              <span className="mt-0.5 block text-[9.5px] leading-relaxed text-slate-400">
                Putar video dari URL YouTube di layar monitor.
              </span>
            </button>
          </div>

          {choice === 'youtube' && (
            <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 animate-float-in">
              <div>
                <label
                  htmlFor="youtube-url"
                  className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500"
                >
                  URL video
                </label>
                <input
                  id="youtube-url"
                  type="text"
                  value={url}
                  onChange={(event) => {
                    setUrl(event.target.value)
                    setError(null)
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  autoComplete="off"
                  spellCheck={false}
                  className="input-field text-[11.5px]"
                />
                <p className="mt-1.5 text-[9px] leading-relaxed text-slate-500">
                  Bisa juga youtu.be, Shorts, embed, live, atau ID video langsung.
                </p>
              </div>

              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
                  Mode pemutaran
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-black/25 p-1">
                  <button
                    type="button"
                    onClick={() => setPlayback('once')}
                    aria-pressed={playback === 'once'}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors',
                      playback === 'once'
                        ? 'bg-white/10 text-white'
                        : 'text-slate-400 hover:text-slate-200',
                    )}
                  >
                    <Play size={12} />
                    Sekali
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayback('loop')}
                    aria-pressed={playback === 'loop'}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold transition-colors',
                      playback === 'loop'
                        ? 'bg-white/10 text-white'
                        : 'text-slate-400 hover:text-slate-200',
                    )}
                  >
                    <Repeat size={12} />
                    Loop
                  </button>
                </div>
              </div>

              <p className="rounded-lg border border-amber-300/15 bg-amber-300/[0.06] px-2.5 py-2 text-[9px] leading-relaxed text-amber-100/80">
                Layar memaksa kualitas terendah (144p). YouTube tetap bisa
                menaikkan kualitas otomatis jika jaringan mengizinkan.
              </p>

              {error && (
                <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-3 py-2 text-[10.5px] text-rose-200">
                  {error}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5">
          <p className="text-[9px] text-slate-500">
            {choice === 'tasks'
              ? 'Layar kembali menampilkan task berjalan.'
              : 'Video akan tampil di monitor kantor.'}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-ghost h-8 px-3 text-[10px]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="btn-primary h-8 px-3 text-[10px]"
            >
              {choice === 'tasks' ? 'Tampilkan task' : 'Tampilkan video'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
