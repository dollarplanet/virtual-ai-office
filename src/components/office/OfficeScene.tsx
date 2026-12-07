'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { BENCHES, BEANBAGS, DESKS, ROOM, SEATS, SOFAS } from '@/office/seat-layout'
import type { ScreenSource } from '@/office/screen'
import type { SprintTaskSummary, VirtualEmployee } from '@/office/types'
import type { WallThemeId } from '@/office/wall-themes'
import { EmployeeAvatar } from './EmployeeAvatar'
import { BeanBagUnit, BenchUnit, DeskUnit, SofaUnit } from './OfficeFurniture'
import { OfficeEnvironment } from './OfficeEnvironment'
import { OfficeRoom } from './OfficeRoom'
import { RobotVacuum } from './RobotVacuum'
import { SeatMarker } from './SeatMarker'

// Batasi geser pandangan di sekitar ruangan agar kantor tidak keluar layar.
const PAN_LIMIT_X = 2.5
const PAN_LIMIT_Z = 2.5
const PAN_LIMIT_Y_MIN = 0.1
const PAN_LIMIT_Y_MAX = 1.6
const MIN_ZOOM_DISTANCE = 14

function CameraRig({ resetToken }: { resetToken: number }) {
  const controls = useRef<OrbitControlsImpl>(null)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    if (!controls.current) return
    camera.position.set(...ROOM.camera)
    controls.current.target.set(...ROOM.target)
    controls.current.update()
  }, [camera, resetToken])

  const clampPan = useCallback(() => {
    const control = controls.current
    if (!control) return

    const target = control.target
    const nextX = THREE.MathUtils.clamp(target.x, -PAN_LIMIT_X, PAN_LIMIT_X)
    const nextY = THREE.MathUtils.clamp(target.y, PAN_LIMIT_Y_MIN, PAN_LIMIT_Y_MAX)
    const nextZ = THREE.MathUtils.clamp(target.z, -PAN_LIMIT_Z, PAN_LIMIT_Z)
    const dx = nextX - target.x
    const dy = nextY - target.y
    const dz = nextZ - target.z

    if (
      Math.abs(dx) < 0.0001 &&
      Math.abs(dy) < 0.0001 &&
      Math.abs(dz) < 0.0001
    ) {
      return
    }

    // Geser kamera bersama target agar sudut pandang tidak berubah, hanya
    // posisi pandangnya yang dibatasi di sekitar ruangan.
    target.set(nextX, nextY, nextZ)
    camera.position.x += dx
    camera.position.y += dy
    camera.position.z += dz
  }, [camera])

  useEffect(() => {
    const control = controls.current
    if (!control) return
    control.addEventListener('change', clampPan)
    return () => control.removeEventListener('change', clampPan)
  }, [clampPan])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={ROOM.target}
      enableRotate={false}
      enablePan
      enableZoom
      screenSpacePanning
      panSpeed={0.75}
      zoomSpeed={0.85}
      minDistance={MIN_ZOOM_DISTANCE}
      maxDistance={50}
      enableDamping
      dampingFactor={0.08}
      mouseButtons={{
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      }}
      touches={{
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_PAN,
      }}
    />
  )
}

function SceneContents({
  employees,
  sprintTasks,
  wallTheme,
  screenSource,
  selectedId,
  showSeatMarkers,
  onSelect,
  onOpenScreen,
  resetToken,
}: {
  employees: VirtualEmployee[]
  sprintTasks: SprintTaskSummary[]
  wallTheme: WallThemeId
  screenSource: ScreenSource
  selectedId: string | null
  showSeatMarkers: boolean
  onSelect: (sessionId: string | null) => void
  onOpenScreen: () => void
  resetToken: number
}) {
  const occupied = useMemo(
    () => new Map(employees.map((employee) => [employee.seatId, employee])),
    [employees],
  )
  const taskBySeat = useMemo(
    () => new Map(employees.map((employee) => [employee.seatId, employee.taskType])),
    [employees],
  )
  const emptySeats = useMemo(
    () => SEATS.filter((seat) => !occupied.has(seat.id)),
    [occupied],
  )

  return (
    <>
      <OfficeEnvironment />
      <OfficeRoom
        sprintTasks={sprintTasks}
        wallTheme={wallTheme}
        screenSource={screenSource}
        onOpenScreen={onOpenScreen}
      />

      {DESKS.map((spec) => {
        const employee = occupied.get(spec.seatId)
        return (
          <DeskUnit
            key={spec.id}
            spec={spec}
            taskType={employee?.taskType}
            occupied={Boolean(employee)}
          />
        )
      })}

      {BENCHES.map((spec) => (
        <BenchUnit key={spec.id} spec={spec} taskBySeat={taskBySeat} />
      ))}

      {SOFAS.map((spec) => (
        <SofaUnit key={spec.id} spec={spec} taskBySeat={taskBySeat} />
      ))}

      {BEANBAGS.map((spec) => (
        <BeanBagUnit
          key={spec.id}
          spec={spec}
          taskType={taskBySeat.get(spec.seatId)}
        />
      ))}

      <RobotVacuum />

      {emptySeats.map((seat) => (
        <SeatMarker key={seat.id} seat={seat} active={showSeatMarkers} />
      ))}

      {employees.map((employee) => {
        const seat = SEATS.find((item) => item.id === employee.seatId)
        if (!seat) return null
        return (
          <EmployeeAvatar
            key={employee.sessionId}
            employee={employee}
            seat={seat}
            selected={selectedId === employee.sessionId}
            onSelect={onSelect}
          />
        )
      })}

      <CameraRig resetToken={resetToken} />
    </>
  )
}

export function OfficeScene({
  employees,
  sprintTasks,
  wallTheme,
  screenSource,
  selectedId,
  showSeatMarkers,
  onSelect,
  onOpenScreen,
  resetToken,
}: {
  employees: VirtualEmployee[]
  sprintTasks: SprintTaskSummary[]
  wallTheme: WallThemeId
  screenSource: ScreenSource
  selectedId: string | null
  showSeatMarkers: boolean
  onSelect: (sessionId: string | null) => void
  onOpenScreen: () => void
  resetToken: number
}) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.8]}
      camera={{ position: ROOM.camera, fov: 32, near: 0.1, far: 180 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.18
      }}
      onPointerMissed={() => onSelect(null)}
      className="touch-none"
    >
      <Suspense fallback={null}>
        <SceneContents
          employees={employees}
          sprintTasks={sprintTasks}
          wallTheme={wallTheme}
          screenSource={screenSource}
          selectedId={selectedId}
          showSeatMarkers={showSeatMarkers}
          onSelect={onSelect}
          onOpenScreen={onOpenScreen}
          resetToken={resetToken}
        />
      </Suspense>
    </Canvas>
  )
}
