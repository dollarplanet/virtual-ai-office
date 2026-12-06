'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import { getScreenTexture } from '@/lib/textures'
import { getSeat } from '@/office/seat-layout'
import type { BeanBagSpec, BenchSpec, DeskSpec, SofaSpec, TaskType } from '@/office/types'

function Screen({
  kind,
  position,
  rotation = [0, 0, 0],
  width = 0.7,
  height = 0.42,
}: {
  kind: TaskType | 'idle'
  position: [number, number, number]
  rotation?: [number, number, number]
  width?: number
  height?: number
}) {
  const texture = useMemo(() => getScreenTexture(kind), [kind])
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture ?? undefined} toneMapped={false} />
    </mesh>
  )
}

function Laptop({
  kind,
  position,
  rotation = [0, 0, 0],
}: {
  kind: TaskType | 'idle'
  position: [number, number, number]
  rotation?: [number, number, number]
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.01, 0]} castShadow>
        <boxGeometry args={[0.44, 0.025, 0.3]} />
        <meshStandardMaterial color="#222d37" roughness={0.45} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.018, 0.02]}>
        <boxGeometry args={[0.36, 0.005, 0.2]} />
        <meshStandardMaterial color="#101820" roughness={0.7} />
      </mesh>
      <group position={[0, 0.09, -0.13]} rotation={[-0.22, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.44, 0.29, 0.018]} />
          <meshStandardMaterial color="#1b252f" roughness={0.4} metalness={0.35} />
        </mesh>
        <Screen
          kind={kind}
          position={[0, 0, 0.011]}
          width={0.4}
          height={0.25}
        />
      </group>
    </group>
  )
}

function Chair({ occupied }: { occupied: boolean }) {
  return (
    <group>
      <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.07, 0.44]} />
        <meshStandardMaterial color={occupied ? '#33424f' : '#2a3742'} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.7, 0.215]} castShadow>
        <boxGeometry args={[0.46, 0.48, 0.06]} />
        <meshStandardMaterial color={occupied ? '#33424f' : '#2a3742'} roughness={0.8} />
      </mesh>
      {[
        [-0.18, -0.17],
        [0.18, -0.17],
        [-0.18, 0.17],
        [0.18, 0.17],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.21, z]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 0.42, 8]} />
          <meshStandardMaterial color="#1a232c" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

export function DeskUnit({
  spec,
  taskType,
  occupied,
}: {
  spec: DeskSpec
  taskType?: TaskType
  occupied: boolean
}) {
  const screenKind: TaskType | 'idle' = occupied && taskType ? taskType : 'idle'

  return (
    <group position={spec.position} rotation={[0, spec.rotation, 0]}>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.07, 0.8]} />
        <meshStandardMaterial color="#7a5a3d" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.69, 0]} castShadow>
        <boxGeometry args={[1.45, 0.04, 0.7]} />
        <meshStandardMaterial color="#2a3440" roughness={0.8} />
      </mesh>
      {[
        [-0.66, -0.31],
        [0.66, -0.31],
        [-0.66, 0.31],
        [0.66, 0.31],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.36, z]} castShadow>
          <boxGeometry args={[0.06, 0.68, 0.06]} />
          <meshStandardMaterial color="#1a232c" roughness={0.5} metalness={0.35} />
        </mesh>
      ))}

      <group position={[0, 0.79, -0.1]}>
        <mesh position={[0, 0.35, 0.04]} castShadow>
          <boxGeometry args={[0.8, 0.5, 0.05]} />
          <meshStandardMaterial color="#121a22" roughness={0.45} metalness={0.3} />
        </mesh>
        <Screen kind={screenKind} position={[0, 0.35, 0.07]} width={0.74} height={0.44} />
        <mesh position={[0, 0.06, -0.02]} castShadow>
          <boxGeometry args={[0.08, 0.16, 0.08]} />
          <meshStandardMaterial color="#1a232c" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh position={[0, -0.03, 0.02]} castShadow>
          <boxGeometry args={[0.32, 0.04, 0.2]} />
          <meshStandardMaterial color="#1a232c" roughness={0.5} metalness={0.35} />
        </mesh>
      </group>

      <mesh position={[0, 0.795, 0.26]} castShadow>
        <boxGeometry args={[0.48, 0.025, 0.16]} />
        <meshStandardMaterial color="#1c262f" roughness={0.6} />
      </mesh>
      <mesh position={[0.38, 0.795, 0.26]} castShadow>
        <boxGeometry args={[0.09, 0.025, 0.14]} />
        <meshStandardMaterial color="#22303b" roughness={0.6} />
      </mesh>

      <mesh position={[-0.53, 0.83, 0.2]} castShadow>
        <cylinderGeometry args={[0.055, 0.045, 0.12, 12]} />
        <meshStandardMaterial color="#e7edf2" roughness={0.6} />
      </mesh>
      <mesh position={[-0.53, 0.9, 0.2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.01, 12]} />
        <meshStandardMaterial color="#3b2618" roughness={0.9} />
      </mesh>

      <group position={[-0.62, 0.78, -0.24]}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.5, 6]} />
          <meshStandardMaterial color="#1b242d" roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.48, 0.06]} rotation={[0.25, 0, 0]} castShadow>
          <coneGeometry args={[0.12, 0.16, 14, 1, true]} />
          <meshStandardMaterial color="#202b35" side={THREE.DoubleSide} roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.4, 0.06]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshBasicMaterial color="#ffd7a0" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.38, 0.08]} intensity={1.6} distance={2.2} decay={2} color="#ffd7a0" />
      </group>

      <group position={[0, 0, 0.95]}>
        <Chair occupied={occupied} />
      </group>
    </group>
  )
}

export function BenchUnit({
  spec,
  taskBySeat,
}: {
  spec: BenchSpec
  taskBySeat: Map<string, TaskType>
}) {
  return (
    <group position={spec.position} rotation={[0, spec.rotation, 0]}>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.35, 0.09, 1.05]} />
        <meshStandardMaterial color="#7c5d3f" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.93, 0]} castShadow>
        <boxGeometry args={[3.2, 0.06, 0.92]} />
        <meshStandardMaterial color="#2a3440" roughness={0.8} />
      </mesh>
      {[
        [-1.3, -0.36],
        [1.3, -0.36],
        [-1.3, 0.36],
        [1.3, 0.36],
      ].map(([x, z]) => (
        <mesh key={`${x}-${z}`} position={[x, 0.48, z]} castShadow>
          <boxGeometry args={[0.09, 0.92, 0.09]} />
          <meshStandardMaterial color="#1a232c" roughness={0.5} metalness={0.35} />
        </mesh>
      ))}

      {spec.seatIds.map((seatId, index) => {
        const x = index === 0 ? -0.65 : 0.65
        const kind = taskBySeat.get(seatId) ?? 'idle'
        return (
          <group key={seatId}>
            <mesh position={[x, 0.7, 1.15]} castShadow receiveShadow>
              <cylinderGeometry args={[0.25, 0.22, 0.07, 18]} />
              <meshStandardMaterial color="#33424f" roughness={0.8} />
            </mesh>
            <mesh position={[x, 0.35, 1.15]} castShadow>
              <cylinderGeometry args={[0.035, 0.045, 0.7, 8]} />
              <meshStandardMaterial color="#1a232c" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[x, 0.06, 1.15]} castShadow>
              <cylinderGeometry args={[0.2, 0.22, 0.04, 14]} />
              <meshStandardMaterial color="#1a232c" roughness={0.6} metalness={0.3} />
            </mesh>
            <Laptop kind={kind} position={[x, 1.05, 0.12]} rotation={[0, 0, 0]} />
            <mesh position={[x + 0.28, 1.08, 0.42]} castShadow>
              <cylinderGeometry args={[0.05, 0.04, 0.11, 12]} />
              <meshStandardMaterial color={index === 0 ? '#e7edf2' : '#d6b98c'} roughness={0.6} />
            </mesh>
          </group>
        )
      })}

      <mesh position={[0, 1.06, -0.38]} castShadow>
        <boxGeometry args={[1.2, 0.035, 0.12]} />
        <meshStandardMaterial color="#1b242d" roughness={0.55} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.06, 0.48]} castShadow>
        <boxGeometry args={[0.34, 0.02, 0.22]} />
        <meshStandardMaterial color="#dfe5ea" roughness={0.9} />
      </mesh>
    </group>
  )
}

export function BeanBagUnit({
  spec,
  taskType,
}: {
  spec: BeanBagSpec
  taskType?: TaskType
}) {
  return (
    <group position={spec.position} rotation={[0, spec.rotation, 0]}>
      <mesh position={[0, 0.3, 0]} scale={[1.12, 0.52, 1.06]} castShadow receiveShadow>
        <sphereGeometry args={[0.74, 22, 16]} />
        <meshStandardMaterial color={spec.color} roughness={0.98} />
      </mesh>
      <mesh position={[0, 0.64, -0.32]} scale={[1.05, 1.15, 0.8]} castShadow>
        <sphereGeometry args={[0.66, 20, 16]} />
        <meshStandardMaterial color={spec.color} roughness={0.98} />
      </mesh>
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, 0.44, 0.02]} scale={[0.72, 0.95, 0.86]} castShadow>
          <sphereGeometry args={[0.42, 16, 12]} />
          <meshStandardMaterial color={spec.color} roughness={0.98} />
        </mesh>
      ))}
      <mesh position={[0, 0.22, 0.4]} scale={[1.1, 0.4, 0.55]} castShadow>
        <sphereGeometry args={[0.42, 18, 14]} />
        <meshStandardMaterial color={spec.color} roughness={0.98} />
      </mesh>

      {taskType && (
        <group position={[0, 0.8, 0.46]} rotation={[0, Math.PI, 0]} scale={0.92}>
          <Laptop kind={taskType} position={[0, 0, 0]} />
        </group>
      )}
    </group>
  )
}

export function SofaUnit({
  spec,
  taskBySeat,
}: {
  spec: SofaSpec
  taskBySeat: Map<string, TaskType>
}) {
  return (
    <group position={spec.position} rotation={[0, spec.rotation, 0]}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.9, 0.36, 1.2]} />
        <meshStandardMaterial color="#3c4658" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.45, -0.08]} castShadow receiveShadow>
        <boxGeometry args={[2.55, 0.16, 0.95]} />
        <meshStandardMaterial color="#4d596c" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.79, 0.5]} castShadow>
        <boxGeometry args={[2.9, 0.82, 0.22]} />
        <meshStandardMaterial color="#394252" roughness={0.92} />
      </mesh>
      {[-1.47, 1.47].map((x) => (
        <mesh key={x} position={[x, 0.53, 0]} castShadow>
          <boxGeometry args={[0.22, 0.62, 1.2]} />
          <meshStandardMaterial color="#333c4c" roughness={0.92} />
        </mesh>
      ))}
      {[
        [-0.78, 0.62, 0.2, '#7b8aa3'],
        [0.82, 0.62, 0.2, '#a7b4c6'],
      ].map(([x, y, z, color], index) => (
        <mesh key={index} position={[x as number, y as number, z as number]} rotation={[0, 0.2, 0.1]} castShadow>
          <boxGeometry args={[0.48, 0.42, 0.14]} />
          <meshStandardMaterial color={color as string} roughness={1} />
        </mesh>
      ))}

      {spec.seatIds.map((seatId, index) => {
        const seat = getSeat(seatId)
        const dx = (seat?.position[0] ?? spec.position[0]) - spec.position[0]
        const dz = (seat?.position[2] ?? spec.position[2]) - spec.position[2]
        const localX = dx * Math.cos(spec.rotation) - dz * Math.sin(spec.rotation)
        const localZ = dx * Math.sin(spec.rotation) + dz * Math.cos(spec.rotation)
        const kind = taskBySeat.get(seatId) ?? 'idle'
        return (
          <group key={seatId}>
            <Laptop kind={kind} position={[localX, 0.55, localZ - 0.1]} rotation={[-0.08, 0, 0]} />
            <mesh position={[localX + (index === 0 ? 0.3 : -0.3), 0.56, localZ - 0.3]} castShadow>
              <cylinderGeometry args={[0.05, 0.04, 0.1, 12]} />
              <meshStandardMaterial color="#e7edf2" roughness={0.6} />
            </mesh>
          </group>
        )
      })}

      <group position={[0, 0, -1.55]}>
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.68, 0.68, 0.06, 28]} />
          <meshStandardMaterial color="#6b4f3a" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.19, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.38, 12]} />
          <meshStandardMaterial color="#1a232c" roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0.03, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.34, 0.05, 18]} />
          <meshStandardMaterial color="#1a232c" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0.18, 0.44, 0.1]} castShadow>
          <cylinderGeometry args={[0.055, 0.045, 0.09, 12]} />
          <meshStandardMaterial color="#e7edf2" roughness={0.6} />
        </mesh>
        <mesh position={[-0.2, 0.43, -0.08]} castShadow>
          <boxGeometry args={[0.26, 0.03, 0.18]} />
          <meshStandardMaterial color="#2b3742" roughness={0.8} />
        </mesh>
      </group>

      <group position={[1.75, 0, 0.3]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.06, 16]} />
          <meshStandardMaterial color="#1a232c" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 1.8, 8]} />
          <meshStandardMaterial color="#1b242d" roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh position={[0, 1.85, 0]} castShadow>
          <coneGeometry args={[0.24, 0.28, 16, 1, true]} />
          <meshStandardMaterial color="#202b35" side={THREE.DoubleSide} roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshBasicMaterial color="#ffd7a0" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 1.7, 0]} intensity={3} distance={4} decay={2} color="#ffd7a0" />
      </group>
    </group>
  )
}
