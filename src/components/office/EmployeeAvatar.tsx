'use client'

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Html, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STATUS_META } from '@/office/task-meta'
import { BEANBAG_SIT_OFFSET, ROOM } from '@/office/seat-layout'
import type { AppearanceProfile, Seat, VirtualEmployee } from '@/office/types'
import { StatusCard } from './StatusCard'

const PANTS = '#46505d'
const SHOES = '#222a33'

function Arm({
  side,
  skin,
  sleeve,
  active,
  sit,
  workingReach = -0.55,
}: {
  side: 'left' | 'right'
  skin: string
  sleeve: string
  active: boolean
  sit: RefObject<number>
  workingReach?: number
}) {
  const arm = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!arm.current) return
    const reach = active ? workingReach : -0.1
    const sway = active
      ? Math.sin(state.clock.elapsedTime * 4 + (side === 'left' ? 0 : 1.4)) * 0.05
      : 0
    arm.current.rotation.x =
      THREE.MathUtils.lerp(reach, -0.08, 1 - (sit.current ?? 0)) + sway
    arm.current.rotation.z = side === 'left' ? 0.16 : -0.16
  })

  return (
    <group
      ref={arm}
      position={[side === 'left' ? -0.25 : 0.25, 0.46, 0]}
      rotation={[0, 0, side === 'left' ? 0.16 : -0.16]}
    >
      <mesh position={[0, -0.16, 0]} castShadow>
        <capsuleGeometry args={[0.06, 0.24, 6, 10]} />
        <meshStandardMaterial color={sleeve} roughness={0.46} metalness={0.03} />
      </mesh>
      <mesh position={[0, -0.33, 0]} castShadow>
        <sphereGeometry args={[0.065, 14, 12]} />
        <meshStandardMaterial color={skin} roughness={0.56} />
      </mesh>
    </group>
  )
}

function RoundHead({
  appearance,
  seatType,
  sit,
}: {
  appearance: AppearanceProfile
  seatType: Seat['type']
  sit: RefObject<number>
}) {
  const isFemale = appearance.gender === 'female'
  const tilt = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (!tilt.current) return
    const target =
      (seatType === 'sofa' || seatType === 'beanbag' ? 0.36 : 0) * (sit.current ?? 0)
    tilt.current.rotation.x = THREE.MathUtils.lerp(
      tilt.current.rotation.x,
      target,
      1 - Math.exp(-delta * 5),
    )
  })

  return (
    <group position={[0, 0.84, 0]}>
      <mesh position={[0, -0.2, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.075, 0.1, 16]} />
        <meshStandardMaterial color={appearance.skin} roughness={0.56} />
      </mesh>

      <group ref={tilt}>
        <mesh scale={[1, 1.03, 1]} castShadow>
          <sphereGeometry args={[0.25, 28, 22]} />
          <meshStandardMaterial color={appearance.skin} roughness={0.5} metalness={0.02} />
        </mesh>

        {[-0.245, 0.245].map((x) => (
          <mesh key={x} position={[x, 0, 0.01]} scale={[0.55, 1, 0.75]} castShadow>
            <sphereGeometry args={[0.045, 12, 10]} />
            <meshStandardMaterial color={appearance.skin} roughness={0.52} />
          </mesh>
        ))}

        {[-0.075, 0.075].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.025, 0.242]}>
              <sphereGeometry args={[0.019, 10, 8]} />
              <meshBasicMaterial color="#1b1410" />
            </mesh>
            <mesh position={[x, 0.083, 0.24]} rotation={[0, 0, x < 0 ? 0.13 : -0.13]}>
              <boxGeometry args={[0.05, 0.011, 0.008]} />
              <meshBasicMaterial color="#2f2119" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.045, 0.243]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.075, 0.011, 6, 18, Math.PI]} />
          <meshBasicMaterial color="#5a352d" />
        </mesh>

        <mesh
          position={[0, 0.06, -0.02]}
          rotation={[-0.22, 0, 0]}
          scale={[1.04, 0.95, 1.04]}
          castShadow
        >
          <sphereGeometry args={[0.26, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={appearance.hair} roughness={0.46} metalness={0.03} />
        </mesh>

        <mesh
          position={[0.02, 0.17, 0.13]}
          rotation={[0.1, 0, -0.26]}
          scale={[1.25, 0.45, 0.52]}
          castShadow
        >
          <sphereGeometry args={[0.17, 18, 14]} />
          <meshStandardMaterial color={appearance.hair} roughness={0.46} metalness={0.03} />
        </mesh>

        {isFemale && (
          <>
            <mesh position={[0, -0.08, -0.16]} scale={[1, 1.25, 0.72]} castShadow>
              <sphereGeometry args={[0.18, 20, 16]} />
              <meshStandardMaterial color={appearance.hair} roughness={0.46} metalness={0.03} />
            </mesh>
            <mesh position={[0.05, -0.16, -0.24]} castShadow>
              <sphereGeometry args={[0.05, 12, 10]} />
              <meshStandardMaterial color={appearance.hair} roughness={0.5} />
            </mesh>
            <mesh position={[0.085, -0.31, -0.22]} rotation={[0.22, 0, 0.16]} castShadow>
              <capsuleGeometry args={[0.065, 0.26, 8, 12]} />
              <meshStandardMaterial color={appearance.hair} roughness={0.46} metalness={0.03} />
            </mesh>
            <mesh position={[0.105, -0.48, -0.19]} rotation={[0.16, 0, 0.2]} castShadow>
              <capsuleGeometry args={[0.045, 0.16, 6, 10]} />
              <meshStandardMaterial color={appearance.hair} roughness={0.46} metalness={0.03} />
            </mesh>
          </>
        )}
      </group>
    </group>
  )
}

export function EmployeeAvatar({
  employee,
  seat,
  selected,
  onSelect,
}: {
  employee: VirtualEmployee
  seat: Seat
  selected: boolean
  onSelect: (sessionId: string) => void
}) {
  const root = useRef<THREE.Group>(null)
  const hips = useRef<THREE.Group>(null)
  const legLeft = useRef<THREE.Group>(null)
  const legRight = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)
  const [mounted, setMounted] = useState(false)
  useCursor(hovered)

  useEffect(() => {
    setMounted(true)
  }, [])

  const status = STATUS_META[employee.status]
  const isWorking = ['thinking', 'using_tool', 'generating'].includes(employee.status)
  const appearance = employee.appearance
  const phase = useMemo(() => (employee.name.length * 13) % 10, [employee.name])
  const labelLift = Number(seat.id.split('-')[1] ?? 0) % 2 === 0 ? 0 : 0.2

  const seatVec = useMemo(() => {
    const forward = seat.type === 'beanbag' ? BEANBAG_SIT_OFFSET : 0
    return new THREE.Vector3(
      seat.position[0] + Math.sin(seat.rotation) * forward,
      0,
      seat.position[2] + Math.cos(seat.rotation) * forward,
    )
  }, [seat.position, seat.rotation, seat.type])
  const doorVec = useMemo(() => new THREE.Vector3(...ROOM.door), [])
  const position = useRef(
    new THREE.Vector3(
      ...(employee.status === 'entering'
        ? ROOM.door
        : ([seatVec.x, 0, seatVec.z] as [number, number, number])),
    ),
  )
  const sit = useRef(
    employee.status === 'entering' || employee.status === 'left' ? 0 : 1,
  )
  const rotation = useRef(employee.status === 'left' ? 0 : seat.rotation)

  useFrame((state, delta) => {
    const target = employee.status === 'left' ? doorVec : seatVec
    const distance = position.current.distanceTo(target)
    const speed =
      employee.status === 'entering' ? 2.4 : employee.status === 'left' ? 2.7 : 6
    position.current.lerp(target, 1 - Math.exp(-delta * speed))

    if (root.current) {
      root.current.position.x = position.current.x
      root.current.position.z = position.current.z
      const targetRotation = employee.status === 'left' ? 0 : seat.rotation
      rotation.current = THREE.MathUtils.lerp(
        rotation.current,
        targetRotation,
        1 - Math.exp(-delta * 7),
      )
      root.current.rotation.y = rotation.current
    }

    const moving = distance > 0.06
    const sitTarget = moving ? 0 : 1
    sit.current = THREE.MathUtils.lerp(sit.current, sitTarget, 1 - Math.exp(-delta * 5.5))

    const working =
      !moving && ['thinking', 'using_tool', 'generating'].includes(employee.status)
    const bob = working ? Math.sin(state.clock.elapsedTime * 3.2 + phase) * 0.012 : 0
    const hipHeight = THREE.MathUtils.lerp(0.78, seat.seatHeight + 0.05, sit.current) + bob

    if (hips.current) hips.current.position.y = hipHeight

    const walk = moving ? Math.sin(state.clock.elapsedTime * 8 + phase) * 0.4 : 0
    if (legLeft.current) legLeft.current.rotation.x = (sit.current * -Math.PI) / 2 + walk
    if (legRight.current) legRight.current.rotation.x = (sit.current * -Math.PI) / 2 - walk

    if (ring.current) {
      const material = ring.current.material as THREE.MeshBasicMaterial
      material.opacity =
        (selected ? 0.85 : 0.42) + Math.sin(state.clock.elapsedTime * 2.4 + phase) * 0.1
      ring.current.scale.setScalar(
        1 + Math.sin(state.clock.elapsedTime * 2.4 + phase) * 0.035,
      )
    }
  })

  return (
    <>
      <mesh
        ref={ring}
        position={[seatVec.x, 0.016, seatVec.z]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.3, 0.38, 40]} />
        <meshBasicMaterial
          color={status.color}
          transparent
          opacity={0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <group
        ref={root}
        position={[
          employee.status === 'entering' ? ROOM.door[0] : seatVec.x,
          0,
          employee.status === 'entering' ? ROOM.door[2] : seatVec.z,
        ]}
        rotation={[0, employee.status === 'left' ? 0 : seat.rotation, 0]}
        onClick={(event) => {
          event.stopPropagation()
          onSelect(employee.sessionId)
        }}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <group ref={hips} position={[0, 0.9, 0]}>
          <mesh position={[0, 0, 0]} scale={[1, 0.7, 1]} castShadow>
            <sphereGeometry args={[0.2, 18, 14]} />
            <meshStandardMaterial color={PANTS} roughness={0.6} />
          </mesh>

          <group ref={legLeft} position={[-0.105, 0, 0]}>
            <mesh position={[0, -0.34, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.54, 8, 12]} />
              <meshStandardMaterial color={PANTS} roughness={0.56} />
            </mesh>
            <mesh position={[0, -0.66, 0.045]} scale={[1.2, 0.65, 1.8]} castShadow>
              <sphereGeometry args={[0.075, 14, 10]} />
              <meshStandardMaterial color={SHOES} roughness={0.5} />
            </mesh>
          </group>
          <group ref={legRight} position={[0.105, 0, 0]}>
            <mesh position={[0, -0.34, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.54, 8, 12]} />
              <meshStandardMaterial color={PANTS} roughness={0.56} />
            </mesh>
            <mesh position={[0, -0.66, 0.045]} scale={[1.2, 0.65, 1.8]} castShadow>
              <sphereGeometry args={[0.075, 14, 10]} />
              <meshStandardMaterial color={SHOES} roughness={0.5} />
            </mesh>
          </group>

          <mesh position={[0, 0.29, 0]} scale={[1.16, 1, 0.68]} castShadow>
            <capsuleGeometry args={[0.21, 0.2, 10, 18]} />
            <meshStandardMaterial
              color={appearance.shirt}
              roughness={0.44}
              metalness={0.03}
            />
          </mesh>

          <Arm
            side="left"
            skin={appearance.skin}
            sleeve={appearance.shirt}
            active={isWorking}
            sit={sit}
            workingReach={seat.type === 'beanbag' ? -0.95 : -0.55}
          />
          <Arm
            side="right"
            skin={appearance.skin}
            sleeve={appearance.shirt}
            active={isWorking}
            sit={sit}
            workingReach={seat.type === 'beanbag' ? -0.95 : -0.55}
          />

          <RoundHead appearance={appearance} seatType={seat.type} sit={sit} />

          {mounted && (
            <Html
              position={[0, 1.38 + labelLift, 0]}
              center
              distanceFactor={10}
              zIndexRange={[30, 0]}
              style={{ pointerEvents: 'auto' }}
            >
              <StatusCard
                employee={employee}
                selected={selected}
                onSelect={onSelect}
              />
            </Html>
          )}
        </group>
      </group>
    </>
  )
}
