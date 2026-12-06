'use client'

import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { BENCHES, DESKS, ROOM, SEATS, SOFAS } from '@/office/seat-layout'
import type { VirtualEmployee } from '@/office/types'
import { EmployeeAvatar } from './EmployeeAvatar'
import { BenchUnit, DeskUnit, SofaUnit } from './OfficeFurniture'
import { OfficeRoom } from './OfficeRoom'
import { SeatMarker } from './SeatMarker'

function CameraRig({ resetToken }: { resetToken: number }) {
  const controls = useRef<OrbitControlsImpl>(null)
  const camera = useThree((state) => state.camera)

  useEffect(() => {
    if (!controls.current) return
    camera.position.set(...ROOM.camera)
    controls.current.target.set(...ROOM.target)
    controls.current.update()
  }, [camera, resetToken])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={ROOM.target}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={10}
      maxDistance={34}
      minPolarAngle={0.32}
      maxPolarAngle={1.36}
    />
  )
}

function SceneContents({
  employees,
  selectedId,
  showSeatMarkers,
  onSelect,
  resetToken,
}: {
  employees: VirtualEmployee[]
  selectedId: string | null
  showSeatMarkers: boolean
  onSelect: (sessionId: string | null) => void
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
      <color attach="background" args={['#0a1119']} />
      <fog attach="fog" args={['#0a1119', 34, 62]} />

      <OfficeRoom />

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
  selectedId,
  showSeatMarkers,
  onSelect,
  resetToken,
}: {
  employees: VirtualEmployee[]
  selectedId: string | null
  showSeatMarkers: boolean
  onSelect: (sessionId: string | null) => void
  resetToken: number
}) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.8]}
      camera={{ position: ROOM.camera, fov: 48, near: 0.1, far: 100 }}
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
          selectedId={selectedId}
          showSeatMarkers={showSeatMarkers}
          onSelect={onSelect}
          resetToken={resetToken}
        />
      </Suspense>
    </Canvas>
  )
}
