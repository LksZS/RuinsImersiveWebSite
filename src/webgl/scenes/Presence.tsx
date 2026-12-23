/**
 * WORLD III — PRESENCE (and the final poster).
 * A single screen-space shader over the ruin plate (see presence.frag.glsl)
 * + a stream of light leaking from the hand + dust in the shafts.
 * The pointer becomes an orb of light that bends everything around it; the
 * hand attracts the orb, and the seam of the mask flares as it gets close.
 */
import { useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ANCHORS, BUDGET, TUNE } from '@/config'
import { tex, texAspect } from '@/lib/assets'
import { damp, seeded, smoothstep } from '@/lib/math'
import { shaders } from '@/shaders'
import { runtime, useStore } from '@/store/useStore'
import { Embers } from '../particles/Particles'
import { frame, MODE } from '../timeline'
import { ADD, C, anchorUv, cover, particleGeometry, screenTriangle, shaderMat } from '../utils'
import { useWorld } from '../World'

const BOX_DUST: [number, number, number] = [10, 6, 4]
const WHITE_VIOLET = new THREE.Color(0.95, 0.9, 1)

export function PresenceScene() {
  const { camera } = useWorld()
  const size = useThree((s) => s.size)
  const aspect = size.width / Math.max(1, size.height)
  const quality = useStore((s) => s.quality)
  const budget = BUDGET[quality]

  const anchors = useMemo(
    () => ({
      face: anchorUv(ANCHORS.presence.face),
      hand: anchorUv(ANCHORS.presence.hand),
      figure: anchorUv(ANCHORS.presence.figure),
      focus: new THREE.Vector2(0.49, 0.56),
    }),
    [],
  )

  const mats = useMemo(() => {
    const plate = shaderMat({
      vertexShader: shaders.screenVert,
      fragmentShader: shaders.presenceFrag,
      uniforms: {
        uPlate: { value: tex.presence },
        uDepth: { value: tex.presenceDepth },
        uPlateAspect: { value: texAspect.presence },
        uAspect: { value: 1 },
        uTime: { value: 0 },
        uFocus: { value: anchors.focus },
        uFace: { value: anchors.face },
        uHand: { value: anchors.hand },
        uFigure: { value: anchors.figure },
        uOrb: { value: new THREE.Vector2(0.62, 0.6) },
        uParallax: { value: new THREE.Vector2() },
        uReveal: { value: 1 },
        uGrasp: { value: 0 },
        uPoster: { value: 0 },
        uLens: { value: 1 },
        uEye: { value: 0 },
        uCharge: { value: 0 },
        uGain: { value: 1.25 },
        uViolet: { value: C.violet },
        uNeon: { value: C.neon },
      },
      depthTest: false,
      depthWrite: false,
    })
    const stream = shaderMat({
      vertexShader: shaders.streamVert,
      fragmentShader: shaders.embersFrag,
      uniforms: {
        uTime: { value: 0 },
        uHandS: { value: new THREE.Vector2(0.45, 0.55) },
        uOrbS: { value: new THREE.Vector2(0.62, 0.6) },
        uAspect: { value: 1 },
        uSize: { value: 8 },
        uAmount: { value: 1 },
        uPull: { value: 1 },
        uColor: { value: C.neon },
        uCoreColor: { value: WHITE_VIOLET },
        uIntensity: { value: 1.6 },
      },
      ...ADD,
    })
    return { plate, stream }
  }, [anchors])

  const streamGeo = useMemo(() => particleGeometry(budget.stream, [0, 0, 0], seeded(321)), [budget.stream])

  const state = useMemo(
    () => ({ orb: new THREE.Vector2(0.62, 0.6), eye: 0, hs: new THREE.Vector2(), fs: new THREE.Vector2(), focus: new THREE.Vector2() }),
    [],
  )

  useFrame((three, delta) => {
    const p = frame.presence
    if (!p.active) return
    const dt = Math.min(delta, 0.1)
    const t = runtime.time
    const m = runtime.mouse
    const par = TUNE.parallax
    camera.position.set(0, 0, 5)

    // same mapping as the shader: where are the hand / face on screen right now?
    const g = p.grasp
    const zoom = 1 + g * g * 7.5
    state.focus.copy(anchors.focus).lerp(anchors.hand, smoothstep(0, 0.7, g))
    const cv = cover(aspect, texAspect.presence, state.focus, zoom)
    cv.toSurface(anchors.hand, state.hs)
    cv.toSurface(anchors.face, state.fs)

    // the orb: pointer (or an idle wander on touch), pulled in by the palm
    const idle = !m.active || performance.now() - m.lastMove > 5000
    let ox = m.x
    let oy = 1 - m.y
    if (idle) {
      ox = 0.63 + 0.15 * Math.sin(t * 0.37)
      oy = 0.56 + 0.13 * Math.sin(t * 0.53 + 1)
    }
    const dx = (state.hs.x - ox) * aspect
    const dy = state.hs.y - oy
    const pull = Math.exp(-(dx * dx + dy * dy) / 0.03) * 0.6
    ox += (state.hs.x - ox) * pull
    oy += (state.hs.y - oy) * pull
    state.orb.x = damp(state.orb.x, ox, 7, dt)
    state.orb.y = damp(state.orb.y, oy, 7, dt)
    runtime.orb.x = state.orb.x
    runtime.orb.y = 1 - state.orb.y

    const fd = Math.hypot((state.fs.x - state.orb.x) * aspect, state.fs.y - state.orb.y)
    state.eye = damp(state.eye, (1 - smoothstep(0.05, 0.42, fd)) * p.lens, 5, dt)

    const u = mats.plate.uniforms
    u.uAspect.value = aspect
    u.uTime.value = t
    u.uOrb.value.copy(state.orb)
    u.uParallax.value.set(-m.sx * 0.012 * par, -m.sy * 0.009 * par)
    u.uReveal.value = p.reveal
    u.uGrasp.value = g
    u.uPoster.value = p.poster
    u.uLens.value = p.lens * TUNE.lens * (1 - p.poster)
    u.uEye.value = state.eye
    u.uCharge.value = p.poster * runtime.hold

    // the talons close around the palm
    if (frame.mode === MODE.GRASP) frame.center.copy(state.hs)

    const su = mats.stream.uniforms
    su.uTime.value = t
    su.uAspect.value = aspect
    su.uHandS.value.copy(state.hs)
    su.uOrbS.value.copy(state.orb)
    su.uPull.value = p.lens * (1 - p.poster)
    su.uAmount.value = smoothstep(0.75, 1, p.reveal) * (1 - smoothstep(0, 0.25, g)) * (1 - p.poster * 0.5)
    su.uSize.value = three.size.height * three.viewport.dpr * 0.011
  })

  return (
    <group>
      <mesh geometry={screenTriangle} material={mats.plate} frustumCulled={false} renderOrder={-1} />
      <points geometry={streamGeo} material={mats.stream} frustumCulled={false} renderOrder={20} />
      <Embers
        world="presence"
        count={Math.floor(budget.dust * 0.6)}
        box={BOX_DUST}
        color={C.neon}
        core={WHITE_VIOLET}
        intensity={0.55}
        size={0.03}
        rise={-0.06}
        swirl={0.35}
        repel={1.4}
        seed={8}
        renderOrder={30}
        onFrame={(uniforms) => {
          const p = frame.presence
          uniforms.uIntensity.value = 0.55 * smoothstep(0.6, 1, p.reveal) * (1 - smoothstep(0, 0.4, p.grasp))
        }}
      />
    </group>
  )
}
