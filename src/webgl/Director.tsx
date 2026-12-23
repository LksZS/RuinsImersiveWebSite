/**
 * DIRECTOR — owns the render pipeline.
 *
 *   world A ─▶ FBO A ┐
 *                    ├─▶ compositor (transition shader) ─▶ bloom ─▶ film ─▶ screen
 *   world B ─▶ FBO B ┘
 *
 * Worlds are separate THREE.Scenes (see World.tsx). Each frame the timeline
 * says which one or two are on screen; only those are rendered.
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from 'postprocessing'
import { BUDGET, CHAPTERS, TUNE, type ChapterId } from '@/config'
import { audio } from '@/lib/audio'
import { damp } from '@/lib/math'
import { shaders } from '@/shaders'
import { runtime, useStore, type Quality } from '@/store/useStore'
import { FilmEffect } from './effects/FilmEffect'
import { HeroScene } from './scenes/Hero'
import { LegionScene } from './scenes/Legion'
import { MonolithScene } from './scenes/Monolith'
import { PresenceScene } from './scenes/Presence'
import { frame, PORTAL_CUT, SEAL_STAMP, updateFrame, type WorldId } from './timeline'
import { C, screenTriangle } from './utils'
import { World, worlds, type WorldHandle } from './World'

/** Scroll-position cues (fire once when the scrub crosses `at`). */
const CUES: { chapter: ChapterId; at: number; fire: (forward: boolean) => void }[] = [
  {
    chapter: 't1',
    at: 0.07,
    fire: (fwd) => {
      if (!fwd) return
      runtime.shake = Math.max(runtime.shake, 0.55)
      audio.play('impact')
    },
  },
  { chapter: 't1', at: 0.45, fire: () => audio.play('whoosh', 0.7) },
  { chapter: 't2', at: 0.3, fire: (fwd) => fwd && audio.play('riser', 0.6) },
  { chapter: 't2', at: PORTAL_CUT, fire: () => audio.play('whoosh') },
  { chapter: 't3', at: 0.55, fire: (fwd) => fwd && audio.play('impact', 0.7) },
  { chapter: 't4', at: 0.12, fire: (fwd) => fwd && audio.play('whisper', 0.8) },
  {
    chapter: 't5',
    at: SEAL_STAMP,
    fire: () => {
      runtime.flash = 1
      runtime.shake = Math.max(runtime.shake, 0.9)
      audio.play('stamp')
    },
  },
]
const CUE_INDEX = CUES.map((c) => CHAPTERS.findIndex((ch) => ch.id === c.chapter))

function createRig(gl: THREE.WebGLRenderer, quality: Quality) {
  const budget = BUDGET[quality]
  const floatOK = gl.extensions.has('EXT_color_buffer_float') || gl.extensions.has('EXT_color_buffer_half_float')
  const type = floatOK ? THREE.HalfFloatType : THREE.UnsignedByteType

  const makeRT = () =>
    new THREE.WebGLRenderTarget(4, 4, {
      type,
      depthBuffer: true,
      stencilBuffer: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      generateMipmaps: false,
    })
  const rtA = makeRT()
  const rtB = makeRT()

  // ---- compositor -------------------------------------------------------------
  const uniforms = {
    tA: { value: rtA.texture },
    tB: { value: rtB.texture },
    uMode: { value: 0 },
    uT: { value: 0 },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uHasA: { value: 1 },
    uVoid: { value: 0 },
    uCenter: { value: new THREE.Vector2(0.5, 0.5) },
    uSun: { value: new THREE.Vector2(0.5, 0.8) },
    uGodRays: { value: 0 },
    uDrain: { value: 0 },
    uWarp: { value: 0 },
    uWhite: { value: 0 },
    uSealR: { value: 0 },
    uMaxR: { value: 2 },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    uEmber: { value: C.ember },
    uCore: { value: C.emberCore },
    uViolet: { value: C.violet },
    uNeon: { value: C.neon },
    uRim: { value: C.rim },
  }
  const material = new THREE.ShaderMaterial({
    vertexShader: shaders.screenVert,
    fragmentShader: shaders.compositorFrag,
    uniforms,
    defines: { TAPS: budget.godRayTaps },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const quad = new THREE.Mesh(screenTriangle, material)
  quad.frustumCulled = false
  scene.add(quad)

  // ---- post-processing (pmndrs/postprocessing) ----------------------------------
  const composer = new EffectComposer(gl, {
    frameBufferType: type,
    multisampling: 0,
    depthBuffer: false,
    stencilBuffer: false,
  })
  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.3,
    intensity: 1,
    radius: 0.8,
    levels: quality === 'high' ? 7 : 5,
  })
  const film = new FilmEffect()
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(new EffectPass(camera, bloom))
  composer.addPass(new EffectPass(camera, film))

  gl.setClearColor(0x000000, 1)

  const fxs = { bloom: 1, ca: 1, vignette: 1, letterbox: 0, exposure: 1, tint: new THREE.Color(1, 1, 1) }
  const buffer = new THREE.Vector2()
  const warm: WorldId[] = ['monolith', 'presence', 'legion']
  let aspect = 1

  const renderWorld = (w: WorldHandle, rt: THREE.WebGLRenderTarget) => {
    gl.setRenderTarget(rt)
    gl.clear(true, true, false)
    gl.render(w.scene, w.camera)
    gl.setRenderTarget(null)
  }

  return {
    setSize(width: number, height: number) {
      composer.setSize(width, height)
      gl.getDrawingBufferSize(buffer)
      rtA.setSize(Math.max(2, buffer.x), Math.max(2, buffer.y))
      rtB.setSize(Math.max(2, buffer.x), Math.max(2, buffer.y))
      aspect = width / Math.max(1, height)
    },

    render(dt: number, time: number, reduced: boolean) {
      const f = frame
      const u = uniforms

      // ---- worlds → FBOs ----
      const wa = f.a ? worlds[f.a] : undefined
      const wb = f.b ? worlds[f.b] : undefined
      if (wa) renderWorld(wa, rtA)
      if (wb) renderWorld(wb, rtB)
      else if (warm.length) {
        // warm-up: compile + upload one idle world per frame while the preloader runs
        const next = worlds[warm[0]]
        if (next) {
          renderWorld(next, rtB)
          warm.shift()
        }
      }

      // ---- compositor uniforms ----
      u.uMode.value = f.mode
      u.uT.value = f.t
      u.uTime.value = time
      u.uAspect.value = aspect
      u.uHasA.value = wa ? 1 : 0
      u.uVoid.value = f.void
      u.uCenter.value.copy(f.center)
      u.uSun.value.copy(f.sun)
      u.uGodRays.value = f.godRays * TUNE.godRays * Math.min(1, 0.3 + 0.7 * aspect)
      u.uDrain.value = f.drain
      u.uWarp.value = f.warp
      u.uWhite.value = f.white
      u.uSealR.value = f.sealOpen ? f.sealRing : 0
      const far = Math.hypot(Math.max(f.center.x, 1 - f.center.x) * aspect, Math.max(f.center.y, 1 - f.center.y))
      u.uMaxR.value = far * 1.2 + 0.08
      u.uMouse.value.set(runtime.mouse.x, 1 - runtime.mouse.y)

      // ---- fx: ease towards the chapter's targets ----
      const t = f.fx
      fxs.bloom = damp(fxs.bloom, t.bloom, 4, dt)
      fxs.ca = damp(fxs.ca, t.ca, 6, dt)
      fxs.vignette = damp(fxs.vignette, t.vignette, 4, dt)
      fxs.letterbox = damp(fxs.letterbox, t.letterbox, 3, dt)
      fxs.exposure = damp(fxs.exposure, t.exposure, 4, dt)
      fxs.tint.lerp(t.tint, 1 - Math.exp(-3 * dt))

      bloom.intensity = 0.65 * fxs.bloom * TUNE.bloom
      film.u('uTime').value = time
      film.u('uCA').value = 0.0042 * fxs.ca * TUNE.chroma
      film.u('uVignette').value = 0.9 * fxs.vignette * TUNE.vignette
      film.u('uGrain').value = TUNE.grain
      film.u('uExposure').value = fxs.exposure * TUNE.exposure
      // letterbox only makes sense on wide screens
      const wide = THREE.MathUtils.smoothstep(aspect, 1.2, 1.7)
      film.u('uLetterbox').value = fxs.letterbox * 0.062 * wide
      film.u<THREE.Vector3>('uTint').value.set(fxs.tint.r, fxs.tint.g, fxs.tint.b)
      const fl = runtime.flash * runtime.flash * 2.4
      film.u<THREE.Vector3>('uFlash').value.set(fl * 1.0, fl * 0.92, fl * 0.84)
      const sh = reduced ? 0 : runtime.shake * 0.011
      film
        .u<THREE.Vector2>('uShake')
        .value.set(Math.sin(time * 91.7) * sh, Math.cos(time * 77.3) * sh * 1.3)

      composer.render(dt)
    },

    dispose() {
      rtA.dispose()
      rtB.dispose()
      material.dispose()
      composer.dispose()
    },
  }
}

export function Director() {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  const quality = useStore((s) => s.quality)
  const reduced = useStore((s) => s.reducedMotion)

  const rig = useMemo(() => createRig(gl, quality), [gl, quality])
  useEffect(() => () => rig.dispose(), [rig])
  useEffect(() => {
    rig.setSize(size.width, size.height)
  }, [rig, size, dpr])

  const prev = useMemo(() => runtime.progress.slice(), [])

  // 1) before the worlds update: scroll → frame, decays, cues
  useFrame((state, delta) => {
    runtime.time = state.clock.elapsedTime
    updateFrame(runtime, reduced)
    const real = Math.min(delta, 1)
    runtime.flash = damp(runtime.flash, 0, 4.5, real)
    if (runtime.hold <= 0.001) runtime.shake = damp(runtime.shake, 0, 6, real)
    for (let i = 0; i < CUES.length; i++) {
      const ci = CUE_INDEX[i]
      const was = prev[ci] >= CUES[i].at
      const is = runtime.progress[ci] >= CUES[i].at
      if (was !== is) CUES[i].fire(is)
    }
    for (let i = 0; i < prev.length; i++) prev[i] = runtime.progress[i]
  }, -1)

  // 2) after the worlds updated their uniforms: render everything
  useFrame((state, delta) => {
    rig.render(Math.min(delta, 0.1), state.clock.elapsedTime, reduced)
  }, 1)

  return (
    <>
      <World id="hero" fov={38}>
        <HeroScene />
      </World>
      <World id="monolith" fov={40} near={0.03}>
        <MonolithScene />
      </World>
      <World id="presence" fov={40}>
        <PresenceScene />
      </World>
      <World id="legion" fov={46}>
        <LegionScene />
      </World>
    </>
  )
}
