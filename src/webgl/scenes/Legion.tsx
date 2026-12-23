/**
 * WORLD V — THE HOLLOW HOST (ember back-light, violet seams).
 * Hundreds of sentinels as instanced billboards on a seamless conveyor
 * (legion.vert.glsl). T4 "awakening" lights the seams unit by unit before the
 * back-light reveals the silhouettes. The pointer orbits the camera slightly.
 */
import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ANCHORS, BUDGET, TUNE } from '@/config'
import { tex, texAspect } from '@/lib/assets'
import { lerp, smoothstep } from '@/lib/math'
import { shaders } from '@/shaders'
import { runtime, useStore } from '@/store/useStore'
import { Embers, FogCard } from '../particles/Particles'
import { frame } from '../timeline'
import { C, LAYER, screenTriangle, shaderMat } from '../utils'
import { useWorld } from '../World'

const FOV = 46
const SPACING = 4.6
const Z_NEAR = 12
const SPRITE_H = 5.6
const FOG = new THREE.Color(0.075, 0.026, 0.012)
const HAZE = new THREE.Color(0.2, 0.07, 0.03)
const BOX_EMBERS: [number, number, number] = [36, 12, 40]

export function LegionScene() {
  const { camera } = useWorld()
  const size = useThree((s) => s.size)
  const aspect = size.width / Math.max(1, size.height)
  const quality = useStore((s) => s.quality)
  const budget = BUDGET[quality]

  const geometry = useMemo(() => {
    const cols = quality === 'high' ? 16 : 12
    const rows = Math.max(8, Math.floor(budget.host / cols))
    const base = new THREE.PlaneGeometry(1, 1)
    base.translate(0, 0.5, 0)
    const g = new THREE.InstancedBufferGeometry()
    g.index = base.index
    g.setAttribute('position', base.getAttribute('position'))
    g.setAttribute('uv', base.getAttribute('uv'))
    const n = cols * rows
    const offset = new Float32Array(n * 3)
    const cell = new Float32Array(n * 2)
    let i = 0
    // far → near, so plain alpha blending is already sorted
    for (let r = rows - 1; r >= 0; r--) {
      for (let c = 0; c < cols; c++) {
        const side = c % 2 ? 1 : -1
        const k = Math.floor(c / 2)
        offset[i * 3] = side * (2.1 + k * 3.3)
        offset[i * 3 + 1] = -(1 - ANCHORS.sentinel.feet) * SPRITE_H
        offset[i * 3 + 2] = Z_NEAR - r * SPACING
        cell[i * 2] = c
        cell[i * 2 + 1] = r
        i++
      }
    }
    g.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offset, 3))
    g.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2))
    g.instanceCount = n
    return g
  }, [quality, budget.host])

  const mats = useMemo(() => {
    const sky = shaderMat({
      vertexShader: shaders.screenVert,
      fragmentShader: shaders.hostSkyFrag,
      uniforms: {
        uTime: { value: 0 },
        uAspect: { value: 1 },
        uAwaken: { value: 1 },
        uHorizon: { value: 0.48 },
        uMarch: { value: 0 },
        uEmber: { value: C.ember },
        uCore: { value: C.emberCore },
        uViolet: { value: C.violet },
      },
      depthTest: false,
      depthWrite: false,
    })
    const host = shaderMat({
      vertexShader: shaders.legionVert,
      fragmentShader: shaders.legionFrag,
      uniforms: {
        uMap: { value: tex.sentinel },
        uMarch: { value: 0 },
        uSpacing: { value: SPACING },
        uSprite: { value: new THREE.Vector2(SPRITE_H * texAspect.sentinel, SPRITE_H) },
        uAwaken: { value: 1 },
        uTime: { value: 0 },
        uFogColor: { value: FOG },
        uFogNear: { value: 12 },
        uFogFar: { value: 78 },
        uRimColor: { value: C.ember },
        uSeamColor: { value: C.neon },
        uSlit: { value: new THREE.Vector2(ANCHORS.sentinel.slit[0], 1 - ANCHORS.sentinel.slit[1]) },
      },
      ...LAYER,
      depthTest: false,
    })
    return { sky, host }
  }, [])

  useFrame(() => {
    const l = frame.legion
    if (!l.active) return
    const t = runtime.time
    const m = runtime.mouse
    const par = TUNE.parallax
    const aw = l.awaken

    // limited orbit from the pointer; the camera sinks into the ranks as they wake
    const pitch = lerp(0.1, 0.045, smoothstep(0, 1, aw)) + m.sy * 0.045 * par
    const yaw = -m.sx * 0.13 * par
    camera.position.set(m.sx * 1.1 * par, lerp(2.6, 1.8, smoothstep(0.3, 1, aw)) + m.sy * 0.25 * par, 10)
    camera.rotation.set(pitch, yaw, 0, 'YXZ')
    if (camera.fov !== FOV) {
      camera.fov = FOV
      camera.updateProjectionMatrix()
    }

    const march = l.march * 26 + t * 0.55
    const su = mats.sky.uniforms
    su.uTime.value = t
    su.uAspect.value = aspect
    su.uAwaken.value = aw
    su.uMarch.value = march
    su.uHorizon.value = 0.5 - (0.5 * Math.tan(pitch)) / Math.tan(THREE.MathUtils.degToRad(FOV) / 2)

    const hu = mats.host.uniforms
    hu.uTime.value = t
    hu.uAwaken.value = aw
    hu.uMarch.value = march
  })

  return (
    <group>
      <mesh geometry={screenTriangle} material={mats.sky} frustumCulled={false} renderOrder={-1} />
      <mesh geometry={geometry} material={mats.host} frustumCulled={false} renderOrder={10} />
      <FogCard
        world="legion"
        position={[0, 2.4, -34]}
        size={[150, 22]}
        color={HAZE}
        alpha={0.9}
        scale={[3, 1]}
        speed={[0.012, 0.003]}
        seed={1.3}
        renderOrder={20}
        onFrame={(u) => {
          u.uAlpha.value = 0.9 * smoothstep(0.45, 1, frame.legion.awaken)
        }}
      />
      <FogCard
        world="legion"
        position={[0, 1.2, -6]}
        size={[60, 8]}
        color={HAZE}
        alpha={0.6}
        scale={[2.4, 0.8]}
        speed={[-0.02, 0.004]}
        seed={6.1}
        renderOrder={21}
        onFrame={(u) => {
          u.uAlpha.value = 0.6 * smoothstep(0.5, 1, frame.legion.awaken)
        }}
      />
      <Embers
        world="legion"
        count={Math.floor(budget.embers * 0.6)}
        box={BOX_EMBERS}
        position={[0, 5, -12]}
        color={C.ember}
        core={C.emberCore}
        intensity={2}
        size={0.085}
        rise={0.5}
        swirl={0.6}
        seed={12}
        renderOrder={60}
        onFrame={(u) => {
          u.uIntensity.value = 2 * smoothstep(0.5, 1, frame.legion.awaken)
        }}
      />
    </group>
  )
}
