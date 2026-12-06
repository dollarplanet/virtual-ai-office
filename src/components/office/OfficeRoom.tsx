'use client'

import { useEffect, useMemo, useState } from 'react'
import * as THREE from 'three'
import { getFloorTexture, getWhiteboardTexture } from '@/lib/textures'
import { ROOM } from '@/office/seat-layout'

const CLOCK_TICKS = Array.from({ length: 60 }, (_, index) => ({
  angle: (index / 60) * Math.PI * 2,
  major: index % 5 === 0,
}))

function Plant({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.22, 0.5, 10]} />
        <meshStandardMaterial color="#29343c" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.74, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 0.6, 6]} />
        <meshStandardMaterial color="#3b4b38" roughness={0.9} />
      </mesh>
      <mesh position={[-0.2, 0.98, 0.06]} castShadow>
        <sphereGeometry args={[0.3, 10, 8]} />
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

function NightTree({
  position,
  scale = 1,
}: {
  position: [number, number, number]
  scale?: number
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.22, 1.8, 6]} />
        <meshStandardMaterial color="#211910" roughness={1} />
      </mesh>
      {[0, 1, 2].map((index) => (
        <mesh key={index} position={[0, 2.0 + index * 0.9, 0]} castShadow>
          <coneGeometry args={[1.25 - index * 0.28, 2.3 - index * 0.2, 7]} />
          <meshStandardMaterial
            color={index === 0 ? '#173325' : index === 1 ? '#1c3c2b' : '#224a34'}
            emissive={index === 0 ? '#050f0a' : '#07150e'}
            emissiveIntensity={0.5}
            roughness={1}
          />
        </mesh>
      ))}
    </group>
  )
}

function TreeLine() {
  const trees: Array<{ position: [number, number, number]; scale: number }> = [
    { position: [9.5, 0, -12], scale: 1.7 },
    { position: [13, 0, -7], scale: 2.0 },
    { position: [14.5, 0, -1], scale: 1.8 },
    { position: [14, 0, 5], scale: 1.5 },
    { position: [-10, 0, -13], scale: 1.8 },
    { position: [-13.5, 0, -7], scale: 2.1 },
    { position: [-14.5, 0, -1], scale: 1.8 },
    { position: [-15, 0, 6], scale: 1.4 },
    { position: [3, 0, -15], scale: 1.9 },
    { position: [-4, 0, -15.5], scale: 2.0 },
    { position: [8, 0, -14], scale: 1.8 },
    { position: [-9, 0, -15.5], scale: 1.6 },
    { position: [-16.5, 0, 10], scale: 1.2 },
    { position: [16.5, 0, 9], scale: 1.2 },
  ]

  return (
    <group>
      {trees.map((tree, index) => (
        <NightTree key={index} position={tree.position} scale={tree.scale} />
      ))}
    </group>
  )
}

function Bookshelf() {
  const colors = ['#7c3aed', '#0ea5e9', '#f59e0b', '#10b981', '#f43f5e', '#64748b', '#eab308']
  return (
    <group position={[6.72, 0, -0.1]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 2.6, 0.42]} />
        <meshStandardMaterial color="#1b222c" roughness={0.8} />
      </mesh>
      {[0.28, 0.9, 1.52, 2.14].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0.02]} castShadow>
            <boxGeometry args={[2.5, 0.06, 0.4]} />
            <meshStandardMaterial color="#313d49" roughness={0.65} />
          </mesh>
          {colors.map((color, index) => {
            const bookWidth = 0.1 + ((index * 7) % 5) * 0.014
            const bookHeight = 0.2 + ((index * 11) % 7) * 0.018
            const x = -1.15 + 0.1 + index * (2.2 / colors.length)
            return (
              <mesh key={`${color}-${index}`} position={[x, y + 0.04 + bookHeight / 2, 0.16]} castShadow>
                <boxGeometry args={[bookWidth, bookHeight, 0.19]} />
                <meshStandardMaterial color={color} roughness={0.85} />
              </mesh>
            )
          })}
        </group>
      ))}
      <mesh position={[0, 0.12, 0.02]} castShadow>
        <boxGeometry args={[2.5, 0.06, 0.4]} />
        <meshStandardMaterial color="#313d49" roughness={0.65} />
      </mesh>
    </group>
  )
}

function CoffeeBar() {
  return (
    <group position={[6.6, 0, 4.35]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.96, 0.7]} />
        <meshStandardMaterial color="#2b333d" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.98, 0.02]} castShadow>
        <boxGeometry args={[3.0, 0.07, 0.78]} />
        <meshStandardMaterial color="#8b6a4a" roughness={0.6} />
      </mesh>
      <mesh position={[-0.65, 1.18, 0]} castShadow>
        <boxGeometry args={[0.55, 0.38, 0.45]} />
        <meshStandardMaterial color="#141a20" roughness={0.5} metalness={0.35} />
      </mesh>
      <mesh position={[-0.65, 1.39, 0]} castShadow>
        <boxGeometry args={[0.42, 0.12, 0.34]} />
        <meshStandardMaterial color="#3a4650" roughness={0.45} metalness={0.4} />
      </mesh>
      {[0.35, 0.62, 0.89].map((x, index) => (
        <mesh key={x} position={[x, 1.1, 0.1 - index * 0.02]} castShadow>
          <cylinderGeometry args={[0.07, 0.06, 0.16, 12]} />
          <meshStandardMaterial color={index === 1 ? '#d6b98c' : '#e7edf2'} roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0.3, 1.1, 0.02]} castShadow>
        <cylinderGeometry args={[0.14, 0.12, 0.2, 16]} />
        <meshStandardMaterial color="#3a4650" roughness={0.55} metalness={0.2} />
      </mesh>
    </group>
  )
}

function FilingCabinet({
  position,
  width = 1.3,
  height = 1.08,
  color = '#8f969f',
}: {
  position: [number, number, number]
  width?: number
  height?: number
  color?: string
}) {
  const drawers = height > 1.6 ? [0, 1, 2, 3] : [0, 1, 2]
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.56]} />
        <meshStandardMaterial color={color} roughness={0.62} metalness={0.18} />
      </mesh>
      <mesh position={[0, height + 0.015, 0]} castShadow>
        <boxGeometry args={[width + 0.04, 0.03, 0.6]} />
        <meshStandardMaterial color="#b0b6bd" roughness={0.55} />
      </mesh>
      {drawers.map((index) => {
        const rowHeight = (height - 0.16) / drawers.length
        return (
          <group key={index} position={[0, 0.1 + rowHeight / 2 + index * rowHeight, 0.29]}>
            <mesh>
              <boxGeometry args={[width * 0.86, rowHeight * 0.82, 0.02]} />
              <meshStandardMaterial color="#a4abb4" roughness={0.55} metalness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.018]} castShadow>
              <boxGeometry args={[width * 0.32, 0.035, 0.035]} />
              <meshStandardMaterial color="#4b535c" roughness={0.4} metalness={0.55} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

function Trophy() {
  return (
    <group position={[6.32, 1.11, -2.9]}>
      <mesh position={[0, 0.04, 0]} castShadow>
        <boxGeometry args={[0.22, 0.08, 0.16]} />
        <meshStandardMaterial color="#3a2c16" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.24, 10]} />
        <meshStandardMaterial color="#d6a52c" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.4, 0]} castShadow>
        <coneGeometry args={[0.14, 0.24, 14, 1, true]} />
        <meshStandardMaterial color="#e7bd45" roughness={0.28} metalness={0.72} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

function CorkBoard() {
  const notes: Array<[number, number, string]> = [
    [-0.72, 0.35, '#f3d27a'],
    [-0.18, 0.18, '#f5f0df'],
    [0.46, 0.33, '#dfe8f0'],
    [-0.55, -0.28, '#ffffff'],
    [0.15, -0.32, '#f2d06b'],
    [0.72, -0.16, '#d8e6ef'],
  ]

  return (
    <group position={[6.86, 2.35, -3.7]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh castShadow>
        <boxGeometry args={[2.5, 1.62, 0.06]} />
        <meshStandardMaterial color="#5b3f28" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0, 0.038]}>
        <planeGeometry args={[2.3, 1.42]} />
        <meshStandardMaterial color="#8d6a43" roughness={1} />
      </mesh>
      {notes.map(([x, y, color], index) => (
        <mesh key={index} position={[x, y, 0.052]}>
          <planeGeometry args={[0.34, 0.26]} />
          <meshStandardMaterial color={color} roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function WallClock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  const seconds = now.getSeconds()
  const minutes = now.getMinutes() + seconds / 60
  const hours = (now.getHours() % 12) + minutes / 60

  const secondAngle = (seconds / 60) * Math.PI * 2
  const minuteAngle = (minutes / 60) * Math.PI * 2
  const hourAngle = (hours / 12) * Math.PI * 2

  return (
    <group position={[3.1, 3.12, -5.94]}>
      <mesh position={[0, 0, 0.005]}>
        <circleGeometry args={[0.7, 48]} />
        <meshStandardMaterial color="#202831" roughness={0.36} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.022]}>
        <circleGeometry args={[0.62, 48]} />
        <meshStandardMaterial color="#e8ecf2" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <ringGeometry args={[0.62, 0.7, 48]} />
        <meshStandardMaterial color="#313b46" roughness={0.35} metalness={0.4} />
      </mesh>

      {CLOCK_TICKS.map((tick, index) => {
        const radius = tick.major ? 0.53 : 0.56
        return (
          <mesh
            key={index}
            position={[
              Math.sin(tick.angle) * radius,
              Math.cos(tick.angle) * radius,
              0.034,
            ]}
            rotation={[0, 0, -tick.angle]}
          >
            <boxGeometry
              args={[tick.major ? 0.022 : 0.01, tick.major ? 0.075 : 0.04, 0.006]}
            />
            <meshBasicMaterial color={tick.major ? '#1c2530' : '#6b7480'} />
          </mesh>
        )
      })}

      <group position={[0, 0, 0.055]} rotation={[0, 0, -hourAngle]}>
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[0.045, 0.33, 0.018]} />
          <meshStandardMaterial color="#1c2530" roughness={0.45} />
        </mesh>
      </group>
      <group position={[0, 0, 0.063]} rotation={[0, 0, -minuteAngle]}>
        <mesh position={[0, 0.235, 0]}>
          <boxGeometry args={[0.028, 0.48, 0.016]} />
          <meshStandardMaterial color="#1c2530" roughness={0.45} />
        </mesh>
      </group>
      <group position={[0, 0, 0.071]} rotation={[0, 0, -secondAngle]}>
        <mesh position={[0, 0.23, 0]}>
          <boxGeometry args={[0.012, 0.55, 0.012]} />
          <meshStandardMaterial color="#b23b32" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <boxGeometry args={[0.018, 0.14, 0.012]} />
          <meshStandardMaterial color="#b23b32" roughness={0.45} />
        </mesh>
      </group>

      <mesh position={[0, 0, 0.085]}>
        <sphereGeometry args={[0.035, 14, 10]} />
        <meshStandardMaterial color="#313b46" roughness={0.35} metalness={0.4} />
      </mesh>
    </group>
  )
}

function Whiteboard() {
  const board = useMemo(() => getWhiteboardTexture(), [])
  return (
    <group position={[-4.65, 2.42, -5.9]}>
      <mesh castShadow>
        <boxGeometry args={[4.7, 2.5, 0.08]} />
        <meshStandardMaterial color="#222b35" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[4.45, 2.25]} />
        <meshStandardMaterial map={board ?? undefined} roughness={0.92} />
      </mesh>
      <mesh position={[0, -1.3, 0.08]} castShadow>
        <boxGeometry args={[4.3, 0.05, 0.12]} />
        <meshStandardMaterial color="#33404c" roughness={0.5} metalness={0.3} />
      </mesh>
    </group>
  )
}

function WallFrames() {
  return (
    <group position={[6.86, 2.45, -0.65]} rotation={[0, -Math.PI / 2, 0]}>
      {[
        [-0.44, 0.2, '#d9b46a'],
        [0.02, 0.18, '#7ea6c9'],
        [0.48, 0.22, '#c98f86'],
      ].map(([x, y, color], index) => (
        <group key={index} position={[x as number, y as number, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.28, 0.04]} />
            <meshStandardMaterial color="#3a2c21" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[0.27, 0.21]} />
            <meshStandardMaterial color={color as string} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function OfficeRoom() {
  const floor = useMemo(() => getFloorTexture(), [])

  return (
    <group>
      {/* Diorama base + warm plank floor */}
      <mesh position={[0, -0.17, 0]} receiveShadow>
        <boxGeometry args={[ROOM.width + 0.5, 0.32, ROOM.depth + 0.5]} />
        <meshStandardMaterial color="#1b140e" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[ROOM.width, ROOM.depth]} />
        <meshStandardMaterial map={floor ?? undefined} color="#e9d3b6" roughness={0.82} metalness={0.02} />
      </mesh>

      {/* Night ground outside the office */}
      <mesh position={[0, -0.36, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color="#0b1811" roughness={0.96} />
      </mesh>

      {/* Two corner walls, upper lavender + lower blue */}
      <mesh position={[0, 2.2, -6.1]} receiveShadow>
        <boxGeometry args={[ROOM.width + 0.4, 4.4, 0.2]} />
        <meshStandardMaterial color="#8589a8" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.6, -5.985]} receiveShadow>
        <boxGeometry args={[ROOM.width + 0.4, 1.2, 0.04]} />
        <meshStandardMaterial color="#3f5f84" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.22, -5.975]} receiveShadow>
        <boxGeometry args={[ROOM.width + 0.4, 0.06, 0.06]} />
        <meshStandardMaterial color="#1f2c3c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.08, -5.97]}>
        <boxGeometry args={[ROOM.width + 0.4, 0.16, 0.05]} />
        <meshStandardMaterial color="#1a2431" roughness={0.8} />
      </mesh>

      <mesh position={[7.1, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4.4, ROOM.depth + 0.4]} />
        <meshStandardMaterial color="#7c809e" roughness={0.92} />
      </mesh>
      <mesh position={[6.985, 0.6, 0]} receiveShadow>
        <boxGeometry args={[0.04, 1.2, ROOM.depth + 0.4]} />
        <meshStandardMaterial color="#3a587a" roughness={0.9} />
      </mesh>
      <mesh position={[6.975, 1.22, 0]} receiveShadow>
        <boxGeometry args={[0.06, 0.06, ROOM.depth + 0.4]} />
        <meshStandardMaterial color="#1f2c3c" roughness={0.8} />
      </mesh>
      <mesh position={[6.97, 0.08, 0]}>
        <boxGeometry args={[0.05, 0.16, ROOM.depth + 0.4]} />
        <meshStandardMaterial color="#1a2431" roughness={0.8} />
      </mesh>

      {/* Wall decor */}
      <Whiteboard />
      <CorkBoard />
      <WallClock />
      <WallFrames />

      {/* Furniture along the right wall */}
      <FilingCabinet position={[6.55, 0, -4.35]} width={1.5} />
      <FilingCabinet position={[6.55, 0, -2.85]} width={1.35} />
      <Bookshelf />
      <FilingCabinet position={[6.55, 0, 2.1]} width={1.35} height={2.08} color="#848b95" />
      <CoffeeBar />
      <Trophy />

      <Plant position={[-6.35, 0, -5.2]} scale={0.95} />
      <Plant position={[6.1, 0, 5.05]} scale={0.8} />
      <Plant position={[6.34, 2.08, 2.1]} scale={0.42} />

      {/* Night exterior */}
      <TreeLine />

      {/* Night lighting: cool moonlight + warm interior pools */}
      <ambientLight intensity={0.58} color="#8ea2c9" />
      <hemisphereLight args={['#7d94c7', '#241a12', 0.7]} />
      <directionalLight
        position={[-11, 17, 13]}
        intensity={1.9}
        color="#b7caff"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={13}
        shadow-camera-bottom={-13}
        shadow-camera-near={1}
        shadow-camera-far={44}
      />
      <pointLight position={[0, 2.9, 0.6]} intensity={12} distance={16} decay={2} color="#9db4e8" />
      <pointLight position={[-3.6, 3.3, -1.4]} intensity={30} distance={10} decay={2} color="#ffc38a" />
      <pointLight position={[3.2, 2.9, -2.8]} intensity={18} distance={8} decay={2} color="#ffbf94" />
      <pointLight position={[1.4, 2.3, 3.4]} intensity={14} distance={7} decay={2} color="#ffb58f" />
      <pointLight position={[5.9, 2.4, 1.6]} intensity={10} distance={8} decay={2} color="#ffc9a0" />
      <pointLight position={[6.1, 1.8, 4.4]} intensity={7} distance={5} decay={2} color="#ffbf8f" />
    </group>
  )
}
