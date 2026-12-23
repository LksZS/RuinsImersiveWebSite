/**
 * WORLD I — RUIN (ember).
 * Layer stack, far → near:
 *   sky plate + eclipse (screen space) · far / mid sentinels · stone title
 *   (pre-fractured shards) · flanking sentinels · the sovereign · low fog ·
 *   rubble silhouettes · embers · dust
 * The camera only translates (pointer parallax + breathing), so every layer's
 * screen position is `0.5 + world / viewSize(depth)` — easy to art-direct.
 */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { ANCHORS, BUDGET, TUNE } from '@/config'
import { tex, texAspect, titleLayout } from '@/lib/assets'
import { shaders } from '@/shaders'
import { runtime, useStore } from '@/store/useStore'
import { createShardGeometry } from '../geometry/shards'
import { layerMaterial } from '../materials/layer'
import { Embers, FogCard } from '../particles/Particles'
import { frame } from '../timeline'
import { C, LAYER, anchorUv, cover, screenTriangle, shaderMat, viewSize } from '../utils'
import { useWorld } from '../World'

const FOV = 38
const CAM_Z = 12
const Z = { title: -9, figure: -3, big: -6, mid: -15, far: -26 }
const FOG_EMBER = new THREE.Color(0.09, 0.03, 0.015)
const FOG_GLOW = new THREE.Color(0.2, 0.065, 0.025)
const SMOKE = new THREE.Color(0.03, 0.012, 0.007)
const SEAM = new THREE.Color(0.8, 0.68, 1.0)
const BOX_EMBERS: [number, number, number] = [28, 14, 12]
const BOX_DUST: [number, number, number] = [14, 8, 4]
const DUST_COLOR = new THREE.Color(0.9, 0.5, 0.3)

export function HeroScene() {
  const { camera } = useWorld()
  const size = useThree((s) => s.size)
  const aspect = size.width / Math.max(1, size.height)
  const quality = useStore((s) => s.quality)
  const budget = BUDGET[quality]

  /* ------------------------------------------------------------ layout -- */
  const layout = useMemo(() => {
    const view = (z: number) => viewSize(FOV, aspect, CAM_Z - z)
    const portrait = aspect < 1

    // sky: choose the cover focus so the painted glow lands where we want the sun
    const zoom = 1.14
    const glow = anchorUv(ANCHORS.heroSky.sun)
    const target = new THREE.Vector2(0.5, portrait ? 0.76 : 0.745)
    const pre = cover(aspect, texAspect.heroSky, new THREE.Vector2(0.5, 0.5), zoom)
    const focus = new THREE.Vector2(glow.x - (target.x - 0.5) * pre.sx, glow.y - (target.y - 0.5) * pre.sy)
    const cv = cover(aspect, texAspect.heroSky, focus, zoom)
    const sun = cv.toSurface(glow)
    const groundY = cv.toSurface(new THREE.Vector2(0.5, 0.16)).y // painted rubble horizon

    // title: line 1 is centred on the eclipse
    const vt = view(Z.title)
    const tw = Math.min(vt.w * (portrait ? 0.98 : 0.64), vt.h * 1.5)
    const th = tw / 2
    const title = {
      w: tw,
      h: th,
      x: (sun.x - 0.5) * vt.w,
      y: (sun.y - 0.5) * vt.h - (titleLayout.line1Y - 0.5) * th,
    }

    // the sovereign: knees are cut by the bottom of the frame (hidden by rubble)
    const vf = view(Z.figure)
    const fh = vf.h * (portrait ? 0.6 : 0.7)
    const figure = { w: fh * texAspect.heroFigure, h: fh, y: -vf.h * 0.53 + fh / 2 }

    // sentinels
    const sa = texAspect.sentinel
    const mk = (
      z: number,
      heightFrac: number,
      xFrac: number,
      anchor: 'head' | 'feet',
      screenY: number,
      gain: number,
      fog: number,
      order: number,
      flip: number,
      phase: number,
    ) => {
      const v = view(z)
      const h = v.h * heightFrac
      const ay = (screenY - 0.5) * v.h
      const y =
        anchor === 'head' ? ay - (0.5 - ANCHORS.sentinel.head) * h : ay + (ANCHORS.sentinel.feet - 0.5) * h
      return { x: xFrac * v.w, y, z, w: h * sa, h, gain, fog, order, flip, phase }
    }
    const bigX = portrait ? 0.82 : Math.max(0.5 - 0.129 / aspect, 0.34 + 0.195 / aspect)
    const sentinels = [
      mk(Z.far, 0.3, -0.19, 'feet', groundY + 0.01, 0.4, 0.62, 4, 0, 0.3),
      mk(Z.far, 0.27, 0.215, 'feet', groundY + 0.015, 0.4, 0.66, 4, 1, 1.9),
      mk(Z.mid, 0.62, portrait ? -0.36 : -0.295, 'feet', groundY - 0.05, 0.5, 0.36, 10, 0, 4.1),
      mk(Z.mid, 0.62, portrait ? 0.36 : 0.295, 'feet', groundY - 0.05, 0.5, 0.36, 10, 1, 2.6),
      mk(Z.big, 1.25, -bigX, 'head', 0.955, 0.7, 0.03, 30, 0, 5.2),
      mk(Z.big, 1.25, bigX, 'head', 0.955, 0.7, 0.03, 30, 1, 0.9),
    ]

    // rubble + fog cards
    const vr1 = view(0.5)
    const vr2 = view(3.5)
    const vfog1 = view(-12)
    const vfog2 = view(-1.5)
    return {
      zoom,
      focus,
      sun,
      title,
      figure,
      sentinels,
      rubble: [
        { z: 0.5, w: vr1.w * 1.5, h: vr1.h * 0.42, y: -vr1.h * 0.6 + vr1.h * 0.21, seed: 3.7, freq: 9, height: 0.82, rim: 0.5 },
        { z: 3.5, w: vr2.w * 1.6, h: vr2.h * 0.36, y: -vr2.h * 0.62 + vr2.h * 0.18, seed: 11.3, freq: 6, height: 0.9, rim: 0.2 },
      ],
      fogFar: { size: [vfog1.w * 1.6, vfog1.h * 0.9] as [number, number], y: -vfog1.h * 0.12 },
      fogLow: { size: [vfog2.w * 1.5, vfog2.h * 0.55] as [number, number], y: -vfog2.h * 0.34 },
    }
  }, [aspect])

  /* --------------------------------------------------------- materials -- */
  const mats = useMemo(() => {
    const sky = shaderMat({
      vertexShader: shaders.screenVert,
      fragmentShader: shaders.skyFrag,
      uniforms: {
        uPlate: { value: tex.heroSky },
        uPlateAspect: { value: texAspect.heroSky },
        uAspect: { value: 1 },
        uFocus: { value: new THREE.Vector2(0.5, 0.5) },
        uZoom: { value: 1 },
        uShift: { value: new THREE.Vector2() },
        uTime: { value: 0 },
        uSun: { value: new THREE.Vector2(0.5, 0.75) },
        uSunR: { value: 0.052 },
        uSunScale: { value: 1 },
        uIntro: { value: 0 },
        uDim: { value: 1 },
        uEmber: { value: C.ember },
        uCore: { value: C.emberCore },
      },
      depthTest: false,
      depthWrite: false,
    })

    const title = shaderMat({
      vertexShader: shaders.titleVert,
      fragmentShader: shaders.titleFrag,
      uniforms: {
        uMask: { value: tex.title },
        uStone: { value: tex.stone },
        uTime: { value: 0 },
        uAspect: { value: 2 },
        uIntro: { value: 0 },
        uCrack: { value: 0 },
        uSub: { value: 0 },
        uSplit: { value: titleLayout.split },
        uSunUv: { value: new THREE.Vector2(0.5, 0.6) },
        uDim: { value: 1 },
        uEmber: { value: C.ember },
        uCore: { value: C.emberCore },
        uShatter: { value: 0 },
        uOrigin: { value: new THREE.Vector2() },
        uMaxDist: { value: 10 },
        uForce: { value: 1 },
      },
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide,
    })

    const figure = layerMaterial(tex.heroFigure, tex.heroFigureDepth)
    figure.uniforms.uRimColor.value = C.ember
    figure.uniforms.uGlowColor.value = SEAM
    figure.uniforms.uGlow.value.set(
      ANCHORS.heroFigure.seam[0],
      1 - ANCHORS.heroFigure.seam[1],
      0.0042,
      0,
    )
    figure.uniforms.uGlowStretch.value = 9

    const sentinels = Array.from({ length: 6 }, () => {
      const m = layerMaterial(tex.sentinel, tex.sentinelDepth)
      m.uniforms.uRimColor.value = C.ember
      m.uniforms.uFogColor.value = FOG_EMBER
      m.uniforms.uGlowColor.value = C.neon
      m.uniforms.uGlow.value.set(ANCHORS.sentinel.slit[0], 1 - ANCHORS.sentinel.slit[1], 0.011, 0)
      m.uniforms.uGlowStretch.value = 3.2
      return m
    })

    const rubble = [0, 1].map(() =>
      shaderMat({
        vertexShader: shaders.planeVert,
        fragmentShader: shaders.rubbleFrag,
        uniforms: {
          uSeed: { value: 0 },
          uFreq: { value: 8 },
          uHeight: { value: 0.8 },
          uBase: { value: new THREE.Color(0.004, 0.002, 0.002) },
          uRim: { value: C.ember },
          uRimAmt: { value: 0.4 },
          uDim: { value: 1 },
        },
        ...LAYER,
        depthTest: false,
      }),
    )
    return { sky, title, figure, sentinels, rubble }
  }, [])

  const titleGeo = useMemo(
    () => createShardGeometry(layout.title.w, layout.title.h, budget.shardCols, budget.shardRows),
    [layout.title.w, layout.title.h, budget],
  )
  useEffect(() => () => titleGeo.dispose(), [titleGeo])

  /* ------------------------------------------------------------- frame -- */
  useFrame(() => {
    const h = frame.hero
    if (!h.active) return
    const t = runtime.time
    const m = runtime.mouse
    const intro = runtime.intro
    const par = TUNE.parallax

    // camera: translate only
    const push = h.scroll * 0.7 + h.push * 1.3
    camera.position.set(
      m.sx * 0.45 * par,
      m.sy * 0.22 * par + Math.sin(t * 0.27) * 0.05,
      CAM_Z - push + Math.sin(t * 0.4) * 0.1,
    )
    camera.rotation.set(0, 0, Math.sin(t * 0.13) * 0.004)
    if (camera.fov !== FOV) {
      camera.fov = FOV
      camera.updateProjectionMatrix()
    }

    // sky + eclipse
    const su = mats.sky.uniforms
    const shiftX = m.sx * 0.004 * par
    const shiftY = m.sy * 0.003 * par
    su.uAspect.value = aspect
    su.uFocus.value.copy(layout.focus)
    su.uZoom.value = layout.zoom
    su.uShift.value.set(shiftX, shiftY)
    su.uSun.value.copy(layout.sun)
    // on narrow screens the eclipse (measured in screen heights) must shrink
    const sunScale = Math.min(1, 0.4 + 0.6 * aspect)
    su.uSunScale.value = sunScale
    su.uSunR.value = 0.052 * sunScale
    su.uDim.value = Math.min(1, 0.72 + 0.28 * aspect)
    su.uTime.value = t
    su.uIntro.value = intro.sun
    frame.sun.set(layout.sun.x - shiftX, layout.sun.y - shiftY)

    // title: where does the eclipse sit on the title plane right now?
    const d = camera.position.z - Z.title
    const vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(FOV) / 2)
    const vw = vh * aspect
    const ox = camera.position.x + (frame.sun.x - 0.5) * vw - layout.title.x
    const oy = camera.position.y + (frame.sun.y - 0.5) * vh - layout.title.y
    const tu = mats.title.uniforms
    tu.uTime.value = t
    tu.uIntro.value = intro.sun
    tu.uCrack.value = intro.crack
    tu.uSub.value = intro.sub
    tu.uSplit.value = titleLayout.split
    tu.uShatter.value = h.shatter
    tu.uForce.value = TUNE.shatterForce
    tu.uOrigin.value.set(ox, oy)
    tu.uSunUv.value.set(ox / layout.title.w + 0.5, oy / layout.title.h + 0.5)
    tu.uMaxDist.value = Math.hypot(layout.title.w * 0.5 + Math.abs(ox), layout.title.h * 0.5 + Math.abs(oy))

    // the sovereign: a black cut-out against the newborn sun, then detail
    const fu = mats.figure.uniforms
    fu.uSil.value = 1 - intro.figure
    fu.uGain.value = 0.55 + 0.25 * intro.figure
    fu.uRim.value = 0.45 + 0.1 * Math.sin(t * 1.3)
    fu.uParallax.value.set(-m.sx * 0.012 * par, -m.sy * 0.008 * par)
    fu.uGlow.value.w = intro.figure * (2.2 + 0.5 * Math.sin(t * 7) * Math.sin(t * 1.9))

    // sentinels: violet seams blink, foretelling the next world
    mats.sentinels.forEach((mat, i) => {
      const s = layout.sentinels[i]
      const u = mat.uniforms
      u.uGain.value = s.gain * (0.3 + 0.7 * intro.sun)
      u.uRim.value = 0.6 * intro.sun
      u.uFog.value = s.fog
      u.uFlip.value = s.flip
      u.uParallax.value.set(-m.sx * 0.008 * par, -m.sy * 0.005 * par)
      const blink = Math.pow(Math.max(0, Math.sin(t * 0.55 + s.phase)), 14)
      u.uGlow.value.w = intro.sub * (0.25 + 2.2 * blink) * (1 - s.fog * 0.6)
    })

    mats.rubble.forEach((mat, i) => {
      const r = layout.rubble[i]
      mat.uniforms.uSeed.value = r.seed
      mat.uniforms.uFreq.value = r.freq
      mat.uniforms.uHeight.value = r.height
      mat.uniforms.uRimAmt.value = r.rim * intro.sun
    })
  })

  /* ------------------------------------------------------------ render -- */
  return (
    <group>
      <mesh geometry={screenTriangle} material={mats.sky} frustumCulled={false} renderOrder={-1} />

      {layout.sentinels.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]} material={mats.sentinels[i]} renderOrder={s.order}>
          <planeGeometry args={[s.w, s.h]} />
        </mesh>
      ))}

      <FogCard
        world="hero"
        position={[0, layout.fogFar.y, -12]}
        size={layout.fogFar.size}
        color={FOG_GLOW}
        alpha={0.5}
        seed={2.1}
        renderOrder={8}
      />

      <mesh
        geometry={titleGeo}
        material={mats.title}
        position={[layout.title.x, layout.title.y, Z.title]}
        frustumCulled={false}
        renderOrder={20}
      />

      <mesh position={[0, layout.figure.y, Z.figure]} material={mats.figure} renderOrder={40}>
        <planeGeometry args={[layout.figure.w, layout.figure.h]} />
      </mesh>

      <FogCard
        world="hero"
        position={[0, layout.fogLow.y, -1.5]}
        size={layout.fogLow.size}
        color={SMOKE}
        alpha={0.9}
        scale={[2.6, 1]}
        speed={[0.03, 0.006]}
        seed={7.7}
        renderOrder={45}
      />

      {layout.rubble.map((r, i) => (
        <mesh key={i} position={[0, r.y, r.z]} material={mats.rubble[i]} renderOrder={50 + i}>
          <planeGeometry args={[r.w, r.h]} />
        </mesh>
      ))}

      <Embers
        world="hero"
        count={budget.embers}
        box={BOX_EMBERS}
        position={[0, 0, -2]}
        color={C.ember}
        core={C.emberCore}
        intensity={2.4}
        size={0.075}
        rise={0.55}
        swirl={0.5}
        seed={1}
        renderOrder={60}
      />
      <Embers
        world="hero"
        count={Math.floor(budget.dust / 3)}
        box={BOX_DUST}
        position={[0, 0, 6]}
        color={DUST_COLOR}
        core={C.emberCore}
        intensity={0.5}
        size={0.05}
        rise={0.12}
        swirl={0.3}
        repel={0.6}
        seed={2}
        renderOrder={62}
      />
    </group>
  )
}
