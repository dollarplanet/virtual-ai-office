'use client'

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Html, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STATUS_META, TASK_META } from '@/office/task-meta'
import { ROOM } from '@/office/seat-layout'
import type { Seat, VirtualEmployee } from '@/office/types'
import { StatusCard } from './StatusCard'

const SKIN = ['#f2c9a0', '#d9a066', '#b97a4e', '#8d5524', '#f5d7b5', '#c68642']
const HAIR = ['#1f2937', '#3b2a20', '#111827', '#4b2e1e', '#6b4f3a', '#2d1b12']
const BODY: Record<string, string> = {
  image: '#663d7a',
  video: '#7a5524',
  text: '#2d5f73',
  coding: '#236b54',
}

function hashName(name: string) {
  let value = 0
  for (let index = 0; index < name.length; index += 1) {
    value = (value * 31 + name.charCodeAt(index)) >>> 0
  }
  return value
}

function Arm({
  side,
  color,
  active,
  sit,
  workingReach = -0.55,
}: {
  side: 'left' | 'right'
  color: string
  active: boolean
  sit: RefObject<number>
  workingReach?: number
}) {
  const arm = useRef<THREE.Group>(null)
  useFrame((state) => {
    if (!arm.current) return
    const reach = active ? workingReach : -0.1
    const sway = active ? Math.sin(state.clock.elapsedTime * 4 + (side === 'left' ? 0 : 1.4)) * 0.05 : 0
    arm.current.rotation.x = THREE.MathUtils.lerp(reach, -0.08, 1 - (sit.current ?? 0)) + sway
    arm.current.rotation.z = side === 'left' ? 0.12 : -0.12
  })

  return (
    <group
      ref={arm}
      position={[side === 'left' ? -0.31 : 0.31, 0.62, 0]}
      rotation={[0, 0, side === 'left' ? 0.12 : -0.12]}
    >
      <mesh position={[0, -0.23, 0]} castShadow>
        <capsuleGeometry args={[0.055, 0.3, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.82} />
      </mesh>
      <mesh position={[0, -0.45, 0]} castShadow>
        <sphereGeometry args={[0.06, 12, 10]} />
        <meshStandardMaterial color={SKIN[1]} roughness={0.75} />
      </mesh>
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
  const task = TASK_META[employee.taskType]
  const isWorking = ['thinking', 'using_tool', 'generating'].includes(employee.status)
  const hash = useMemo(() => hashName(employee.name), [employee.name])
  const skin = employee.appearance?.skin ?? SKIN[hash % SKIN.length]
  const hair = employee.appearance?.hair ?? HAIR[(hash >> 3) % HAIR.length]
  const hairStyle = employee.appearance?.hairStyle ?? 'short'
  const bodyColor = employee.appearance?.shirt ?? BODY[employee.taskType] ?? '#334155'
  const phase = (hash % 100) / 10
  const labelLift = Number(seat.id.split('-')[1] ?? 0) % 2 === 0 ? 0 : 0.32

  const seatVec = useMemo(() => new THREE.Vector3(...seat.position), [seat.position])
  const doorVec = useMemo(() => new THREE.Vector3(...ROOM.door), [])
  const position = useRef(
    new THREE.Vector3(
      ...(employee.status === 'entering' ? ROOM.door : seat.position),
    ),
  )
  const sit = useRef(employee.status === 'entering' || employee.status === 'left' ? 0 : 1)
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
      rotation.current = THREE.MathUtils.lerp(rotation.current, targetRotation, 1 - Math.exp(-delta * 7))
      root.current.rotation.y = rotation.current
    }

    const moving = distance > 0.06
    const sitTarget = moving ? 0 : 1
    sit.current = THREE.MathUtils.lerp(sit.current, sitTarget, 1 - Math.exp(-delta * 5.5))

    const working =
      !moving &&
      ['thinking', 'using_tool', 'generating'].includes(employee.status)
    const bob = working ? Math.sin(state.clock.elapsedTime * 3.2 + phase) * 0.012 : 0
    const hipHeight = THREE.MathUtils.lerp(0.9, seat.seatHeight + 0.05, sit.current) + bob

    if (hips.current) hips.current.position.y = hipHeight

    const walk = moving ? Math.sin(state.clock.elapsedTime * 8 + phase) * 0.4 : 0
    if (legLeft.current) legLeft.current.rotation.x = sit.current * -Math.PI / 2 + walk
    if (legRight.current) legRight.current.rotation.x = sit.current * -Math.PI / 2 - walk

    if (ring.current) {
      const material = ring.current.material as THREE.MeshBasicMaterial
      material.opacity = (selected ? 0.85 : 0.42) + Math.sin(state.clock.elapsedTime * 2.4 + phase) * 0.1
      ring.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2.4 + phase) * 0.035)
    }
  })

  return (
    <>
      <mesh
        ref={ring}
        position={[seat.position[0], 0.016, seat.position[2]]}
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
          employee.status === 'entering' ? ROOM.door[0] : seat.position[0],
          0,
          employee.status === 'entering' ? ROOM.door[2] : seat.position[2],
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
          <group
            ref={legLeft}
            position={[-0.11, 0, 0]}
          >
            <mesh position={[0, -0.38, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.56, 6, 10]} />
              <meshStandardMaterial color="#1f2937" roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.72, 0.06]} castShadow>
              <boxGeometry args={[0.13, 0.09, 0.24]} />
              <meshStandardMaterial color="#111827" roughness={0.85} />
            </mesh>
          </group>
          <group
            ref={legRight}
            position={[0.11, 0, 0]}
          >
            <mesh position={[0, -0.38, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.56, 6, 10]} />
              <meshStandardMaterial color="#1f2937" roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.72, 0.06]} castShadow>
              <boxGeometry args={[0.13, 0.09, 0.24]} />
              <meshStandardMaterial color="#111827" roughness={0.85} />
            </mesh>
          </group>

          <mesh position={[0, 0.32, 0]} castShadow>
            <capsuleGeometry args={[0.245, 0.44, 8, 16]} />
            <meshStandardMaterial color={bodyColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.57, 0]} castShadow>
            <boxGeometry args={[0.54, 0.14, 0.3]} />
            <meshStandardMaterial color={bodyColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.075, 0.13, 10]} />
            <meshStandardMaterial color={skin} roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.43, 0.19]} castShadow>
            <boxGeometry args={[0.26, 0.3, 0.05]} />
            <meshStandardMaterial color={task.color} roughness={0.5} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.47, 0.225]}>
            <boxGeometry args={[0.09, 0.11, 0.01]} />
            <meshStandardMaterial color="#0b1119" roughness={0.5} />
          </mesh>

          <Arm side="left" color={bodyColor} active={isWorking} sit={sit} workingReach={seat.type === 'beanbag' ? -0.95 : -0.55} />
          <Arm side="right" color={bodyColor} active={isWorking} sit={sit} workingReach={seat.type === 'beanbag' ? -0.95 : -0.55} />

          <group position={[0, 0.9, 0]}>
            <mesh castShadow>
              <sphereGeometry args={[0.2, 24, 18]} />
              <meshStandardMaterial color={skin} roughness={0.72} />
            </mesh>
            <mesh
              position={
                hairStyle === 'bob'
                  ? [0, 0.04, -0.02]
                  : [0, 0.1, -0.02]
              }
              scale={
                hairStyle === 'bob'
                  ? [1.06, 0.95, 1.06]
                  : [1, 0.7, 1]
              }
              castShadow
            >
              <sphereGeometry args={[0.205, 20, 14]} />
              <meshStandardMaterial color={hair} roughness={0.92} />
            </mesh>
            {hairStyle === 'bun' && (
              <mesh position={[0, 0.23, -0.14]} castShadow>
                <sphereGeometry args={[0.09, 12, 10]} />
                <meshStandardMaterial color={hair} roughness={0.92} />
              </mesh>
            )}
            {hairStyle === 'curl' && (
              <>
                {[-0.12, 0, 0.12].map((x) => (
                  <mesh key={x} position={[x, 0.2, 0.03]} castShadow>
                    <sphereGeometry args={[0.065, 10, 8]} />
                    <meshStandardMaterial color={hair} roughness={0.92} />
                  </mesh>
                ))}
              </>
            )}
            <mesh position={[-0.068, 0.015, 0.185]}>
              <sphereGeometry args={[0.018, 10, 8]} />
              <meshBasicMaterial color="#0b1119" />
            </mesh>
            <mesh position={[0.068, 0.015, 0.185]}>
              <sphereGeometry args={[0.018, 10, 8]} />
              <meshBasicMaterial color="#0b1119" />
            </mesh>
            <mesh position={[0, -0.06, 0.195]} rotation={[0.2, 0, 0]}>
              <boxGeometry args={[0.045, 0.012, 0.012]} />
              <meshStandardMaterial color="#7c3f37" roughness={0.8} />
            </mesh>

            {employee.taskType !== 'image' && (
              <group position={[0, 0.03, 0]}>
                <mesh rotation={[0, 0, 0]}>
                  <torusGeometry args={[0.205, 0.014, 8, 24, Math.PI]} />
                  <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.35} />
                </mesh>
                {[-0.2, 0.2].map((x) => (
                  <mesh key={x} position={[x, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.055, 0.055, 0.045, 12]} />
                    <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.35} />
                  </mesh>
                ))}
              </group>
            )}

            {employee.taskType === 'image' && (
              <group position={[0, -0.42, 0.33]} rotation={[-0.55, 0, 0]}>
                <mesh castShadow>
                  <boxGeometry args={[0.3, 0.2, 0.025]} />
                  <meshStandardMaterial color="#121a22" roughness={0.4} metalness={0.3} />
                </mesh>
                <mesh position={[0, 0, 0.016]}>
                  <planeGeometry args={[0.26, 0.16]} />
                  <meshBasicMaterial color="#e879f9" toneMapped={false} transparent opacity={0.82} />
                </mesh>
              </group>
            )}

            {employee.taskType === 'video' && (
              <group position={[0.16, -0.38, 0.25]} rotation={[-0.3, 0, 0.12]}>
                <mesh castShadow>
                  <boxGeometry args={[0.14, 0.1, 0.06]} />
                  <meshStandardMaterial color="#fbbf24" roughness={0.55} metalness={0.15} />
                </mesh>
                <mesh position={[0, 0, 0.035]}>
                  <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
                  <meshStandardMaterial color="#1a232c" roughness={0.4} metalness={0.4} />
                </mesh>
              </group>
            )}
          </group>

          {mounted && (
            <Html
              position={[0, 1.4 + labelLift, 0]}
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
