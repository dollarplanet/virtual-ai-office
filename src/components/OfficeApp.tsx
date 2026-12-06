'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Loader2, MousePointerClick } from 'lucide-react'
import { useOfficeStore } from '@/office/use-office-store'
import { SEATS } from '@/office/seat-layout'
import type { HireInput, HireResult } from '@/office/types'
import { EmployeeDrawer } from './hud/EmployeeDrawer'
import { EmptyState } from './hud/EmptyState'
import { HirePanel } from './hud/HirePanel'
import { SettingsPanel } from './hud/SettingsPanel'
import { StatusLegend } from './hud/StatusLegend'
import { TopBar } from './hud/TopBar'

const OfficeScene = dynamic(
  () => import('./office/OfficeScene').then((module) => module.OfficeScene),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#05080c]">
        <div className="relative flex size-14 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full border border-sky-300/20" />
          <Loader2 size={22} className="animate-spin text-sky-300" />
        </div>
        <p className="text-[11px] font-medium text-slate-400">Menyiapkan ruang kerja 3D...</p>
      </div>
    ),
  },
)

const CAPACITY = SEATS.length

type Toast = { message: string; tone: 'info' | 'success' | 'warning' }

export function OfficeApp() {
  const { state, source } = useOfficeStore()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [hireOpen, setHireOpen] = useState(false)
  const [resetToken, setResetToken] = useState(0)
  const [toast, setToast] = useState<Toast | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [providers, setProviders] = useState<{ gemini: boolean; deepseek: boolean } | null>(
    null,
  )

  const refreshProviders = useCallback(async () => {
    try {
      const response = await fetch('/api/office/providers', { cache: 'no-store' })
      const data = (await response.json()) as { gemini?: boolean; deepseek?: boolean }
      setProviders({
        gemini: Boolean(data.gemini),
        deepseek: Boolean(data.deepseek),
      })
    } catch {
      setProviders({ gemini: false, deepseek: false })
    }
  }, [])

  useEffect(() => {
    void refreshProviders()
  }, [refreshProviders])

  const employees = state.employees
  const selectedEmployee = useMemo(
    () => employees.find((employee) => employee.sessionId === selectedId) ?? null,
    [employees, selectedId],
  )
  const selectedMessages = selectedEmployee
    ? state.messages[selectedEmployee.sessionId] ?? []
    : []
  const emptyCount = CAPACITY - employees.length

  useEffect(() => {
    if (selectedId && !employees.some((employee) => employee.sessionId === selectedId)) {
      setSelectedId(null)
    }
  }, [employees, selectedId])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (settingsOpen) {
        setSettingsOpen(false)
      } else if (selectedId) {
        setSelectedId(null)
      } else if (hireOpen) {
        setHireOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hireOpen, selectedId, settingsOpen])

  const notify = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    setToast({ message, tone })
  }, [])

  const handleHire = useCallback(
    (input: HireInput): HireResult => {
      const result = source.hire(input)
      if (result.ok && result.sessionId) {
        setSelectedId(result.sessionId)
        setHireOpen(false)
        const employee = source
          .getSnapshot()
          .employees.find((item) => item.sessionId === result.sessionId)
        notify(
          employee
            ? `${employee.name} berjalan ke ${employee.seatId.replace('seat-', 'slot ')}.`
            : 'Karyawan baru sedang menuju tempat duduk.',
          'success',
        )
      }
      return result
    },
    [notify, source],
  )

  const handleReset = useCallback(() => {
    if (employees.length > 0 && !window.confirm('Reset semua karyawan dan percakapan?')) {
      return
    }
    source.reset()
    setSelectedId(null)
    setHireOpen(false)
    notify('Kantor sudah direset.', 'info')
  }, [employees.length, notify, source])

  const handleSettingsSaved = useCallback(() => {
    void refreshProviders()
    notify('Pengaturan API key diperbarui.', 'success')
  }, [notify, refreshProviders])

  const handleEndSession = useCallback(
    (sessionId: string) => {
      const employee = employees.find((item) => item.sessionId === sessionId)
      source.endSession(sessionId)
      notify(employee ? `${employee.name} sedang keluar dari kantor.` : 'Sesi diakhiri.', 'warning')
    },
    [employees, notify, source],
  )

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#05080c] text-slate-100">
      <div className="absolute inset-0">
        <OfficeScene
          employees={employees}
          selectedId={selectedId}
          showSeatMarkers={hireOpen}
          onSelect={setSelectedId}
          resetToken={resetToken}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_50%_0%,transparent_35%,rgba(3,6,10,0.55)_100%)]" />
      <div className="grain pointer-events-none absolute inset-0 z-[6]" />

      <TopBar
        employees={employees}
        capacity={CAPACITY}
        geminiLive={providers?.gemini ?? false}
        deepseekLive={providers?.deepseek ?? false}
        onReset={handleReset}
        onResetCamera={() => setResetToken((value) => value + 1)}
        onOpenSettings={() => {
          setSettingsOpen(true)
          setSelectedId(null)
        }}
        onOpenHire={() => {
          setHireOpen(true)
          setSelectedId(null)
        }}
      />

      <HirePanel
        open={hireOpen}
        onClose={() => setHireOpen(false)}
        emptyCount={emptyCount}
        onHire={handleHire}
        providers={providers}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {state.hydrated && employees.length === 0 && !hireOpen && (
        <EmptyState
          hasProvider={Boolean(providers?.gemini || providers?.deepseek)}
          onOpenHire={() => setHireOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      <StatusLegend />

      <EmployeeDrawer
        employee={selectedEmployee}
        messages={selectedMessages}
        onClose={() => setSelectedId(null)}
        onSendMessage={(sessionId, text) => source.sendMessage(sessionId, text)}
        onResolveApproval={(sessionId, approved) => source.resolveApproval(sessionId, approved)}
        onEndSession={handleEndSession}
      />

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={handleSettingsSaved}
      />

      {!selectedEmployee && employees.length > 0 && (
        <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[10px] text-slate-400 backdrop-blur md:flex">
          <MousePointerClick size={12} />
          Klik avatar untuk membuka detail
        </div>
      )}

      {toast && (
        <div
          className="absolute left-1/2 top-[88px] z-50 -translate-x-1/2 animate-float-in rounded-full border px-3.5 py-2 text-[11px] font-medium shadow-2xl backdrop-blur"
          style={{
            borderColor:
              toast.tone === 'success'
                ? 'rgba(52, 211, 153, 0.32)'
                : toast.tone === 'warning'
                  ? 'rgba(251, 191, 36, 0.32)'
                  : 'rgba(151, 173, 197, 0.24)',
            backgroundColor:
              toast.tone === 'success'
                ? 'rgba(6, 30, 22, 0.92)'
                : toast.tone === 'warning'
                  ? 'rgba(35, 27, 7, 0.92)'
                  : 'rgba(8, 14, 20, 0.92)',
            color:
              toast.tone === 'success'
                ? '#a7f3d0'
                : toast.tone === 'warning'
                  ? '#fde68a'
                  : '#cbd5e1',
          }}
        >
          {toast.message}
        </div>
      )}
    </main>
  )
}
