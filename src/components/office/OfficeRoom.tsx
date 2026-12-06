'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import { getCityTexture, getFloorTexture, getRugTexture, getSignTexture, getWhiteboardTexture } from '@/lib/textures'
import { ROOM } from '@/office/seat-layout'

function Window({ position }: { position: [number, number, number] }) {
  const city = useMemo(() => getCityTexture(), [])
  return (
    <group position={position}>
      <mesh>
        <planeGeometry args={[3.1, 2.25]} />
        <meshBasicMaterial map={city ?? undefined} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.018]}>
        <planeGeometry args={[3.1, 2.25]} />
        <meshBasicMaterial color="#6f8fbf" transparent opacity={0.08} />
      </mesh>
      <mesh position={[0, 1.18, 0.04]} castShadow>
        <boxGeometry args={[3.3, 0.1, 0.1]} />
        <meshStandardMaterial color="#0c131b" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[0, -1.18, 0.04]} castShadow>
        <boxGeometry args={[3.3, 0.1, 0.1]} />
        <meshStandardMaterial color="#0c131b" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[-1.6, 0, 0.04]} castShadow>
        <boxGeometry args={[0.1, 2.4, 0.1]} />
        <meshStandardMaterial color="#0c131b" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[1.6, 0, 0.04]} castShadow>
        <boxGeometry args={[0.1, 2.4, 0.1]} />
        <meshStandardMaterial color="#0c131b" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[0.06, 2.25, 0.06]} />
        <meshStandardMaterial color="#0c131b" roughness={0.6} metalness={0.2} />
      </mesh>
    </group>
  )
}

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.22, 0.5, 10]} />
        <meshStandardMaterial color="#26313a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.74, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 0.6, 6]} />
        <meshStandardMaterial color="#3b4b38" roughness={0.9} />
      </mesh>
      <mesh position={[-0.20, 0.98, 0.06]} castShadow>
        <sphereGeometry args={[0.30, 10, 8]} />
        <meshStandardMaterial color="#2f5a3c" roughness={0.95} />
      </mesh>
      <mesh position={[0.22, 0.88, -0.04]} castShadow>
        <sphereGeometry args={[0.24, 10, 8]} />
        <meshStandardMaterial color="#376b46" roughness={0.95} />
      </mesh>
      <mesh position={[0.02, 1.12, 0.18]} castShadow>
        <sphereGeometry args={[0.18, 10, 8]} />
        <meshStandardMaterial color="#447a4b" roughness={0.95} />
      </mesh>
    </group>
  )
}

function BookRow({
  y,
  colors,
  width = 2.2,
}: {
  y: number
  colors: string[]
  width?: number
}) {
  return (
    <group position={[0, y, 0]}>
      {colors.map((color, index) => {
        const bookWidth = 0.1 + ((index * 7) % 5) * 0.014
        const bookHeight = 0.2 + ((index * 11) % 7) * 0.018
        const x = -width / 2 + 0.1 + index * (width / colors.length)
        return (
          <mesh key={`${color}-${index}`} position={[x, bookHeight / 2, 0.16]} castShadow>
            <boxGeometry args={[bookWidth, bookHeight, 0.19]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
        )
      })}
    </group>
  )
}

function Bookshelf() {
  const colors = ['#7c3aed', '#0ea5e9', '#f59e0b', '#10b981', '#f43f5e', '#64748b', '#eab308']
  return (
    <group position={[9.72, 0, -2.4]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 2.6, 0.42]} />
        <meshStandardMaterial color="#131b23" roughness={0.75} />
      </mesh>
      {[0.28, 0.9, 1.52, 2.14].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0.02]} castShadow>
            <boxGeometry args={[2.5, 0.06, 0.4]} />
            <meshStandardMaterial color="#29343f" roughness={0.6} />
          </mesh>
          <BookRow y={y + 0.04} colors={colors} />
        </group>
      ))}
      <mesh position={[0, 0.12, 0.02]} castShadow>
        <boxGeometry args={[2.5, 0.06, 0.4]} />
        <meshStandardMaterial color="#29343f" roughness={0.6} />
      </mesh>
    </group>
  )
}

function CoffeeBar() {
  return (
    <group position={[9.3, 0, 5.0]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.96, 0.7]} />
        <meshStandardMaterial color="#242e38" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.98, 0.02]} castShadow>
        <boxGeometry args={[3.0, 0.07, 0.78]} />
        <meshStandardMaterial color="#8b6a4a" roughness={0.55} />
      </mesh>
      <mesh position={[-0.65, 1.18, 0]} castShadow>
        <boxGeometry args={[0.55, 0.38, 0.45]} />
        <meshStandardMaterial color="#11181f" roughness={0.45} metalness={0.35} />
      </mesh>
      <mesh position={[-0.65, 1.39, 0]} castShadow>
        <boxGeometry args={[0.42, 0.12, 0.34]} />
        <meshStandardMaterial color="#33414d" roughness={0.4} metalness={0.4} />
      </mesh>
      {[0.35, 0.62, 0.89].map((x, index) => (
        <mesh key={x} position={[x, 1.1, 0.1 - index * 0.02]} castShadow>
          <cylinderGeometry args={[0.07, 0.06, 0.16, 12]} />
          <meshStandardMaterial color={index === 1 ? '#d6b98c' : '#e7edf2'} roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0.3, 1.1, 0.02]} castShadow>
        <cylinderGeometry args={[0.14, 0.12, 0.2, 16]} />
        <meshStandardMaterial color="#33414d" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.65, 0.02]}>
        <planeGeometry args={[2.0, 0.7]} />
        <meshStandardMaterial color="#16212b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.65, 0.04]}>
        <planeGeometry args={[1.7, 0.5]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.18} />
      </mesh>
    </group>
  )
}

function Pendant({
  position,
  color = '#ffd9a0',
  intensity = 18,
}: {
  position: [number, number, number]
  color?: string
  intensity?: number
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.9, 6]} />
        <meshStandardMaterial color="#1a222b" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow>
        <coneGeometry args={[0.34, 0.28, 20, 1, true]} />
        <meshStandardMaterial color="#1a222b" side={THREE.DoubleSide} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <sphereGeometry args={[0.11, 12, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <pointLight position={[0, -0.2, 0]} color={color} intensity={intensity} distance={9} decay={2} />
    </group>
  )
}

function DoorArch() {
  const sign = useMemo(() => getSignTexture('RUANG KERJA', '9 tempat duduk · alokasi otomatis'), [])
  return (
    <group position={[0, 0, 7.15]}>
      {[-1.55, 1.55].map((x) => (
        <mesh key={x} position={[x, 1.5, 0]} castShadow>
          <boxGeometry args={[0.18, 3.0, 0.18]} />
          <meshStandardMaterial color="#1b2732" roughness={0.5} metalness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, 3.0, 0]} castShadow>
        <boxGeometry args={[3.28, 0.18, 0.18]} />
        <meshStandardMaterial color="#1b2732" roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh position={[0, 2.55, 0.04]}>
        <planeGeometry args={[2.7, 0.68]} />
        <meshBasicMaterial map={sign ?? undefined} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.012, -0.45]} receiveShadow>
        <boxGeometry args={[2.8, 0.02, 1.3]} />
        <meshStandardMaterial color="#1d2732" roughness={0.9} />
      </mesh>
      <mesh position={[-1.5, 1.5, 0.1]}>
        <boxGeometry args={[0.04, 2.4, 0.02]} />
        <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
      </mesh>
      <mesh position={[1.5, 1.5, 0.1]}>
        <boxGeometry args={[0.04, 2.4, 0.02]} />
        <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
      </mesh>
    </group>
  )
}

function Whiteboard() {
  const board = useMemo(() => getWhiteboardTexture(), [])
  return (
    <group position={[-9.88, 1.85, 2.3]} rotation={[0, Math.PI / 2, 0]}>
      <mesh castShadow>
        <boxGeometry args={[4.5, 2.55, 0.08]} />
        <meshStandardMaterial color="#1a222b" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[4.25, 2.3]} />
        <meshStandardMaterial map={board ?? undefined} roughness={0.9} />
      </mesh>
      <mesh position={[0, -1.33, 0.08]} castShadow>
        <boxGeometry args={[4.1, 0.05, 0.12]} />
        <meshStandardMaterial color="#2b3742" roughness={0.5} metalness={0.3} />
      </mesh>
    </group>
  )
}

function BrandSign() {
  const sign = useMemo(() => getSignTexture('VIRTUAL AI OFFICE', 'ruang kerja bersama · 9 slot'), [])
  return (
    <group position={[0, 3.72, -7.94]}>
      <mesh>
        <planeGeometry args={[7.2, 1.3]} />
        <meshBasicMaterial map={sign ?? undefined} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.69, 0.02]}>
        <boxGeometry args={[7.4, 0.05, 0.05]} />
        <meshBasicMaterial color="#7dd3fc" transparent opacity={0.5} toneMapped={false} />
      </mesh>
    </group>
  )
}

export function OfficeRoom() {
  const floor = useMemo(() => getFloorTexture(), [])
  const deskRug = useMemo(() => getRugTexture('#1c2832'), [])
  const loungeRug = useMemo(() => getRugTexture('#2a2230'), [])

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM.width, ROOM.depth]} />
        <meshStandardMaterial map={floor ?? undefined} color="#ffffff" roughness={0.78} metalness={0.04} />
      </mesh>

      <mesh position={[-5.0, 0.008, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8.8, 7.2]} />
        <meshStandardMaterial map={deskRug ?? undefined} color="#ffffff" roughness={1} transparent opacity={0.72} />
      </mesh>
      <mesh position={[6.6, 0.01, 2.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[5.0, 4.4]} />
        <meshStandardMaterial map={loungeRug ?? undefined} color="#ffffff" roughness={1} transparent opacity={0.6} />
      </mesh>

      <mesh position={[0, 2.1, -8.1]} receiveShadow>
        <boxGeometry args={[ROOM.width + 0.4, 4.4, 0.2]} />
        <meshStandardMaterial color="#1b252f" roughness={0.92} />
      </mesh>
      <mesh position={[-10.1, 2.1, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4.4, ROOM.depth]} />
        <meshStandardMaterial color="#18222c" roughness={0.92} />
      </mesh>
      <mesh position={[10.1, 2.1, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4.4, ROOM.depth]} />
        <meshStandardMaterial color="#18222c" roughness={0.92} />
      </mesh>

      {[ROOM.left, ROOM.right].map((x) => (
        <mesh key={`base-${x}`} position={[x + (x < 0 ? 0.09 : -0.09), 0.12, 0]}>
          <boxGeometry args={[0.06, 0.24, ROOM.depth]} />
          <meshStandardMaterial color="#1d2732" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 0.12, -8.0]}>
        <boxGeometry args={[ROOM.width, 0.24, 0.06]} />
        <meshStandardMaterial color="#1d2732" roughness={0.7} />
      </mesh>

      <BrandSign />
      <Window position={[-6.3, 2.35, -7.98]} />
      <Window position={[-2.5, 2.35, -7.98]} />
      <Window position={[1.3, 2.35, -7.98]} />

      <Whiteboard />
      <Bookshelf />
      <CoffeeBar />
      <DoorArch />

      <Plant position={[-9.15, 0, -6.9]} scale={1.05} />
      <Plant position={[9.1, 0, -7.0]} scale={0.95} />
      <Plant position={[-8.95, 0, 6.85]} scale={0.9} />
      <Plant position={[9.0, 0, 7.15]} scale={1.05} />

      <Pendant position={[2.7, 3.05, -3.2]} intensity={20} />
      <Pendant position={[6.6, 3.05, 3.0]} intensity={17} color="#ffc9d8" />
      <Pendant position={[-5.0, 3.15, -0.6]} intensity={16} color="#ffe2b8" />

      <ambientLight intensity={0.95} color="#a9bdd2" />
      <hemisphereLight args={['#cfe3ff', '#3a2d22', 0.95]} />
      <directionalLight
        position={[7.5, 14, 8]}
        intensity={3.1}
        color="#ffe8c9"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={38}
      />
      <pointLight position={[0, 3.6, 1.5]} intensity={34} distance={19} decay={2} color="#ffe1b8" />
      <pointLight position={[0, 2.7, -6.0]} intensity={15} distance={13} decay={2} color="#6aa8ff" />
      <pointLight position={[-6.0, 2.3, 3.0]} intensity={11} distance={11} decay={2} color="#ffd5a6" />
      <pointLight position={[7.5, 2.2, 4.5]} intensity={8} distance={9} decay={2} color="#ffc9d8" />
    </group>
  )
}
