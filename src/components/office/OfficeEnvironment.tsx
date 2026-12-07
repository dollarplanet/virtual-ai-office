'use client'

import { useEffect, useMemo, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { getEnvironmentLighting } from '@/office/environment'

export function OfficeEnvironment() {
  const [now, setNow] = useState(() => new Date())
  const gl = useThree((state) => state.gl)

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(interval)
  }, [])

  const environment = useMemo(() => getEnvironmentLighting(now), [now])

  useEffect(() => {
    gl.toneMappingExposure = environment.exposure
  }, [environment.exposure, gl])

  return (
    <>
      <color attach="background" args={[environment.background]} />
      <fog
        attach="fog"
        args={[environment.fog, environment.fogNear, environment.fogFar]}
      />

      <ambientLight
        intensity={environment.ambientIntensity}
        color={environment.ambientColor}
      />
      <hemisphereLight
        args={[
          environment.hemiSky,
          environment.hemiGround,
          environment.hemiIntensity,
        ]}
      />
      <directionalLight
        position={environment.sunPosition}
        intensity={environment.sunIntensity}
        color={environment.sunColor}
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
    </>
  )
}
