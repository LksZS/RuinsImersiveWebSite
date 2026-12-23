/**
 * TIMELINE — the single place where scroll becomes direction.
 * ---------------------------------------------------------------------------
 * updateFrame() reads runtime.chapter / runtime.progress and writes `frame`:
 * which world goes into FBO A / B, which transition the compositor runs, and
 * the per-world parameters (shatter, flight, reveal, awaken…).
 * Tuning a transition = editing the numbers in the matching `case`.
 */
import * as THREE from 'three'
import { CHAPTERS } from '@/config'
import { ease, lerp, remap, smoothstep } from '@/lib/math'
import type { Runtime } from '@/store/useStore'

export type WorldId = 'hero' | 'monolith' | 'presence' | 'legion'

export const MODE = { NONE: 0, ECLIPSE: 1, PORTAL: 2, GRASP: 3, SEAL: 5, FADE: 9 } as const

/** Where inside T2 the camera leaves the monolith and wakes up in the ruin. */
export const PORTAL_CUT = 0.56
/** Where inside T5 the seal stamps. */
export const SEAL_STAMP = 0.5

const TINT_NEUTRAL = new THREE.Color(1, 1, 1)
const TINT_EMBER = new THREE.Color(1.04, 0.97, 0.93)
const TINT_VIOLET = new THREE.Color(0.95, 0.95, 1.05)
const TINT_BONE = new THREE.Color(1.02, 0.99, 0.97)

export const frame = {
  /** worlds rendered this frame (A = primary, B = incoming) */
  a: 'hero' as WorldId | null,
  b: null as WorldId | null,
  mode: MODE.NONE as number,
  t: 0,
  /** procedural void backdrop (regalia) */
  void: 0,
  godRays: 0,
  drain: 0,
  warp: 0,
  white: 0,
  /** transition centre, screen uv (y up) */
  center: new THREE.Vector2(0.5, 0.5),
  /** hero sun, screen uv – written by the hero scene every frame */
  sun: new THREE.Vector2(0.5, 0.8),
  /** seal ring radius in viewport heights + whether the stamp already landed */
  sealRing: 0.3,
  sealOpen: false,
  hero: { active: false, scroll: 0, shatter: 0, push: 0 },
  monolith: { active: false, dolly: 0, enter: 0, flight: 0 },
  presence: { active: false, reveal: 1, grasp: 0, poster: 0, lens: 1 },
  legion: { active: false, awaken: 1, march: 0 },
  /** post-processing targets (the Director eases towards them) */
  fx: { bloom: 1, ca: 1, vignette: 1, letterbox: 0, exposure: 1, tint: new THREE.Color(1, 1, 1) },
}

/** Seal ring radius (viewport heights) for a T5 progress – shared by GL and the SVG. */
export function sealRing(p: number, aspect: number): number {
  const rest = Math.min(0.3, aspect * 0.4)
  if (p < SEAL_STAMP) return rest * (0.9 + 0.1 * smoothstep(0, SEAL_STAMP * 0.8, p))
  const full = Math.hypot(aspect, 1) * 0.5 + 0.04
  return lerp(rest, full, ease.inOutCubic(remap(p, SEAL_STAMP, 0.96, 0, 1)))
}

export function updateFrame(rt: Runtime, reduced: boolean) {
  const f = frame
  const fx = f.fx
  const id = CHAPTERS[rt.chapter].id
  const p = rt.progress[rt.chapter]
  const aspect = rt.vw / Math.max(1, rt.vh)

  // ---- defaults -------------------------------------------------------------
  f.a = null
  f.b = null
  f.mode = MODE.NONE
  f.t = 0
  f.void = 0
  f.godRays = 0
  f.drain = 0
  f.warp = 0
  f.white = 0
  f.sealOpen = false
  f.sealRing = sealRing(0, aspect)
  f.hero.active = f.monolith.active = f.presence.active = f.legion.active = false
  f.hero.shatter = 0
  f.hero.push = 0
  f.monolith.enter = 0
  f.monolith.flight = 0
  f.presence.reveal = 1
  f.presence.grasp = 0
  f.presence.poster = 0
  f.presence.lens = 1
  fx.bloom = 1
  fx.ca = 1
  fx.vignette = 1
  fx.letterbox = 0
  fx.exposure = 1
  fx.tint.copy(TINT_NEUTRAL)

  switch (id) {
    // ---- I · RUIN -----------------------------------------------------------
    case 'hero':
      f.a = 'hero'
      f.hero.scroll = p
      f.godRays = 1
      fx.letterbox = 1
      fx.tint.copy(TINT_EMBER)
      break

    // ---- T1 · the eclipse opens, the title shatters --------------------------
    case 't1':
      f.a = 'hero'
      f.b = p > 0.002 ? 'monolith' : null
      f.hero.scroll = 1
      f.hero.push = p
      f.monolith.dolly = 0
      f.godRays = 1 - smoothstep(0.35, 0.85, p)
      f.center.copy(f.sun)
      fx.letterbox = 1
      fx.tint.lerpColors(TINT_EMBER, TINT_VIOLET, p)
      if (reduced) {
        f.mode = MODE.FADE
        f.t = smoothstep(0.3, 0.7, p)
      } else {
        f.mode = MODE.ECLIPSE
        f.t = p
        f.hero.shatter = remap(p, 0.03, 0.8, 0, 1)
        f.drain = smoothstep(0, 0.75, p)
        fx.ca = 1 + Math.sin(p * Math.PI) * 1.4
      }
      break

    // ---- II · THE MONOLITH ----------------------------------------------------
    case 'monolith':
      f.a = 'monolith'
      f.monolith.dolly = p
      fx.bloom = 1.15
      fx.letterbox = 1
      fx.tint.copy(TINT_VIOLET)
      break

    // ---- T2 · through the "O" -------------------------------------------------
    case 't2':
      fx.tint.copy(TINT_VIOLET)
      f.center.set(0.5, 0.5)
      f.monolith.dolly = 1
      if (reduced) {
        f.a = 'monolith'
        f.b = 'presence'
        f.mode = MODE.FADE
        f.t = smoothstep(0.35, 0.65, p)
      } else if (p < PORTAL_CUT) {
        f.a = 'monolith'
        f.mode = MODE.PORTAL
        f.monolith.enter = smoothstep(0, 0.42, p) // he walks into the light
        f.monolith.flight = ease.inQuad(remap(p, 0.1, PORTAL_CUT, 0, 1)) // we follow
        f.warp = smoothstep(0.24, PORTAL_CUT, p)
        f.white = smoothstep(PORTAL_CUT - 0.1, PORTAL_CUT, p)
        fx.ca = 1 + f.warp * 2.6
        fx.bloom = 1.15 + f.warp * 0.6
        fx.letterbox = 1 - smoothstep(0, 0.25, p)
      } else {
        f.a = 'presence'
        f.mode = MODE.PORTAL
        f.presence.reveal = remap(p, PORTAL_CUT + 0.05, 1, 0, 1)
        f.presence.lens = smoothstep(0.85, 1, p)
        f.white = 1 - smoothstep(PORTAL_CUT, PORTAL_CUT + 0.07, p)
        f.warp = (1 - smoothstep(PORTAL_CUT, PORTAL_CUT + 0.12, p)) * 0.5
        fx.letterbox = smoothstep(0.8, 1, p)
      }
      break

    // ---- III · PRESENCE ---------------------------------------------------------
    case 'presence':
      f.a = 'presence'
      fx.letterbox = 1
      fx.tint.copy(TINT_VIOLET)
      break

    // ---- T3 · the hand closes ----------------------------------------------------
    case 't3':
      f.a = 'presence'
      f.presence.lens = 1 - smoothstep(0, 0.3, p)
      fx.tint.copy(TINT_VIOLET)
      fx.letterbox = 1 - smoothstep(0, 0.4, p)
      if (reduced) {
        f.void = smoothstep(0.3, 0.8, p)
      } else {
        f.mode = MODE.GRASP
        f.t = p
        f.void = 1
        f.presence.grasp = p
        fx.ca = 1 + p * 1.5
      }
      break

    // ---- IV · REGALIA (DOM) over the void ------------------------------------------
    case 'arsenal':
      f.void = 1
      fx.bloom = 0.8
      break

    // ---- T4 · the host wakes ----------------------------------------------------------
    case 't4':
      f.a = 'legion'
      f.legion.awaken = reduced ? smoothstep(0.2, 0.8, p) * 0.999 + 0.001 : p
      f.legion.march = 0
      fx.letterbox = smoothstep(0.5, 1, p)
      fx.tint.lerpColors(TINT_VIOLET, TINT_EMBER, p)
      break

    // ---- V · THE HOST ------------------------------------------------------------------
    case 'legion':
      f.a = 'legion'
      f.legion.awaken = 1
      f.legion.march = p
      fx.letterbox = 1
      fx.tint.copy(TINT_EMBER)
      break

    // ---- T5 · the seal / decree --------------------------------------------------------
    case 't5':
      f.a = 'legion'
      f.b = 'presence'
      f.legion.awaken = 1
      f.legion.march = 1 + p * 0.6
      f.presence.poster = 1
      f.presence.lens = 0
      f.sealRing = sealRing(p, aspect)
      f.sealOpen = p >= SEAL_STAMP
      fx.letterbox = 1 - smoothstep(0, 0.3, p)
      fx.tint.lerpColors(TINT_EMBER, TINT_BONE, p)
      if (reduced) {
        f.mode = MODE.FADE
        f.t = smoothstep(0.35, 0.7, p)
      } else {
        f.mode = MODE.SEAL
        f.t = p
      }
      break

    // ---- VI · KNEEL -----------------------------------------------------------------------
    case 'final':
      f.a = 'presence'
      f.presence.poster = 1
      f.presence.lens = 0
      f.sealRing = sealRing(1, aspect)
      f.sealOpen = true
      fx.tint.copy(TINT_BONE)
      break
  }

  if (f.a) f[f.a].active = true
  if (f.b) f[f.b].active = true
  rt.sealR = f.sealRing * rt.vh
}
