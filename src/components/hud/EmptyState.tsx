'use client'

import { ArrowRight, KeyRound, ListPlus, Settings2, Users } from 'lucide-react'
import { SEAT_COUNTS } from '@/office/seat-layout'
import { TASK_META, TASK_ORDER } from '@/office/task-meta'

export function EmptyState({
  hasProvider,
  onOpenHire,
  onOpenTasks,
  onOpenSettings,
}: {
  hasProvider: boolean
  onOpenHire: () => void
  onOpenTasks: () => void
  onOpenSettings: () => void
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-4">
      <div className="glass-panel grain pointer-events-auto w-full max-w-md animate-float-in rounded-2xl p-6 text-center">
        <div
          className="mx-auto flex size-12 items-center justify-center rounded-2xl border"
          style={{
            borderColor: hasProvider ? 'rgba(52, 211, 153, 0.25)' : 'rgba(251, 191, 36, 0.25)',
            backgroundColor: hasProvider ? 'rgba(52, 211, 153, 0.1)' : 'rgba(251, 191, 36, 0.1)',
            color: hasProvider ? '#a7f3d0' : '#fde68a',
          }}
        >
          {hasProvider ? <Users size={22} /> : <KeyRound size={22} />}
        </div>
        <p className="hud-kicker mt-4">Virtual AI Office</p>
        <h2 className="mt-1 text-balance text-[20px] font-semibold tracking-tight text-white">
          {hasProvider ? 'Mulai dengan karyawan & task' : 'Hubungkan model AI dulu'}
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-[11.5px] leading-relaxed text-slate-400">
          {hasProvider
            ? 'Rekrut karyawan dengan satu skill dan satu model. Buat task, lalu assign ke karyawan kapan saja. Karyawan hanya duduk bekerja saat punya task.'
            : 'Tambahkan API key Gemini atau DeepSeek lewat Pengaturan. Gemini untuk gambar/video/teks; DeepSeek untuk teks dan koding.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          {TASK_ORDER.map((task) => {
            const meta = TASK_META[task]
            const Icon = meta.icon
            return (
              <span
                key={task}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold"
                style={{
                  borderColor: meta.border,
                  backgroundColor: meta.soft,
                  color: meta.color,
                }}
              >
                <Icon size={10} />
                {meta.label}
              </span>
            )
          })}
        </div>

        <p className="mt-4 text-[10px] text-slate-500">
          {SEAT_COUNTS.desk} meja · {SEAT_COUNTS.bench} bangku · {SEAT_COUNTS.sofa} sofa ·{' '}
          {SEAT_COUNTS.beanbag} bean bag · 9 bekerja bersamaan · karyawan unlimited
        </p>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          {hasProvider ? (
            <>
              <button type="button" onClick={onOpenHire} className="btn-primary flex-1">
                <ArrowRight size={14} />
                Rekrut Karyawan
              </button>
              <button type="button" onClick={onOpenTasks} className="btn-ghost flex-1 py-2.5">
                <ListPlus size={13} />
                Buat Task
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onOpenSettings} className="btn-primary flex-1">
                <KeyRound size={14} />
                Atur API Key
              </button>
              <button type="button" onClick={onOpenTasks} className="btn-ghost flex-1 py-2.5">
                <ListPlus size={13} />
                Buka Task
              </button>
            </>
          )}
        </div>
        {hasProvider && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="mt-2 inline-flex items-center gap-1 text-[9.5px] text-slate-500 hover:text-slate-300"
          >
            <Settings2 size={10} />
            Pengaturan API Key
          </button>
        )}
      </div>
    </div>
  )
}
