/**
 * WORLD II — THE MONOLITH (amethyst).
 *   backdrop plate (screen space, pseudo-depth parallax) · HDR light card ·
 *   extruded stone letters "CROWN" with emissive inner walls · the sovereign
 *   from behind (mantle animated in the vertex shader) · obsidian spires that
 *   burst into sparks under the pointer · mist · dust.
 * T2: he walks into the light, the camera follows straight through the
 * counter of the "O" (FOV opens, the camera rolls, the compositor warps).
 */
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ANCHORS, BUDGET, TUNE } from '@/config'
import { audio } from '@/lib/audio'
import { tex, texAspect } from '@/lib/assets'
import { clamp, damp, ease, lerp, seeded, smoothstep } from '@/lib/math'
import { shaders } from '@/shaders'
import { runtime, useStore } from '@/store/useStore'
import { buildWord, LETTER } from '../geometry/letters'
import { layerMaterial } from '../materials/layer'
import { Embers, FogCard } from '../particles/Particles'
import { frame } from '../timeline'
import { ADD, C, anchorUv, pointScale, screenTriangle, shaderMat, viewSize } from '../utils'
import { useWorld } from '../World'

const FOV = 40
const CAM = { y: 2, z: 14 }
const LETTER_Z = -12
const FIG_Z = 3
const FOG_VIOLET = new THREE.Color(0.07, 0.045, 0.16)
const MIST = new THREE.Color(0.2, 0.14, 0.42)
const LIGHT_DIR = new THREE.Vector3(0, 0.25, -1)
const BOX_DUST: [number, number, number] = [30, 12, 22]
const BURSTS = 8
const PER_BURST = 44

export function MonolithScene() {
  const { camera } = useWorld()
  const size = useThree((s) => s.size)
  const aspect = size.width / Math.max(1, size.height)
  const quality = useStore((s) => s.quality)
  const budget = BUDGET[quality]

  const word = useMemo(() => buildWord('CROWN'), [])

  /* ------------------------------------------------------------ layout -- */
  const layout = useMemo(() => {
    const portrait = aspect < 1
    const vl = viewSize(FOV, aspect, CAM.z - LETTER_Z)
    // fit by height, but never wider than the frame at the end of the dolly-in (camera z = 10.5)
    const half = Math.max(word.portalX, word.total - word.portalX)
    const vEnd = viewSize(FOV, aspect, 10.5 - LETTER_Z)
    const s = Math.min((vl.h * 0.35) / LETTER.height, (vEnd.w * 0.45) / half)
    const baseY = CAM.y + (0.47 - 0.5) * vl.h
    const holeY = baseY + word.portalY * s
    const vf = viewSize(FOV, aspect, CAM.z - FIG_Z)
    const fh = vf.h * (portrait ? 0.56 : 0.7)
    const feetY = CAM.y + (0.085 - 0.5) * vf.h
    return {
      s,
      baseY,
      holeY,
      holeBottom: baseY + 1.3 * s,
      fig: { w: fh * texAspect.backFigure, h: fh, y: feetY + (0.938 - 0.5) * fh },
      xs: clamp(aspect / 1.78, 0.78, 1.2),
      card: { w: word.total * s * 1.5, h: LETTER.height * s * 2.6 },
    }
  }, [aspect, word])

  const crystals = useMemo(() => {
    const r = seeded(42)
    return Array.from({ length: 12 }, (_, i) => {
      const side = i % 2 ? 1 : -1
      return {
        side,
        x: side * (9.2 + r() * 8.5),
        z: lerp(-8, 6, r()),
        h: 3 + r() * 5.5,
        rad: 0.45 + r() * 0.9,
        lean: side * (0.12 + r() * 0.45),
        tilt: (r() - 0.5) * 0.3,
        spin: r() * Math.PI,
      }
    })
  }, [])

  /* --------------------------------------------------------- materials -- */
  const mats = useMemo(() => {
    const plate = shaderMat({
      vertexShader: shaders.screenVert,
      fragmentShader: shaders.plateFrag,
      uniforms: {
        uPlate: { value: tex.monolithLand },
        uDepth: { value: tex.monolithLandDepth },
        uPlateAspect: { value: texAspect.monolithLand },
        uAspect: { value: 1 },
        uFocus: { value: anchorUv(ANCHORS.monolithLand.glow) },
        uZoom: { value: 1 },
        uParallax: { value: new THREE.Vector2() },
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(0.95, 0.9, 1.1) },
        uGain: { value: 0.95 },
        uGlow: { value: new THREE.Vector4(0.5, 0.5, 0.07, 1.4) },
        uGlowColor: { value: C.rim },
      },
      depthTest: false,
      depthWrite: false,
    })
    const g = anchorUv(ANCHORS.monolithLand.glow)
    plate.uniforms.uGlow.value.set(g.x, g.y, 0.075, 1.5)

    const card = shaderMat({
      vertexShader: shaders.planeVert,
      fragmentShader: shaders.glowFrag,
      uniforms: {
        uColorA: { value: new THREE.Color(1.0, 0.9, 0.82) },
        uColorB: { value: C.violet },
        uIntensity: { value: 2.4 },
        uPower: { value: 2.2 },
        uStretch: { value: new THREE.Vector2(1, 1.25) },
      },
      ...ADD,
      depthTest: true,
    })

    const letters = word.letters.map((l) =>
      shaderMat({
        vertexShader: shaders.meshVert,
        fragmentShader: shaders.lettersFrag,
        uniforms: {
          uStone: { value: tex.stone },
          uSize: { value: new THREE.Vector2(l.w, LETTER.height) },
          uDepthZ: { value: LETTER.depth },
          uGlow: { value: 1 },
          uReveal: { value: 1 },
          uTime: { value: 0 },
          uRim: { value: C.rim },
          uNeon: { value: C.neon },
        },
        side: THREE.DoubleSide,
      }),
    )

    const figure = layerMaterial(tex.backFigure, tex.backFigureDepth)
    figure.uniforms.uRimColor.value = C.neon
    figure.uniforms.uFogColor.value = FOG_VIOLET
    figure.uniforms.uWindShape.value.set(0.5, 0.8, 0.75)

    const spires = crystals.map(() =>
      shaderMat({
        vertexShader: shaders.meshVert,
        fragmentShader: shaders.crystalFrag,
        uniforms: {
          uNeon: { value: C.neon },
          uRim: { value: C.rim },
          uLightDir: { value: LIGHT_DIR },
          uHit: { value: 0 },
          uFogColor: { value: FOG_VIOLET },
          uFogNear: { value: 8 },
          uFogFar: { value: 34 },
          uReveal: { value: 1 },
        },
        side: THREE.DoubleSide,
      }),
    )

    const bursts = shaderMat({
      vertexShader: shaders.burstVert,
      fragmentShader: shaders.embersFrag,
      uniforms: {
        uOrigins: { value: Array.from({ length: BURSTS }, () => new THREE.Vector3()) },
        uTimes: { value: new Array(BURSTS).fill(-100) },
        uTime: { value: 0 },
        uSize: { value: 100 },
        uColor: { value: C.neon },
        uCoreColor: { value: new THREE.Color(1, 0.95, 1) },
        uIntensity: { value: 2.6 },
      },
      ...ADD,
    })
    return { plate, card, letters, figure, spires, bursts }
  }, [word, crystals])

  const burstGeo = useMemo(() => {
    const r = seeded(99)
    const n = BURSTS * PER_BURST
    const position = new Float32Array(n * 3)
    const dir = new Float32Array(n * 3)
    const slot = new Float32Array(n)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2
      const up = 0.2 + r() * 0.9
      const sp = 0.8 + r() * 2.6
      dir[i * 3] = Math.cos(a) * sp * (1 - up * 0.5)
      dir[i * 3 + 1] = up * sp
      dir[i * 3 + 2] = Math.sin(a) * sp * (1 - up * 0.5)
      slot[i] = Math.floor(i / PER_BURST)
      seed[i] = r()
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(position, 3))
    g.setAttribute('aDir', new THREE.BufferAttribute(dir, 3))
    g.setAttribute('aSlot', new THREE.BufferAttribute(slot, 1))
    g.setAttribute('aSeedB', new THREE.BufferAttribute(seed, 1))
    return g
  }, [])

  const figRef = useRef<THREE.Mesh>(null)
  const spireRefs = useRef<(THREE.Mesh | null)[]>([])
  const state = useMemo(
    () => ({
      hit: crystals.map(() => 0),
      hot: crystals.map(() => false),
      last: crystals.map(() => -10),
      slot: 0,
      tip: new THREE.Vector3(),
      ndc: new THREE.Vector3(),
    }),
    [crystals],
  )

  /* ------------------------------------------------------------- frame -- */
  useFrame((three, delta) => {
    const mo = frame.monolith
    if (!mo.active) return
    const dt = Math.min(delta, 0.1)
    const t = runtime.time
    const m = runtime.mouse
    const par = TUNE.parallax
    const fl = mo.flight

    // ---- camera: dolly-in, then the flight through the O -------------------
    const dz = lerp(CAM.z, 10.5, ease.inOutSine(mo.dolly))
    const endZ = LETTER_Z - 4.5
    const free = 1 - smoothstep(0, 0.35, fl)
    camera.position.set(
      m.sx * 0.5 * par * free,
      lerp(CAM.y + mo.dolly * 0.25 + m.sy * 0.22 * par * free, layout.holeY, smoothstep(0, 0.55, fl)),
      lerp(dz, endZ, fl),
    )
    camera.rotation.set(0, 0, fl * fl * 0.42 + Math.sin(t * 0.2) * 0.003)
    const fov = lerp(FOV, 84, Math.pow(fl, 1.4))
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }

    // ---- backdrop -------------------------------------------------------------
    const pu = mats.plate.uniforms
    pu.uAspect.value = aspect
    pu.uTime.value = t
    pu.uZoom.value = 1 + mo.dolly * 0.05 + fl * 0.6
    pu.uParallax.value.set(-m.sx * 0.02 * par * free, -m.sy * 0.012 * par * free)
    mats.card.uniforms.uIntensity.value = 2.2 + 0.25 * Math.sin(t * 0.9) + fl * 5

    // ---- letters -----------------------------------------------------------------
    mats.letters.forEach((mat) => {
      mat.uniforms.uTime.value = t
      mat.uniforms.uGlow.value = 1 + fl * 2.5
    })

    // ---- the sovereign: walks into the light --------------------------------------
    const en = mo.enter
    const fu = mats.figure.uniforms
    fu.uTime.value = t
    fu.uWind.value = (1 + en * 1.4) * TUNE.windForce
    fu.uScale.value = layout.fig.h
    fu.uGain.value = 0.9
    fu.uRim.value = 1.5 + en * 2
    fu.uSil.value = smoothstep(0.15, 0.95, en) * 0.9
    fu.uAlpha.value = 1 - smoothstep(0.84, 1, en)
    fu.uParallax.value.set(-m.sx * 0.014 * par * free, -m.sy * 0.008 * par * free)
    const fig = figRef.current
    if (fig) {
      const k = ease.inOutSine(en)
      const sc = lerp(1, 0.55, k)
      const endY = layout.holeBottom + (0.938 - 0.5) * layout.fig.h * 0.55
      const walk = Math.sin(t * 2.4) * 0.03 * Math.sin(en * Math.PI)
      fig.position.set(0, lerp(layout.fig.y, endY, k * k) + walk, lerp(FIG_Z, LETTER_Z + 1.2, k))
      fig.scale.setScalar(sc)
    }

    // ---- spires: hover → pulse + spark burst ----------------------------------------
    const bu = mats.bursts.uniforms
    bu.uTime.value = t
    bu.uSize.value = 0.07 * pointScale(camera.fov, three.size.height * three.viewport.dpr)
    spireRefs.current.forEach((mesh, i) => {
      if (!mesh) return
      const c = crystals[i]
      state.tip.set(0, c.h * 0.72, 0).applyMatrix4(mesh.matrixWorld)
      state.ndc.copy(state.tip).project(camera)
      const d = Math.hypot((state.ndc.x - m.nx) * aspect, state.ndc.y - m.ny)
      const hot = m.active && fl < 0.05 && state.ndc.z < 1 && d < 0.17
      if (hot && !state.hot[i] && t - state.last[i] > 0.7) {
        state.slot = (state.slot + 1) % BURSTS
        ;(bu.uOrigins.value as THREE.Vector3[])[state.slot].copy(state.tip)
        ;(bu.uTimes.value as number[])[state.slot] = t
        state.last[i] = t
        audio.play('tick', 0.6)
      }
      state.hot[i] = hot
      state.hit[i] = damp(state.hit[i], hot ? 1 : 0, hot ? 14 : 2.5, dt)
      mats.spires[i].uniforms.uHit.value = state.hit[i]
    })
  })

  /* ------------------------------------------------------------ render -- */
  return (
    <group>
      <mesh geometry={screenTriangle} material={mats.plate} frustumCulled={false} renderOrder={-1} />

      <mesh position={[0, layout.holeY, LETTER_Z - 3]} material={mats.card} renderOrder={2}>
        <planeGeometry args={[layout.card.w, layout.card.h]} />
      </mesh>

      <group position={[-word.portalX * layout.s, layout.baseY, LETTER_Z]} scale={layout.s}>
        {word.letters.map((l, i) => (
          <mesh key={l.char} geometry={l.geometry} material={mats.letters[i]} position={[l.x, 0, 0]} />
        ))}
      </group>

      {crystals.map((c, i) => (
        <mesh
          key={i}
          ref={(el) => {
            spireRefs.current[i] = el
          }}
          position={[c.side * Math.max(Math.abs(c.x) * layout.xs, viewSize(FOV, aspect, CAM.z - c.z).w * 0.44), -1.6, c.z]}
          rotation={[c.tilt, c.spin, c.lean]}
          material={mats.spires[i]}
        >
          <coneGeometry args={[c.rad, c.h, 5, 1]} onUpdate={(g) => g.translate(0, c.h / 2, 0)} />
        </mesh>
      ))}

      <FogCard
        world="monolith"
        position={[0, layout.baseY - 0.5, LETTER_Z + 3]}
        size={[70, 9]}
        color={MIST}
        alpha={0.6}
        scale={[3, 1]}
        speed={[0.025, 0.004]}
        seed={4.2}
        renderOrder={10}
      />

      <mesh ref={figRef} position={[0, layout.fig.y, FIG_Z]} material={mats.figure} renderOrder={40}>
        <planeGeometry args={[layout.fig.w, layout.fig.h, 28, 40]} />
      </mesh>

      <FogCard
        world="monolith"
        position={[0, -0.8, 6.5]}
        size={[26, 5]}
        color={MIST}
        alpha={0.5}
        scale={[2.4, 0.9]}
        speed={[-0.03, 0.005]}
        seed={9.4}
        renderOrder={45}
      />

      <points geometry={burstGeo} material={mats.bursts} frustumCulled={false} renderOrder={58} />

      <Embers
        world="monolith"
        count={budget.dust}
        box={BOX_DUST}
        position={[0, 3, -1]}
        color={C.neon}
        core={C.rim}
        intensity={0.9}
        size={0.06}
        rise={0.1}
        swirl={0.7}
        seed={5}
        renderOrder={60}
      />
    </group>
  )
}
