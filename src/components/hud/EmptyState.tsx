'use client'

import { ArrowRight, KeyRound, Settings2, Users } from 'lucide-react'
import { SEAT_COUNTS } from '@/office/seat-layout'
import { TASK_META, TASK_ORDER } from '@/office/task-meta'

export function EmptyState({
  hasProvider,
  onOpenHire,
  onOpenSettings,
}: {
  hasProvider: boolean
  onOpenHire: () => void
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
        <p className="hud-kicker mt-4">Ruang kerja siap</p>
        <h2 className="mt-1 text-balance text-[20px] font-semibold tracking-tight text-white">
          {hasProvider ? 'Kantor masih kosong' : 'Hubungkan model AI dulu'}
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-[11.5px] leading-relaxed text-slate-400">
          {hasProvider
            ? 'Rekrut karyawan pertama, lalu lihat mereka berjalan ke slot kosong dan mulai bekerja. Setiap karyawan punya tugasnya sendiri.'
            : 'Tambahkan API key Gemini atau DeepSeek lewat menu Pengaturan. Gemini untuk gambar, video, dan teks; DeepSeek untuk teks. Koding menyusul.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
          {TASK_ORDER.map((task) => {
            const meta = TASK_META[task]
            const Icon = meta.icon
            const isCoding = task === 'coding'
            return (
              <span
                key={task}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold"
                style={{
                  borderColor: isCoding ? 'rgba(148, 163, 184, 0.2)' : meta.border,
                  backgroundColor: isCoding ? 'rgba(148, 163, 184, 0.08)' : meta.soft,
                  color: isCoding ? '#94a3b8' : meta.color,
                }}
              >
                <Icon size={10} />
                {meta.label}
                {isCoding && <span className="text-[8px] font-normal">· menyusul</span>}
              </span>
            )
          })}
        </div>

        <p className="mt-4 text-[10px] text-slate-500">
          {SEAT_COUNTS.desk} meja · {SEAT_COUNTS.bench} bangku · {SEAT_COUNTS.sofa} sofa · alokasi
          otomatis
        </p>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          {hasProvider ? (
            <>
              <button type="button" onClick={onOpenHire} className="btn-primary flex-1">
                <ArrowRight size={14} />
                Rekrut Karyawan
              </button>
              <button type="button" onClick={onOpenSettings} className="btn-ghost flex-1 py-2.5">
                <Settings2 size={13} />
                API Key
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onOpenSettings} className="btn-primary flex-1">
                <KeyRound size={14} />
                Atur API Key
              </button>
              <button type="button" onClick={onOpenHire} className="btn-ghost flex-1 py-2.5">
                <ArrowRight size={13} />
                Rekrut
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
