'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BEANBAGS, BENCHES, DESKS, SOFAS } from '@/office/seat-layout'

const ROBOT_RADIUS = 0.32
const SPEED = 0.46

const BOUNDS = {
  minX: -6.2,
  maxX: 5.85,
  minZ: -5.45,
  maxZ: 5.35,
}

type Obstacle = { x: number; z: number; r: number }

const OBSTACLES: Obstacle[] = [
  ...DESKS.map((desk) => ({
    x: desk.position[0],
    z: desk.position[2] + 0.45,
    r: 0.98,
  })),
  ...BENCHES.map((bench) => ({
    x: bench.position[0],
    z: bench.position[2],
    r: 1.5,
  })),
  ...SOFAS.map((sofa) => ({
    x: sofa.position[0],
    z: sofa.position[2],
    r: 1.55,
  })),
  ...BEANBAGS.map((bag) => ({
    x: bag.position[0],
    z: bag.position[2],
    r: 0.78,
  })),
  { x: 1.4, z: 5.15, r: 0.72 },
  { x: -6.35, z: -5.2, r: 0.42 },
  { x: 6.1, z: 5.05, r: 0.42 },
]

function isBlocked(x: number, z: number) {
  if (
    x < BOUNDS.minX ||
    x > BOUNDS.maxX ||
    z < BOUNDS.minZ ||
    z > BOUNDS.maxZ
  ) {
    return true
  }

  return OBSTACLES.some((obstacle) => {
    const dx = x - obstacle.x
    const dz = z - obstacle.z
    const limit = obstacle.r + ROBOT_RADIUS
    return dx * dx + dz * dz < limit * limit
  })
}

export function RobotVacuum() {
  const root = useRef<THREE.Group>(null)
  const brush = useRef<THREE.Group>(null)
  const state = useRef({
    x: 4.7,
    z: 0.8,
    heading: -2.2,
    turnLeft: 0,
    turnDirection: 1,
    nextTurn: 7,
  })

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.06)
    const robot = state.current

    if (robot.turnLeft > 0) {
      const step = Math.min(robot.turnLeft, 3.1 * dt)
      robot.heading += step * robot.turnDirection
      robot.turnLeft -= step
    } else {
      const nextX = robot.x + Math.sin(robot.heading) * SPEED * dt
      const nextZ = robot.z + Math.cos(robot.heading) * SPEED * dt

      if (isBlocked(nextX, nextZ)) {
        robot.turnLeft = Math.PI * (0.45 + Math.random() * 0.35)
        robot.turnDirection = Math.random() < 0.5 ? -1 : 1
      } else {
        robot.x = nextX
        robot.z = nextZ
      }
    }

    robot.nextTurn -= dt
    if (robot.nextTurn <= 0 && robot.turnLeft <= 0) {
      robot.turnLeft = Math.PI * (0.15 + Math.random() * 0.3)
      robot.turnDirection = Math.random() < 0.5 ? -1 : 1
      robot.nextTurn = 6 + Math.random() * 5
    }

    if (root.current) {
      root.current.position.x = robot.x
      root.current.position.z = robot.z
      root.current.rotation.y = robot.heading
    }
    if (brush.current) {
      brush.current.rotation.y += dt * 13
    }
  })

  return (
    <group ref={root} position={[4.7, 0.02, 0.8]} rotation={[0, -2.2, 0]}>
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.1, 32]} />
        <meshStandardMaterial color="#22262c" roughness={0.38} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.11, 0]} castShadow>
        <cylinderGeometry args={[0.285, 0.3, 0.02, 32]} />
        <meshStandardMaterial color="#5a6069" roughness={0.32} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.135, 0]} castShadow>
        <cylinderGeometry args={[0.255, 0.28, 0.025, 32]} />
        <meshStandardMaterial color="#383e46" roughness={0.38} metalness={0.45} />
      </mesh>

      <mesh position={[0, 0.07, 0.285]} castShadow>
        <boxGeometry args={[0.34, 0.075, 0.035]} />
        <meshStandardMaterial color="#15181c" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.15, 0.17]}>
        <boxGeometry args={[0.08, 0.02, 0.035]} />
        <meshStandardMaterial color="#0e1115" roughness={0.3} metalness={0.4} />
      </mesh>

      <mesh position={[0, 0.17, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.095, 0.06, 24]} />
        <meshStandardMaterial color="#5d636c" roughness={0.28} metalness={0.62} />
      </mesh>
      <mesh position={[0, 0.205, 0]}>
        <cylinderGeometry args={[0.088, 0.088, 0.015, 24]} />
        <meshStandardMaterial color="#838a94" roughness={0.25} metalness={0.7} />
      </mesh>

      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.155, 0.1]}>
          <cylinderGeometry args={[0.035, 0.035, 0.012, 16]} />
          <meshStandardMaterial color="#3d434b" roughness={0.4} metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 0.152, 0.12]}>
        <boxGeometry args={[0.05, 0.01, 0.02]} />
        <meshBasicMaterial color="#4ade80" />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.153, 0]}>
        <ringGeometry args={[0.2, 0.235, 40]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.34}
          side={THREE.DoubleSide}
        />
      </mesh>

      {[-0.24, 0.24].map((x) => (
        <mesh key={x} position={[x, 0.035, -0.04]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.03, 14]} />
          <meshStandardMaterial color="#14171b" roughness={0.7} />
        </mesh>
      ))}

      <group ref={brush} position={[0.26, 0.025, 0.18]}>
        {[0, 1, 2].map((index) => (
          <mesh
            key={index}
            rotation={[0, (Math.PI * 2 * index) / 3, 0]}
            position={[0, 0, 0]}
          >
            <boxGeometry args={[0.14, 0.012, 0.018]} />
            <meshStandardMaterial color="#6b7480" roughness={0.5} metalness={0.2} />
          </mesh>
        ))}
        <mesh>
          <cylinderGeometry args={[0.032, 0.032, 0.025, 12]} />
          <meshStandardMaterial color="#454c55" roughness={0.45} metalness={0.35} />
        </mesh>
      </group>
    </group>
  )
}
