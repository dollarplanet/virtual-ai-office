'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { Loader2, MousePointerClick, X } from 'lucide-react'
import {
  registerDynamicModels,
  type ModelOption,
} from '@/office/models'
import { buildEmployeeViews } from '@/office/selectors'
import { useOfficeStore } from '@/office/use-office-store'
import { SEATS } from '@/office/seat-layout'
import type { ScreenSource } from '@/office/screen'
import {
  DEFAULT_WALL_THEME_ID,
  isWallThemeId,
  type WallThemeId,
} from '@/office/wall-themes'
import type {
  HireInput,
  HireResult,
  TaskActionResult,
  TaskInput,
} from '@/office/types'
import { EmployeeDrawer } from './hud/EmployeeDrawer'
import { EmptyState } from './hud/EmptyState'
import { HirePanel } from './hud/HirePanel'
import { ScreenDialog } from './hud/ScreenDialog'
import { SettingsPanel } from './hud/SettingsPanel'
import { StaffPanel } from './hud/StaffPanel'
import { StatusLegend } from './hud/StatusLegend'
import { TaskBoard } from './hud/TaskBoard'
import { TaskDrawer } from './hud/TaskDrawer'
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
type SidebarTab = 'staff' | 'tasks' | null

export function OfficeApp() {
  const { state, source } = useOfficeStore()
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>(null)
  const [hireOpen, setHireOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [screenOpen, setScreenOpen] = useState(false)
  const [screenSource, setScreenSource] = useState<ScreenSource>({ mode: 'tasks' })
  const [resetToken, setResetToken] = useState(0)
  const [toast, setToast] = useState<Toast | null>(null)
  const [providers, setProviders] = useState<{ gemini: boolean; deepseek: boolean } | null>(
    null,
  )
  const [wallTheme, setWallTheme] = useState<WallThemeId>(DEFAULT_WALL_THEME_ID)
  const [geminiModels, setGeminiModels] = useState<ModelOption[] | null>(null)
  const [modelsLoading, setModelsLoading] = useState(false)
  const [modelsError, setModelsError] = useState<string | null>(null)

  const employees = state.employees ?? []
  const tasks = state.tasks ?? []
  const employeeViews = useMemo(() => buildEmployeeViews(employees, tasks), [employees, tasks])
  const activeSeats = employeeViews.length
  const sprintTasks = useMemo(
    () =>
      tasks
        .filter((task) =>
          ['entering', 'running', 'review'].includes(task.status),
        )
        .map((task) => ({
          id: task.id,
          title: task.title,
          instruction: task.instruction,
          skillType: task.skillType,
          status: task.status,
          progress: task.progress,
          employeeName: employees.find(
            (employee) => employee.id === task.assignedEmployeeId,
          )?.name,
        })),
    [employees, tasks],
  )
  const queuedTaskCount = tasks.filter((task) =>
    ['assigned', 'waiting_seat'].includes(task.status),
  ).length
  const openTaskCount = tasks.filter(
    (task) => !['done', 'error', 'cancelled'].includes(task.status),
  ).length
  const selectedEmployee =
    employees.find((employee) => employee.id === selectedEmployeeId) ?? null
  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null

  const refreshProviders = useCallback(async () => {
    try {
      const response = await fetch('/api/office/providers', { cache: 'no-store' })
      const data = (await response.json()) as {
        gemini?: boolean
        deepseek?: boolean
        wallTheme?: unknown
      }
      setProviders({
        gemini: Boolean(data.gemini),
        deepseek: Boolean(data.deepseek),
      })
      if (isWallThemeId(data.wallTheme)) {
        setWallTheme(data.wallTheme)
      }
    } catch {
      setProviders({ gemini: false, deepseek: false })
    }
  }, [])

  const refreshGeminiModels = useCallback(async () => {
    setModelsLoading(true)
    try {
      const response = await fetch('/api/office/models', { cache: 'no-store' })
      const data = (await response.json()) as {
        ok?: boolean
        models?: ModelOption[]
        message?: string
      }
      if (!response.ok || !data.ok) {
        throw new Error(data.message || 'Gagal memuat daftar model Gemini.')
      }
      const models = Array.isArray(data.models) ? data.models : []
      setGeminiModels(models)
      registerDynamicModels(models)
      setModelsError(null)
    } catch (error) {
      setGeminiModels(null)
      registerDynamicModels([])
      setModelsError(
        error instanceof Error ? error.message : 'Gagal memuat daftar model Gemini.',
      )
    } finally {
      setModelsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshProviders()
  }, [refreshProviders])

  useEffect(() => {
    if (providers?.gemini) {
      void refreshGeminiModels()
    } else {
      setGeminiModels(null)
      setModelsError(null)
      setModelsLoading(false)
      registerDynamicModels([])
    }
  }, [providers?.gemini, refreshGeminiModels])

  useEffect(() => {
    if (selectedEmployeeId && !employees.some((employee) => employee.id === selectedEmployeeId)) {
      setSelectedEmployeeId(null)
    }
    if (selectedTaskId && !tasks.some((task) => task.id === selectedTaskId)) {
      setSelectedTaskId(null)
    }
  }, [employees, selectedEmployeeId, selectedTaskId, tasks])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  useEffect(() => {
    if (!state.hydrated) return
    if (employees.length === 0 && tasks.length === 0) return
    if (sidebarTab || selectedEmployee || selectedTask || hireOpen || settingsOpen) return
    setSidebarTab(tasks.length > 0 ? 'tasks' : 'staff')
    // Hanya saat hydrate pertama; jangan buka ulang setelah user menutup panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.hydrated])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (screenOpen) {
        setScreenOpen(false)
      } else if (settingsOpen) {
        setSettingsOpen(false)
      } else if (hireOpen) {
        setHireOpen(false)
      } else if (selectedTaskId) {
        setSelectedTaskId(null)
      } else if (selectedEmployeeId) {
        setSelectedEmployeeId(null)
      } else if (sidebarTab) {
        setSidebarTab(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hireOpen, screenOpen, selectedEmployeeId, selectedTaskId, settingsOpen, sidebarTab])

  const notify = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    setToast({ message, tone })
  }, [])

  const handleHire = useCallback(
    (input: HireInput): HireResult => {
      const result = source.hire(input)
      if (result.ok && result.employeeId) {
        source.flushPersistence()
        setHireOpen(false)
        setSidebarTab('staff')
        setSelectedEmployeeId(result.employeeId)
        setSelectedTaskId(null)
        notify('Karyawan baru berhasil direkrut.', 'success')
      }
      return result
    },
    [notify, source],
  )

  const handleCreateTask = useCallback(
    (input: TaskInput): TaskActionResult => {
      const result = source.createTask(input)
      if (result.ok) {
        source.flushPersistence()
        notify('Task ditambahkan ke backlog.', 'success')
      }
      return result
    },
    [notify, source],
  )

  const handleAssign = useCallback(
    (taskId: string, employeeId: string): TaskActionResult => {
      const result = source.assignTask(taskId, employeeId)
      if (result.ok) {
        source.flushPersistence()
        notify('Task di-assign ke karyawan.', 'success')
      }
      return result
    },
    [notify, source],
  )

  const handleFire = useCallback(
    (employeeId: string) => {
      const employee = employees.find((item) => item.id === employeeId)
      if (!employee) return
      if (!window.confirm(`Pecat ${employee.name}? Task antriannya akan kembali ke backlog.`)) {
        return
      }
      source.fireEmployee(employeeId)
      source.flushPersistence()
      setSelectedEmployeeId(null)
      notify(`${employee.name} sudah dipecat.`, 'warning')
    },
    [employees, notify, source],
  )

  const handleUpdateSkill = useCallback(
    (
      employeeId: string,
      input: { skillName: string; skillInstructions: string },
    ): TaskActionResult => {
      const result = source.updateEmployeeSkill(employeeId, input)
      if (result.ok) {
        source.flushPersistence()
        notify('Skill karyawan diperbarui.', 'success')
      }
      return result
    },
    [notify, source],
  )

  const handleMoveSeat = useCallback(
    (employeeId: string, seatId: string): TaskActionResult => {
      const result = source.moveEmployeeToSeat(employeeId, seatId)
      if (result.ok) {
        source.flushPersistence()
        notify('Karyawan dipindah ke bangku baru.', 'success')
      }
      return result
    },
    [notify, source],
  )

  const handleUpdateModel = useCallback(
    (employeeId: string, modelId: string): TaskActionResult => {
      const result = source.updateEmployeeModel(employeeId, modelId)
      if (result.ok) {
        source.flushPersistence()
        notify('Model karyawan diperbarui.', 'success')
      }
      return result
    },
    [notify, source],
  )

  const handleSettingsSaved = useCallback(() => {
    void refreshProviders()
    void refreshGeminiModels()
    notify('Pengaturan diperbarui.', 'success')
  }, [notify, refreshGeminiModels, refreshProviders])

  const openStaff = useCallback(() => {
    setSidebarTab('staff')
    setSelectedTaskId(null)
  }, [])

  const openTasks = useCallback(() => {
    setSidebarTab('tasks')
    setSelectedEmployeeId(null)
  }, [])

  const showEmpty =
    state.hydrated &&
    employees.length === 0 &&
    tasks.length === 0 &&
    !sidebarTab &&
    !hireOpen &&
    !settingsOpen &&
    !screenOpen &&
    !selectedEmployee &&
    !selectedTask

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#05080c] text-slate-100">
      <div className="absolute inset-0">
        <OfficeScene
          employees={employeeViews}
          sprintTasks={sprintTasks}
          wallTheme={wallTheme}
          screenSource={screenSource}
          selectedId={selectedEmployeeId}
          showSeatMarkers={sidebarTab === 'staff'}
          onSelect={(employeeId) => {
            setSelectedEmployeeId(employeeId)
            setSelectedTaskId(null)
          }}
          onOpenScreen={() => setScreenOpen(true)}
          resetToken={resetToken}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-[5] bg-[radial-gradient(ellipse_at_50%_0%,transparent_35%,rgba(3,6,10,0.55)_100%)]" />
      <div className="grain pointer-events-none absolute inset-0 z-[6]" />

      <TopBar
        employeesCount={employees.length}
        activeSeats={activeSeats}
        capacity={CAPACITY}
        openTasks={openTaskCount}
        queuedTasks={queuedTaskCount}
        geminiLive={providers?.gemini ?? false}
        deepseekLive={providers?.deepseek ?? false}
        onOpenStaff={openStaff}
        onOpenTasks={openTasks}
        onOpenScreen={() => setScreenOpen(true)}
        onOpenHire={() => setHireOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onResetCamera={() => setResetToken((value) => value + 1)}
      />

      {sidebarTab && (
        <div className="glass-panel grain absolute bottom-4 left-4 top-[88px] z-30 flex w-[370px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl animate-float-in">
          <div className="flex items-center gap-1.5 border-b border-white/10 p-2">
            <button
              type="button"
              onClick={() => {
                setSidebarTab('staff')
                setSelectedTaskId(null)
              }}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[10.5px] font-semibold ${
                sidebarTab === 'staff'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Karyawan
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarTab('tasks')
                setSelectedEmployeeId(null)
              }}
              className={`flex-1 rounded-lg px-2 py-1.5 text-[10.5px] font-semibold ${
                sidebarTab === 'tasks'
                  ? 'bg-white/10 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Task
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab(null)}
              className="btn-ghost size-7 px-0"
              aria-label="Tutup panel"
            >
              <X size={12} />
            </button>
          </div>

          {sidebarTab === 'staff' ? (
            <StaffPanel
              employees={employees}
              tasks={tasks}
              onHire={() => setHireOpen(true)}
              onSelect={(employeeId) => {
                setSelectedEmployeeId(employeeId)
                setSelectedTaskId(null)
              }}
              onFire={handleFire}
            />
          ) : (
            <TaskBoard
              tasks={tasks}
              employees={employees}
              onCreateTask={handleCreateTask}
              onAssign={handleAssign}
              onOpenTask={(taskId) => {
                setSelectedTaskId(taskId)
                setSelectedEmployeeId(null)
              }}
            />
          )}
        </div>
      )}

      {showEmpty && (
        <EmptyState
          hasProvider={Boolean(providers?.gemini || providers?.deepseek)}
          onOpenHire={() => setHireOpen(true)}
          onOpenTasks={openTasks}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      <StatusLegend />

      <EmployeeDrawer
        employee={selectedEmployee}
        tasks={tasks}
        onClose={() => setSelectedEmployeeId(null)}
        onSelectTask={(taskId) => {
          setSelectedTaskId(taskId)
          setSelectedEmployeeId(null)
        }}
        onAssign={handleAssign}
        onFire={handleFire}
        onUpdateSkill={handleUpdateSkill}
        onUpdateModel={handleUpdateModel}
        onMoveSeat={handleMoveSeat}
        providers={providers}
        geminiModels={geminiModels}
      />

      <TaskDrawer
        task={selectedTask}
        employees={employees}
        onClose={() => setSelectedTaskId(null)}
        onAssign={handleAssign}
        onUnassign={(taskId) => {
          source.unassignTask(taskId)
          source.flushPersistence()
          notify('Task dilepas ke backlog.', 'info')
        }}
        onCancel={(taskId) => {
          source.cancelTask(taskId)
          source.flushPersistence()
          notify('Task dibatalkan.', 'warning')
        }}
        onRetry={(taskId) => {
          source.retryTask(taskId)
          source.flushPersistence()
          notify('Task di-retry.', 'info')
        }}
        onApprove={(taskId) => {
          const result = source.approveTask(taskId)
          if (result.ok) source.flushPersistence()
          notify(
            result.ok ? 'Hasil disetujui (ACC).' : result.reason ?? 'Gagal menyetujui task.',
            result.ok ? 'success' : 'warning',
          )
          return result
        }}
        onRequestRevision={(taskId, note, attachments) => {
          const result = source.requestRevision(taskId, note, attachments)
          if (result.ok) {
            source.flushPersistence()
            notify('Permintaan revisi dikirim ke karyawan.', 'info')
          }
          return result
        }}
        onSelectEmployee={(employeeId) => {
          setSelectedEmployeeId(employeeId)
          setSelectedTaskId(null)
        }}
      />

      <HirePanel
        open={hireOpen}
        onClose={() => setHireOpen(false)}
        onHire={handleHire}
        providers={providers}
        geminiModels={geminiModels}
        modelsLoading={modelsLoading}
        modelsError={modelsError}
        onOpenSettings={() => {
          setHireOpen(false)
          setSettingsOpen(true)
        }}
      />

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={handleSettingsSaved}
        wallTheme={wallTheme}
      />

      <ScreenDialog
        open={screenOpen}
        current={screenSource}
        onClose={() => setScreenOpen(false)}
        onApply={setScreenSource}
      />

      {!selectedEmployee && !selectedTask && employeeViews.length > 0 && (
        <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden items-center gap-1.5 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[10px] text-slate-400 backdrop-blur md:flex">
          <MousePointerClick size={12} />
          Klik avatar untuk detail karyawan
        </div>
      )}

      {!state.hydrated && (
        <div className="absolute inset-0 z-[70] flex items-center justify-center bg-[#05080c]/85 backdrop-blur-sm">
          <div className="glass-panel flex items-center gap-3 rounded-2xl px-4 py-3 text-[11px] text-slate-300">
            <Loader2 size={16} className="animate-spin text-sky-300" />
            Memuat data kantor dari MongoDB...
          </div>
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
