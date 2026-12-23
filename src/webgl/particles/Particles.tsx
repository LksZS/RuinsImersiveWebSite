import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { seeded } from '@/lib/math'
import { shaders } from '@/shaders'
import { runtime } from '@/store/useStore'
import { frame, type WorldId } from '../timeline'
import { ADD, LAYER, particleGeometry, pointScale, shaderMat } from '../utils'
import { useWorld } from '../World'

interface EmbersProps {
  world: WorldId
  count: number
  box: [number, number, number]
  position?: [number, number, number]
  color: THREE.Color
  core: THREE.Color
  intensity?: number
  /** world-space sprite size */
  size?: number
  rise?: number
  swirl?: number
  repel?: number
  seed?: number
  renderOrder?: number
  /** extra per-frame hook (e.g. fade with the intro) */
  onFrame?: (uniforms: THREE.ShaderMaterial['uniforms']) => void
}

/** Rising embers / floating dust (GPU points, pointer repulsion in the shader). */
export function Embers({
  world,
  count,
  box,
  position = [0, 0, 0],
  color,
  core,
  intensity = 1,
  size = 0.06,
  rise = 0.5,
  swirl = 0.4,
  repel = 1,
  seed = 1,
  renderOrder = 60,
  onFrame,
}: EmbersProps) {
  const { camera } = useWorld()
  const geometry = useMemo(() => particleGeometry(count, box, seeded(seed * 9973)), [count, box, seed])
  const material = useMemo(
    () =>
      shaderMat({
        vertexShader: shaders.embersVert,
        fragmentShader: shaders.embersFrag,
        uniforms: {
          uTime: { value: 0 },
          uBox: { value: new THREE.Vector3(...box) },
          uRise: { value: rise },
          uSwirl: { value: swirl },
          uSize: { value: 100 },
          uMouse: { value: new THREE.Vector2() },
          uAspect: { value: 1 },
          uRepel: { value: 0 },
          uDrift: { value: 0 },
          uColor: { value: color },
          uCoreColor: { value: core },
          uIntensity: { value: intensity },
        },
        ...ADD,
      }),
    [box, rise, swirl, color, core, intensity],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame((state, delta) => {
    if (!frame[world].active) return
    const u = material.uniforms
    u.uTime.value = runtime.time
    u.uAspect.value = camera.aspect
    u.uMouse.value.set(runtime.mouse.sx, runtime.mouse.sy)
    u.uRepel.value = runtime.mouse.active ? repel * Math.min(1, 0.3 + runtime.mouse.speed * 1.2) : 0
    u.uSize.value = size * pointScale(camera.fov, state.size.height * state.viewport.dpr)
    u.uDrift.value += runtime.velocity * Math.min(delta, 0.1) * 2.5
    u.uIntensity.value = intensity
    onFrame?.(u)
  })

  return (
    <points
      geometry={geometry}
      material={material}
      position={position}
      frustumCulled={false}
      renderOrder={renderOrder}
    />
  )
}

interface FogProps {
  world: WorldId
  position: [number, number, number]
  size: [number, number]
  color: THREE.Color
  alpha?: number
  scale?: [number, number]
  speed?: [number, number]
  seed?: number
  renderOrder?: number
  onFrame?: (uniforms: THREE.ShaderMaterial['uniforms']) => void
}

/** A card of drifting fbm fog – stack a few at different depths for fake volumetrics. */
export function FogCard({
  world,
  position,
  size,
  color,
  alpha = 0.5,
  scale = [2.2, 1.2],
  speed = [0.02, 0.004],
  seed = 0,
  renderOrder = 10,
  onFrame,
}: FogProps) {
  const material = useMemo(
    () =>
      shaderMat({
        vertexShader: shaders.planeVert,
        fragmentShader: shaders.fogFrag,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: color },
          uAlpha: { value: alpha },
          uScale: { value: new THREE.Vector2(...scale) },
          uSpeed: { value: new THREE.Vector2(...speed) },
          uSeed: { value: seed },
        },
        ...LAYER,
        depthTest: false,
      }),
    [color, alpha, scale, speed, seed],
  )
  useEffect(() => () => material.dispose(), [material])

  useFrame(() => {
    if (!frame[world].active) return
    material.uniforms.uTime.value = runtime.time
    material.uniforms.uAlpha.value = alpha
    onFrame?.(material.uniforms)
  })

  return (
    <mesh position={position} material={material} renderOrder={renderOrder} frustumCulled={false}>
      <planeGeometry args={size} />
    </mesh>
  )
}
