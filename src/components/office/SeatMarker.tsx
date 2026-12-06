'use client'

import { useRef, useState } from 'react'
import { Html, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SEAT_TYPE_META } from '@/office/seat-layout'
import { SEAT_ICON } from '@/office/task-meta'
import type { Seat } from '@/office/types'

export function SeatMarker({ seat, active }: { seat: Seat; active: boolean }) {
  const [hovered, setHovered] = useState(false)
  const ring = useRef<THREE.Mesh>(null)
  useCursor(hovered)

  const meta = SEAT_TYPE_META[seat.type]
  const Icon = SEAT_ICON[seat.type]
  const visible = active || hovered

  useFrame((state) => {
    if (!ring.current) return
    const base = visible ? 0.5 : 0.16
    const pulse = Math.sin(state.clock.elapsedTime * 2 + seat.position[0]) * (visible ? 0.12 : 0.03)
    const material = ring.current.material as THREE.MeshBasicMaterial
    material.opacity = base + pulse
    ring.current.scale.setScalar(1 + (visible ? 0.04 : 0) * Math.sin(state.clock.elapsedTime * 2.4))
  })

  return (
    <group position={[seat.position[0], 0, seat.position[2]]}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <ringGeometry args={[0.3, 0.37, 40]} />
        <meshBasicMaterial
          color={meta.color}
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <mesh
        position={[0, 0.55, 0]}
        onPointerOver={(event) => {
          event.stopPropagation()
          setHovered(true)
        }}
        onPointerOut={() => setHovered(false)}
      >
        <cylinderGeometry args={[0.4, 0.4, 1.1, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {hovered && (
        <Html position={[0, 0.95, 0]} center distanceFactor={11} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-semibold shadow-xl"
            style={{
              borderColor: `${meta.color}55`,
              backgroundColor: 'rgba(6, 11, 17, 0.9)',
              color: meta.color,
            }}
          >
            <Icon size={10} />
            Kosong · {meta.short}
          </div>
        </Html>
      )}
    </group>
  )
}
